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
  await page.locator('[data-trade-plan] > summary').click();
  const q=n=>page.locator('[data-plan="'+n+'"]'),f=n=>page.locator('#pretradeForm [name="'+n+'"]');
  A.equal(await q('register').isDisabled(),true);A.equal(await q('apply').isDisabled(),true);
  await q('demo').click();const custom=JSON.parse(await q('raw').inputValue());custom.planId='anonymous-test-private-id';custom.rationale='PRIVATE-TEXT-DO-NOT-EXPORT';const raw=JSON.stringify(custom);await q('raw').fill(raw);await q('makePreview').click();
  A.match(await q('summary').innerText(),/合成例/);A.equal(await q('register').isDisabled(),true);
  await q('confirm').check();await q('raw').fill(raw.replace('架空銘柄','別の架空銘柄'));A.equal(await q('register').isDisabled(),true);
  await q('raw').fill(raw);await q('makePreview').click();await q('confirm').check();await q('register').click();
  A.match(await q('count').innerText(),/1版/);A.equal(await f('entry').inputValue(),'');
  A.equal(await q('apply').isDisabled(),true);
  await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
  await page.locator('#pretradeQtyPicker').selectOption('100');await f('lossBudget').fill('10000');
  A.match(await page.locator('#pretradeFocus').innerText(),/5,000円/);
  const e=n=>page.locator('[data-episode="'+n+'"]');
  await page.locator('[data-episode-demo] > summary').click();
  await e('previewButton').click();A.match(await e('preview').inputValue(),/demo-A/);A.equal(await e('link').isDisabled(),true);
  await e('linkConfirm').check();await page.locator('[data-tab="portfolio"]').click();await page.locator('[data-tab="pretrade"]').click();A.equal(await e('link').isDisabled(),true);
  await e('previewButton').click();await e('linkConfirm').check();await e('link').click();
  A.match(await e('result').innerText(),/架空A口座：未完了／残100株／部分を含む費用後実現 4,900円/);
  A.match(await e('result').innerText(),/完了取引損益 -4,100円／全リンク済み決済損益 800円／未リンク明細 1件/);
  A.equal(await e('download').isDisabled(),true);await e('exportConfirm').check();
  if(process.env.ENGINE!=='webkit'){
   await context.grantPermissions(['clipboard-read','clipboard-write']);await e('copy').click();
   const copied=await page.evaluate(()=>navigator.clipboard.readText());A.equal(JSON.parse(copied).result.realizedLinkedNetYen,'800');A.equal(copied,await e('preview').inputValue());
  }
  if(process.env.EVIDENCE_DIR&&width===390){await e('result').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'episode-partial-390.png')});}
  const dl=page.waitForEvent('download');await e('download').click();
  const d=await dl,exported=JSON.parse(fs.readFileSync(await d.path(),'utf8'));A.equal(exported.plan.planId,'demo-plan');A.equal(JSON.stringify(exported,null,2),await e('preview').inputValue());A.ok(!JSON.stringify(exported).includes(JSON.parse(raw).planId));A.ok(!JSON.stringify(exported).includes('PRIVATE-TEXT-DO-NOT-EXPORT'));A.equal(exported.result.brokerVerified,false);A.equal(exported.result.completed,1);A.match(await e('result').innerText(),/0.0%（0勝 \/ 完了1件）/);
  await e('preview').evaluate(x=>x.value+='tampered');await e('copy').click();A.match(await e('status').innerText(),/再プレビュー/);
  await e('mode').selectOption('complete');A.equal(await e('download').isDisabled(),true);await e('previewButton').click();await e('linkConfirm').check();await e('link').click();
  A.match(await e('result').innerText(),/完了 2件、未完了 0件/);
  A.match(await e('result').innerText(),/完了取引損益 -1,300円/);
  await e('exportConfirm').check();
  const newer=JSON.parse(raw);newer.revision=2;newer.previousRevision=1;
  await q('raw').fill(JSON.stringify(newer));await q('makePreview').click();await q('confirm').check();await q('register').click();
  A.equal(await e('download').isDisabled(),true);await q('record').selectOption(newer.planId+'#1');await e('previewButton').click();A.match(await e('status').innerText(),/旧改訂/);
  await q('record').selectOption(newer.planId+'#2');await e('previewButton').click();await e('linkConfirm').check();
  await page.evaluate(()=>{window.__clock=Date.now;Date.now=()=>window.__clock()+7200000;});await e('link').click();A.equal(await e('download').isDisabled(),true);A.match(await e('status').innerText(),/期限/);
  await page.evaluate(()=>{Date.now=window.__clock;delete window.__clock;});
  const ext=JSON.parse(raw);ext.planId='external-test';ext.classification='external-unverified';ext.security={code:'0123',name:'匿名例'};
  await q('raw').fill(JSON.stringify(ext));await q('makePreview').click();await q('confirm').check();await q('register').click();await e('previewButton').click();A.match(await e('status').innerText(),/合成計画のみ/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  await page.reload();await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan] > summary').click();A.match(await q('count').innerText(),/0版/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  A.deepEqual(errors,[]);A.deepEqual(external,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await context.close();
 }
 console.log('PASS episode preview/link/partial/complete/approval/export/expiry/revision/storage isolation at 320 and 390');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
