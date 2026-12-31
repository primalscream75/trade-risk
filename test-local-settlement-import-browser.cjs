'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),S=require('./local-settlement-import-core');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 const engine=process.env.ENGINE==='webkit'?'webkit':'chromium';browser=await (engine==='webkit'?webkit:chromium).launch(opts);
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errs=[],external=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);await page.clock.setFixedTime(new Date('2026-12-31T05:00:00Z'));
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="tradeReview"]').click();
  A.equal(await page.locator('#tradeReview').isVisible(),true);
  const l=k=>page.locator('[data-lsi="'+k+'"]');
  await page.locator('[data-local-settlement] > summary').click();
  A.equal(await l('demo').isDisabled(),true);A.equal(await l('file').isDisabled(),true);await l('account').selectOption('A');await l('demo').click();A.match(await l('confirmLabel').innerText(),/口座 A/);await l('confirm').check();await l('preview').click();
  A.match(await l('status').innerText(),/算術照合一致.*未保存・未適用/);
  A.match(await l('result').innerText(),/9,400 円/);
  A.equal(await l('reviewWrap').isVisible(),true);
  await l('reviewPurpose').selectOption('week');await l('reviewBuild').click();
  A.match(await l('reviewResult').innerText(),/9,400 円/);
  A.match(await l('reviewResult').innerText(),/50.0%/);
  A.match(await l('reviewResult').innerText(),/7,900 円/);
  const wire=await l('reviewText').inputValue(),report=JSON.parse(wire.slice(wire.indexOf('{')));
  A.equal(report.purpose,'week');A.equal(report.summary.netYen,'9400');A.equal(report.sourceComplete,false);A.equal(report.brokerVerified,false);
  await page.evaluate(()=>{window.__reviewCopied=null;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__reviewCopied=text;}}});});
  await l('reviewCopy').click();A.equal(await page.evaluate(()=>window.__reviewCopied),wire);
  await l('reviewPurpose').selectOption('month');A.equal(await l('reviewCopy').isDisabled(),true);A.equal(await l('reviewText').inputValue(),'');
  await l('reviewBuild').click();A.match(await l('reviewText').inputValue(),/月間レビュー/);
  await page.clock.setFixedTime(new Date('2026-12-31T05:06:00Z'));
  await l('reviewCopy').click();A.match(await l('reviewStatus').innerText(),/期限切れ/);A.equal(await l('reviewCopy').isDisabled(),true);
  await page.clock.setFixedTime(new Date('2026-12-31T05:00:00Z'));
  await l('reviewBuild').click();A.equal(await l('reviewCopy').isDisabled(),false);

  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'mobile layout no overflow');
  fs.mkdirSync('mobile-artifacts',{recursive:true});await page.screenshot({path:'mobile-artifacts/local-settlement-import-'+engine+'-'+width+'.png',fullPage:true});
  await l('to').fill('2099-01-01');await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/未来日/);await l('to').fill('2026-12-02');await l('total').fill('9000');A.equal(await l('result').innerText(),'');
  await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/照合保留/);A.match(await l('result').innerText(),/400 円/);A.equal(await l('reviewWrap').isVisible(),false);A.equal(await l('reviewText').inputValue(),'');
  await l('account').selectOption('D');A.equal(await l('mapping').isVisible(),false);A.equal(await l('result').innerText(),'');
  await l('file').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from(S.SAMPLE)});
  await l('mapping').waitFor({state:'visible'});A.match(await l('status').innerText(),/2 明細/);
  A.equal(await page.locator('[data-lsi-map="id"]').inputValue(),'');A.equal(await l('confirm').isChecked(),false);
  await l('encoding').selectOption('shift_jis');A.equal(await l('mapping').isVisible(),false);
  await l('file').setInputFiles({name:'synthetic-invalid.csv',mimeType:'text/csv',buffer:Buffer.from([239,187,191,65])});
  await page.waitForFunction(()=>document.querySelector('[data-lsi="status"]').textContent.includes('BOM'));
  A.equal(await l('mapping').isVisible(),false);await l('clear').click();await l('account').selectOption('B');await l('demo').click();A.match(await l('confirmLabel').innerText(),/口座 B/);await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-tab="tradeReview"]').click();A.equal(await l('account').inputValue(),'');A.equal(await l('mapping').isVisible(),false);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before,'existing account/setting values and revisions unchanged');
  A.deepEqual(external,[],'no third-party requests');A.deepEqual(errs,[]);
  await page.locator('[data-tab="pretrade"]').click();A.equal(await page.locator('#pretrade').isVisible(),true);
  await context.close();
 }
 console.log('PASS local settlement import UI '+engine+' 320/390 sample, account filter, invalidation, duplicate hold, storage isolation, no external requests');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
