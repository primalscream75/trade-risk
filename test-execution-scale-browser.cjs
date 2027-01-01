'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),E=require('./execution-ledger-core'),root=process.env.APP_ROOT||__dirname;
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
  await page.locator('[data-tab="portfolio"]').click();await page.locator('#accountForm [name="name"]').fill('架空口座');await page.locator('#accountForm [name="equity"]').fill('1000000');await page.locator('#accountForm button').click();await page.waitForFunction(()=>!!localStorage.getItem('trade-risk-portfolio-v1')&&!GuardedStorage.isBusy());
  if(!await page.locator('[data-tab="settings"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="settings"]').click();await page.locator('#assets').fill('1200000');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').assets==='1200000'&&!!localStorage.getItem('trade-risk-revision:trade-risk-v01')&&!GuardedStorage.isBusy());
  const raw=()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before=await raw();A.ok(before.every(x=>x!==null));
  await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan]>summary').click();await page.locator('[data-plan-history]>summary').click();
  const p=n=>page.locator('[data-plan="'+n+'"]');await p('historyFile').setInputFiles(path.join(root,'fixtures/rc69/fabricated-plan-history.json'));await page.waitForFunction(()=>!!document.querySelector('[data-plan="historyPreview"]').value);await p('historyConfirm').check();await p('historyRestore').click();A.match(await p('historyStatus').textContent(),/1版を未確認/);
  if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();await page.locator('[data-execution-ledger]>summary').click();
  const q=n=>page.locator('[data-el="'+n+'"]');await q('account').selectOption('A');await q('synthetic').check();
  const lines=['order,fill,time,code,product,action,side,qty,price,fee'];
  for(let i=0;i<4998;i++)lines.push('order-'+String(i).padStart(4,'0')+',fill-'+i+',2026-12-01T09:01:00+09:00,0002,margin-long,open,buy,1,1000,0');
  lines.push('target-order,fill-a,2026-12-01T09:01:00+09:00,0001,margin-long,open,buy,100,1000.125,10','target-order,fill-b,2026-12-01T09:02:00+09:00,0001,margin-long,open,buy,200,1001.250,20');
  const csv=lines.join('\n'),t=performance.now();await q('file').setInputFiles({name:'fabricated5000.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await q('mapping').waitFor({state:'visible'});const readMs=performance.now()-t;
  for(const [i,k] of E.F.entries())await page.locator('[data-el-map="'+k+'"]').selectOption(String(i));
  for(const [k,v] of Object.entries({from:'2026-12-01',to:'2026-12-01',count:'5000',qty:'5298',amount:'5298262.5',fee:'30'}))await q(k).fill(v);
  await q('confirm').check();
  const metrics=await page.evaluate(({csv})=>{
   const c={account:'A',sourceKind:'synthetic',confirm:true,from:'2026-12-01',to:'2026-12-01',count:'5000',qty:'5298',amount:'5298262.5',fee:'30',mapping:Object.fromEntries(ExecutionLedger.F.map((k,i)=>[k,i]))};
   const t0=performance.now(),d=ExecutionLedger.inspect(csv),t1=performance.now(),l=ExecutionLedger.preview(d,c),t2=performance.now();
   if(!l.arithmeticMatches)throw Error('bad synthetic fixture');const times=[];for(let i=0;i<3;i++){let a=performance.now();if(ExecutionPlanCompare.orders(l).length!==4999)throw Error('lost order');times.push(performance.now()-a);}
   return {parseMs:t1-t0,coreLedgerMs:t2-t1,ordersMs:times};
  },{csv});
  await page.evaluate(()=>{window.measure={};for(const key of ['preview','compare']){const button=document.querySelector('[data-el="'+key+'"]');button.addEventListener('click',()=>{const begin=performance.now();setTimeout(()=>{document.querySelector('[data-execution-ledger]').getBoundingClientRect();window.measure[key]=performance.now()-begin;},0);},true);}});
  let t2=performance.now();await q('preview').click();await page.waitForFunction(()=>window.measure.preview!==undefined);const previewWall=performance.now()-t2;A.match(await q('status').textContent(),/算術照合一致/);
  const dom=await page.evaluate(()=>({optionCount:document.querySelector('[data-el="order"]').options.length,panelNodes:document.querySelector('[data-execution-ledger]').querySelectorAll('*').length,resultNodes:document.querySelector('[data-el="result"]').querySelectorAll('*').length,height:document.querySelector('[data-execution-ledger]').getBoundingClientRect().height}));
  const improved=!!await q('orderFilter').count();
  let filterWall=null;
  if(improved){
   A.equal(dom.optionCount,101);A.ok(dom.panelNodes<700,JSON.stringify(dom));A.match(await q('orderInfo').textContent(),/4999件.*先頭100件/);if(process.env.EVIDENCE_DIR){fs.mkdirSync(process.env.EVIDENCE_DIR,{recursive:true});await q('orderInfo').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'execution-scale-search-390.png')});}
   await q('orderFilter').fill('nothing-matched');A.equal(await q('order').locator('option').count(),1);
   await q('orderFilter').fill('0001');A.ok(await q('order').locator('option[value="target-order"]').count());
   const f=performance.now();await q('orderFilter').fill('target-order');A.equal(await q('order').locator('option').count(),2);filterWall=performance.now()-f;
   const detail=q('result').locator('details');await detail.locator('summary').click();A.match(await detail.locator('[data-execution-detail-range]').textContent(),/1〜100件 \/ 5000件/);await detail.locator('[data-execution-next]').click();A.match(await detail.locator('[data-execution-detail-range]').textContent(),/101〜200件 \/ 5000件/);await detail.locator('[data-execution-prev]').click();A.match(await detail.locator('[data-execution-detail-range]').textContent(),/1〜100件 \/ 5000件/);await detail.locator('summary').click();
  }
  t2=performance.now();await q('order').selectOption('target-order');const selectWall=performance.now()-t2;await q('plan').selectOption('rc69-fabricated-001#1');await q('planConfirm').check();t2=performance.now();await q('compare').click();await page.waitForFunction(()=>window.measure.compare!==undefined);const compareWall=performance.now()-t2;A.match(await q('comparisonResult').textContent(),/1000\.8750円/);A.match(await q('comparisonResult').textContent(),/2件 \/ 300株/);A.match(await q('comparisonResult').textContent(),/300262\.500円/);A.match(await q('comparisonResult').textContent(),/30\.000円/);A.deepEqual(await raw(),before);A.deepEqual(errors,[]);A.deepEqual(external,[]);
  const timing=await page.evaluate(()=>window.measure);
  if(improved){
   const screenshotDir=process.env.EVIDENCE_DIR||'mobile-artifacts';fs.mkdirSync(screenshotDir,{recursive:true});await q('comparisonResult').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(screenshotDir,'execution-scale-390.png')});
   await q('orderFilter').fill('0002');A.equal(await q('order').inputValue(),'');A.equal(await q('plan').inputValue(),'');A.equal(await q('planConfirm').isChecked(),false);A.equal(await q('comparisonResult').textContent(),'');A.equal(await q('order').locator('option').count(),101);await q('fee').fill('29');A.equal(await q('comparison').isVisible(),false);A.deepEqual(await raw(),before);
  }
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log(JSON.stringify({engine:process.env.ENGINE||'chromium',fixture:'5000 rows 4999 orders',readMs,metrics,previewWall,filterWall,selectWall,compareWall,timing,dom}));
  await context.close();console.log('PASS 5000 synthetic reference',width);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
