'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{chromium,webkit}=require('playwright'),V=require('./tools/muse-conformance/verify'),P=require('./trade-plan-core');
const root=__dirname,fixtures=path.join(root,'tools/muse-conformance/fixtures'),keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/',fixed='2027-01-04T00:00:00.000Z',outputTime='2027-01-04T00:01:00.000Z',raw=fs.readFileSync(path.join(fixtures,'plan-fixed.json'),'utf8');
 for(const width of [320,390,400]){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))external.push(r.url());});
  await page.clock.setFixedTime(new Date(fixed));await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  // Storage must have actual non-null values; fake setup via existing guard.
  const fake={accounts:[{id:'a',name:'合成口座A',equity:1000000,limit:2,themeLimit:1}],positions:[]};
  A.equal(await page.evaluate(async f=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(f),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,fake),true);
  await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(before.every(x=>x!==null));
  await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan] > summary').click();
  const q=n=>page.locator('[data-plan="'+n+'"]'),e=n=>page.locator('[data-episode="'+n+'"]'),f=n=>page.locator('#pretradeForm [name="'+n+'"]');
  // Negative reserved ID tampering rejected at the production validator.
  await q('raw').fill(fs.readFileSync(path.join(fixtures,'invalid-reserved-text.json'),'utf8'));await q('makePreview').click();A.match(await q('status').innerText(),/予約ID/);A.equal(await q('register').isDisabled(),true);
  await q('file').setInputFiles({name:'plan-fixed.json',mimeType:'application/json',buffer:Buffer.from(raw,'utf8')});
  await page.waitForFunction(expected=>document.querySelector('[data-plan="raw"]').value===expected,raw);
  A.equal(await q('raw').inputValue(),raw);
  await q('makePreview').click();A.match(await q('summary').innerText(),/相互試験の固定架空例/);A.equal(await q('register').isDisabled(),true);await q('confirm').check();await q('register').click();
  A.equal(await q('record').inputValue(),'interop-test-001#1');A.equal(await q('apply').isDisabled(),true);await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
  A.equal(await f('securityCode').inputValue(),'0000');A.equal(await f('entry').inputValue(),'1000');A.equal(await f('stop').inputValue(),'950');A.equal(await f('qty').inputValue(),'');
  await page.locator('#pretradeQtyPicker').selectOption('100');await f('lossBudget').fill('10000');A.match(await page.locator('#pretradeFocus').innerText(),/5,000円/);
  await page.clock.setFixedTime(new Date(outputTime));await page.locator('[data-episode-demo] > summary').click();
  for(const mode of ['partial','complete']){
   await e('mode').selectOption(mode);await e('previewButton').click();const preview=await e('preview').inputValue(),expected=fs.readFileSync(path.join(fixtures,'result-expected-'+mode+'.json'),'utf8');
   A.equal(preview,expected);A.equal(await e('link').isDisabled(),true);await e('linkConfirm').check();await e('link').click();A.equal(await e('download').isDisabled(),true);
   A.match(await e('result').innerText(),mode==='partial'?/完了 1件、未完了 1件[\s\S]*全リンク済み決済損益 800円/:/完了 2件、未完了 0件[\s\S]*-1,300円/);
   await e('exportConfirm').check();
   if(process.env.ENGINE!=='webkit'){
    await ctx.grantPermissions(['clipboard-read','clipboard-write']);await e('copy').click();A.equal(await page.evaluate(()=>navigator.clipboard.readText()),expected);
   }
   const request=page.waitForEvent('download');await e('download').click();const file=await request,bytes=fs.readFileSync(await file.path(),'utf8');
   A.equal(bytes,expected);const result=V.result(raw,bytes);A.equal(result.planId,'interop-test-001');A.equal(result.revision,1);A.equal(result.bilateralVerified,false);
   if(process.env.EVIDENCE_DIR&&width===390&&mode==='partial'){await e('result').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'rc63-interop-390.png')});console.log('fixed exact UI result SHA256',result.resultSha256);}
  }
  // UI actual clock expiry cannot be bypassed, even if saved fixture was valid.
  await page.clock.setFixedTime(new Date('2027-01-04T01:00:00.000Z'));await e('previewButton').click();A.equal(await e('link').isDisabled(),true);A.match(await e('status').innerText(),/期限/);
  await q('makePreview').click();A.match(await q('status').innerText(),/期限/);A.equal(await q('confirm').isDisabled(),true);
  // Restart independent session and exercise live-clock synthetic generation.
  await page.clock.setFixedTime(new Date());await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan]>summary').click();
  await q('interop').click();const dynamic=await q('raw').inputValue();A.equal(V.plan(dynamic,await page.evaluate(()=>Date.now())).plan.planId,'interop-test-001');
  await q('makePreview').click();await q('confirm').check();await q('register').click();await page.locator('[data-episode-demo]>summary').click();await e('previewButton').click();A.equal(V.result(dynamic,await e('preview').inputValue()).planId,'interop-test-001');
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);A.deepEqual(errors,[]);A.deepEqual(external,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));await ctx.close();
 }
 console.log('PASS fixed file UI roundtrip exact expected bytes & verifier, real-clock synthetic generator, expiry, 320/390/400 storage/network isolation; Muse counterpart untested');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
