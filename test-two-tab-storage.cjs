'use strict';
// Actual same-origin, same-browser context, two live pages. Synthetic data only.
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=process.env.APP_ROOT||__dirname,expectBug=process.env.EXPECT_BUG==='1';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}const file=f===root?path.join(root,'index.html'):f;fs.readFile(file,(err,b)=>err?res.writeHead(404).end():res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'}).end(b));});
const key='trade-risk-portfolio-v1';
const read=(page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
const raw=(page)=>page.evaluate(k=>localStorage.getItem(k),key);
const importRow=(page,code='2000')=>page.evaluate(async c=>{const row={account:'a',kind:'cash',entry:2000,current:2100,qty:100,code:c,name:'検証'+c,theme:'検証'};if(window.TradeRiskPortfolio.importPositions)return await TradeRiskPortfolio.importPositions([row]);document.dispatchEvent(new CustomEvent('trade-risk-import',{detail:{positions:[row]}}));return {valid:true};},code);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 const opts={headless:true};if(process.env.CHROME_BIN){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const context=await browser.newContext({viewport:{width:390,height:844}});const url='http://127.0.0.1:'+server.address().port+'/';
 const p=await context.newPage(),q=await context.newPage();const errors=[];for(const page of [p,q]){page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(e.message));}
 await p.goto(url,{waitUntil:'load'});
 const now=new Date().toISOString(),fixture={accounts:[{id:'a',name:'合成口座',equity:1000000,limit:5,themeLimit:5}],positions:[{id:'p1',account:'a',kind:'cash',code:'1000',name:'検証1000 [1000]',entry:1000,current:1100,qty:100,stop:950,theme:'検証',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'}]};
 await p.evaluate(({key,fixture})=>localStorage.setItem(key,JSON.stringify(fixture)),{key,fixture});
 await p.reload({waitUntil:'load'});await q.goto(url,{waitUntil:'load'});
 await q.locator('[data-tab="portfolio"]').click();await q.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();await q.locator('#positionForm [name="stop"]').fill('960');
 const added=await importRow(p);A.equal(added.valid,true);await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).positions.length===2,key);const afterAdd=await raw(p);
 if(expectBug){
   await q.locator('#positionForm button.primary').click();const lost=await read(p);A.equal(lost.positions.length,1);A.equal(lost.positions[0].stop,960);console.log('REPRODUCED RC4: stale B overwrote A new holding without warning');return;
 }
 await q.locator('#storageConflict').waitFor({state:'visible'});A.ok((await q.locator('#storageConflictText').innerText()).includes('別タブ'));
 A.equal(await q.locator('main').isVisible(),false,'stale risk UI hidden');
 // Simulate an already queued submit even after UI disabled; guard must reject it.
 await q.evaluate(()=>document.querySelector('#positionForm').requestSubmit());A.equal(await raw(p),afterAdd,'old tab cannot overwrite A');
 await q.locator('#storageConflictReload').click();await q.waitForLoadState('load');await q.locator('[data-tab="portfolio"]').click();
 A.equal(await q.locator('#positionsList > .result').count(),2);await q.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();await q.locator('#positionForm [name="stop"]').fill('960');await q.locator('#positionForm button.primary').click();
 await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).positions.find(p=>p.id==='p1').stop===960,key);A.equal((await read(q)).positions.length,2,'reload preserves both and now permits correct edit');
 await p.locator('#storageConflict').waitFor({state:'visible'});
 // q deletes all data; p is stale and must not resurrect it.
 await q.evaluate(()=>{document.querySelector('[data-tab="settings"]').click();document.querySelector('#backupDeleteAll').closest('details').open=true;});
 await q.locator('#backupDeleteAll').click();await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).positions.length===0,key);const emptyRaw=await raw(q);
 A.equal((await importRow(p,'3000')).valid,false,'stale importer refused after deletion');A.equal(await raw(q),emptyRaw,'no old data revival');
 // Reload both after clear, then verify a real restore invalidates the other tab.
 await p.reload({waitUntil:'load'});await q.reload({waitUntil:'load'});const backup=await q.evaluate(f=>JSON.stringify(BackupCore.make(f,null)),fixture);
 await q.evaluate(()=>document.querySelector('[data-tab="settings"]').click());await q.locator('#backupFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(backup)});await q.locator('#backupImport').click();
 await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).positions.length===1,key);const restored=await raw(q);
 await p.locator('#storageConflict').waitFor({state:'visible'});A.equal((await importRow(p,'4000')).valid,false);A.equal(await raw(q),restored,'stale tab cannot overwrite restored data');
 await p.reload({waitUntil:'load'});await q.reload({waitUntil:'load'});
 await Promise.all([p,q].map(page=>page.waitForFunction(()=>!document.querySelector('main').inert)));
 const concurrent=await Promise.all([importRow(p,'5000'),importRow(q,'6000')]);
 A.equal(concurrent.filter(x=>x.valid).length,1,'two concurrent browser writes have one winner');
 A.equal((await read(p)).positions.length,2,'concurrent writer cannot erase winner');
 A.deepEqual(errors,[]);console.log('PASS two live tabs: old data prevented, reload edit, clear/restore stale tabs blocked, concurrent write serialized');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
