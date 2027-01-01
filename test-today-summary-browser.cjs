'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),{fixture,now}=require('./test-today-summary');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const legacy=process.env.LEGACY_COMPARE==='1';
const server=http.createServer((req,res)=>{let route=new URL(req.url,'http://localhost').pathname,before=route.startsWith('/r60/');if(before)route=route.slice(4);if(before&&route==='/dashboard.js')route='/dashboard-r60.js';if(before&&(route==='/'||route==='/index.html'))route='/index-r60.html';if(before&&route==='/sw.js')return res.writeHead(404).end();const p=path.resolve(root,'.'+route);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 async function setup(width,isBefore,empty=false){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))external.push(r.url());});
  await page.clock.setFixedTime(new Date(now));await page.goto(url+(isBefore?'r60/':''));await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  if(!empty){
   A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
   await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  }
  const raw=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);if(!empty)A.ok(raw.every(x=>x!==null));
  return {ctx,page,errors,external,raw};
 }
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 const comparison=page=>page.evaluate(()=>({totals:document.querySelector('#dashboardTotals').textContent,alerts:document.querySelector('#dashboardAlerts').textContent,priority:Array.from(document.querySelector('#dashboardPriority').children).filter(c=>c.matches('h3,p,.metric')).map(c=>c.textContent)}));
 let old=null;
 if(legacy){
  const {ctx,page}=await setup(390,true);old=await comparison(page);await evidence(page,'rc60-start-390.png');await ctx.close();
 }
 for(const width of [320,390,400]){
  const {ctx,page,errors,external,raw}=await setup(width,false),q=page.locator('[data-today-summary]');
  A.equal(await q.isVisible(),true);A.match(await q.locator('.today-net').innerText(),/純実現損益[\s\S]*未連携・未確定/);
  A.doesNotMatch(await q.locator('.today-net').innerText(),/7,000|0円/);
  A.match(await q.innerText(),/本日 1\/4・今週 1\/4/);A.match(await q.innerText(),/既知分超過 本日1・今週1/);
  A.match(await q.locator('.today-times').innerText(),/2\/3件の記録/);A.match(await q.locator('.today-times').innerText(),/2\/4口座の記録/);A.match(await q.locator('.today-times').innerText(),/1\/4口座の記録/);
  A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  const b=await q.locator('.today-net').boundingBox();A.ok(b&&b.y+b.height<=844);
  if(width===390){if(old)A.deepEqual(await comparison(page),old,'legacy warning text and all totals preserved');await evidence(page,'rc61-start-390.png');}
  await q.locator('[data-today-budget]>summary').click();
  const rows=q.locator('.today-budget-table tbody tr');A.equal(await rows.count(),4);
  A.match(await rows.nth(0).innerText(),/3,000円（確認時点）[\s\S]*40,000円（確認時点）/);
  A.match(await rows.nth(1).innerText(),/既知分超過／残り未判定/);A.match(await rows.nth(2).innerText(),/未設定/);A.match(await rows.nth(3).innerText(),/未判定/);
  if(width===390){await rows.nth(0).scrollIntoViewIfNeeded();await evidence(page,'rc61-budget-390.png');}
  for(const [dest,detail] of [['tradeReview','[data-local-settlement]'],['pretrade',null],['portfolio','#bulkPricePanel']]){
   const action=q.locator('[data-today-action="'+dest+'"]');A.ok((await action.boundingBox()).height>=44);await action.click();
   A.equal(await page.locator('#'+dest).isVisible(),true);if(detail)A.equal(await page.locator(detail).evaluate(x=>x.open),true);
   A.equal(await page.locator('[data-tab][aria-current="page"]').getAttribute('data-tab'),dest);await page.locator('[data-tab="dashboard"]').click();
  }
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),raw);A.deepEqual(errors,[]);A.deepEqual(external,[]);await ctx.close();
 }
 const {ctx,page}=await setup(390,false,true);const q=page.locator('[data-today-summary]');A.match(await q.innerText(),/純実現損益[\s\S]*未連携・未確定/);await q.locator('[data-today-budget]>summary').click();A.match(await q.innerText(),/登録口座なし。損失なしとは判定できません/);await ctx.close();
 console.log('PASS Today actual screen 320/390/400; fixed fixture, no P/L inference, day/week coverage, no writes, routes, zero data; legacy compare '+legacy);
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
