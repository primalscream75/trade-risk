'use strict';
// Actual same-origin, same-browser context, two live pages. Synthetic data only.
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=process.env.APP_ROOT||__dirname,expectBug=process.env.EXPECT_BUG==='1';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}const file=f===root?path.join(root,'index.html'):f;fs.readFile(file,(err,b)=>err?res.writeHead(404).end():res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'}).end(b));});
const key='trade-risk-portfolio-v1';
const read=(page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
const raw=(page)=>page.evaluate(k=>localStorage.getItem(k),key);
const clickReload=async(page,selector)=>{
 await Promise.all([page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame(),timeout:10000}),page.locator(selector).click()]);
 await page.waitForLoadState('load');await page.waitForFunction(()=>!document.querySelector('main').inert);
};
const importRow=(page,code='2000')=>page.evaluate(async c=>{const row={account:'a',kind:'cash',entry:2000,current:2100,qty:100,code:c,name:'検証'+c,theme:'検証'};if(window.TradeRiskPortfolio.importPositions)return await TradeRiskPortfolio.importPositions([row]);document.dispatchEvent(new CustomEvent('trade-risk-import',{detail:{positions:[row]}}));return {valid:true};},code);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 const opts={headless:true};if(process.env.ENGINE!=='webkit'&&process.env.CHROME_BIN){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const context=await browser.newContext({viewport:{width:390,height:844}});const url='http://127.0.0.1:'+server.address().port+'/';
 const p=await context.newPage(),q=await context.newPage();const errors=[];for(const page of [p,q]){page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(e.message));}
 await p.goto(url,{waitUntil:'load'});
 const now=new Date().toISOString(),fixture={accounts:[{id:'a',name:'合成口座',equity:1000000,limit:5,themeLimit:5}],positions:[{id:'p1',account:'a',kind:'cash',code:'1000',name:'検証1000 [1000]',entry:1000,current:1100,qty:100,stop:950,theme:'検証',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'}]};
 await p.waitForFunction(()=>!document.querySelector('main').inert);A.equal(await p.evaluate(async({key,fixture})=>(await GuardedStorage.write({[key]:JSON.stringify(fixture)})).valid,{key,fixture}),true,'fixture setup uses committed storage');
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
 await clickReload(q,'#storageConflictReload');await q.locator('[data-tab="portfolio"]').click();
 A.equal(await q.locator('#positionsList > .result').count(),2);await q.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();await q.locator('#positionForm [name="stop"]').fill('960');await q.locator('#positionForm button.primary').click();
 await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).positions.find(p=>p.id==='p1').stop===960,key);A.equal((await read(q)).positions.length,2,'reload preserves both and now permits correct edit');
 await p.locator('#storageConflict').waitFor({state:'visible'});
 // q deletes all data; p is stale and must not resurrect it.
 await q.evaluate(()=>{document.querySelector('[data-tab="settings"]').click();document.querySelector('#backupDeleteAll').closest('details').open=true;});
 await clickReload(q,'#backupDeleteAll');A.equal((await read(q)).positions.length,0);const emptyRaw=await raw(q);
 A.equal((await importRow(p,'3000')).valid,false,'stale importer refused after deletion');A.equal(await raw(q),emptyRaw,'no old data revival');
 // Reload both after clear, then verify a real restore invalidates the other tab.
 await p.reload({waitUntil:'load'});await q.reload({waitUntil:'load'});const backup=await q.evaluate(f=>JSON.stringify(BackupCore.make(f,null)),fixture);
 await q.evaluate(()=>document.querySelector('[data-tab="settings"]').click());await q.locator('#backupFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(backup)});await clickReload(q,'#backupImport');
 A.equal((await read(q)).positions.length,1);const restored=await raw(q);
 await p.locator('#storageConflict').waitFor({state:'visible'});A.equal((await importRow(p,'4000')).valid,false);A.equal(await raw(q),restored,'stale tab cannot overwrite restored data');
 await p.reload({waitUntil:'load'});await q.reload({waitUntil:'load'});
 await Promise.all([p,q].map(page=>page.waitForFunction(()=>!document.querySelector('main').inert)));
 // Hold the actual origin lock first, so both browser writes have queued
 // before either one can save. This tests truly overlapping requests,
 // not an accidental sequence of two fast calls.
 await p.evaluate(()=>new Promise(ready=>{navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>new Promise(release=>{window.__releaseTestLock=release;ready();}));}));
 const requests=[importRow(p,'5000'),importRow(q,'6000')];
 const queued=await p.evaluate(async()=>{for(let i=0;i<100;i++){const l=await navigator.locks.query();if(l.pending.filter(x=>x.name===StorageGuard.lockName).length===2)return true;await new Promise(r=>setTimeout(r,20));}return false;});
 await p.evaluate(()=>window.__releaseTestLock());
 A.equal(queued,true,'two real browser saves simultaneously queued behind held origin lock');
 const concurrent=await Promise.all(requests);
 A.equal(concurrent.filter(x=>x.valid).length,1,'two concurrent browser writes have one winner');
 A.equal((await read(p)).positions.length,2,'concurrent writer cannot erase winner');
 const winner=concurrent[0].valid?p:q;
 await winner.reload({waitUntil:'load'});await winner.waitForFunction(()=>!document.querySelector('main').inert);
 const keys=[key,'trade-risk-v01','trade-risk-revision:'+key,'trade-risk-revision:trade-risk-v01'];
 const exact=page=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
 const before=await exact(winner);
 // Inject the failure after the portfolio raw was written, before its revision.
 await winner.evaluate(target=>{const original=Storage.prototype.setItem;let once=true;Storage.prototype.setItem=function(k,v){if(once&&k===target){once=false;throw new Error('synthetic quota failure');}return original.call(this,k,v);};},'trade-risk-revision:'+key);
 const failed=await importRow(winner,'7000');A.equal(failed.valid,false,'save failure cannot report OCR success');
 A.deepEqual(await exact(winner),before,'failed write restored exact portfolio/settings/revisions');
 A.deepEqual(await winner.evaluate(()=>TradeRiskPortfolio.snapshot()),JSON.parse(before[0]),'failed write restored committed in-memory snapshot');
 A.equal(await winner.locator('main').isVisible(),true,'ordinary rollback is recoverable');
 const retry=await importRow(winner,'7000');A.equal(retry.valid,true,'retry after successful rollback can save');
 let saved=await exact(winner);
 // Fail after localStorage is committed, before the IDB visibility fence
 // can commit. Both raw keys and revisions, plus committed UI, must roll back.
 await winner.evaluate(()=>{const orig=IDBObjectStore.prototype.put;let once=true;IDBObjectStore.prototype.put=function(...args){const req=orig.apply(this,args);if(once&&this.name==='commit'){once=false;this.transaction.abort();IDBObjectStore.prototype.put=orig;}return req;};});
 const fenceFailure=await importRow(winner,'7100');A.equal(fenceFailure.valid,false,'IDB visibility fence failure cannot report saved');
 A.deepEqual(await exact(winner),saved,'IDB fence abort restores raw keys and revisions');
 A.deepEqual(await winner.evaluate(()=>TradeRiskPortfolio.snapshot()),JSON.parse(saved[0]),'IDB fence abort restores committed memory');
 A.equal((await importRow(winner,'7100')).valid,true,'retry after fence rollback succeeds');
 saved=await exact(winner);
 // Restoration writes both keys atomically with rollback; inject failure on second raw key.
 const rollbackBackup=await winner.evaluate(f=>JSON.stringify(BackupCore.make(f,{assets:'789000'})),fixture);
 await winner.evaluate(()=>{const original=Storage.prototype.setItem;let once=true;Storage.prototype.setItem=function(k,v){if(once&&k==='trade-risk-v01'){once=false;throw new Error('synthetic restore failure');}return original.call(this,k,v);};});
 await winner.evaluate(()=>document.querySelector('[data-tab="settings"]').click());
 await winner.locator('#backupFile').setInputFiles({name:'rollback-synthetic.json',mimeType:'application/json',buffer:Buffer.from(rollbackBackup)});
 await winner.locator('#backupImport').click();
 await winner.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('復元できません'));
 A.deepEqual(await exact(winner),saved,'failed restore rolled back both keys and revisions');
 A.deepEqual(await winner.evaluate(()=>TradeRiskPortfolio.snapshot()),JSON.parse(saved[0]),'failed restore did not mutate committed portfolio');

 // RC41: delayed file reads, re-selection (even A->B->A) and a real
 // pending Web Lock must not change either raw key or revision.
 const replacementBackup=await winner.evaluate(f=>JSON.stringify(BackupCore.make({...f,positions:f.positions.map(x=>({...x,qty:300}))},{assets:'987000'})),fixture);
 const setBackup=async(name,body)=>winner.locator('#backupFile').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(body)});
 const replaceSelection=async(body,returnOriginal)=>winner.evaluate(({body,returnOriginal})=>{
  const input=document.querySelector('#backupFile'),original=input.files[0];
  const select=file=>{const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));};
  select(new File([body],'replacement-synthetic.json',{type:'application/json'}));if(returnOriginal)select(original);
 },{body,returnOriginal});
 for(const returnOriginal of [false,true]){
  await setBackup('delayed-old-synthetic.json',rollbackBackup);
  await winner.evaluate(()=>{
   const original=File.prototype.text;window.__restoreReadStarted=false;
   File.prototype.text=function(){window.__restoreReadStarted=true;let begin;const p=new Promise(r=>{begin=r;});window.__releaseRestoreRead=()=>{File.prototype.text=original;begin();};return p.then(()=>original.call(this));};
   window.__pendingRestore=document.querySelector('#backupImport').onclick();
  });
  await winner.waitForFunction(()=>window.__restoreReadStarted&&GuardedStorage.isBusy());
  await replaceSelection(replacementBackup,returnOriginal);
  await winner.evaluate(async()=>{window.__releaseRestoreRead();await window.__pendingRestore;});
  A.match(await winner.locator('#backupStatus').textContent(),/選択したバックアップが変わった/,'stale read fails closed');
  A.deepEqual(await exact(winner),saved,'re-selected backup preserves all four raw/revision keys');
  A.equal(await winner.evaluate(()=>GuardedStorage.isBusy()),false,'stale read releases busy state');
 }
 await setBackup('cancel-synthetic.json',replacementBackup);
 const cancel=await winner.evaluate(async()=>{
  const old=window.confirm;let message='';window.confirm=m=>{message=m;return false;};
  try{await document.querySelector('#backupImport').onclick();return message;}finally{window.confirm=old;}
 });
 A.match(cancel,/cancel-synthetic\.json/);A.match(cancel,/作成日時（UTC）：\d{4}-/);
 A.match(await winner.locator('#backupStatus').textContent(),/キャンセル/);
 A.deepEqual(await exact(winner),saved,'cancelled restore keeps all four keys');
 await setBackup('lock-old-synthetic.json',rollbackBackup);
 await winner.evaluate(()=>new Promise(ready=>{navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>new Promise(release=>{window.__releaseRestoreLock=release;ready();}));}));
 await winner.evaluate(()=>{window.__pendingRestore=document.querySelector('#backupImport').onclick();});
 let queuedRestore=false;
 try{
  queuedRestore=await winner.evaluate(async()=>{for(let i=0;i<150;i++){const l=await navigator.locks.query();if(l.pending.filter(x=>x.name===StorageGuard.lockName).length===1)return true;await new Promise(r=>setTimeout(r,20));}return false;});
  A.equal(queuedRestore,true,'restore is waiting at actual Web Lock');
  await replaceSelection(replacementBackup,false);
  await winner.evaluate(async()=>{await document.querySelector('#backupImport').onclick();});
 }finally{await winner.evaluate(()=>window.__releaseRestoreLock());}
 await winner.evaluate(async()=>{await window.__pendingRestore;});
 A.match(await winner.locator('#backupStatus').textContent(),/選択したバックアップが変わった/,'lock-time selection change rejected in transaction');
 A.deepEqual(await exact(winner),saved,'stale queued restore and duplicate click preserve all four keys');
 A.deepEqual(await winner.evaluate(()=>TradeRiskPortfolio.snapshot()),JSON.parse(saved[0]),'stale restore did not mutate committed memory');
 A.equal(await winner.evaluate(()=>GuardedStorage.isBusy()),false);
 // A failure during full deletion similarly cannot remove saved holdings or resurrect an old copy.
 await winner.evaluate(()=>{const original=Storage.prototype.removeItem;let once=true;Storage.prototype.removeItem=function(k){if(once&&k==='trade-risk-v01'){once=false;throw new Error('synthetic delete failure');}return original.call(this,k);};document.querySelector('#backupDeleteAll').closest('details').open=true;});
 await winner.locator('#backupDeleteAll').click();
 await winner.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('削除できません'));
 A.deepEqual(await exact(winner),saved,'failed delete rolled back both keys and revisions');
 A.deepEqual(await winner.evaluate(()=>TradeRiskPortfolio.snapshot()),JSON.parse(saved[0]),'failed delete did not mutate committed portfolio');
 const [download]=await Promise.all([winner.waitForEvent('download'),winner.locator('#backupExport').click()]);
 const stream=await download.createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(chunk);
 const exported=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 A.deepEqual(exported.portfolio,JSON.parse(saved[0]),'locked backup export reads the persisted complete portfolio');
 A.deepEqual(exported.settings,JSON.parse(saved[1]||'null'),'locked backup export reads current settings');
 A.deepEqual(await exact(winner),saved,'backup export is read-only');
 // Export must read a coherent pair even if restore/delete races on another
 // real tab. Force ordering under the actual origin lock and inspect download.
 const reader=p,writer=q;
 const prepareTabs=async()=>{await Promise.all([reader.reload({waitUntil:'load'}),writer.reload({waitUntil:'load'})]);await Promise.all([reader,writer].map(page=>page.waitForFunction(()=>!document.querySelector('main').inert)));for(const page of [reader,writer])await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());};
 const hold=page=>page.evaluate(()=>new Promise(ready=>{navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>new Promise(release=>{window.__releaseExportLock=release;ready();}));}));
 const waitQueued=(page,count)=>page.evaluate(async count=>{for(let i=0;i<150;i++){const l=await navigator.locks.query();if(l.pending.filter(x=>x.name===StorageGuard.lockName).length===count)return true;await new Promise(r=>setTimeout(r,20));}return false;},count);
 const release=page=>page.evaluate(()=>window.__releaseExportLock());
 const documentFromDownload=async download=>{const stream=await (await download).createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(chunk);return JSON.parse(Buffer.concat(chunks).toString('utf8'));};
 await prepareTabs();
 const restorePair=await writer.evaluate(f=>JSON.stringify(BackupCore.make(f,{assets:'112233'})),fixture);
 await writer.locator('#backupFile').setInputFiles({name:'race-restore.json',mimeType:'application/json',buffer:Buffer.from(restorePair)});
 await hold(reader);
 const writeFirst=clickReload(writer,'#backupImport');
 if(!await waitQueued(reader,1)){await release(reader);throw Error('restore did not queue under lock');}
 // Force a renderer-local settings visibility delay after restore. The committed
 // fence must prevent a mixed pair without weakening the exact assertion.
 await reader.evaluate(()=>{const read=Storage.prototype.getItem;let lag=8;window.__lagCount=0;Storage.prototype.getItem=function(k){if(k==='trade-risk-v01'&&lag>0){lag--;window.__lagCount++;return null;}return read.call(this,k);};});
 const downloadAfter=reader.waitForEvent('download');const readSecond=reader.locator('#backupExport').click();
 if(!await waitQueued(reader,2)){await release(reader);throw Error('export did not queue behind restore');}
 await release(reader);await Promise.all([writeFirst,readSecond]);
 const afterRestore=await exact(writer),restoredExport=await documentFromDownload(downloadAfter);
 A.deepEqual(restoredExport.portfolio,JSON.parse(afterRestore[0]),'export ordered after restore reads exact new portfolio');
 A.deepEqual(restoredExport.settings,JSON.parse(afterRestore[1]),'export ordered after restore reads exact new settings');
 A.equal(await reader.evaluate(()=>window.__lagCount),8,'forced stale renderer read was exercised');
 // Permanently stale reader cannot export a mixed pair; fail closed instead.
 await reader.evaluate(async()=>{const old=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return k==='trade-risk-v01'?null:old.call(this,k);};try{await document.querySelector('#backupExport').onclick();}finally{Storage.prototype.getItem=old;}});
 A.match(await reader.locator('#backupStatus').textContent(),/バックアップできません/);

 await prepareTabs();const beforeDelete=await exact(writer);
 await writer.locator('#backupDeleteAll').evaluate(b=>b.closest('details').open=true);
 await hold(reader);
 const downloadBefore=reader.waitForEvent('download');const readFirst=reader.locator('#backupExport').click();
 if(!await waitQueued(reader,1)){await release(reader);throw Error('export did not queue under lock');}
 const writeSecond=clickReload(writer,'#backupDeleteAll');
 if(!await waitQueued(reader,2)){await release(reader);throw Error('delete did not queue behind export');}
 await release(reader);await Promise.all([readFirst,writeSecond]);
 const beforeExport=await documentFromDownload(downloadBefore);
 A.deepEqual(beforeExport.portfolio,JSON.parse(beforeDelete[0]),'export ordered before deletion reads old portfolio');
 A.deepEqual(beforeExport.settings,JSON.parse(beforeDelete[1]),'export ordered before deletion reads old settings');
 A.equal((await read(writer)).positions.length,0,'serialized deletion still succeeded');
 A.equal((await exact(writer))[1],null,'serialized full deletion removed settings');

 // A browser without Web Locks must stay read-only and still permit simple calculation.
 const readOnly=await browser.newContext({viewport:{width:390,height:844}});
 await readOnly.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined,configurable:true}));
 const ro=await readOnly.newPage();ro.on('dialog',d=>d.accept());ro.on('pageerror',e=>errors.push(e.message));
 await ro.goto(url,{waitUntil:'load'});await ro.evaluate(({key,fixture})=>{localStorage.setItem(key,JSON.stringify(fixture));localStorage.setItem('trade-risk-revision:'+key,'fence-v1:synthetic');},{key,fixture});await ro.reload({waitUntil:'load'});
 A.equal(await ro.evaluate(()=>typeof navigator.locks),'undefined','test removed Web Locks');
 A.ok((await ro.locator('#storageConflictText').innerText()).includes('排他ロック'));
 A.equal(await ro.evaluate(()=>TradeRiskPortfolio.snapshot().accounts.length),0,'unchecked fenced accounts must not enter risk calculations');
 A.equal(await ro.locator('[data-tab=portfolio]').isVisible(),false);A.equal(await ro.locator('#periodPanel').isVisible(),false);
 const readonlyBefore=await exact(ro);A.equal((await importRow(ro,'8000')).valid,false,'read-only import refused');
 A.deepEqual(await exact(ro),readonlyBefore,'unsupported-lock storage is unchanged');
 await ro.locator('#pretradeForm [name="entry"]').fill('5000');await ro.locator('#pretradeQtyPicker').selectOption('100');await ro.locator('[data-stop-percent="7"]').click();
 A.ok((await ro.locator('#pretradeFocus').innerText()).includes('35,000円'),'standalone calc still works read-only');
 A.deepEqual(await exact(ro),readonlyBefore,'read-only settings/portfolio keys unchanged after input');
 const readOnlySnapshot=await ro.evaluate(()=>GuardedStorage.readConsistent());
 A.equal(readOnlySnapshot.valid,true);A.equal(readOnlySnapshot.coherent,false,'no-lock backup snapshot never promises atomic consistency');
 await ro.locator('[data-tab=settings]').evaluate(b=>b.click());await ro.locator('#backupExport').click();
 A.match(await ro.locator('#backupStatus').textContent(),/通常バックアップ/);
 const [recovery]=await Promise.all([ro.waitForEvent('download'),ro.locator('#storageRecoveryExport').click()]);
 const recoveryData=await documentFromDownload(Promise.resolve(recovery));
 A.equal(recoveryData.format,'trade-risk-unverified-recovery');A.equal(recoveryData.coherent,false);A.equal(recoveryData.entries.find(x=>x.key===key).raw,readonlyBefore[0]);
 A.deepEqual(await exact(ro),readonlyBefore,'recovery preserves raw without writing');
 await readOnly.close();
 const noIDB=await browser.newContext({viewport:{width:390,height:844}});
 await noIDB.addInitScript(({key,fixture})=>{Object.defineProperty(globalThis,'indexedDB',{value:undefined,configurable:true});if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(fixture));localStorage.setItem('trade-risk-revision:'+key,'fence-v1:synthetic');}},{key,fixture});
 const noDBPage=await noIDB.newPage();noDBPage.on('pageerror',e=>errors.push(e.message));await noDBPage.goto(url);
 A.equal(await noDBPage.evaluate(()=>TradeRiskPortfolio.snapshot().accounts.length),0,'unavailable IDB must isolate fenced holdings');
 A.equal(await noDBPage.locator('[data-tab=portfolio]').isVisible(),false);A.equal(await noDBPage.locator('#pretradeForm').isVisible(),true);
 A.equal((await noDBPage.evaluate(()=>GuardedStorage.write({'trade-risk-portfolio-v1':'bad'}))).valid,false);
 await noIDB.close();
 // Losing the IDB fence after a successful fenced write is not a fresh legacy migration.
 await writer.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('trade-risk-storage-fence-v1',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('commit','readwrite');tx.objectStore('commit').delete('pair');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};req.onerror=()=>reject(req.error);}));
 const lastRaw=await exact(writer);
 A.equal(await writer.evaluate(async()=> (await GuardedStorage.readConsistent()).valid),false,'lost fence cannot export as coherent');
 await writer.reload({waitUntil:'load'});await writer.locator('#storageConflict').waitFor({state:'visible'});
 A.equal(await writer.locator('main').isVisible(),false,'lost fence cannot silently migrate existing protected data');
 A.deepEqual(await exact(writer),lastRaw,'lost fence does not overwrite data');
 A.deepEqual(errors,[]);console.log('PASS two live tabs: old data prevented, reload edit, clear/restore stale tabs blocked, concurrent write serialized, rollback, serialized backup-export races and no-lock read-only');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
