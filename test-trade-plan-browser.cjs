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
  await q('demo').click();const raw=await q('raw').inputValue();await q('makePreview').click();
  A.match(await q('summary').innerText(),/合成例/);A.equal(await q('register').isDisabled(),true);
  await q('confirm').check();await q('raw').fill(raw.replace('架空銘柄','別の架空銘柄'));A.equal(await q('register').isDisabled(),true);
  await q('raw').fill(raw);await q('makePreview').click();await q('confirm').check();await q('register').click();
  A.match(await q('count').innerText(),/1版/);A.equal(await f('entry').inputValue(),'');
  A.equal(await q('apply').isDisabled(),true);
  // Duplicate input neither overwrites nor appends.
  await q('makePreview').click();await q('confirm').check();await q('register').click();
  A.match(await q('status').innerText(),/重複登録していません/);A.match(await q('count').innerText(),/1版/);
  const accountId=await f('account').locator('option').nth(1).getAttribute('value');A.ok(accountId);
  await f('account').selectOption(accountId);A.equal(await q('applyConfirm').isDisabled(),true);A.match(await q('recordInfo').innerText(),/口座なし限定/);
  await f('account').selectOption('');
  await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
  A.equal(await f('securityCode').inputValue(),'0000');A.equal(await f('entry').inputValue(),'1000');A.equal(await f('stop').inputValue(),'950');A.equal(await f('qty').inputValue(),'');A.equal(await f('lossBudget').inputValue(),'');A.equal(await f('plannedTarget').inputValue(),'1100');
  await page.locator('#pretradeQtyPicker').selectOption('100');await f('lossBudget').fill('10000');
  A.match(await page.locator('#pretradeFocus').innerText(),/5,000円/);
  A.match(await page.locator('[data-plan-applied]').innerText(),/合成例.*基準 .*分析 .*期限 .*期限内でも価格の鮮度/);
  // Account storage, existing settings, and broker confirmation are untouched.
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  const downloaded=page.waitForEvent('download');await q('download').click();
  const d=await downloaded,save=JSON.parse(fs.readFileSync(await d.path(),'utf8'));A.equal(save.records[0].plan.security.code,'0000');A.equal(save.records[0].executionStatus,'unverified');
  A.equal(save.records[0].fills,null);A.equal(save.records[0].settlements,null);
  // Expiry never leaves a linked stale order visible.
  await page.evaluate(()=>{window.__planTestClock=Date.now;Date.now=()=>window.__planTestClock()+7200000;});
  await f('lossBudget').fill('11000');
  A.equal(await f('entry').inputValue(),'');A.equal(await f('stop').inputValue(),'');A.match(await page.locator('[data-plan-applied]').innerText(),/有効期限が切れ/);
  await page.evaluate(()=>{Date.now=window.__planTestClock;delete window.__planTestClock;});
  // Entirely synthetic prices in the declared external-unverified envelope
  // exercise a real-app account choice without any real brokerage details.
  const plan=JSON.parse(raw);plan.planId='muse-contract-example';plan.classification='external-unverified';plan.source.kind='muse-security';plan.security={code:'0123',name:'匿名例'};plan.direction='short';plan.exit={stop:'1050',targets:['900']};
  await q('raw').fill(JSON.stringify(plan));await q('makePreview').click();A.match(await q('summary').innerText(),/真正性未確認/);
  await q('confirm').check();await q('register').click();await f('account').selectOption(accountId);
  await q('target').selectOption('900');await q('applyConfirm').check();await q('apply').click();
  A.equal(await f('securityCode').inputValue(),'0123');A.equal(await f('direction').inputValue(),'short');A.equal(await f('entry').inputValue(),'1000');A.equal(await f('stop').inputValue(),'1050');
  await page.locator('#pretradeQtyPicker').selectOption('100');A.match(await page.locator('#pretradeFocus').innerText(),/5,000円/);
  A.match(await page.locator('#pretradeResult').innerText(),/要確認：建玉登録0件。保有なしとは判定できません/);
  const newer=structuredClone(plan);newer.revision=2;newer.previousRevision=1;newer.entry.price='1010';newer.exit.stop='1060';
  await q('raw').fill(JSON.stringify(newer));await q('makePreview').click();await q('confirm').check();await q('register').click();
  A.equal(await f('account').inputValue(),accountId);A.equal(await f('entry').inputValue(),'');A.equal(await f('qty').inputValue(),'');
  A.match(await page.locator('[data-plan-applied]').innerText(),/新版.*旧版の一時試算を解除/);A.equal(await q('apply').isDisabled(),true);
  await q('record').selectOption('muse-contract-example#1');A.equal(await q('applyConfirm').isDisabled(),true);
  await q('record').selectOption('muse-contract-example#2');await q('target').selectOption('900');await q('applyConfirm').check();await q('apply').click();
  A.equal(await f('entry').inputValue(),'1010');A.equal(await f('stop').inputValue(),'1060');
  await f('account').selectOption('');A.equal(await f('entry').inputValue(),'');A.equal(await f('qty').inputValue(),'');A.equal(await f('securityCode').inputValue(),'');A.match(await page.locator('[data-plan-applied]').innerText(),/手動試算/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  await page.reload();await page.locator('main').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('main').inert);await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan] > summary').click();A.match(await q('count').innerText(),/0版/);
  A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
  A.deepEqual(errors,[]);A.deepEqual(external,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await context.close();
 }
 console.log('PASS plan paste/preview/approval/register/to pretrade/expiry/download/storage isolation at 320 and 390');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
