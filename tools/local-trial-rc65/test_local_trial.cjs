'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {now,...fixture}=require(process.env.FIXTURE_MODULE||path.join(__dirname,'../../test-pretrade-period-cap.js'));
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true}),page=await context.newPage(),url='http://127.0.0.1:48765/',outside=[],fail=[],errors=[],csp=[];
 let oldPage=null;
 if(process.env.OLD_TRIAL_URL){oldPage=await context.newPage();await oldPage.goto(process.env.OLD_TRIAL_URL);await oldPage.evaluate(()=>localStorage.setItem('trial-origin-test','synthetic RC61 marker'));}
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
 page.on('response',r=>{if(r.status()>=400)fail.push([r.status(),r.url()]);});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))csp.push(m.text());});
 await page.clock.setFixedTime(new Date(now));await page.goto(url);const ready=async()=>page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);await ready();
 A.equal(await page.evaluate(()=>localStorage.getItem('trial-origin-test')),null);
 A.match(await page.locator('header small').textContent(),/rc65/);A.match(await page.locator('[data-today-summary]').textContent(),/未連携・未確定/);
 const before=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
 const open=async()=>{await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan]>summary').click();};await open();
 const q=n=>page.locator('[data-plan="'+n+'"]'),f=n=>page.locator('#pretradeForm [name="'+n+'"]');
 await q('demo').click();const raw=JSON.parse(await q('raw').inputValue());await q('makePreview').click();await q('confirm').check();await q('register').click();
 await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
 await page.locator('#pretradeQtyPicker').selectOption('100');await f('lossBudget').fill('10000');A.match(await page.locator('#pretradeFocus').textContent(),/5,000円/);
 const rev2=structuredClone(raw);rev2.revision=2;rev2.previousRevision=1;rev2.entry.price='1010';rev2.exit.stop='960';rev2.expiresAt=new Date(Date.parse(now)+7200000).toISOString();
 await q('raw').fill(JSON.stringify(rev2));await q('makePreview').click();await q('confirm').check();await q('register').click();A.equal(await f('qty').inputValue(),'');
 const download=page.waitForEvent('download');await q('download').click();const archive=fs.readFileSync(await (await download).path());A.equal(JSON.parse(archive).records.length,2);
 await page.locator('[data-tab="tradeReview"]').click();await page.locator('#settlementDemo').click();A.match(await page.locator('#settlementStatus').textContent(),/合成|試算|明細/);
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cache=await page.evaluate(async()=>({names:await caches.keys(),n:(await(await caches.open('trade-risk-v1331rc65')).keys()).length}));A.ok(cache.names.includes('trade-risk-v1331rc65'));A.equal(cache.n,70);
 // Offline new page reload, real generated archive file restore, prior
 // approval remains cleared, latest valid candidate still needs handoff.
 await context.setOffline(true);await page.reload();await ready();await open();A.match(await q('count').innerText(),/0版/);
 await page.locator('[data-plan-history]>summary').click();await q('historyFile').setInputFiles({name:'synthetic-plan-history.json',mimeType:'application/json',buffer:archive});await q('historyConfirm').check();await q('historyRestore').click();A.match(await q('count').innerText(),/2版/);
 await q('record').selectOption(raw.planId+'#1');A.equal(await q('applyConfirm').isDisabled(),true);
 await q('record').selectOption(raw.planId+'#2');A.equal(await q('apply').isDisabled(),true);await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();A.equal(await f('entry').inputValue(),'1010');A.equal(await f('qty').inputValue(),'');A.equal(await f('lossBudget').inputValue(),'');
 A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before);
 await context.setOffline(false);
 A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
 await page.reload();await ready();const stored=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(stored.every(x=>x!==null));
 await page.locator('[data-tab="pretrade"]').click();await f('account').selectOption('a');await page.locator('[data-direction-pick="cash"]').click();await page.locator('#pretradeThemePicker').selectOption('AI');await f('entry').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('700');await f('stop').fill('990');
 if(!await f('gapRate').isVisible())await f('gapRate').locator('xpath=ancestor::details[1]/summary').click();await f('gapRate').fill('1');await f('lossBudget').fill('3000');
 const decision=page.locator('[data-order-decision]');A.match(await decision.innerText(),/総合上限は未判定/);A.equal(await decision.locator('[data-order-decision-apply]').count(),0);
 if(!await page.locator('#periodHoldingsConfirm').isVisible())await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
 A.match(await decision.innerText(),/全設定予算の参考上限：通常[\s\S]*300株/);await decision.locator('[data-order-decision-apply="applyNormal"]').click();A.equal(await f('qty').inputValue(),'300');await decision.locator('[data-order-decision-apply="applyGap"]').click();A.equal(await f('qty').inputValue(),'100');
 A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),stored);
 if(oldPage)A.equal(await oldPage.evaluate(()=>localStorage.getItem('trial-origin-test')),'synthetic RC61 marker');
 A.deepEqual(outside,[]);A.deepEqual(fail,[]);A.deepEqual(errors,[]);A.deepEqual(csp,[]);
 console.log('PASS extracted RC65 390px: fixed origin isolated from RC61, PWA cache '+cache.n+' assets, offline archive save/reload/restore, new revision separate confirmation, actual order cap/recalculation, 4 keys unchanged, 404/external/page/CSP errors=0');await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
