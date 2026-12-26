'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=__dirname,key='trade-risk-portfolio-v1';
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await(process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
 let errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').inert);
 const now=new Date(Date.now()-5*60000).toISOString(),fixture={accounts:[{id:'a',name:'合成A',equity:1000000,limit:5,themeLimit:5},{id:'b',name:'合成B',equity:1000000,limit:5,themeLimit:5}],positions:[{id:'p1',account:'a',kind:'cash',name:'合成商品',entry:1000,current:1100,qty:100,stop:1090,theme:'AI',quoteObservedAt:now,quoteSource:'manual-confirmation',updatedAt:now}]};
 A.equal(await page.evaluate(async({key,fixture})=>(await GuardedStorage.write({[key]:JSON.stringify(fixture)})).valid,{key,fixture}),true);await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert);
 await page.locator('#pretradeForm [name=account]').selectOption('a');
 await page.locator('#periodDetails > summary').click();await page.locator('#periodDetails details > summary').last().click();
 await page.locator('#periodLimitForm [name=day]').fill('10000');await page.locator('#periodLimitForm [name=week]').fill('50000');await page.locator('#periodLimitForm button').click();await page.waitForFunction(()=>document.querySelector('#periodStatus').textContent==='保存しました。');
 await page.locator('#periodDetails details > summary').first().click();
 // HTML datetime-local canonicalizes redundant trailing fractional zeros.
 // Playwright's fill requires exact string equality after DOM assignment.
 // Exercise this deliberately, without reducing timestamp precision or bypassing UI.
 const observedRaw=new Date(Math.floor(Date.now()/10)*10+9*3600000).toISOString().slice(0,23);
 A.match(observedRaw,/0$/,'deliberately exercises fractional trailing zero');
 const observedInput=page.locator('#periodSnapshotForm [name=observed]');
 const observed=await observedInput.evaluate((input,value)=>{const probe=input.cloneNode();probe.value=value;return probe.value;},observedRaw);
 A.ok(observed,'the actual browser accepts the timestamp');
 A.equal(Date.parse(observed+'+09:00'),Date.parse(observedRaw+'+09:00'),'canonical form must preserve exact observation instant');
 await page.locator('#periodSnapshotForm [name=date]').fill(observedRaw.slice(0,10));
 await observedInput.fill(observed);
 A.equal(await observedInput.inputValue(),observed,'actual control has the canonical timestamp');
 A.equal(await observedInput.evaluate(input=>input.checkValidity()),true,'actual control validates the exact timestamp');await page.locator('#periodSnapshotForm [name=scope]').selectOption('through');await page.locator('#periodSnapshotForm [name=loss]').fill('12000');await page.locator('#periodSnapshotForm button').click();
 await page.waitForFunction(()=>document.querySelector('#periodSummary').textContent.includes('12,000円'));
 A.match(await page.locator('#periodSummary').innerText(),/12,000円.*超過/);
 const saved=await page.evaluate(k=>localStorage.getItem(k),key);
 const savedSnapshot=Object.values(JSON.parse(saved).periodLossBudget.snapshots)[0];
 A.equal(savedSnapshot.dateJST,observedRaw.slice(0,10));A.equal(savedSnapshot.observedAt,new Date(Date.parse(observedRaw+'+09:00')).toISOString(),'saved UTC instant matches actual UI input exactly');A.equal(savedSnapshot.scope,'through');A.equal(savedSnapshot.loss,12000);
 const b=await context.newPage();await b.goto(url);await b.waitForFunction(()=>!document.querySelector('main').inert);
 await page.evaluate(async()=>{const s=TradeRiskPortfolio.snapshot(),d=Object.values(s.periodLossBudget.snapshots)[0];window.result=await TradeRiskPortfolio.updatePeriod('a',{kind:'snapshot',value:{...d,observedAt:new Date().toISOString(),loss:13000}});});
 A.equal(await page.evaluate(()=>window.result.valid),true);
 await b.locator('#storageConflict').waitFor({state:'visible'});
 A.equal(await b.evaluate(async()=> (await TradeRiskPortfolio.updatePeriod('a',{kind:'limits',value:{day:1,week:2,themes:{}}})).valid),false);
 const after=await page.evaluate(k=>localStorage.getItem(k),key);A.notEqual(saved,after);A.equal(Object.values(JSON.parse(after).periodLossBudget.snapshots)[0].loss,13000);
 await page.evaluate(()=>{const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===StorageGuard.revisionKey('trade-risk-portfolio-v1')){Storage.prototype.setItem=orig;throw Error('synthetic failure');}return orig.call(this,k,v);};});
 A.equal(await page.evaluate(async()=> (await TradeRiskPortfolio.updatePeriod('a',{kind:'limits',value:{day:1,week:2,themes:{}}})).valid),false);
 A.equal(await page.evaluate(k=>localStorage.getItem(k),key),after);
 A.equal(await page.evaluate(()=>TradeRiskPortfolio.snapshot().periodLossBudget.limits.a.day),10000);
 await page.locator('#pretradeForm [name=account]').selectOption('b');A.doesNotMatch(await page.locator('#periodSummary').innerText(),/13,000円/);
 await page.locator('#pretradeForm [name=account]').selectOption('a');
 await page.evaluate(async()=>{const s=TradeRiskPortfolio.snapshot(),d=Object.values(s.periodLossBudget.snapshots)[0];await TradeRiskPortfolio.updatePeriod('a',{kind:'limits',value:{day:100000,week:100000,themes:{AI:{day:10000,week:20000}}}});await TradeRiskPortfolio.updatePeriod('a',{kind:'snapshot',value:{...d,loss:12000,themeLosses:{AI:12000},themesComplete:true,observedAt:new Date().toISOString()}});});
 await page.evaluate(()=>{const f=document.querySelector('#pretradeForm');for(const [n,v] of Object.entries({direction:'cash',entry:'1000',qty:'100',stop:'970',theme:'AI'}))f.elements.namedItem(n).value=v;f.elements.namedItem('entry').dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#periodDetails').open=false;});
 await page.locator('#periodAlert').waitFor({state:'visible',timeout:2000});
 A.match(await page.locator('#periodAlert').innerText(),/AI.*確定.*超過/);
 A.match(await page.locator('#pretradeFocus').innerText(),/AI.*確定.*超過/);
 A.match(await page.locator('#pretradeFocus').innerText(),/上限株数.*従来予算のみ/);
 A.match(await page.locator('#pretradeFocus').innerText(),/期間予算.*考慮していません/);
 await page.evaluate(async()=>{await TradeRiskPortfolio.updatePeriod('a',{kind:'limits',value:{day:100000,week:100000,themes:{AI:{day:30000,week:40000}}}});});
 A.match(await page.locator('#periodAlert').innerText(),/未確認/);
 A.match(await page.locator('#pretradeFocus').innerText(),/期間予算.*考慮していません/);
 const rollover=await page.evaluate(()=>{const C=PeriodLossCore,ids=['a'],mon=Date.parse('2026-12-21T09:00:00+09:00'),tue=Date.parse('2026-12-22T09:00:00+09:00'),snap=(d,when)=>({accountId:'a',dateJST:d,loss:0,scope:'none',basis:'gross-loss',observedAt:new Date(when).toISOString(),themesComplete:false,themeLosses:{}});let l=C.setLimits(C.empty(),ids,'a',{day:10000,week:20000,themes:{}}).state;l=C.upsert(l,ids,snap('2026-12-21',mon),mon).state;l=C.upsert(l,ids,snap('2026-12-22',tue),tue).state;const p=C.assess({ledger:l,accountIds:ids,accountId:'a',now:tue});l=C.upsert(l,ids,snap('2026-12-21',tue),tue).state;const q=C.assess({ledger:l,accountIds:ids,accountId:'a',now:tue});return [p.account.week.realizedLoss,p.account.week.missingDates,q.account.week.realizedLoss];});A.deepEqual(rollover,[null,['2026-12-21'],0]);
 A.deepEqual(errs,[]);console.log('PASS actual browser 390 period save/known theme warning visible when collapsed, unknown/legacy cap disclaimer, other account, stale 2-tab rejected, revision-write rollback');
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
