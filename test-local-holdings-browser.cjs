'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),H=require('./local-holdings-core');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const engine=process.env.ENGINE==='webkit'?'webkit':'chromium';browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errs=[],external=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
  const tab=page.locator('[data-tab="import"]');if(!await tab.isVisible())await page.locator('#extraTools > summary').click();await tab.click();
  await page.locator('[data-local-holdings] > summary').click();const l=k=>page.locator('[data-holdings="'+k+'"]');
  await l('sample').click();await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/候補件数が一致/);A.match(await l('output').innerText(),/125050\.000/);A.match(await l('output').innerText(),/6000\.000/);
  await page.locator('[data-local-holdings] details > summary').click();
  A.match(await l('status').innerText(),/金額照合なし/);
  await l('cashReference').fill('125,049.999');A.equal(await l('confirm').isChecked(),false);
  await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/金額不一致/);A.match(await l('output').innerText(),/0\.001 円【不一致】/);
  await l('cashReference').fill('125,050');await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/金額一致 1\/3/);
  A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  fs.mkdirSync('mobile-artifacts',{recursive:true});await page.screenshot({path:'mobile-artifacts/holdings-'+engine+'-'+width+'.png',fullPage:true});
  await l('shortCount').fill('0');A.equal(await l('output').innerText(),'');A.equal(await l('confirm').isChecked(),false);await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/不一致/);
  await l('file').setInputFiles({name:'anonymous.csv',mimeType:'text/csv',buffer:Buffer.from(H.SAMPLE)});
  await page.waitForFunction(()=>document.querySelector('[data-holdings="status"]').textContent.includes('3行'));
  A.equal(await l('security').inputValue(),'');A.equal(await l('confirm').isChecked(),false);A.equal(await l('account').inputValue(),'');
  A.equal(await l('reuseFormat').isDisabled(),true);
  A.equal(await l('cashReference').inputValue(),'');
  await l('account').selectOption('A');for(const [k,v] of Object.entries({security:'0',kind:'1',qty:'2',entry:'3',current:'4'}))await l(k).selectOption(v);
  for(const [k,v] of Object.entries({cash:'現物',long:'信用買',short:'信用売'})){await l(k+'Label').fill(v);await l(k+'Count').fill('1');}
  await l('cashReference').fill('125050');await l('confirm').check();await l('preview').click();A.match(await l('status').innerText(),/金額一致 1\/3/);
  await l('file').setInputFiles({name:'anonymous-b.csv',mimeType:'text/csv',buffer:Buffer.from(H.SAMPLE.replace('1250.5','1300'))});
  await l('reuseFormat').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('[data-holdings="reuseFormat"]').disabled);
  await l('reuseFormat').click();A.equal(await l('security').inputValue(),'0');A.equal(await l('cashLabel').inputValue(),'現物');A.equal(await l('account').inputValue(),'');A.equal(await l('cashCount').inputValue(),'');A.equal(await l('confirm').isChecked(),false);
  await l('account').selectOption('B');for(const k of ['cash','long','short'])await l(k+'Count').fill('1');await l('confirm').check();await l('preview').click();A.match(await l('output').innerText(),/130000\.000/);
  A.match(await l('status').innerText(),/金額照合なし/);await l('longReference').fill('290000');await l('account').selectOption('C');A.equal(await l('longReference').inputValue(),'');A.equal(await l('cashCount').inputValue(),'');A.equal(await l('confirm').isChecked(),false);
  await l('file').setInputFiles({name:'different.csv',mimeType:'text/csv',buffer:Buffer.from(H.SAMPLE.replace('銘柄コード','別の列'))});await page.waitForFunction(()=>document.querySelector('[data-holdings="status"]').textContent.includes('3行'));A.equal(await l('reuseFormat').isDisabled(),true);
  await l('clear').click();A.equal(await l('preview').isDisabled(),true);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);A.deepEqual(external,[]);A.deepEqual(errs,[]);await context.close();
 }
 console.log('PASS local holdings preview '+engine+' 320/390');
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
