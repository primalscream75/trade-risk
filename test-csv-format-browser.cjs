'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const P=require('./trade-plan-core'),root=__dirname;
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);
 const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))external.push(r.url());});
  await page.goto(url);await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);
  // Create benign fixture data using the same guarded app entry points.
  await page.locator('[data-tab="portfolio"]').click();
  await page.locator('#accountForm [name="name"]').fill('合成口座');
  await page.locator('#accountForm [name="equity"]').fill('1000000');
  await page.locator('#accountForm button').click();
  await page.waitForFunction(()=>!!localStorage.getItem('trade-risk-portfolio-v1')&&!!localStorage.getItem('trade-risk-revision:trade-risk-portfolio-v1')&&!GuardedStorage.isBusy());
  if(!await page.locator('[data-tab="settings"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="settings"]').click();await page.locator('#assets').fill('1200000');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').assets==='1200000'&&!!localStorage.getItem('trade-risk-revision:trade-risk-v01')&&!GuardedStorage.isBusy());
  await page.locator('[data-tab="pretrade"]').click();
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(before.every(x=>x!==null));
  if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();
  await page.locator('[data-csv-format]>summary').click();
  const q=n=>page.locator('[data-csvfmt="'+n+'"]');
  const csv=Buffer.from('銘柄コード,口座名:PRIVATE-NAME,株数,"PRIVATE,HEADER",手数料\r\n0001,PRIVATE_DATA,100,xxx,987654321');
  A.equal(await q('download').isDisabled(),true);
  await q('file').setInputFiles({name:'PRIVATE-FILENAME.csv',mimeType:'text/csv',buffer:csv});
  await A.doesNotReject(()=>page.waitForFunction(()=>!!document.querySelector('[data-csvfmt="preview"]').value));
  let json=await q('preview').inputValue(),r=JSON.parse(json);A.deepEqual(r.columnKinds,['security-code','unknown','shares','unknown','commission']);A.equal(r.rowDataVerified,false);
  A.ok(!json.includes('PRIVATE'));A.ok(!json.includes('987654321'));A.equal(await q('file').inputValue(),'');
  A.equal(await q('download').isDisabled(),true);await q('confirm').check();
  if(process.env.ENGINE!=='webkit'){
   await context.grantPermissions(['clipboard-read','clipboard-write']);await q('copy').click();A.equal(await page.evaluate(()=>navigator.clipboard.readText()),json);
  }
  if(process.env.EVIDENCE_DIR&&width===390){await q('preview').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'csv-format-390.png')});}
  const promise=page.waitForEvent('download');await q('download').click();const d=await promise;A.equal(fs.readFileSync(await d.path(),'utf8'),json);
  await q('preview').evaluate(x=>x.value+='tampered');await q('download').click();A.match(await q('status').innerText(),/再確認/);
  await q('encoding').selectOption('shift_jis');A.equal(await q('download').isDisabled(),true);A.equal(await q('preview').inputValue(),'');
  await q('file').setInputFiles({name:'private.csv',mimeType:'text/csv',buffer:Buffer.from('96c195bf8352815b83682c8a9490940d0a','hex')});
  await page.waitForFunction(()=>!!document.querySelector('[data-csvfmt="preview"]').value);
  r=JSON.parse(await q('preview').inputValue());A.deepEqual(r.columnKinds,['security-code','shares']);A.equal(r.encodingInterpretation,'shift_jis');
  await q('confirm').check();await page.locator('[data-tab="portfolio"]').click();if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();A.equal(await q('copy').isDisabled(),true);A.equal(await q('preview').inputValue(),'');
  // Asynchronous stale file read cannot render after switching away.
  await page.evaluate(()=>{window.__oldRead=Blob.prototype.arrayBuffer;Blob.prototype.arrayBuffer=function(){return new Promise(resolve=>setTimeout(()=>resolve(window.__oldRead.call(this)),500));};});
  await q('file').setInputFiles({name:'private-race.csv',mimeType:'text/csv',buffer:Buffer.from('96c195bf8352815b83682c8a9490940d0a','hex')});
  await page.locator('[data-tab="portfolio"]').click();if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();await page.locator('[data-tab="import"]').click();
  await page.waitForTimeout(650);A.equal(await q('preview').inputValue(),'');A.equal(await q('download').isDisabled(),true);
  await page.evaluate(()=>{Blob.prototype.arrayBuffer=window.__oldRead;delete window.__oldRead;});
  // Invalid header and encoding mismatch never disclose error source content.
  await q('file').setInputFiles({name:'private-error.csv',mimeType:'text/csv',buffer:Buffer.from('efbbbf4142','hex')});
  await page.waitForFunction(()=>document.querySelector('[data-csvfmt="status"]').textContent.includes('確認できません'));
  A.equal(await q('preview').inputValue(),'');A.equal(await q('copy').isDisabled(),true);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  A.deepEqual(errors,[]);A.deepEqual(external,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await context.close();
 }
 console.log('PASS first-record-only anonymous CSV format, approval, encoding, race, privacy and storage isolation at 320 and 390');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
