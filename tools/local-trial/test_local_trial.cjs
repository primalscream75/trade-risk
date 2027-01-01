'use strict';
const A=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),url='http://127.0.0.1:48761/',outside=[],fail=[],errors=[],csp=[];
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
 page.on('response',r=>{if(r.status()>=400)fail.push([r.status(),r.url()]);});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))csp.push(m.text());});
 await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
 A.match(await page.locator('header small').textContent(),/rc61/);
 await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan]>summary').click();
 const q=n=>page.locator('[data-plan="'+n+'"]');
 await q('demo').click();await q('makePreview').click();await q('confirm').check();await q('register').click();
 await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
 await page.locator('#pretradeQtyPicker').selectOption('100');await page.locator('#pretradeForm [name="lossBudget"]').fill('10000');A.match(await page.locator('#pretradeFocus').textContent(),/5,000円/);
 await page.locator('[data-tab="tradeReview"]').click();await page.locator('#settlementDemo').click();A.match(await page.locator('#settlementStatus').textContent(),/合成|試算|明細/);
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cache=await page.evaluate(async()=>({names:await caches.keys(),n:(await(await caches.open('trade-risk-v1331rc61')).keys()).length}));
 A.ok(cache.names.includes('trade-risk-v1331rc61'));A.ok(cache.n>=68);
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
 A.match(await page.locator('header small').textContent(),/rc61/);A.match(await page.locator('[data-today-summary]').textContent(),/未連携・未確定/);
 await page.locator('[data-tab="pretrade"]').click();await page.locator('#pretradeForm [name="entry"]').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('100');await page.locator('[data-stop-percent="3"]').click();A.match(await page.locator('#pretradeFocus').textContent(),/3,000円/);
 await context.setOffline(false);
 A.deepEqual(outside,[]);A.deepEqual(fail,[]);A.deepEqual(errors,[]);A.deepEqual(csp,[]);
 console.log('PASS exact ZIP static server Chromium390: RC61, plan demo 5000 yen hypothetical, settlement demo, PWA cache '+cache.n+' assets/offline calculation, 404/external/page/CSP errors=0');await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
