'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,t=Date.parse('2027-01-04T00:00:00Z'),keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 for(const width of [320,390,400]){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
  await page.clock.setFixedTime(new Date(t));await page.goto(url);const ready=async()=>page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);await ready();
  A.equal(await page.evaluate(async()=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify({accounts:[{id:'a',name:'架空口座',equity:1000000,limit:2,themeLimit:2}],positions:[]}),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid),true);
  await page.reload();await ready();const stored=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(stored.every(x=>x!==null));
  const plan=n=>page.locator('[data-plan="'+n+'"]'),q=n=>page.locator('[data-candidate="'+n+'"]'),episode=n=>page.locator('[data-episode="'+n+'"]');
  const open=async()=>{await page.locator('[data-tab="pretrade"]').click();if(!await page.locator('[data-trade-plan]').evaluate(x=>x.open))await page.locator('[data-trade-plan]>summary').click();};
  const candidateOpen=async()=>{if(!await page.locator('[data-candidate-log]').evaluate(x=>x.open))await page.locator('[data-candidate-log]>summary').click();};
  const register=async p=>{await plan('raw').fill(JSON.stringify(p));await plan('makePreview').click();await plan('confirm').check();await plan('register').click();};
  const choose=async(c,r,n)=>{await q('choice').selectOption(c);await q('reason').selectOption(r);await q('note').fill(n);await q('makePreview').click();};
  const record=async()=>{await q('confirm').check();await q('record').click();};
  const file=async buffer=>{if(!await page.locator('[data-candidate-history]').evaluate(x=>x.open))await page.locator('[data-candidate-history]>summary').click();await q('historyFile').setInputFiles({name:'synthetic-candidate-history.json',mimeType:'application/json',buffer});await page.waitForFunction(()=>!document.querySelector('[data-candidate="historyConfirm"]').disabled||/衝突|不正|UTF-8|保留|専用/.test(document.querySelector('[data-candidate="historyStatus"]').textContent));};
  await open();await plan('demo').click();const base=JSON.parse(await plan('raw').inputValue());base.planId='candidate-private-id';await register(base);await candidateOpen();
  await q('plan').selectOption(base.planId+'#1');await choose('adopt-candidate','plan-fit','任意の架空メモA');A.equal(await q('record').isDisabled(),true);await q('confirm').check();
  await page.locator('[data-tab="dashboard"]').click();await open();await candidateOpen();A.equal(await q('record').isDisabled(),true);
  await q('plan').selectOption(base.planId+'#1');await choose('adopt-candidate','plan-fit','任意の架空メモA');await page.clock.setFixedTime(new Date(t+1000));await record();A.match(await q('counts').innerText(),/合成 採用候補 1／見送り 0/);
  const rev2=structuredClone(base);rev2.revision=2;rev2.previousRevision=1;rev2.entry.price='1010';rev2.exit.stop='960';await page.clock.setFixedTime(new Date(t+3000));await register(rev2);
  // Same genuine episode input before/after adding candidate intent.
  await page.locator('[data-episode-demo]>summary').click();await episode('previewButton').click();const oldResult=await episode('preview').inputValue();A.ok(oldResult);await page.locator('[data-episode-demo]>summary').click();
  await candidateOpen();A.equal(await q('plan').locator('option[value="'+base.planId+'#1"]').count(),0);await q('plan').selectOption(base.planId+'#2');await choose('skip-candidate','risk-budget','任意の架空メモB');
  if(width===390){await q('preview').scrollIntoViewIfNeeded();await evidence(page,'rc66-intent-preview-390.png');}
  await record();A.match(await q('counts').innerText(),/合成 採用候補 1／見送り 1／保留 0/);
  await page.locator('[data-episode-demo]>summary').click();await episode('previewButton').click();A.equal(await episode('preview').inputValue(),oldResult);await page.locator('[data-episode-demo]>summary').click();
  // External declared candidate is still only a fabricated test: it must
  // never appear in synthetic anonymized output.
  const ext=structuredClone(base);ext.planId='external-private-id';ext.classification='external-unverified';ext.security={code:'1234',name:'架空外部'};await register(ext);await candidateOpen();
  await q('plan').selectOption(ext.planId+'#1');await choose('hold','insufficient-data','架空外部メモ');await record();A.match(await q('counts').innerText(),/外部未確認 採用候補 0／見送り 0／保留 1/);
  // The original plan can expire, but a later correction remains explicitly
  // retrospective and must never overwrite the original.
  await page.clock.setFixedTime(new Date(t+7200000));await q('mode').selectOption('follow');
  const initial=await q('historyRecord').locator('option').nth(1).getAttribute('value');await q('historyRecord').selectOption(initial);const before=JSON.parse(await q('recordDetail').inputValue()).basis;
  await choose('hold','other','後日訂正');await record();const after=JSON.parse(await q('recordDetail').inputValue());A.deepEqual(after.basis,before);A.equal(after.events.length,1);A.match(await q('counts').innerText(),/合成 採用候補 1／見送り 1／保留 0／後日追記 1/);
  if(width===390){await q('counts').scrollIntoViewIfNeeded();await evidence(page,'rc66-intent-counts-390.png');}
  await page.locator('[data-candidate-summary]>summary').click();await q('summaryMake').click();A.equal(await q('summaryDownload').isDisabled(),true);const summary=await q('summaryPreview').inputValue();A.doesNotMatch(summary,/private-id|架空メモ|後日訂正|2027|1010|1234/);const parsed=JSON.parse(summary);A.equal(parsed.initialCount,2);A.equal(parsed.actualA,null);A.equal(parsed.winRate,null);
  await q('summaryConfirm').check();const summaryDownload=page.waitForEvent('download');await q('summaryDownload').click();A.equal(fs.readFileSync(await (await summaryDownload).path(),'utf8'),summary);
  const download=page.waitForEvent('download');await q('save').click();const archive=fs.readFileSync(await (await download).path());A.equal(JSON.parse(archive).records.length,3);
  await page.reload();await ready();await open();await candidateOpen();A.match(await q('counts').innerText(),/合成 採用候補 0／見送り 0/);A.match(await plan('count').innerText(),/0版/);
  await file(archive);await q('historyConfirm').check();await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));A.equal(await q('restore').isDisabled(),true);
  await file(archive);await q('historyConfirm').check();await q('restore').click();A.match(await q('historyStatus').innerText(),/追加 3件/);A.match(await plan('count').innerText(),/0版/);A.match(await q('counts').innerText(),/採用候補 1／見送り 1／保留 0／後日追記 1/);
  await file(archive);await q('historyConfirm').check();await q('restore').click();A.match(await q('historyStatus').innerText(),/完全一致 3件/);
  const conflict=JSON.parse(archive);conflict.records[0].basis.note='changed';await file(Buffer.from(JSON.stringify(conflict)));A.match(await q('historyStatus').innerText(),/衝突/);A.equal(await q('restore').isDisabled(),true);A.match(await q('counts').innerText(),/採用候補 1／見送り 1/);
  await page.evaluate(()=>{const original=File.prototype.arrayBuffer;window.__candidateRead=original;File.prototype.arrayBuffer=async function(){if(this.name==='slow.json')await new Promise(r=>setTimeout(r,250));return original.call(this);};});
  await q('historyFile').setInputFiles({name:'slow.json',mimeType:'application/json',buffer:archive});await q('historyFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('invalid')});await page.waitForTimeout(400);A.equal(await q('restore').isDisabled(),true);A.equal(await q('historyPreview').inputValue(),'');await page.evaluate(()=>{File.prototype.arrayBuffer=window.__candidateRead;delete window.__candidateRead;});
  // A new, different local plan with the same identifier cannot silently
  // authenticate or relink the saved intent history.
  await plan('demo').click();const incompatible=JSON.parse(await plan('raw').inputValue());incompatible.planId=base.planId;incompatible.rationale='別の元候補';await register(incompatible);
  await file(archive);A.match(await q('historyStatus').innerText(),/現セッションの元計画版.*衝突/);A.equal(await q('restore').isDisabled(),true);A.match(await q('counts').innerText(),/採用候補 1／見送り 1/);
  const d=Date.parse('2027-01-04T14:59:59Z');await page.clock.setFixedTime(new Date(d));await plan('demo').click();const dayPlan=JSON.parse(await plan('raw').inputValue());await register(dayPlan);await candidateOpen();await q('mode').selectOption('initial');await q('plan').selectOption(dayPlan.planId+'#1');await choose('hold','other','');await q('confirm').check();await page.clock.setFixedTime(new Date(d+2000));await q('record').click();A.match(await q('status').innerText(),/同日/);A.match(await q('counts').innerText(),/採用候補 1／見送り 1／保留 0/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),stored);A.deepEqual(errors,[]);A.deepEqual(outside,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await ctx.close();
 }
 console.log('PASS candidate intent actual UI adopt/skip/hold, latest revision, expired retrospective correction, immutable original, existing synthetic episode unchanged, anonymous aggregate exact export, archive atomic restore, date/tab/hidden/race, 320/390/400, 4 keys/network unchanged');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
