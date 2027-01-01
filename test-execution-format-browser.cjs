'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),E=require('./execution-ledger-core'),root=process.env.APP_ROOT||__dirname;
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of (process.env.BENCHMARK_ONLY?[390]:[320,390,400])){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
  await page.locator('[data-tab="portfolio"]').click();await page.locator('#accountForm [name="name"]').fill('架空口座');await page.locator('#accountForm [name="equity"]').fill('1000000');await page.locator('#accountForm button').click();await page.waitForFunction(()=>!!localStorage.getItem('trade-risk-portfolio-v1')&&!GuardedStorage.isBusy());
  if(!await page.locator('[data-tab="settings"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="settings"]').click();await page.locator('#assets').fill('1200000');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').assets==='1200000'&&!!localStorage.getItem('trade-risk-revision:trade-risk-v01')&&!GuardedStorage.isBusy());
  const raw=()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before=await raw();A.ok(before.every(x=>x!==null));
  if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();await page.locator('[data-execution-ledger]>summary').click();
  const q=n=>page.locator('[data-el="'+n+'"]'),maps=()=>page.locator('[data-el-map]'),newVersion=!!await q('reuseFormat').count();
  const header='order,fill,time,code,product,action,side,qty,price,fee';
  const source=header+'\n'+E.SAMPLE.split('\n').slice(1).join('\n'),b=source.replace(',100,1000.125,10',',50,1000.125,5').replace(',200,1001.250,20',',150,1001.250,15');
  const load=async(account,csv)=>{await q('account').selectOption(account);await q('synthetic').check();await q('file').setInputFiles({name:'fabricated-executions.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await q('mapping').waitFor({state:'visible'});};
  const selectAll=async()=>{for(const [i,k] of E.F.entries())await page.locator('[data-el-map="'+k+'"]').selectOption(String(i));return 10;};
  const inputs=async(c)=>{for(const [k,v] of Object.entries(c))await q(k).fill(v);};
  const Avals={from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40'},Bvals={...Avals,qty:'300',amount:'305193.75',fee:'30'};
  await load('A',source);if(newVersion)A.equal(await q('reuseFormat').isDisabled(),true);A.equal(await selectAll(),10);await inputs(Avals);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致/);A.match(await q('result').textContent(),/A \/ 3/);
  await load('B',b);A.equal(await q('account').inputValue(),'B');A.equal(await q('synthetic').isChecked(),true);A.equal(await q('confirm').isChecked(),false);for(const k of Object.keys(Avals))A.equal(await q(k).inputValue(),'');A.equal(await q('result').textContent(),'');
  A.deepEqual(await maps().evaluateAll(xs=>xs.map(x=>x.value)),Array(10).fill(''));
  let controls;
  if(newVersion){A.equal(await q('reuseFormat').isDisabled(),false);if(width===390){const dir=process.env.EVIDENCE_DIR||'mobile-artifacts';fs.mkdirSync(dir,{recursive:true});await q('reuseFormat').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(dir,'execution-format-reuse-390.png')});}await q('reuseFormat').click();controls=1;A.deepEqual(await maps().evaluateAll(xs=>xs.map(x=>x.value)),E.F.map((_,i)=>String(i)));A.equal(await q('confirm').isChecked(),false);for(const k of Object.keys(Avals))A.equal(await q(k).inputValue(),'');}
  else controls=await selectAll();
  await q('preview').click();A.match(await q('status').textContent(),/全件保留/);
  // This intentional failed preview deletes the old profile, never accepts an incomplete B.
  await inputs(Bvals);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致/);A.match(await q('result').textContent(),/B \/ 3/);A.match(await q('result').textContent(),/305193\.750/);A.doesNotMatch(await q('result').textContent(),/405262\.500/);
  if(newVersion){
   // Identical headers do not certify the rows: duplicate execution ID is full hold.
   await load('A',source.replace('fill2','fill1'));A.equal(await q('reuseFormat').isDisabled(),false);await q('reuseFormat').click();await inputs(Avals);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/全件保留/);A.equal(await q('comparison').isVisible(),false);await load('B',b);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Bvals);await q('confirm').check();await q('preview').click();
   // Header spelling/order differs: draft reuse unavailable, manual mapping required.
   await load('C',source.replace('order,fill','order,fillx'));A.equal(await q('reuseFormat').isDisabled(),true);A.equal(await selectAll(),10);await inputs(Avals);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致/);
   await load('A',source);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Avals);await q('confirm').check();await q('preview').click();
   await load('B',b);A.equal(await q('reuseFormat').isDisabled(),false);await q('reuseFormat').click();await page.locator('[data-el-map="fee"]').selectOption('8');await page.locator('[data-el-map="fee"]').selectOption('9');await load('A',source);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Avals);await q('confirm').check();await q('preview').click();
   // Same decoded ASCII header with a newly selected interpreter must not match.
   await q('encoding').selectOption('shift_jis');await load('B',b);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Bvals);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致/);
   await load('A',source);A.equal(await q('reuseFormat').isDisabled(),false);await q('account').selectOption('C');await q('synthetic').check();await q('file').setInputFiles({name:'broken.csv',mimeType:'text/csv',buffer:Buffer.from(source.replace('order,fill','order,order'))});await page.waitForFunction(()=>document.querySelector('[data-el="status"]').textContent.includes('読取保留'));A.equal(await q('mapping').isVisible(),false);
   await load('A',source);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Avals);await q('confirm').check();await q('preview').click();
   await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;});await load('B',b);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Bvals);await q('confirm').check();await q('preview').click();
   // Delay file read A, replace it B before resolving. The old async result and old profile cannot survive.
   await page.evaluate(()=>{window.origBuffer=File.prototype.arrayBuffer;window.pending=[];File.prototype.arrayBuffer=function(){const args=this;return new Promise(resolve=>window.pending.push(()=>window.origBuffer.call(args).then(resolve)));};});
   await q('account').selectOption('A');await q('synthetic').check();await q('file').setInputFiles({name:'pending-a.csv',mimeType:'text/csv',buffer:Buffer.from(source)});await page.waitForFunction(()=>window.pending.length===1);
   await q('file').setInputFiles({name:'pending-b.csv',mimeType:'text/csv',buffer:Buffer.from(b)});await page.waitForFunction(()=>window.pending.length===2);await page.evaluate(()=>window.pending[1]());await q('mapping').waitFor({state:'visible'});A.equal(await q('reuseFormat').isDisabled(),true);
   await page.evaluate(()=>{window.pending[0]();File.prototype.arrayBuffer=window.origBuffer;});await selectAll();await inputs(Bvals);await q('confirm').check();await q('preview').click();A.match(await q('result').textContent(),/305193\.750/);
   // A storage event invalidates the in-memory file/format, without changing any saved keys.
   await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'synthetic-test-only'})));A.equal(await q('mapping').isVisible(),false);await load('B',b);A.equal(await q('reuseFormat').isDisabled(),true);await selectAll();await inputs(Bvals);await q('confirm').check();await q('preview').click();
   await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="import"]').click();await load('B',b);A.equal(await q('reuseFormat').isDisabled(),true);
  }
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);A.deepEqual(await raw(),before);A.deepEqual(errors,[]);A.deepEqual(external,[]);
  console.log('FORMAT CONTROLS same header A to B:',controls,'mapping controls; different header: 10; other required controls unchanged; width:',width);
  await context.close();console.log('PASS execution format reuse browser',width);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
