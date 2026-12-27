'use strict';
// Isolated synthetic stress/visibility audit. Requires existing Playwright;
// no broker calls, user data, production sync or installation. Loopback only.
const A=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const D=require('./dashboard-core');
const root=__dirname,now=Date.parse('2026-12-28T10:30:00+09:00'),stamp=new Date(now-1000).toISOString(),old=new Date(now-86400000-1).toISOString();
const ids=['a','b','c','d'],names=['合成甲','合成乙','合成丙','合成丁'];
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+pathname);
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 const target=file===root?path.join(root,'index.html'):file;
 const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'}[path.extname(target)]||'application/octet-stream';
 fs.readFile(target,(e,data)=>{if(e)res.writeHead(404).end();else res.writeHead(200,{'content-type':type,'cache-control':'no-store'}).end(data);});
});
function fixture(n){
 const accounts=ids.map((id,i)=>({id,name:names[i],equity:100000,limit:5,themeLimit:3}));
 const positions=Array.from({length:n},(_,i)=>{
  const account=ids[i%4],j=Math.floor(i/4),kind=['cash','long','short'][j%3],sign=kind==='short'?-1:1,entry=1000+j*10;
  const p={id:'bulk-'+i,account,name:'合成'+i,code:String(1000+j),kind,entry,current:entry+10*sign,stop:entry-40*sign,qty:10+10*(j%3),theme:j%4===0?'AI':j%4===1?'半導体、AI':'半導体',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation'};
  // First explicit severe price case appears early in D; many later warnings
  // exercise the full expansion list, not a precomputed thumbnail or summary.
  if(i===3){p.name='合成丁・要撤退確認';p.current=p.stop-1;p.quoteObservedAt=old;}
  else if(j>=4&&j%5===0){p.current=p.stop-sign;p.quoteObservedAt=(j%10===0)?old:stamp;}
  else if(j>=4&&j%7===0)p.stop=null;
  return p;
 });
 for(const a of accounts){const credit=positions.filter(p=>p.account===a.id&&p.kind!=='cash'),principal=credit.reduce((s,p)=>s+p.entry*p.qty,0);
  Object.assign(a,{margin:{principal,effective:principal*(a.id==='a'?.1:.4),collateral:10000,threshold:20},marginUpdatedAt:stamp,reconciledAt:stamp,reconciliationEvidence:{source:'manual-comparison',verifiedAt:stamp,count:credit.length,principal}});
 }
 return {accounts,positions};
}
const rounded=x=>Number(x.toFixed(1));
async function measure(page,fn){const start=performance.now();await fn();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));return rounded(performance.now()-start);}
function view(box,height){return !!box&&box.y>=0&&box.y+box.height<=height;}
async function run(browser,url,n){
 const data=fixture(n),expected=D.overview(data,{shock:10,collateralShock:10,threshold:''},now);
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const outside=[],errors=[];await context.route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();outside.push(r.request().url());return r.abort();});
 try{
  await context.addInitScript(s=>{if(!localStorage.getItem('trade-risk-portfolio-v1'))localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(s));},data);
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);
  const startup=await measure(page,async()=>{await page.goto(url,{waitUntil:'load'});await page.locator('main').waitFor({state:'visible'});await page.locator('#openingRiskOverview h3').waitFor({state:'visible'});});
  const info=page.locator('#openingRiskOverview'),primary=info.locator('.compact-risk-issue'),count=expected.issues.length;
  A.equal(await info.locator('h3').textContent(),'4口座 / '+n+'件');A.equal(await info.getAttribute('data-kind'),'danger');A.equal(await primary.count(),2);
  A.match(await primary.nth(0).innerText(),/合成甲：登録保証金比率/);
  const plan=D.compactPriority(expected.issues,expected.result.byAccount),primaryText=await primary.allTextContents();A.deepEqual(primaryText,plan.primary.map(x=>x.account+'：'+x.shortLabel));
  A.notEqual(plan.primary[0].accountId,plan.primary[1].accountId);
  A.equal(plan.urgent.accountCount,4);A.ok(plan.urgent.hidden>0);
  A.match(await info.innerText(),new RegExp('最優先 '+plan.urgent.count+'件・4口座.*残り'+plan.urgent.hidden+'件は詳細'));
  A.match(primaryText[1],/撤退突破相当/);const staleUrgentVisible=primaryText.some(x=>/合成丁.*要撤退確認/.test(x));
  A.match(await info.innerText(),/現在価格・実口座・予算判断は未確認/);
  const firstVisible=[view(await primary.nth(0).boundingBox(),844),view(await primary.nth(1).boundingBox(),844)],orderVisible=view(await page.locator('#pretradeForm [name=account]').boundingBox(),844),initialDom=await page.locator('body *').count();
  const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
  const raw=()=>page.evaluate(async k=>{await GuardedStorage.readConsistent();return k.map(x=>localStorage.getItem(x));},keys),before=await raw();
  const out=process.env.QA_SCREENSHOTS;if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,n+'-opening.png')});}
  const list=info.locator('details[data-warning-list]');
  A.equal(await list.locator('summary').textContent(),'全 '+count+'項目の詳細');
  const expand=await measure(page,()=>list.locator('summary').click());
  A.equal(await list.locator('p').count(),count);
  const actual=await list.locator('p').allTextContents();A.deepEqual(actual,expected.issues.map(x=>x.account+'：'+x.label));
  A.ok(actual.some(x=>/合成丁.*要撤退確認.*撤退価格到達・突破相当.*価格時点未確認/.test(x)),'old-quote D stop breach survives full warning list');
  if(out)await page.screenshot({path:path.join(out,n+'-expanded.png')});
  await list.locator('summary').click();A.deepEqual(await raw(),before,'warning expand/collapse is read-only');
  const detail=await measure(page,()=>page.locator('#openingRiskDetail').click());
  A.equal(await page.locator('#dashboardPriority h3').textContent(),'まず確認：'+count+'項目');
  A.equal(await page.locator('#dashboardAccounts > .result').count(),4);
  const scope=page.locator('#dashboardScope');
  const select=await measure(page,()=>scope.selectOption('d'));A.equal(await page.locator('#dashboardAccounts > .result').count(),1);A.match(await page.locator('#dashboardAccounts > .result h3').textContent(),/合成丁/);
  A.equal(await page.locator('#dashboardPriority h3').textContent(),'まず確認：'+count+'項目','full priority preserved in selected account context');
  const selectedRaw=await raw();A.equal(selectedRaw[0],before[0]);A.equal(selectedRaw[2],before[2]);
  const previousSettings=JSON.parse(before[1]||'{}'),selectedSettings=JSON.parse(selectedRaw[1]);for(const [k,v] of Object.entries(previousSettings))if(k!=='dashboardScope')A.equal(selectedSettings[k],v);
  const holding=page.locator('#holdingReviewPanel > summary');
  if(!await page.locator('#holdingReviewPanel').evaluate(x=>x.open))await holding.click();
  const hc=page.locator('#holdingReviewContents details[data-holding-review]');A.equal(await hc.count(),1);A.match(await hc.locator('summary').first().innerText(),/合成丁/);
  A.ok(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=2);
  if(out){await hc.locator('summary').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,n+'-selected.png')});}
  A.deepEqual(await raw(),selectedRaw,'holding expansion read-only');
  A.deepEqual(errors,[]);A.deepEqual(outside,[]);
  console.log(JSON.stringify({rows:n,warnings:count,viewport:[390,844],initialDom,selectedDom:await page.locator('body *').count(),warningVisible:firstVisible,primaryText,urgent:plan.urgent,staleUrgentVisible,orderControlVisible:orderVisible,startupMs:startup,expandMs:expand,detailMs:detail,selectAccountMs:select}));
 }finally{await context.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({headless:true,...(process.env.CHROME_BINARY?{executablePath:process.env.CHROME_BINARY}:{})});for(const n of [200,500])await run(browser,'http://127.0.0.1:'+server.address().port+'/',n);console.log('PASS isolated bulk mobile UI 200/500');}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
