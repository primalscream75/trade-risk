'use strict';
// Simulates an app update on the same origin, with warm HTTP and CacheStorage.
// Synthetic data only. No external calls. The old tree is pinned by SHA.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const base='74e835d33129230a714ee59e4a78895e9c2036d9';
const root=__dirname,keys=['trade-risk-v01','trade-risk-portfolio-v1'];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const old=new Map(),newFiles=new Map();
const files=cp.execFileSync('git',['ls-tree','-r','--name-only',base],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(f=>/\.(html|js|json|png)$/.test(f));
for(const f of files){
 old.set(f,cp.execFileSync('git',['show',base+':'+f],{cwd:root}));
 newFiles.set(f,fs.readFileSync(path.join(root,f)));
}
for(const f of fs.readdirSync(root))if(/\.(html|js|json|png)$/.test(f)&&!newFiles.has(f))newFiles.set(f,fs.readFileSync(path.join(root,f)));
const shell=newFiles.get('sw.js').toString();
const targetCache=shell.match(/CACHE='([^']+)'/)[1];
const targetVersion=newFiles.get('index.html').toString().match(/TRADE RISK MANAGER \/ ([0-9.]+-rc[0-9]+)/)[1];
const expectedAssets=[...shell.matchAll(/'\.\/([^']*)'/g)].map(m=>m[1]).filter((f,i,arr)=>arr.indexOf(f)===i).filter(f=>f===''||newFiles.has(f));
let candidate=false,failAsset=false;const events=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),f=url.pathname==='/'?'index.html':url.pathname.slice(1),body=(candidate?newFiles:old).get(f);
 events.push({candidate,f,cache:req.headers['cache-control']||'',pragma:req.headers.pragma||''});
 if(candidate&&failAsset&&f==='pretrade-core.js'){res.writeHead(503,{'cache-control':'no-store'}).end('temporary failure');return;}
 if(!body){res.writeHead(404).end();return;}
 res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'public, max-age=600'});res.end(body);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r)); let browser;
 try{
  const options={headless:true};if(process.env.CHROME_BIN){options.executablePath=process.env.CHROME_BIN;options.args=['--disable-dev-shm-usage','--no-sandbox'];}
  browser=await chromium.launch(options);
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const url='http://127.0.0.1:'+server.address().port+'/';
  const now=new Date().toISOString();
  const fixture={accounts:[{id:'fixture',name:'試験口座',equity:1000000,limit:5,themeLimit:5,margin:{principal:500000},marginUpdatedAt:now}],positions:[{id:'p',account:'fixture',kind:'cash',entry:1000,current:1100,qty:100,stop:950,theme:'検証',updatedAt:now}]};
  const settings={assets:'1234567',risk:'2'};
  let p=await context.newPage();
  await p.goto(url,{waitUntil:'load'});
  await p.evaluate(async({data,settings})=>{localStorage.setItem('trade-risk-v01',JSON.stringify(settings));localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));await navigator.serviceWorker.ready;},{data:fixture,settings});
  await p.reload({waitUntil:'load'});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.ok((await p.locator('header small').textContent()).includes('1.33.0-rc1'),'baseline UI');
  const storage=await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
  const oldKeys=await p.evaluate(()=>caches.keys());assert.ok(oldKeys.includes('trade-risk-v1330rc1'));
  candidate=true;failAsset=true;
  // An incomplete download cannot activate a partially cached release.
  await p.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    const failed=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('failed installation timeout')),15000);reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='redundant'){clearTimeout(timeout);resolve();}});},{once:true});});
    await reg.update();await failed;
  });
  const failed=await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return {waiting:!!r.waiting,html:await(await fetch('./index.html')).text()};});
  assert.ok(!failed.waiting&&failed.html.includes('1.33.0-rc1'),'failed precache keeps old app active');
  assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys),storage,'failed update preserves saved data');
  failAsset=false;
  await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
  await p.evaluate(async({cacheName,count})=>{for(let i=0;i<150;i++){const r=await navigator.serviceWorker.ready;if(r.waiting?.state==='installed'){const c=await caches.open(cacheName);if((await c.keys()).length===count)return;} await new Promise(r=>setTimeout(r,100));}throw Error('waiting worker/precache timeout');},{cacheName:targetCache,count:expectedAssets.length});
  // Waiting version may cache new files, but tabs already controlled by old worker
  // must retain coherent old UI and scripts.
  assert.ok((await p.locator('header small').textContent()).includes('1.33.0-rc1'),'open tab stays on coherent baseline');
  const before=await p.evaluate(async()=>({html:await(await fetch('./index.html')).text(),core:await(await fetch('./pretrade-core.js')).text()}));
  assert.ok(before.html.includes('1.33.0-rc1')&&!before.core.includes('信用建玉が未登録です'),'old controlled tab still loads coherent old assets');
  const waiting=await p.evaluate(async(cacheName)=>{const c=await caches.open(cacheName),out={};for(const req of await c.keys()){const blob=await(await c.match(req)).arrayBuffer();const digest=await crypto.subtle.digest('SHA-256',blob);out[new URL(req.url).pathname.slice(1)]=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');}return out;},targetCache);
  assert.deepEqual(Object.keys(waiting).sort(),expectedAssets.sort(),'candidate cache all expected assets');
  for(const f of expectedAssets)assert.equal(waiting[f],crypto.createHash('sha256').update(newFiles.get(f||'index.html')).digest('hex'),'candidate cache exact source '+f+' despite warm HTTP cache');
  await p.close(); // all old tabs gone; allow normal activation, never skipWaiting.
  p=await context.newPage();await p.goto(url,{waitUntil:'load'});
  await p.evaluate(async(cacheName)=>{for(let i=0;i<150;i++){const r=await navigator.serviceWorker.ready;const keys=await caches.keys();if(!r.waiting&&keys.includes(cacheName)&&!keys.includes('trade-risk-v1330rc1'))return;await new Promise(r=>setTimeout(r,100));}throw Error('candidate activation timeout');},targetCache);
  await p.reload({waitUntil:'load'});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.ok((await p.locator('header small').textContent()).includes(targetVersion),'new tab shows candidate');
  assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys),storage,'settings+portfolio exact retained');
  await context.setOffline(true);await p.reload({waitUntil:'load'});
  assert.ok((await p.locator('header small').textContent()).includes(targetVersion),'candidate offline version');
  await p.locator('[data-tab="pretrade"]').click();
  await p.locator('#pretradeForm [name="account"]').selectOption('fixture');
  await p.locator('[data-direction-pick="cash"]').click();
  await p.locator('#pretradeThemePicker').selectOption('検証');
  await p.locator('#pretradeForm input[name="entry"]').fill('1000');
  await p.locator('#pretradeQtyPicker').selectOption('100');
  await p.locator('[data-stop-percent="3"]').click();
  assert.equal(await p.locator('#pretradeResult h3').textContent(),'情報不足で未判定','new risk guard active offline');
  assert.ok((await p.locator('#pretradeResult').innerText()).includes('価格時点'),'legacy quote provenance is unknown offline');
  assert.ok((await p.locator('#pretradeResult').innerText()).includes('銘柄コード・名称が未確認'),'legacy unidentified security is also visible offline');
  const reasons=await p.evaluate(()=>{const s=TradeRiskPortfolio.snapshot();return PretradeCore.assess(s.accounts,s.positions,{account:'fixture',direction:'cash',entry:1000,stop:970,qty:100,theme:'検証'}).reasons;});
  assert.ok(reasons.some(x=>x.includes('信用建玉が未登録')),'candidate also retains prior missing-credit guard offline');
  const after=await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);assert.equal(after[1],storage[1],'offline calculation retains raw portfolio');
  const initial=JSON.parse(storage[0]),current=JSON.parse(after[0]);
  for(const k of ['assets','risk','budgetmode','unit'])assert.equal(current[k],initial[k],'offline calculations retain basic settings: '+k);
  console.log('PASS coherent 1.33.0 → '+targetVersion+' update, '+expectedAssets.length+' exact cached assets, failed-install preservation, all-tabs close, raw storage retention, offline guard');
 }finally{console.log('SERVER REQUESTS',JSON.stringify(events.filter(e=>['index.html','pretrade-core.js','sw.js'].includes(e.f))));if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

