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
  await q('generate').click();A.equal(await q('copy').isEnabled(),true);A.match(await q('preview').inputValue(),/synthetic-demo-not-real/);A.match(await q('preview').inputValue(),/朝・寄り前マーケット戦略/);A.match(await q('preview').inputValue(),/7:30.*8:30/);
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
  // Use only synthetic values in the registered-data path. No genuine user data.
  const fixture={accounts:[{id:'mock-a',name:'秘密合成口座A',equity:1000000,limit:2,themeLimit:1},{id:'mock-b',name:'秘密合成口座B',equity:2000000,limit:2,themeLimit:1}],positions:[{id:'mock-p1',account:'mock-a',name:'合成登録A [1000]',code:'1000',kind:'cash',entry:900,current:980,qty:100,stop:950,theme:'合成',lotKey:'mock-private-lot'},{id:'mock-p2',account:'mock-b',name:'合成登録B [2000]',code:'2000',kind:'cash',entry:2000,current:2010,qty:200,stop:1950,theme:'合成'}]};
  A.equal(await page.evaluate(async d=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(d)})).valid,fixture),true);
  await page.reload();await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);
  const registeredBefore=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  await page.locator('#extraTools > summary').click();await page.locator('[data-tab="chatgptExport"]').click();
  await page.evaluate(()=>{window.mockCopies=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async x=>{window.mockCopies.push(x);}}});});
  await q('source').selectOption('registered');A.match(await q('scope').locator('option[value="0"]').innerText(),/秘密合成口座A（出力は匿名）/);A.match(await q('scope').locator('option[value="1"]').innerText(),/秘密合成口座B/);await q('purpose').selectOption('intraday');await q('scope').selectOption('0');await q('format').selectOption('json');await q('generate').click();
  const reg0=await q('preview').inputValue();A.match(reg0,/合成登録A/);A.doesNotMatch(reg0,/合成登録B|秘密合成口座|mock-private-lot/);
  A.deepEqual(await page.evaluate(()=>window.mockCopies),[],'generation does not write clipboard');
  await q('copy').click();A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0],'explicit copy only');
  await q('scope').selectOption('1');A.equal(await q('preview').inputValue(),'');A.equal(await q('copy').isDisabled(),true);
  await q('generate').click();const reg1=await q('preview').inputValue();A.match(reg1,/合成登録B/);A.doesNotMatch(reg1,/合成登録A/);A.equal(JSON.parse(reg1).data.accountPositionCoverage[0].account,'口座2');A.equal(JSON.parse(reg1).data.accountPositionCoverage.length,1);
  A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0],'account switch and generation never auto-copy');
  await q('format').selectOption('csv');A.equal(await q('copy').isDisabled(),true);A.equal(await q('preview').inputValue(),'');await q('generate').click();const csv=await q('preview').inputValue();A.match(csv,/"json_pointer","value_type","value"/);A.match(csv,/合成登録B/);A.doesNotMatch(csv,/合成登録A|秘密合成口座|mock-private-lot/);A.match(csv,/accountPositionCoverage/);A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0]);await q('copy').click();const csvWire=(await page.evaluate(()=>window.mockCopies))[1];A.equal(csvWire.replace(/\r\n/g,'\n'),csv.replace(/\r\n/g,'\n'));A.ok(csvWire.includes('\r\n'));A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0,csvWire]);
  await page.screenshot({path:'mobile-artifacts/chatgpt-export-csv-'+engine+'-'+width+'.png',fullPage:true});
  const fq=n=>page.locator('[data-feedback="'+n+'"]');await page.locator('#chatgptExport details:has([data-feedback="generate"]) summary').click();await fq('generate').click();const fb=JSON.parse(await fq('preview').inputValue());A.equal(fb.sourceKind,'synthetic-demo-not-real');A.equal(fb.applied,false);A.equal(fb.persisted,false);A.doesNotMatch(JSON.stringify(fb),/秘密合成口座|合成登録A|合成登録B/);A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0,csvWire]);await page.screenshot({path:'mobile-artifacts/chatgpt-feedback-'+engine+'-'+width+'.png',fullPage:true});await fq('clear').click();A.equal(await fq('preview').inputValue(),'');
  await q('generate').click();A.match(await q('status').innerText(),/生成：/);await page.evaluate(()=>{window.originalDateNow=Date.now;Date.now=()=>window.originalDateNow()+300001;});try{await q('copy').click();A.match(await q('status').innerText(),/期限/);A.equal(await q('copy').isDisabled(),true);A.equal(await q('preview').inputValue(),'');A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0,csvWire]);}finally{await page.evaluate(()=>{Date.now=window.originalDateNow;delete window.originalDateNow;});}
  await q('scope').selectOption('1');await q('generate').click();await page.evaluate(()=>document.dispatchEvent(new Event('trade-risk-portfolio-change')));A.equal(await q('preview').inputValue(),'');A.equal(await q('copy').isDisabled(),true);
  await q('scope').selectOption('0');await q('generate').click();A.equal(await q('copy').isEnabled(),true);
  await page.locator('[data-tab="pretrade"]').click();A.equal(await q('copy').isDisabled(),true);A.equal(await q('preview').inputValue(),'');
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),registeredBefore,'registered export leaves all four storage keys unchanged');
  A.deepEqual(await page.evaluate(()=>window.mockCopies),[reg0,csvWire]);A.equal(await q('scope').locator('option').count(),1,'local account labels cleared on tab departure');A.deepEqual(external,[]);A.deepEqual(errs,[]);
  await context.close();
 }
 console.log('PASS ChatGPT export UI '+engine+' 320/390 preview/copy fallback, purpose-scoped typed CSV, 5-minute preview expiry, local account names never copied, scope selection/invalidation, storage isolation, no external requests');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
