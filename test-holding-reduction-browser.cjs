'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,key='trade-risk-portfolio-v1';
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 browser=await(process.env.ENGINE==='webkit'?webkit:chromium).launch({headless:true});
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
  const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  const now=new Date(Date.now()-5*60000).toISOString(),a={id:'a',name:'合成A',equity:1000000,limit:5,themeLimit:3},b={...a,id:'b',name:'合成B'};
  const p1={id:'p1',account:'a',code:'1000',name:'合成明細1',kind:'cash',entry:900,current:1000,stop:900,qty:500,theme:'AI、半導体',quoteObservedAt:now,quoteSource:'manual-confirmation',updatedAt:now},p2={...p1,id:'p2',name:'合成明細2',code:'2000',qty:200,stop:950,theme:'AI'},other={...p1,id:'other',account:'b',name:'別口座明細'};
  const data={accounts:[a,b],positions:[p1,p2,other]};
  const seed=async data=>{A.equal(await page.evaluate(async({key,data})=>(await GuardedStorage.write({[key]:JSON.stringify(data)})).valid,{key,data}),true);await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);};
  const raw=()=>page.evaluate(k=>[k,'trade-risk-v01','trade-risk-revision:'+k,'trade-risk-revision:trade-risk-v01'].map(x=>localStorage.getItem(x)),key);
  const open=async()=>{await page.locator('#extraTools > summary').click();await page.locator('[data-tab=stress]').click();await page.locator('#stressAccount').selectOption('a');await page.locator('#holdingReductionPanel > summary').click();};
  await seed(data);await open();
  A.equal(await page.locator('#holdingReductionRows [data-reduction-id]').count(),2);
  const before=await raw();await page.locator('[data-reduction-id=p1]').fill('300');await page.locator('#holdingReductionForm [name=allHoldings]').check();await page.locator('#holdingReductionForm button[type=submit]').click();
  const out=page.locator('#holdingReductionResult');A.match(await out.innerText(),/700,000円/);A.match(await out.innerText(),/400,000円/);A.match(await out.innerText(),/60,000円/);A.match(await out.innerText(),/30,000円/);A.match(await out.innerText(),/仮定超過/);A.match(await out.innerText(),/登録値で仮定予算内/);A.match(await out.innerText(),/日週確定損失/);
  A.deepEqual(await raw(),before,'scenario is read-only for both storage keys/revisions');
  const dims=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));
  A.ok(dims.scroll<=dims.width+2,'no horizontal viewport overflow '+JSON.stringify(dims));
  await page.locator('#stressAccount').selectOption('b');A.equal(await page.locator('#holdingReductionRows [data-reduction-id]').count(),1);A.equal(await page.locator('#holdingReductionForm [name=allHoldings]').isChecked(),false);
  A.equal(await page.locator('[data-reduction-id=other]').inputValue(),'');A.doesNotMatch(await out.innerText(),/700,000円/);
  await page.locator('#stressAccount').selectOption('a');A.equal(await page.locator('[data-reduction-id=p1]').inputValue(),'','switching back never carries old scenario quantities');
  await seed({...data,positions:[{...p1,stop:null},p2,other]});await open();const badBefore=await raw();
  await page.locator('[data-reduction-id=p1]').fill('500');await page.locator('#holdingReductionForm [name=allHoldings]').check();await page.locator('#holdingReductionForm button[type=submit]').click();
  A.match(await out.innerText(),/縮小前の未確認事項/);A.match(await out.innerText(),/撤退価格未設定/);A.doesNotMatch(await out.innerText(),/登録値で仮定予算内/);A.match(await out.innerText(),/10,000円/);
  A.deepEqual(await raw(),badBefore,'unknown-removal comparison is read-only');A.deepEqual(errs,[]);
  await context.close();console.log('PASS holding reduction UI '+width+'px: selected account, read-only before/after, unknown retained, no overflow');
 }
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
