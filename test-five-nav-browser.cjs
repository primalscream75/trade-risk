'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const legacy=process.env.LEGACY_COMPARE==='1';
const server=http.createServer((req,res)=>{let route=new URL(req.url,'http://localhost').pathname,before=route.startsWith('/r59/');if(before)route=route.slice(4);if(before&&route==='/app.js')route='/app-r59.js';if(before&&route==='/guarded-storage.js')route='/guarded-storage-r59.js';if(before&&route==='/dashboard.js')route='/dashboard-r59.js';if(before&&(route==='/'||route==='/index.html'))route='/index-r59.html';if(before&&route==='/sw.js')return res.writeHead(404).end();const p=path.resolve(root,'.'+route);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
const now='2027-01-04T01:00:00.000Z',stale='2027-01-01T01:00:00.000Z';
const fixture={accounts:['A','B','C','D'].map(id=>({id,name:'合成口座'+id,equity:1000000,limit:2,themeLimit:1})),positions:[
 {id:'a1',account:'A',code:'0001',name:'架空1',kind:'cash',entry:1000,current:900,qty:100,stop:950,theme:'検証',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'},
 {id:'b1',account:'B',code:'0002',name:'架空2',kind:'cash',entry:1000,current:1100,qty:200,stop:1050,theme:'検証',updatedAt:stale,quoteObservedAt:stale,quoteSource:'manual-confirmation'},
 {id:'c1',account:'C',code:'0003',name:'架空3',kind:'cash',entry:1000,current:1100,qty:100,theme:'検証',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'}]};
const ids=['dashboard','pretrade','portfolio','tradeReview','chatgptExport','home','position','add','gap','stress','replay','import','settings'];
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 let beforeText=null;
 async function setup(width,isBefore){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))external.push(r.url());});
  await page.clock.setFixedTime(new Date(now));await page.goto(url+(isBefore?'r59/':''));
  await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
  await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  const raw=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(raw.every(x=>x!==null));
  return {ctx,page,errors,external,raw};
 }
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 if(legacy){
  const {ctx,page}=await setup(390,true);
  A.equal(await page.locator('#pretrade').isVisible(),true);
  await evidence(page,'rc59-start-390.png');
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="dashboard"]').click();
  beforeText=await page.locator('#dashboardPriority').evaluate(x=>Array.from(x.children).map(c=>c.textContent).sort());
  await page.locator('#extraTools > summary').click();await evidence(page,'rc59-dashboard-390.png');await ctx.close();
 }
 for(const width of [320,390,400]){
  const {ctx,page,errors,external,raw}=await setup(width,false);
  const state=async id=>{
   A.deepEqual(await page.locator('main section:visible').evaluateAll(xs=>xs.map(x=>x.id)),[id]);
   A.equal(await page.locator('[data-tab].active').count(),1);A.equal(await page.locator('[data-tab][aria-current="page"]').count(),1);
   A.equal(await page.locator('[data-tab][aria-current="page"]').getAttribute('data-tab'),id);
   A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  };
  A.deepEqual(await page.locator('nav [data-tab]').evaluateAll(xs=>xs.map(x=>x.dataset.tab)),ids.slice(0,5));A.equal(await page.locator('[data-tab]').count(),13);await state('dashboard');
  const priority=await page.locator('#dashboardPriority').textContent();A.match(priority,/4口座 \/ 3件/);A.match(priority,/未確認/);A.match(priority,/撤退/);
  A.match(await page.locator('#dashboardTotals').textContent(),/未判定/);
  const first=await page.locator('#dashboardPriority p').first().boundingBox();A.ok(first&&first.y>=0&&first.y+first.height<=844,'important warning visible in first viewport');A.equal(await page.locator('#dashboardPriority').evaluate(x=>x.children[1]?.tagName),'P','highest-priority existing warning before figures');
  if(width===390){if(beforeText!==null)A.deepEqual(await page.locator('#dashboardPriority').evaluate(x=>Array.from(x.children).map(c=>c.textContent).sort()),beforeText,'same fixture/time preserves every dashboard priority and figure; order only changes');await evidence(page,'rc60-start-390.png');}
  for(const id of ids.slice(0,5)){
   const t=page.locator('[data-tab="'+id+'"]'),box=await t.boundingBox();A.ok(box&&box.height>=44);await t.click();await state(id);
  }
  const pre=page.locator('[data-tab="pretrade"]');await pre.focus();await page.keyboard.press('Enter');await state('pretrade');
  // A prepared plan approval must clear on another screen, not carry into a later order.
  await page.locator('[data-trade-plan]>summary').click();const q=n=>page.locator('[data-plan="'+n+'"]');
  await q('demo').click();await q('makePreview').click();await q('confirm').check();
  A.equal(await q('register').isDisabled(),false);
  // Switching screens invalidates the pending approval, not the registered plan.
  await page.locator('[data-tab="dashboard"]').click();await state('dashboard');
  await pre.click();await state('pretrade');
  A.equal(await q('count').innerText(),'0版をこのセッションに保持（再読込で消去）。');A.equal(await q('register').isDisabled(),true);A.equal(await q('confirm').isChecked(),false);
  A.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'');
  if(width===390)await evidence(page,'rc60-order-390.png');
  await page.locator('#extraTools > summary').click();
  for(const id of ids.slice(5)){await page.locator('[data-tab="'+id+'"]').click();await state(id);}
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),raw);
  A.deepEqual(errors,[]);A.deepEqual(external,[]);await ctx.close();
 }
 // A device lacking locking/fence support must not start at account risk.
 const ro=await browser.newContext();await ro.addInitScript(()=>{Object.defineProperty(navigator,'locks',{value:undefined});});
 const p=await ro.newPage();await p.goto(url);A.equal(await p.locator('#pretradeForm').isVisible(),true);A.equal(await p.locator('[data-tab="dashboard"]').isVisible(),false);A.match(await p.locator('#storageConflictText').textContent(),/停止/);await ro.close();
 console.log('PASS 5 primary/13 unique sections; 320/390/400 viewport, priority, keyboard, no write/no network, read-only fallback; legacy comparison '+legacy);
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
