'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,key='trade-risk-portfolio-v1';
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 browser=await(process.env.ENGINE==='webkit'?webkit:chromium).launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
 const a={id:'a',name:'合成A',equity:1000000,limit:5,themeLimit:3},b={...a,id:'b',name:'合成B'},p={id:'p1',account:'a',code:'1000',name:'合成明細1',kind:'cash',entry:1000,current:1100,stop:900,qty:100,theme:'AI'},q={...p,id:'p2',account:'b',code:'2000',name:'別口座'};
 const fixture={accounts:[a,b],positions:[p,q]};
 A.equal(await page.evaluate(async({key,fixture})=>(await GuardedStorage.write({[key]:JSON.stringify(fixture)})).valid,{key,fixture}),true);
 await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
 await page.locator('[data-tab=portfolio]').click();
 const raw=()=>page.evaluate(k=>[k,'trade-risk-v01','trade-risk-revision:'+k,'trade-risk-revision:trade-risk-v01'].map(x=>localStorage.getItem(x)),key);
 const stopEdit=async value=>{await page.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();await page.locator('#positionForm [name=stop]').fill(String(value));await page.locator('#positionForm button.primary').click();};
 const savedCount=async n=>page.waitForFunction(({k,n})=>!GuardedStorage.isBusy()&&JSON.parse(localStorage.getItem(k))?.stopHistory?.events?.length===n&&TradeRiskPortfolio.snapshot()?.stopHistory?.events?.length===n,{k:key,n});
 // The raw/revision pair is staged before the asynchronous IndexedDB
 // visibility fence and committed snapshot/notice. Force that interval
 // instead of assuming raw storage already means a completed save.
 await page.evaluate(()=>{
  const original=StorageFence.advance;window.__stopFenceWaiting=false;
  StorageFence.advance=async function(...args){
   window.__stopFenceWaiting=true;
   try{await new Promise(release=>{window.__releaseStopFence=release;});return await original.apply(this,args);}
   finally{StorageFence.advance=original;}
  };
 });
 await stopEdit(850);
 await page.waitForFunction(()=>window.__stopFenceWaiting&&GuardedStorage.isBusy());
 try{
  A.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).stopHistory.events.length,key),1,'new raw is already staged');
  A.equal(await page.evaluate(()=>TradeRiskPortfolio.snapshot()?.stopHistory?.events?.length??0),0,'committed snapshot is still old until fence completes');
  A.equal(await page.locator('#stopHistorySaveNotice').textContent(),'','no success notice before visibility fence completes');
 }finally{await page.evaluate(()=>window.__releaseStopFence());}
 await savedCount(1);A.match(await page.locator('#stopHistorySaveNotice').innerText(),/緩和/);
 await page.locator('#stopHistoryPanel > summary').click();await page.locator('#stopHistoryPanel [name=historyAccount]').selectOption('a');
 A.match(await page.locator('#stopHistoryRows').innerText(),/緩和.*900円.*850円/);
 await page.locator('#stopHistoryPanel [name=historyAccount]').selectOption('b');A.doesNotMatch(await page.locator('#stopHistoryRows').innerText(),/850円/);
 await page.locator('#stopHistoryPanel [name=historyAccount]').selectOption('a');await stopEdit('');await savedCount(2);
 A.match(await page.locator('#stopHistoryRows').innerText(),/撤退価格の解除/);
 const before=await raw();
 await page.evaluate(()=>{const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===StorageGuard.revisionKey('trade-risk-portfolio-v1')){Storage.prototype.setItem=orig;throw Error('synthetic failure');}return orig.call(this,k,v);};});
 // Use a real form action and wait for the injected failure to surface.
 const alert=page.waitForEvent('dialog');await stopEdit(800);A.match((await alert).message(),/保存できません/);
 await page.waitForFunction(()=>!GuardedStorage.isBusy());A.deepEqual(await raw(),before);A.equal(await page.evaluate(()=>TradeRiskPortfolio.snapshot().stopHistory.events.length),2);
 await page.locator('[data-tab=settings]').evaluate(b=>b.click());
 const bad=await page.evaluate(()=>{const s=TradeRiskPortfolio.snapshot();s.positions.find(p=>p.id==='p1').stop=500;return JSON.stringify({format:'trade-risk-backup',version:1,portfolio:s,settings:null});});
 await page.locator('#backupFile').setInputFiles({name:'bad-synthetic.json',mimeType:'application/json',buffer:Buffer.from(bad)});await page.locator('#backupImport').click();
 await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('復元できません'));A.match(await page.locator('#backupStatus').innerText(),/履歴/);A.deepEqual(await raw(),before);
 await page.locator('[data-tab=portfolio]').click();
 const accountA=page.locator('#accountsList > .result').first();await accountA.getByRole('button',{name:'削除',exact:true}).click();await page.waitForFunction(k=>!GuardedStorage.isBusy()&&JSON.parse(localStorage.getItem(k)).accounts.length===1&&TradeRiskPortfolio.snapshot().accounts.length===1,key);
 const purge=await page.evaluate(()=>TradeRiskPortfolio.snapshot());A.equal(purge.stopHistory.events.length,0);A.equal(purge.accounts[0].id,'b');
 // A coherent raw file with a corrupt history is still untrustworthy. The
 // normal account UI must remain masked and only raw recovery is available.
 const badRaw=JSON.parse(before[0]);badRaw.positions.find(p=>p.id==='p1').stop=500;
 A.equal(await page.evaluate(async({key,badRaw})=>(await GuardedStorage.write({[key]:JSON.stringify(badRaw)})).valid,{key,badRaw}),true);
 await page.reload();await page.locator('#storageConflict').waitFor({state:'visible'});await page.waitForFunction(()=>!GuardedStorage.isBusy());
 A.equal(await page.locator('main').isVisible(),false);A.match(await page.locator('#storageConflictText').innerText(),/履歴/);A.equal(await page.locator('#storageRecoveryExport').isVisible(),true);
 A.deepEqual(errs,[]);console.log('PASS stop history UI: same commit, loosen/remove warning, account isolation, rollback, restore reject, purge, inconsistent raw masked');
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
