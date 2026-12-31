'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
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
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="chatgptExport"]').click();
  const q=n=>page.locator('[data-export="'+n+'"]');
  A.equal(await q('source').inputValue(),'demo');A.equal(await q('copy').isDisabled(),true);
  await q('generate').click();A.equal(await q('copy').isEnabled(),true);A.match(await q('preview').inputValue(),/synthetic-demo-not-real/);
  A.match(await q('preview').inputValue(),/brokerLiveVerification": "unverified/);
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  fs.mkdirSync('mobile-artifacts',{recursive:true});
  await page.screenshot({path:'mobile-artifacts/chatgpt-export-'+engine+'-'+width+'.png',fullPage:true});
  // Force clipboard failure: fallback is local selection, not a remote request.
  await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied');}}});});
  await q('copy').click();A.match(await q('status').innerText(),/コピーできません/);
  await q('purpose').selectOption('security');A.equal(await q('preview').inputValue(),'');A.equal(await q('copy').isDisabled(),true);
  await q('position').selectOption('0');await q('format').selectOption('json');await q('generate').click();
  const single=JSON.parse(await q('preview').inputValue());A.equal(single.data.position.account,'口座1');A.ok(!JSON.stringify(single).includes('合成銘柄B'));
  await q('purpose').selectOption('week');await q('generate').click();A.equal(JSON.parse(await q('preview').inputValue()).data.realizedPerformance,null);
  await q('source').selectOption('registered');A.equal(await q('preview').inputValue(),'');A.equal(await q('copy').isDisabled(),true);
  await q('generate').click();A.match(await q('status').innerText(),/口座を選択/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before,'existing account/setting values and revisions unchanged');
  A.deepEqual(external,[],'no third-party requests');A.deepEqual(errs,[]);
  await page.locator('[data-tab="pretrade"]').click();A.equal(await page.locator('#pretrade').isVisible(),true);
  await context.close();
 }
 console.log('PASS ChatGPT export UI '+engine+' 320/390 preview/copy fallback, purpose separation, scope selection, storage isolation, no external requests');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
