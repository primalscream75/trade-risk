'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const J=require('./analysis-journal-core');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 const engine=process.env.ENGINE==='webkit'?'webkit':'chromium';browser=await (engine==='webkit'?webkit:chromium).launch(opts);
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errs=[],external=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="chatgptExport"]').click();await page.locator('[data-journal-panel] summary').click();
  const q=n=>page.locator('[data-journal="'+n+'"]');A.equal(await q('save').isDisabled(),true);A.equal(await q('append').isDisabled(),true);
  await q('prepare').click();const draft=JSON.parse(await q('preview').inputValue());A.equal(draft.currentApproval,false);A.equal(draft.applied,false);A.match(draft.draft.source.scope,/登録口座とは無関係/);A.equal(await q('save').isDisabled(),true);
  await q('confirm').check();const download1=page.waitForEvent('download');await q('save').click();const d1=await download1;const raw=fs.readFileSync(await d1.path(),'utf8');const saved=(await J.parse(raw)).journal;
  A.equal(saved.records[0].events.length,0);A.match(await q('status').innerText(),/ダウンロードを要求/);
  await page.reload();await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);await page.locator('#extraTools > summary').click();await page.locator('[data-tab="chatgptExport"]').click();await page.locator('[data-journal-panel] summary').click();
  await q('file').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(raw)});await page.waitForFunction(()=>document.querySelector('[data-journal="status"]').textContent.includes('現在の本人確認は未実施'));
  A.equal(await q('append').isDisabled(),true);A.deepEqual(JSON.parse(await q('preview').inputValue()),saved);
  await q('appendConfirm').check();const download2=page.waitForEvent('download');await q('append').click();const d2=await download2;const raw2=fs.readFileSync(await d2.path(),'utf8');const appended=(await J.parse(raw2)).journal;
  A.deepEqual(appended.records[0].basis,saved.records[0].basis);A.equal(appended.records[0].basisDigest,saved.records[0].basisDigest);A.equal(appended.records[0].events.length,1);A.equal(saved.records[0].events.length,0);A.notEqual(d1.suggestedFilename(),d2.suggestedFilename());
  const tampered=JSON.parse(raw2);tampered.records[0].basis.draft.decisionBasis='改変';
  await q('file').setInputFiles({name:'tampered.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tampered,null,2)+'\n')});await page.waitForFunction(()=>document.querySelector('[data-journal="status"]').textContent.includes('変更を検出'));
  A.equal(await q('preview').inputValue(),'');A.equal(await q('append').isDisabled(),true);
  // First selection's intentionally delayed read may not overwrite the second.
  await page.evaluate(()=>{window.fileTextOriginal=File.prototype.text;window.slowReadDone=false;File.prototype.text=function(){const original=window.fileTextOriginal.call(this);if(this.name!=='slow.json')return original;return original.then(v=>new Promise(resolve=>setTimeout(()=>{window.slowReadDone=true;resolve(v);},400)));};});
  await q('file').setInputFiles({name:'slow.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await q('file').setInputFiles({name:'new.json',mimeType:'application/json',buffer:Buffer.from(raw2)});
  await page.waitForFunction(()=>window.slowReadDone===true);await page.waitForFunction(()=>document.querySelector('[data-journal="status"]').textContent.includes('現在の本人確認は未実施'));
  A.deepEqual(JSON.parse(await q('preview').inputValue()),appended);A.equal(await q('append').isDisabled(),true);
  await page.evaluate(()=>{File.prototype.text=window.fileTextOriginal;delete window.fileTextOriginal;});
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  fs.mkdirSync('mobile-artifacts',{recursive:true});await page.screenshot({path:'mobile-artifacts/analysis-journal-'+engine+'-'+width+'.png',fullPage:true});
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before,'manual journal untouched all storage keys and revisions');A.deepEqual(external,[]);A.deepEqual(errs,[]);
  await context.close();
 }
 console.log('PASS independent analysis journal file download/reload '+engine+' 320/390, explicit approval, append-only basis, tamper reject, read race, storage/no network');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
