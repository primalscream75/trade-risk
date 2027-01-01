'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const P=require('./trade-plan-core'),root=__dirname,at=Date.parse('2027-01-04T00:00:00.000Z');
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const legacy=process.env.LEGACY_COMPARE==='1';
const server=http.createServer((req,res)=>{let route=new URL(req.url,'http://localhost').pathname,before=route.startsWith('/r64/');if(before)route=route.slice(4);if(before&&route==='/trade-plan-ui.js')route='/trade-plan-ui-r64.js';if(before&&route==='/trade-plan-core.js')route='/trade-plan-core-r64.js';if(before&&(route==='/'||route==='/index.html'))route='/index-r64.html';if(before&&route==='/sw.js')return res.writeHead(404).end();const p=path.resolve(root,'.'+route);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
const one=JSON.parse(P.demo(at));one.planId='archive-fixture';
const two=structuredClone(one);two.revision=2;two.previousRevision=1;two.entry.price='1010';two.exit.stop='960';two.expiresAt=new Date(at+7200000).toISOString();
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 if(legacy){
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();
  await p.goto(url+'r64/');await p.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  await p.locator('[data-tab="pretrade"]').click();await p.locator('[data-trade-plan]>summary').click();
  A.match(await p.locator('[data-trade-plan]').innerText(),/独立JSONの再取込.*未実装/);
  await p.locator('[data-plan="download"]').scrollIntoViewIfNeeded();await evidence(p,'rc64-restore-before-390.png');await c.close();
 }
 for(const width of [320,390,400]){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],outside=[];
  function monitor(p){p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});}
  monitor(page);await page.clock.setFixedTime(new Date(at));await page.goto(url);
  const ready=async p=>p.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  await ready(page);
  A.equal(await page.evaluate(async()=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify({accounts:[{id:'a',name:'架空口座',equity:1000000,limit:2,themeLimit:2}],positions:[]}),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid),true);
  await page.reload();await ready(page);const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(before.every(x=>x!==null));
  const open=async p=>{await p.locator('[data-tab="pretrade"]').click();await p.locator('[data-trade-plan]>summary').click();};
  const q=(p,n)=>p.locator('[data-plan="'+n+'"]'),f=(p,n)=>p.locator('#pretradeForm [name="'+n+'"]');
  const register=async(p,record)=>{await q(p,'raw').fill(JSON.stringify(record));await q(p,'makePreview').click();await q(p,'confirm').check();await q(p,'register').click();};
  const chooseHistory=async(p,buffer)=>{if(!await p.locator('[data-plan-history]').evaluate(x=>x.open))await p.locator('[data-plan-history]>summary').click();await q(p,'historyFile').setInputFiles({name:'synthetic-plan-history.json',mimeType:'application/json',buffer});await p.waitForFunction(()=>!document.querySelector('[data-plan="historyConfirm"]').disabled||/保留|確認|不正|UTF-8|重複|上限|復元できません|衝突/.test(document.querySelector('[data-plan="historyStatus"]').textContent));};
  const restore=async p=>{await q(p,'historyConfirm').check();await q(p,'historyRestore').click();};
  await open(page);await register(page,one);await register(page,two);
  const download=page.waitForEvent('download');await q(page,'download').click();const d=await download,buffer=fs.readFileSync(await d.path()),saved=JSON.parse(buffer);
  A.equal(saved.records.length,2);A.equal(saved.records[0].registeredAt,new Date(at).toISOString());A.equal(saved.records[1].plan.entry.price,'1010');
  // Two tabs never share plan state or approvals; an independently restored
  // newer revision must clear the currently linked old temporary form.
  const tab=await ctx.newPage();monitor(tab);await tab.clock.setFixedTime(new Date(at));await tab.goto(url);await ready(tab);await open(tab);
  A.match(await q(tab,'count').innerText(),/0版/);await register(tab,one);
  await q(tab,'target').selectOption('1100');await q(tab,'applyConfirm').check();await q(tab,'apply').click();
  await tab.locator('#pretradeQtyPicker').selectOption('100');await f(tab,'lossBudget').fill('10000');
  A.equal(await f(tab,'entry').inputValue(),'1000');await chooseHistory(tab,buffer);await q(tab,'historyConfirm').check();
  A.equal(await f(tab,'qty').inputValue(),'100');await q(tab,'historyRestore').click();
  A.match(await q(tab,'historyStatus').innerText(),/1版を未確認.*完全一致 1版.*旧版一時試算を解除/);A.equal(await f(tab,'qty').inputValue(),'');A.equal(await f(tab,'entry').inputValue(),'');
  A.match(await q(tab,'count').innerText(),/2版/);A.equal(await q(tab,'apply').isDisabled(),true);
  await tab.close();
  // Actual saved archive bytes reloaded into a fresh page. No prior selected
  // account, fill, consent or draft is revived.
  await page.reload();await ready(page);await open(page);A.match(await q(page,'count').innerText(),/0版/);
  await page.clock.setFixedTime(new Date(at+3600001));
  await chooseHistory(page,buffer);A.match(await q(page,'historyInfo').innerText(),/追加 2版.*期限切れ 1版/);
  A.deepEqual(JSON.parse(await q(page,'historyPreview').inputValue()),saved);A.equal(await q(page,'historyRestore').isDisabled(),true);
  if(width===390){await q(page,'historyPreview').scrollIntoViewIfNeeded();await evidence(page,'rc65-restore-preview-390.png');}
  // Changing raw preview/programmatic tamper cannot preserve approval.
  await q(page,'historyConfirm').check();await q(page,'historyPreview').evaluate(x=>x.value+=' ');
  await q(page,'historyRestore').click();A.match(await q(page,'count').innerText(),/0版/);
  await chooseHistory(page,buffer);await q(page,'historyConfirm').check();
  await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="pretrade"]').click();if(!await page.locator('[data-trade-plan]').evaluate(x=>x.open))await page.locator('[data-trade-plan]>summary').click();A.equal(await q(page,'historyRestore').isDisabled(),true);
  await chooseHistory(page,buffer);await q(page,'historyConfirm').check();await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));A.equal(await q(page,'historyRestore').isDisabled(),true);
  // Delayed file read must not revive approval after a second selection.
  await page.evaluate(()=>{const original=File.prototype.arrayBuffer;window.__oldFileRead=original;File.prototype.arrayBuffer=async function(){if(this.name==='slow-archive.json')await new Promise(r=>setTimeout(r,300));return original.call(this);};});
  await q(page,'historyFile').setInputFiles({name:'slow-archive.json',mimeType:'application/json',buffer});await q(page,'historyFile').setInputFiles({name:'invalid-archive.json',mimeType:'application/json',buffer:Buffer.from('not-json')});await page.waitForTimeout(450);
  A.equal(await q(page,'historyRestore').isDisabled(),true);A.equal(await q(page,'historyPreview').inputValue(),'');await page.evaluate(()=>{File.prototype.arrayBuffer=window.__oldFileRead;delete window.__oldFileRead;});
  await chooseHistory(page,buffer);await restore(page);A.match(await q(page,'count').innerText(),/2版/);A.equal(await f(page,'entry').inputValue(),'');A.equal(await f(page,'qty').inputValue(),'');
  await q(page,'record').selectOption('archive-fixture#1');A.equal(await q(page,'applyConfirm').isDisabled(),true);A.match(await q(page,'recordInfo').innerText(),/期限切れ/);
  await q(page,'recordDetail').locator('summary').click();A.equal(JSON.parse(await q(page,'recordJson').inputValue()).plan.entry.price,'1000');
  await q(page,'record').selectOption('archive-fixture#2');A.equal(await q(page,'apply').isDisabled(),true);A.equal(await q(page,'applyConfirm').isDisabled(),false);
  await q(page,'target').selectOption('1100');await q(page,'applyConfirm').check();await q(page,'apply').click();A.equal(await f(page,'entry').inputValue(),'1010');A.equal(await f(page,'qty').inputValue(),'');A.equal(await f(page,'lossBudget').inputValue(),'');
  if(width===390){await q(page,'recordInfo').scrollIntoViewIfNeeded();await evidence(page,'rc65-restored-latest-390.png');}
  await chooseHistory(page,buffer);await restore(page);A.match(await q(page,'historyStatus').innerText(),/0版を未確認.*完全一致 2版/);
  const altered=structuredClone(saved);altered.records[0].plan.rationale='different';await chooseHistory(page,Buffer.from(JSON.stringify(altered)));A.match(await q(page,'historyStatus').innerText(),/衝突/);A.equal(await q(page,'historyRestore').isDisabled(),true);A.match(await q(page,'count').innerText(),/2版/);
  await chooseHistory(page,Buffer.from([0xff,0xfe]));A.match(await q(page,'historyStatus').innerText(),/UTF-8/);A.equal(await q(page,'historyRestore').isDisabled(),true);
  await chooseHistory(page,buffer);await q(page,'historyConfirm').check();
  await page.clock.setFixedTime(new Date(at+7200001));await q(page,'historyRestore').click();A.match(await q(page,'historyStatus').innerText(),/変化.*再プレビュー/);A.match(await q(page,'count').innerText(),/2版/);
  await q(page,'record').selectOption('archive-fixture#2');A.equal(await q(page,'applyConfirm').isDisabled(),true);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);A.deepEqual(errors,[]);A.deepEqual(outside,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await ctx.close();
 }
 console.log('PASS actual archive download/reload/restore, 2-tab same-ID revision merge, stale transfer clear, old/expired history read-only, atomic collision, exact preview, confirmation/tab/clock revocation, 320/390/400, 4 keys/network unchanged');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
