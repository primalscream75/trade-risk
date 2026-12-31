'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),S=require('./settlement-review-core');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 const engine=process.env.ENGINE==='webkit'?'webkit':'chromium';browser=await (engine==='webkit'?webkit:chromium).launch(opts);
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errs=[],external=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="tradeReview"]').click();
  A.equal(await page.locator('#tradeReview').isVisible(),true);
  await page.locator('#settlementDemo').click();
  A.match(await page.locator('#settlementStatus').innerText(),/8 明細／計算可能 8／除外 0/);
  A.match(await page.locator('#settlementResult').innerText(),/19,200 円/);
  A.match(await page.locator('#settlementResult').innerText(),/50\.0%/);
  A.match(await page.locator('#settlementResult').innerText(),/2,400 円/);
  await page.locator('[data-settlement-account]').selectOption('A');
  A.match(await page.locator('#settlementResult').innerText(),/9,400 円/);
  await page.locator('[data-settlement-group]').selectOption('side');
  A.match(await page.locator('#settlementGroups').innerText(),/信用買い/);
  await page.locator('[data-settlement-account]').selectOption('all');
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'mobile layout no horizontal overflow');
  fs.mkdirSync('mobile-artifacts',{recursive:true});
  await page.screenshot({path:'mobile-artifacts/settlement-review-'+engine+'-'+width+'.png',fullPage:true});
  await page.locator('#tradeReview details').first().locator('summary').click();
  await page.locator('#settlementCsv').fill(S.SAMPLE+'\n'+S.SAMPLE.split('\n')[1]);
  A.equal(await page.locator('#settlementFilters').isVisible(),false,'stale report removed on edit');
  await page.locator('#settlementAnalyze').click();
  A.match(await page.locator('#settlementStatus').innerText(),/9 明細／計算可能 7／除外 2/);
  A.match(await page.locator('#settlementResult').innerText(),/勝率・平均・PFは全範囲で未判定/);
  A.match(await page.locator('#settlementErrorList').innerText(),/決済ID重複/);
  await page.locator('#settlementCsv').fill('SBI原本\n不明内容');
  await page.locator('#settlementAnalyze').click();
  A.equal(await page.locator('#settlementFilters').isVisible(),false,'malformed header keeps results hidden');
  A.match(await page.locator('#settlementStatus').innerText(),/解析保留/);
  await page.locator('#settlementClear').click();
  A.equal(await page.locator('#settlementCsv').inputValue(),'');
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before,'existing account/setting values and revisions unchanged');
  A.deepEqual(external,[],'no third-party requests');A.deepEqual(errs,[]);
  await page.locator('[data-tab="pretrade"]').click();A.equal(await page.locator('#pretrade').isVisible(),true);
  await context.close();
 }
 console.log('PASS settlement review UI '+engine+' 320/390 sample, account filter, invalidation, duplicate hold, storage isolation, no external requests');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
