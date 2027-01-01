'use strict';
/* One synthetic session through the actual extracted static package.
   The independent 0000 episode and review demo are intentionally not linked
   to the fabricated registered holdings/candidate-intent track. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const source=process.env.SOURCE_ROOT||path.resolve(__dirname,'../..');
const {now,...fixture}=require(path.join(source,'test-pretrade-period-cap.js')),P=require(path.join(source,'trade-plan-core.js')),V=require(path.join(source,'tools/muse-conformance/verify.js'));
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'],t=Date.parse(now);
const out=process.env.EVIDENCE_DIR,mark=(name,detail)=>console.log('ACCEPT '+name+': '+detail);
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true}),page=await context.newPage(),url='http://127.0.0.1:48767/',outside=[],fail=[],errors=[],csp=[],old=[];
 for(const oldUrl of (process.env.OLD_TRIAL_URLS||'').split(',').filter(Boolean)){const p=await context.newPage();await p.goto(oldUrl);await p.evaluate(v=>localStorage.setItem('trial-origin-test',v),'synthetic-old-'+old.length);old.push(p);}
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
 page.on('response',r=>{if(r.status()>=400)fail.push([r.status(),r.url()]);});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))csp.push(m.text());});
 const shot=async(name,loc)=>{if(out){if(loc)await loc.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,name)});}};
 await page.clock.setFixedTime(new Date(now));await page.goto(url);
 const ready=async()=>page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden),raw=()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);
 await ready();A.match(await page.locator('header small').textContent(),/rc67/);A.match(await page.locator('[data-today-summary]').textContent(),/未連携・未確定/);A.equal(await page.evaluate(()=>localStorage.getItem('trial-origin-test')),null);
 A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
 await page.reload();await ready();const baseline=await raw();A.ok(baseline.every(x=>x!==null));
 mark('today','registered fictional A/B and period budgets; actual data still unverified');
 const q=n=>page.locator('[data-plan="'+n+'"]'),d=n=>page.locator('[data-candidate="'+n+'"]'),h=n=>page.locator('[data-holding-plan="'+n+'"]'),e=n=>page.locator('[data-episode="'+n+'"]'),x=n=>page.locator('[data-export="'+n+'"]'),f=n=>page.locator('#pretradeForm [name="'+n+'"]');
 const open=async()=>{await page.locator('[data-tab="pretrade"]').click();if(!await page.locator('[data-trade-plan]').evaluate(x=>x.open))await page.locator('[data-trade-plan]>summary').click();};
 const openDetail=async s=>{if(!await page.locator(s).evaluate(x=>x.open))await page.locator(s+'>summary').click();};
 const save=async loc=>{const got=page.waitForEvent('download');await loc.click();return fs.readFileSync(await (await got).path());};
 const loadPlan=async p=>{const text=typeof p==='string'?p:JSON.stringify(p);await q('file').setInputFiles({name:'fictional-plan.json',mimeType:'application/json',buffer:Buffer.from(text)});await page.waitForFunction(v=>document.querySelector('[data-plan="raw"]').value===v,text);await q('makePreview').click();A.equal(await q('register').isDisabled(),true);await q('confirm').check();await q('register').click();};
 const intent=async (key,choice,reason)=>{await openDetail('[data-candidate-log]');await d('plan').selectOption(key);await d('choice').selectOption(choice);await d('reason').selectOption(reason);await d('note').fill('架空の受入テスト');await d('makePreview').click();A.equal(await d('record').isDisabled(),true);await d('confirm').check();await d('record').click();};
 // Fabricated external-unverified declaration, not real Muse analysis.
 const p=JSON.parse(P.demo(t));p.planId='integration-fabricated-plan';p.classification='external-unverified';p.security={code:'0001',name:'架空1'};p.direction='cash';p.theme=['AI'];p.exit.stop='990';p.rationale='統合受入用の架空根拠';
 await open();await f('account').selectOption('a');await loadPlan(p);A.match(await q('status').innerText(),/候補をこのセッションに登録/);A.equal(await f('entry').inputValue(),'');
 await q('target').selectOption('1100');A.equal(await q('apply').isDisabled(),true);await q('applyConfirm').check();await q('apply').click();A.equal(await f('securityCode').inputValue(),'0001');A.equal(await f('entry').inputValue(),'1000');A.equal(await f('stop').inputValue(),'990');A.equal(await f('qty').inputValue(),'');
 await page.locator('#pretradeQtyPicker').selectOption('700');await f('lossBudget').fill('3000');if(!await f('gapRate').isVisible())await f('gapRate').locator('xpath=ancestor::details[1]/summary').click();await f('gapRate').fill('1');
 A.match(await page.locator('#pretradeAdditionReview').innerText(),/同銘柄への追加/);
 const dec=page.locator('[data-order-decision]');A.match(await dec.innerText(),/総合上限は未判定/);A.equal(await dec.locator('[data-order-decision-apply]').count(),0);
 if(!await page.locator('#periodHoldingsConfirm').isVisible())await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
 A.match(await dec.innerText(),/全設定予算の参考上限：通常[\s\S]*300株/);await shot('01-order-budget-390.png',dec);
 await dec.locator('[data-order-decision-apply="applyNormal"]').click();A.equal(await f('qty').inputValue(),'300');await dec.locator('[data-order-decision-apply="applyGap"]').click();A.equal(await f('qty').inputValue(),'100');A.deepEqual(await raw(),baseline);
 mark('pretrade','same fabricated plan, a account/ticker0001, existing position add; 700→300→100 via explicit normal/gap reference, no order');
 await intent(p.planId+'#1','adopt-candidate','plan-fit');
 const skip=structuredClone(p);skip.planId='integration-fabricated-swing-short';skip.direction='short';skip.style='swing';skip.exit={stop:'1050',targets:['900']};await loadPlan(skip);await intent(skip.planId+'#1','skip-candidate','risk-budget');
 A.match(await d('counts').innerText(),/外部未確認 採用候補 1／見送り 1／保留 0/);A.match(await d('counts').innerText(),/実A\/B\/C\/D、損益・勝率・機会損失は未確認/);await shot('02-intent-390.png',d('counts'));
 const candidateArchive=await save(d('save'));A.equal(JSON.parse(candidateArchive).records.length,2);
 // Independent reserved synthetic 0000 track, not attached to a or p-a.
 await f('account').selectOption('');const interopRaw=P.interopDemo(t);await loadPlan(interopRaw);await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();await page.locator('#pretradeQtyPicker').selectOption('100');await f('lossBudget').fill('10000');A.match(await page.locator('#pretradeFocus').innerText(),/5,000円/);
 const planArchive=await save(q('download'));A.equal(JSON.parse(planArchive).records.length,3);mark('local histories','3 plans and 2 candidate intentions saved, no actual results or orders');
 // PWA cache then offline reload and real saved file restoration.
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);const cache=await page.evaluate(async()=>({names:await caches.keys(),n:(await(await caches.open('trade-risk-v1331rc67')).keys()).length}));A.ok(cache.names.includes('trade-risk-v1331rc67'));A.equal(cache.n,74);
 await context.setOffline(true);await page.reload();await ready();await open();A.match(await q('count').innerText(),/0版/);A.equal(await f('entry').inputValue(),'');
 await openDetail('[data-plan-history]');await q('historyFile').setInputFiles({name:'fictional-plan-history.json',mimeType:'application/json',buffer:planArchive});await q('historyConfirm').check();await q('historyRestore').click();A.match(await q('count').innerText(),/3版/);A.equal(await q('apply').isDisabled(),true);
 await openDetail('[data-candidate-log]');await openDetail('[data-candidate-history]');await d('historyFile').setInputFiles({name:'fictional-candidate-history.json',mimeType:'application/json',buffer:candidateArchive});await d('historyConfirm').check();await d('restore').click();A.match(await d('counts').innerText(),/外部未確認 採用候補 1／見送り 1/);A.equal(await f('entry').inputValue(),'');A.deepEqual(await raw(),baseline);
 mark('offline resume','74 cached assets, 3 plan versions + 2 intent records restored separately, no prior form/consent replay');
 // Exact same registered account/ticker/plan in reference-only comparison.
 await page.locator('[data-tab="portfolio"]').click();await openDetail('[data-holding-plan-compare]');await h('account').selectOption('a');await h('position').selectOption('p-a');await h('plan').selectOption(p.planId+'#1');await h('compare').click();A.match(await h('result').locator('[data-holding-plan-delta]').innerText(),/990円.*980円.*不利方向/);A.match(await h('result').innerText(),/実約定.*未確認/);await shot('03-holding-reference-390.png',h('result').locator('[data-holding-plan-delta]'));
 A.deepEqual(await raw(),baseline);mark('holding','same plan/account/ticker p-a explicit reference, candidate stop ¥990 vs registered ¥980; no execution linkage');
 // Only the separate reserved 0000 synthetic plan can produce fixed episode.
 await open();await q('record').selectOption(p.planId+'#1');await openDetail('[data-episode-demo]');await e('previewButton').click();A.equal(await e('link').isDisabled(),true);A.match(await e('status').innerText(),/架空銘柄0000/);
 await q('record').selectOption(P.INTEROP_ID+'#1');await e('mode').selectOption('partial');await e('previewButton').click();const episodeText=await e('preview').inputValue();const proof=V.result(interopRaw,episodeText);A.equal(proof.open,1);A.equal(proof.completed,1);A.equal(proof.realizedLinkedNetYen,'800');A.equal(proof.completedNetYen,'-4100');A.equal(proof.bilateralVerified,false);
 await e('linkConfirm').check();await e('link').click();await e('exportConfirm').check();const epFile=await save(e('download'));A.equal(epFile.toString(),episodeText);await shot('04-partial-synthetic-390.png',e('result'));
 mark('partial synthetic','reserved 0000 only; fixed result +800 linked / -4100 completed / open1 closed1; blocked fabricated registered candidate; C side verifier only');
 await context.setOffline(false);
 await page.locator('[data-tab="tradeReview"]').click();await page.locator('#settlementDemo').click();A.match(await page.locator('#settlementResult').innerText(),/19,200 円/);A.match(await page.locator('#settlementResult').innerText(),/50\.0%/);mark('review sample','separate 8 synthetic settlement rows, ¥19,200/50%; not same as part-close or registered holdings');
 if(!await page.locator('[data-tab="chatgptExport"]').isVisible())await page.locator('#extraTools>summary').click();await page.locator('[data-tab="chatgptExport"]').click();await x('source').selectOption('registered');await x('scope').selectOption('0');await x('purpose').selectOption('close');await x('format').selectOption('json');await x('generate').click();const review=await x('preview').inputValue(),report=JSON.parse(review);A.equal(report.data.settlementHistory,null);A.equal(report.data.realizedNetPnl,null);A.equal(report.dataStatus.brokerLiveVerification,'unverified');A.equal(report.scope.includedAccountCount,1);A.doesNotMatch(review,/架空a|p-a|integration-fabricated-plan/);
 // Local clipboard stand-in proves the manually clicked output is exactly
 // the preview. No target app, network or real operating-system clipboard.
 await page.evaluate(()=>{window.__trialCopies=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.__trialCopies.push(text)}});});A.deepEqual(await page.evaluate(()=>window.__trialCopies),[]);await x('copy').click();A.deepEqual(await page.evaluate(()=>window.__trialCopies),[review]);await shot('05-review-output-390.png',x('preview'));mark('registered review output','explicit selected account close payload, settlement/P&L null, no account ID/name/plan ID; local clipboard stand-in only');
 A.deepEqual(await raw(),baseline);for(let i=0;i<old.length;i++)A.equal(await old[i].evaluate(()=>localStorage.getItem('trial-origin-test')),'synthetic-old-'+i);
 A.deepEqual(outside,[]);A.deepEqual(fail,[]);A.deepEqual(errors,[]);A.deepEqual(csp,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log('PASS RC67 R2 extracted package integrated synthetic user flow; 4 stored keys unchanged, old origins isolated, PWA 74/offline, outside/404/page/CSP errors=0');await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
