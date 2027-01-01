'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),E=require('./execution-ledger-core'),root=__dirname;
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390,400]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
  await page.locator('[data-tab="portfolio"]').click();await page.locator('#accountForm [name="name"]').fill('架空口座');await page.locator('#accountForm [name="equity"]').fill('1000000');await page.locator('#accountForm button').click();await page.waitForFunction(()=>!!localStorage.getItem('trade-risk-portfolio-v1')&&!GuardedStorage.isBusy());
  if(!await page.locator('[data-tab="settings"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="settings"]').click();await page.locator('#assets').fill('1200000');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').assets==='1200000'&&!!localStorage.getItem('trade-risk-revision:trade-risk-v01')&&!GuardedStorage.isBusy());
  const raw=()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before=await raw();A.ok(before.every(x=>x!==null));
  if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();await page.locator('[data-execution-ledger]>summary').click();
  const q=n=>page.locator('[data-el="'+n+'"]');A.equal(await q('file').isDisabled(),true);await q('account').selectOption('A');A.equal(await q('file').isDisabled(),true);await q('demo').click();A.equal(await q('confirm').isChecked(),false);
  await q('preview').click();A.match(await q('status').textContent(),/全件保留/);await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致.*未確認/);A.match(await q('result').textContent(),/405262\.500/);A.match(await q('result').textContent(),/400 株/);A.match(await q('result').textContent(),/2 \/ 3/);
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(width===390){const dir=process.env.EVIDENCE_DIR||'mobile-artifacts';fs.mkdirSync(dir,{recursive:true});await q('result').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(dir,'execution-ledger-390.png')});}
  await q('fee').fill('41');A.equal(await q('confirm').isChecked(),false);A.equal(await q('result').textContent(),'');await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/全件保留/);A.doesNotMatch(await q('result').textContent(),/405262\.500/);
  await q('account').selectOption('B');A.equal(await q('result').textContent(),'');A.equal(await q('synthetic').isChecked(),false);await q('demo').click();await q('confirm').check();await q('preview').click();A.match(await q('result').textContent(),/B \/ 3/);
  // Read a user-selected fabricated ASCII CSV using Shift_JIS and explicit column selections.
  await q('encoding').selectOption('shift_jis');await q('synthetic').check();const csv='order,fill,time,code,product,action,side,qty,price,fee\n'+E.SAMPLE.split('\n').slice(1).join('\n');
  await q('file').setInputFiles({name:'fabricated-executions.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});await q('mapping').waitFor({state:'visible'});
  for(const [i,k] of E.F.entries())await page.locator('[data-el-map="'+k+'"]').selectOption(String(i));
  for(const [k,v] of Object.entries({from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40'}))await q(k).fill(v);
  await q('confirm').check();await q('preview').click();A.match(await q('status').textContent(),/算術照合一致/);
  await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="import"]').click();A.equal(await q('account').inputValue(),'');A.equal(await q('result').textContent(),'');A.equal(await q('confirm').isChecked(),false);A.deepEqual(await raw(),before);A.deepEqual(errors,[]);A.deepEqual(external,[]);
  await context.close();console.log('PASS execution ledger browser',width);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
