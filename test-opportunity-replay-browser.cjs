'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,keys=['trade-risk-v01','trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 const engine=process.env.ENGINE==='webkit'?'webkit':'chromium';browser=await (engine==='webkit'?webkit:chromium).launch(opts);
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),p=await ctx.newPage(),errs=[],external=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await p.goto(url);await p.locator('main').waitFor({state:'visible'});await p.waitForFunction(()=>!document.querySelector('main').inert);
  const before=await p.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  await p.locator('#extraTools > summary').click();await p.locator('[data-tab="replay"]').click();await p.locator('#replayRun').click();
  A.match(await p.locator('#replayScope').innerText(),/検証期間.*10 候補/);
  A.equal(await p.locator('#replayCards h3').count(),6);
  A.match(await p.locator('#replayCards').innerText(),/-84,465 円/);
  A.match(await p.locator('#replayCards').innerText(),/-98,465 円/);
  A.match(await p.locator('#replayCards').innerText(),/13,378 円/);
  A.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  fs.mkdirSync('mobile-artifacts',{recursive:true});await p.screenshot({path:'mobile-artifacts/opportunity-replay-'+engine+'-'+width+'.png',fullPage:true});
  await p.locator('#replay details > summary').click();
  A.match(await p.locator('#replayTrades').innerText(),/te2.*損切観測後の約定/);
  A.match(await p.locator('#replayTrades').innerText(),/1,002|1002/);
  A.match(await p.locator('#replayTrades').innerText(),/決済観測 880 円/);
  await p.locator('[data-replay-rule]').selectOption('market');
  A.match(await p.locator('#replayTrades').innerText(),/te5.*地合い条件/);
  A.match(await p.locator('#replayTrades').innerText(),/事後仮定/);
  await p.locator('[data-replay-phase="train"]').click();
  A.match(await p.locator('#replayScope').innerText(),/訓練期間.*8 候補/);
  A.match(await p.locator('#replayCards').innerText(),/111,016 円/);
  A.deepEqual(await p.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  A.deepEqual(external,[]);A.deepEqual(errs,[]);
  await p.locator('[data-tab="pretrade"]').click();A.equal(await p.locator('#pretrade').isVisible(),true);await ctx.close();
 }
 console.log('PASS synthetic replay UI '+engine+' 320/390 fixed six-rule comparison, gap, skip, phase split, no storage mutation and external request');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
