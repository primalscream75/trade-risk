'use strict';
/* Mobile browser smoke test, uses synthetic data ONLY. Never accesses broker services. */
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const requested=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const filename=path.resolve(root,'.'+requested);
 if(!filename.startsWith(root+path.sep)&&filename!==root){res.writeHead(403).end();return;}
 const file=filename===root?path.join(root,'index.html'):filename;
 fs.readFile(file,(e,bytes)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(bytes);});
});
const now=new Date().toISOString();
const portfolio={accounts:[{id:'husband',name:'本人',equity:10000000,limit:2,themeLimit:1,reconciledAt:now,margin:{principal:500000,effective:300000,collateral:0,threshold:20},marginUpdatedAt:now,reconciliationEvidence:{source:'manual-comparison',verifiedAt:now,count:1,principal:500000}},{id:'wife',name:'妻',equity:10000000,limit:2,themeLimit:1,reconciledAt:now,margin:{principal:200000,effective:180000,collateral:0,threshold:20},marginUpdatedAt:now,reconciliationEvidence:{source:'manual-comparison',verifiedAt:now,count:1,principal:200000}}],positions:[
 {id:'h1',account:'husband',code:'5803',name:'銘柄A',kind:'long',entry:5000,current:5100,qty:100,stop:4900,theme:'半導体',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'},
 {id:'w1',account:'wife',code:'7011',name:'銘柄B',kind:'long',entry:2000,current:2200,qty:100,stop:2100,theme:'防衛',updatedAt:now,quoteObservedAt:now,quoteSource:'manual-confirmation'}
]};
let errors=[];
async function scenario(engine,name,url,width=390){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(data=>{
   if(!localStorage.getItem('trade-risk-portfolio-v1')){
    localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));
    // Legacy settings are seeded only in the initial fixture. Restore may
    // intentionally set settings to null; do not bypass the fence on reload.
    if(!localStorage.getItem('trade-risk-v01'))localStorage.setItem('trade-risk-v01',JSON.stringify({bulkPriceTime:'2026-01-01T09:00'}));
   }
  },portfolio);
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(name+': '+e.message));
  await page.goto(url,{waitUntil:'load'});
  await page.waitForSelector('#dashboardPriority h3');
  assert.equal(await page.locator('section#dashboard').isVisible(),true,'Today dashboard is startup screen');
  await page.locator('[data-tab="pretrade"]').click();
  await page.waitForSelector('#pretradeResult h3');
  assert.equal(await page.locator('section#pretrade').isVisible(),true,'pretrade is reachable in one action');
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'','persisted legacy observation time is not hydrated');
  assert.equal(await page.locator('#openingRiskOverview').isVisible(),true,'all-account priority visible immediately without replacing quick order screen');
  const entryViewport=await page.locator('#pretradeForm [name="account"]').boundingBox();
  assert.ok(entryViewport&&entryViewport.y>=0&&entryViewport.y+entryViewport.height<=844,'first order account control visible with compact global priorities');

  assert.match(await page.locator('#openingRiskOverview').innerText(),/2口座 \/ 2件/);
  assert.match(await page.locator('#openingRiskOverview').innerText(),/全口座の網羅性は未確認/);
  await page.locator('#openingRiskDetail').click();
  assert.match(await page.locator('#dashboardTotals').innerText(),/全口座の網羅性が未確認/);
  assert.match(await page.locator('#dashboardTotals .metric').filter({hasText:'撤退リスク / 純資産'}).innerText(),/未判定/);
  await page.locator('[data-tab="pretrade"]').click();
  if(await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  await page.locator('#openingRiskPanel > summary').click();

  assert.equal(await page.locator('section#home').isVisible(),false,'hidden tabs stay hidden');
  assert.equal(await page.locator('#pretradeForm [name="account"]').inputValue(),'','trade account must be chosen at startup');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  assert.ok(overflow<=2,name+' horizontal overflow '+overflow);
  for(const locator of [page.locator('[data-stop-percent="3"]'),page.locator('[data-tab="pretrade"]')]){
   const box=await locator.boundingBox();assert.ok(box&&box.height>=44,name+' critical touch target should be >=44px');
  }
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('15,000円'),'no account standalone loss');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('500,000円'),'standalone notional');
  await page.locator('[data-stop-percent="7"]').click();
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'4650','7 percent stop');
  await page.locator('[data-stop-percent="8"]').click();
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'4600','8 percent stop');
  assert.equal(await page.locator('[data-stop-percent="8"]').getAttribute('aria-pressed'),'true','selected stop marked');
  await page.locator('[data-stop-percent="3"]').click();
  await page.locator('#pretradeForm [name="lossBudget"]').fill('20000');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('急落仮定では許容損失額を超過'),'standalone gap breach warning');
  await page.locator('#pretradeForm [name="lossBudget"]').fill('50000');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('300株'),'standalone budget cap');
  await page.locator('#pretradeNewOrder').click();
  assert.equal(await page.locator('#pretradeForm [name="lossBudget"]').inputValue(),'','new order clears previous loss budget');
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('#pretradeForm [name="securityCode"]').fill('5803');
  // Existing same-account/same-kind code: warning + existing add-calculator route,
  // not a trade suggestion or an automatic copy of a different 1R setting.
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm [name="entry"]').fill('4900');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('#pretradeForm [name="stop"]').fill('4700');
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/不利な建値で追加する可能性/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/登録 100株・加重建値 約5,000円/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/現在価格・実保有・追加理由は未確認/);
  assert.equal(await page.locator('#pretradeAdditionReview details').evaluate(x=>x.open),false,'addition explanation compact on first display');
  await page.locator('#pretradeAdditionReview summary').click();
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/平均建値が変わるだけでは判断できません/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/既存株の撤退時損益 -30,000円 ／ 追加株の撤退時損益 -20,000円/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/予定追加後 200株の撤退時損益 -50,000円/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/損失増減 \+20,000円（不利変更の仮定）[\s\S]*\+40,000円/);
  assert.match(await page.locator('#pretradeAdditionReview').innerText(),/口座\/テーマ\/期間予算・確定損とは別/);

  await page.locator('#pretradeAdditionReview summary').click();

  await page.waitForFunction(()=>!GuardedStorage.isBusy());
  const additionRaw=await page.evaluate(async()=>{await GuardedStorage.readConsistent();return ['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k));});
  const addDraftBefore=await page.locator('#ap').inputValue();
  await page.locator('#pretradeAdditionReview').getByRole('button',{name:'ナンピン比較へ（入力は引き継がない）'}).click();
  assert.ok(await page.locator('section#add').isVisible());
  assert.equal(await page.locator('#extraTools').evaluate(x=>x.open),true,'direct addition route opens the secondary menu');
  assert.equal(await page.locator('#ap').inputValue(),addDraftBefore,'existing add draft retained');
  await page.locator('[data-tab="pretrade"]').click();
  // Restore this scenario's pre-existing collapsed menu before the old navigation tests.
  await page.locator('#extraTools > summary').click();
  assert.equal(await page.locator('#extraTools').evaluate(x=>x.open),false,'return to prior collapsed menu state');
  assert.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'4900');
  assert.equal(await page.locator('#pretradeForm [name="qty"]').inputValue(),'100');
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'4700');
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),additionRaw,'addition route only, no persisted changes');
  // RC36 selects a theme earlier for the comparison: a candidate tap adds a
  // second tag rather than replacing the explicit order draft. Verify both
  // tags and their pressed state, then explicitly reduce to the old single
  // selection baseline without relaxing the original assertion.
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体','addition navigation preserves the explicit order theme');
  assert.equal(await page.locator('#pretradeThemePicker').inputValue(),'半導体');
  await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'光通信',exact:true}).click();
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体、光通信','deliberate code candidate adds a second theme');
  assert.equal(await page.locator('#pretradeThemePicker').inputValue(),'','single-value picker does not misrepresent a multi-theme selection');
  assert.equal(await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'半導体',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'光通信',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#pretradeSelectedThemes button').count(),2);
  await page.locator('#pretradeSelectedThemes').getByRole('button',{name:'半導体を解除'}).click();
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'光通信','only the explicit remaining theme is retained');
  assert.equal(await page.locator('#pretradeThemePicker').inputValue(),'光通信','code candidate selected deliberately');
  assert.equal(await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'半導体',exact:true}).getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'光通信',exact:true}).getAttribute('aria-pressed'),'true');
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),additionRaw,'explicit theme draft editing does not persist account/settings');
  await page.locator('#pretradeForm [name="securityCode"]').fill('6857');
  assert.equal(await page.locator('#pretradeThemePicker').inputValue(),'','changed security clears old theme');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体','one tap registered theme');
  assert.ok(await page.locator('#pretradeThemePicker option').count()>=38,'standard theme library plus custom choice');
  await page.locator('#pretradeThemePicker').selectOption('__custom__');
  assert.equal(await page.locator('#pretradeCustomTheme').isVisible(),true,'custom theme explicitly selected');
  await page.locator('#pretradeForm [name="theme"]').fill('独自テーマ');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  assert.equal(await page.locator('#pretradeCustomTheme').isVisible(),false,'standard theme hides custom input');
  await page.locator('#pretradeAddTheme').selectOption('光通信');
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体、光通信','second theme added');
  await page.locator('#pretradeAddTheme').selectOption('半導体');
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体、光通信','duplicate theme ignored');
  await page.getByRole('button',{name:'光通信を解除',exact:true}).click();
  assert.equal(await page.locator('#pretradeForm input[name="theme"]').inputValue(),'半導体','individual theme removed');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  assert.equal(await page.locator('#pretradeForm input[name="qty"]').inputValue(),'100','one tap quantity');
  await page.locator('[data-stop-percent="3"]').click();
  assert.equal(await page.locator('#pretradeForm input[name="stop"]').inputValue(),'4850','one-tap stop');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('まずここを確認'),'primary risk focus visible');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('39,250円'),'gap loss visible without opening details');
  assert.equal(await page.locator('#pretradeFocus .risk-gauge').count(),2,'both budget gauges visible');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('20.0% → 35.0%'),'theme before-after usage visible');
  assert.equal(await page.locator('#pretradeFocus .risk-existing').count(),2,'existing and incremental gauge segments');
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('残り 65,000円'),'remaining theme budget visible');
  const headline=await page.locator('#pretradeResult h3').textContent();
  assert.ok(headline.includes('損失予算内'),name+' budget result '+headline);
  assert.ok((await page.locator('#pretradeFocus').innerText()).includes('15,000円'),'new-order risk correct');
  assert.equal(await page.locator('#pretradeMiniStatus').isVisible(),false,'duplicate mini summary hidden');
  await page.waitForFunction(()=>!GuardedStorage.isBusy());
  const eventRaw=await page.evaluate(async()=>{
   const r=await GuardedStorage.readConsistent();if(!r.valid||!r.coherent)throw Error('synthetic event baseline unverified');
   return ['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k));
  });
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/未確認/);
  await page.locator('#pretradeRewardPanel > summary').click();
  await page.locator('[name="plannedTarget"]').fill('5300');
  assert.match(await page.locator('#pretradeRewardResult').innerText(),/利確時の想定利益[\s\S]*30,000/);
  assert.match(await page.locator('#pretradeRewardResult').innerText(),/1 : 2\.000/);
  assert.equal(await page.locator('#pretradeResult h3').textContent(),headline,'target scenario does not change numeric risk headline');
  await page.locator('[name="plannedTarget"]').fill('4800');
  assert.match(await page.locator('#pretradeRewardResult').innerText(),/買いなら建値より上/);
  await page.locator('[name="plannedTarget"]').fill('5300');
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),eventRaw,'target only scenario does not write storage');
  await page.locator('#pretradeRewardPanel > summary').click();
  await page.locator('#pretradeEventPanel > summary').click();
  // A browser-restored field value alone is not a session observation.
  await page.evaluate(()=>{
   const f=document.querySelector('#pretradeForm');f.elements.namedItem('eventStatus').value='none-in-checked-scope';
   document.dispatchEvent(new Event('trade-risk-period-change'));
  });
  assert.equal(await page.locator('#pretradeForm [name="eventStatus"]').inputValue(),'unknown','unverified history-restored selection cleared');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/未確認/);
  await page.locator('#pretradeForm [name="eventStatus"]').selectOption('scheduled');
  await page.evaluate(()=>{
   const f=document.querySelector('#pretradeForm');f.elements.namedItem('eventStatus').value='none-in-checked-scope';
   document.dispatchEvent(new Event('trade-risk-period-change'));
  });
  assert.equal(await page.locator('#pretradeForm [name="eventStatus"]').inputValue(),'scheduled','valid session observation remains authoritative after redraw');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/予定あり/);
  assert.match(await page.locator('#pretradeEventNotice').innerText(),/ギャップ/);
  assert.equal(await page.locator('#pretradeResult h3').textContent(),headline,'event reminder does not upgrade or hide numeric budget');
  await page.locator('#pretradeForm [name="eventStatus"]').selectOption('none-in-checked-scope');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/確認範囲で予定なし/);
  assert.match(await page.locator('#pretradeEventNotice').innerText(),/保証しません/);
  await page.locator('#pretradeForm [name="eventStatus"]').selectOption('scheduled');
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),eventRaw,'event reminder makes no persistent write');
  await page.locator('#pretradeEventPanel > summary').click();

  await page.locator('#pretradeQtyPicker').selectOption('1000');
  assert.ok(await page.locator('#pretradeFocus .risk-scenarios').isVisible(),'quantity comparison visible');
  await page.getByRole('button',{name:'登録値固定で800株を再計算',exact:true}).click();
  assert.equal(await page.locator('#pretradeQtyPicker').inputValue(),'800','comparison updates picker');
  await page.locator('#pretradeQtyPicker').selectOption('600');
  assert.ok((await page.locator('#pretradeResult h3').textContent()).includes('損失予算を超過'),name+' theme cap exceeded');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/予定あり/,'known event remains separate from budget breach');
  assert.equal(await page.locator('[name="plannedTarget"]').inputValue(),'5300','changing quantity does not change profit-price hypothesis');
  assert.match(await page.locator('#pretradeRewardResult').textContent(),/180,000/,'profit scenario quantity recalculates despite known budget breach');
  const reduce=page.getByRole('button',{name:'登録値・通常予算の上限 500株で再計算',exact:true});
  assert.equal(await reduce.isVisible(),true,'complete over-budget scenario offers theoretical reduction');
  await reduce.click();
  const afterReduction=await page.locator('#pretradeForm input[name="qty"]').inputValue();
  if(afterReduction!=='500'){
   console.log('DEBUG reduction',name,JSON.stringify({afterReduction,errors,
    inputs:await page.evaluate(()=>[...document.querySelectorAll('#pretradeForm [name="qty"]')].map(x=>({tag:x.tagName,type:x.type,value:x.value}))),
    headline:await page.locator('#pretradeResult h3').textContent()}));
  }
  assert.equal(afterReduction,'500','reduce action updates simulated quantity only');
  assert.ok(!(await page.locator('#pretradeResult h3').textContent()).includes('超過'),'recomputed risk budget now within cap');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  const screenshotDir=path.join(root,'mobile-artifacts');fs.mkdirSync(screenshotDir,{recursive:true});
  await page.screenshot({path:path.join(screenshotDir,name+'-pretrade.png'),fullPage:true});
  await page.locator('#pretradeForm [name="securityCode"]').fill('8035');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/未確認/,'new security resets event review');
  assert.equal(await page.locator('[name="plannedTarget"]').inputValue(),'','new security clears target plan');
  await page.evaluate(()=>{document.querySelector('[name="plannedTarget"]').value='5300';window.dispatchEvent(new Event('pageshow'));});
  assert.equal(await page.locator('[name="plannedTarget"]').inputValue(),'','history-restored target value alone cannot restore session plan');
  for(const field of ['entry','qty','stop','theme'])assert.equal(await page.locator('#pretradeForm [name="'+field+'"]').inputValue(),'','security change clears '+field);
  await page.locator('#pretradeEventPanel > summary').click();await page.locator('#pretradeForm [name="eventStatus"]').selectOption('scheduled');
  await page.locator('#pretradeEventPanel > summary').click();
  await page.locator('#pretradeRewardPanel > summary').click();
  await page.locator('[name="plannedTarget"]').fill('5300');
  await page.locator('#pretradeRewardPanel > summary').click();
  await page.locator('#pretradeNewOrder').click();
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/未確認/,'new order resets event review');
  assert.equal(await page.locator('[name="plannedTarget"]').inputValue(),'','new order resets target even without ready price');
  for(const field of ['entry','qty','stop','theme'])assert.equal(await page.locator('#pretradeForm [name="'+field+'"]').inputValue(),'','next order clears '+field);
  assert.equal(await page.locator('#pretradeForm [name="account"]').inputValue(),'husband','account stays');
  assert.equal(await page.locator('#pretradeForm [name="direction"]').inputValue(),'long','direction stays');
  await page.locator('#pretradeForm [name="entry"]').fill('9999');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeEventPanel > summary').click();await page.locator('#pretradeForm [name="eventStatus"]').selectOption('scheduled');
  await page.locator('#pretradeEventPanel > summary').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('wife');
  assert.match(await page.locator('#pretradeEventSummary').innerText(),/未確認/,'account change resets event review');
  assert.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'','switch account clears draft price');
  assert.equal(await page.locator('#pretradeForm [name="theme"]').inputValue(),'','switch account clears draft theme');
  const choices=await page.locator('#pretradeThemes option').evaluateAll(xs=>xs.map(x=>x.value));
  assert.ok(choices.includes('防衛')&&choices.includes('半導体')&&choices.includes('光通信'),'standard themes available for every account');
  await page.locator('[data-direction-pick="short"]').click();
  await page.locator('#pretradeForm [name="entry"]').fill('5000');
  await page.locator('[data-stop-percent="5"]').click();
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'5250','sell stop above entry');
  if(!await page.locator('[data-tab="home"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="home"]').click();
  assert.equal(await page.locator('section#home').isVisible(),true,'navigation to home works');
  await page.locator('[data-tab="pretrade"]').click();
  assert.equal(await page.locator('section#pretrade').isVisible(),true,'navigation back works');
  if(await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  await page.locator('#extraTools summary').click();
  if(!await page.locator('[data-tab="position"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="position"]').click();
  assert.equal(await page.locator('section#position').isVisible(),true,'secondary navigation works');
  assert.equal(await page.locator('#extraTools').evaluate(x=>x.open),true,'secondary menu stays open');
  if(!await page.locator('[data-tab="add"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="add"]').click();
  await page.locator('#adirection').selectOption('buy');
  for(const [id,value] of [['ap','100'],['aq','100'],['bp','90'],['bq','100'],['astop','80']])await page.locator('#'+id).fill(value);
  assert.match(await page.locator('#addResult').innerText(),/以前の撤退条件[\s\S]*未確認/);
  assert.match(await page.locator('#addResult').innerText(),/同じ新撤退価格の仮定/);
  await page.waitForFunction(()=>!GuardedStorage.isBusy());
  const priorRaw=await page.evaluate(async()=>{const r=await GuardedStorage.readConsistent();if(!r.valid||!r.coherent)throw Error('prior-stop baseline unverified');return ['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k));});
  await page.locator('[name="priorAddStop"]').fill('95');
  assert.match(await page.locator('#addResult').innerText(),/撤退条件[\s\S]*不利に変更/);
  assert.match(await page.locator('#addResult').innerText(),/以前の条件からの合計損失増減[\s\S]*2,500/);
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),priorRaw,'prior-stop input is hypothetical and not stored');
  await page.locator('#adirection').selectOption('sell');
  assert.equal(await page.locator('[name="priorAddStop"]').inputValue(),'','changed underlying direction invalidates prior stop');
  assert.match(await page.locator('#addResult').innerText(),/以前の撤退条件[\s\S]*未確認/);
  await page.evaluate(()=>{document.querySelector('[name="priorAddStop"]').value='95';window.dispatchEvent(new Event('pageshow'));});
  assert.equal(await page.locator('[name="priorAddStop"]').inputValue(),'','browser-restored prior stop is not accepted');
  await page.locator('[data-tab="pretrade"]').click();
  assert.equal(await page.locator('section#pretrade').isVisible(),true,'can return to primary navigation');
  await page.locator('[data-tab="portfolio"]').click();
  // Confirm that a checkbox alone is no longer enough to attest to SBI completeness.
  const recap=page.locator('#accountsList > .result').first();
  await recap.locator('details summary').click();
  const countInput=recap.locator('input[data-sbi-field="count"]');
  const principalInput=recap.locator('input[data-sbi-field="principal"]');
  await countInput.fill('2');await principalInput.fill('500000');
  let mismatchAlert='';
  page.once('dialog',async dialog=>{mismatchAlert=dialog.message();await dialog.accept();});
  await recap.getByRole('button',{name:'件数・建代金を照合する'}).click();
  assert.ok(mismatchAlert.includes('件数'),name+' mismatch blocks reconciliation');
  await countInput.fill('1');await principalInput.fill('500000');
  page.once('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept();});
  await recap.getByRole('button',{name:'件数・建代金を照合する'}).click();
  await page.waitForFunction(()=>!document.querySelector('main').inert);
  const recorded=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts[0].reconciliationEvidence);
  assert.equal(recorded.count,1,'SBI count evidence recorded only after matching confirmation');
  assert.equal(recorded.principal,500000,'SBI principal evidence recorded');
  // A manual aggregate duplicate is rejected before saving.
  await page.locator('[data-tab="portfolio"]').click();
  const manual=page.locator('#positionForm');
  await manual.locator('[name="account"]').selectOption('husband');
  await manual.locator('[name="name"]').fill('銘柄A');
  await manual.locator('[name="theme"]').fill('半導体');
  await manual.locator('[name="kind"]').selectOption('long');
  await manual.locator('[name="entry"]').fill('5000');
  await manual.locator('[name="current"]').fill('5100');
  await manual.locator('[name="qty"]').fill('100');
  let rejectText='';
  page.once('dialog',async d=>{rejectText=d.message();await d.accept();});
  await manual.locator('button').click();
  assert.ok(rejectText.includes('二重')||rejectText.includes('同じ口座'),name+' manual duplicate was blocked');
  const storedCount=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.length);
  assert.equal(storedCount,2,'blocked manual duplicate did not persist');
  await page.locator('[data-tab="pretrade"]').click();
  // On-device data may already be corrupted by previous imports. Verify
  // the headline never reports a clean safe result for duplicate lots.
  await page.evaluate(async()=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const data=JSON.parse(JSON.stringify(original));
   const x=data.positions.find(p=>p.account==='husband');
   data.positions.push({...x,id:'badDuplicate',lotKey:'2026-A'});
   if(!StopHistoryIntegration.onPortfolioChange(original,data).valid)throw Error('synthetic history setup failed');if(!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(data)})).valid)throw Error('synthetic fixture setup failed');
  });
  await page.reload({waitUntil:'load'});
  await page.locator('[data-tab="pretrade"]').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  const verdict=await page.locator('#pretradeResult h3').textContent();
  assert.ok(!verdict.includes('登録値では損失予算内'),name+' corrupted holdings cannot show clean budget within');
  const warningText=await page.locator('#pretradeResult').innerText();
  assert.ok(warningText.includes('重複'),name+' duplicate holdings warning: '+warningText.slice(0,750));
  assert.equal(await page.getByRole('button',{name:'建玉・口座データを確認'}).isVisible(),true,'actionable warning shortcut visible');
  await page.getByRole('button',{name:'建玉・口座データを確認'}).click();
  assert.equal(await page.locator('section#portfolio').isVisible(),true,'warning shortcut goes to holdings');
  await page.screenshot({path:path.join(screenshotDir,name+'-duplicate-warning.png'),fullPage:true});
  // Positive credit principal with no registered credit rows must not
  // silently become a clean cash-order risk verdict. Other account stays intact.
  await page.evaluate(async()=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const data=JSON.parse(JSON.stringify(original));
   data.positions=data.positions.filter(p=>p.id!=='badDuplicate').map(p=>p.account==='husband'?{...p,kind:'cash'}:p);
   if(!StopHistoryIntegration.onPortfolioChange(original,data).valid)throw Error('synthetic history setup failed');if(!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(data)})).valid)throw Error('synthetic fixture setup failed');
  });
  await page.reload({waitUntil:'load'});
  await page.locator('[data-tab="pretrade"]').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('[data-direction-pick="cash"]').click();
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  assert.equal(await page.locator('#pretradeResult h3').textContent(),'情報不足で未判定','cash order with missing credit rows remains unverified');
  assert.ok((await page.locator('#pretradeResult').innerText()).includes('信用建玉が未登録'),'missing credit warning visible');
  assert.equal(await page.locator('#pretradeFocus .risk-scenarios').count(),0,'no stock sizing suggestion for incomplete account');
  if(!await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="dashboard"]').click();
  assert.ok((await page.locator('#dashboardAlerts').innerText()).includes('信用建玉が未登録の矛盾 1口座'),'dashboard flags missing credit coverage');
  assert.ok((await page.locator('#dashboardAudit').innerText()).includes('信用建玉が未登録'),'readiness flags missing credit coverage');
  assert.ok((await page.locator('#qualityReport').innerText()).includes('信用建玉が未登録'),'quality flags missing credit coverage');
  assert.equal(await page.locator('#dashboardAccounts > .result').first().locator('.metric').filter({hasText:'口座リスク予算超過'}).locator('b').innerText(),'未判定','account dashboard cannot report clean budget');
  await page.locator('#dashboardScope').selectOption('wife');
  assert.ok(!(await page.locator('#dashboardAlerts').innerText()).includes('信用建玉が未登録の矛盾 1口座'),'other account isolated');
  assert.match(await page.locator('#dashboardPriority').innerText(),/2口座/,'priority remains global even when detail filter is a single account');
  assert.match(await page.locator('#dashboardPriority').innerText(),/信用建玉が未登録/,'global priority retains another account warning');

  // Scope selection uses the ordinary asynchronous settings save. Take the
  // read-only proximity baseline only after that unrelated write commits.
  await page.waitForFunction(()=>{
    const saved=JSON.parse(localStorage.getItem('trade-risk-v01')||'{}');
    return saved.dashboardScope==='wife'&&!GuardedStorage.isBusy();
  });
  const beforeProximity=await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k)));
  assert.match(await page.locator('#dashboardStopProximity').innerText(),/距離未設定/);
  await page.locator('#dashboardStopDistance').fill('6');
  assert.match(await page.locator('#dashboardStopProximity').innerText(),/銘柄B/);
  assert.match(await page.locator('#dashboardStopProximity').innerText(),/接近（登録値）/);
  assert.doesNotMatch(await page.locator('#dashboardStopProximity').innerText(),/銘柄A/);
  await page.locator('#dashboardStopDistance').fill('0.009');
  assert.match(await page.locator('#dashboardStopProximity').innerText(),/距離未設定・不正/,'below the displayed minimum remains unconfigured');
  await page.locator('#dashboardStopDistance').fill('1');
  assert.match(await page.locator('#dashboardStopProximity').innerText(),/指定幅外（登録時点） 1件/);
  assert.doesNotMatch(await page.locator('#dashboardStopProximity').innerText(),/銘柄B/);
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),beforeProximity,'distance input is read-only');
  // A different setting really commits, without including the transient threshold.
  await page.locator('#dashboardShock').fill('11');
  await page.waitForFunction(previous=>{
    const saved=JSON.parse(localStorage.getItem('trade-risk-v01')||'{}');
    return saved.dashboardShock==='11'&&!Object.hasOwn(saved,'dashboardStopDistance')&&!Object.hasOwn(saved,'bulkPriceTime')&&localStorage.getItem('trade-risk-revision:trade-risk-v01')!==previous&&!GuardedStorage.isBusy();
  },beforeProximity[3]);
  assert.equal(await page.locator('#dashboardStopDistance').inputValue(),'1','transient threshold remains only in the current UI');
  const revision11=await page.evaluate(()=>localStorage.getItem('trade-risk-revision:trade-risk-v01'));
  await page.locator('#dashboardShock').fill('10');
  await page.waitForFunction(previous=>{
    const saved=JSON.parse(localStorage.getItem('trade-risk-v01')||'{}');
    return saved.dashboardShock==='10'&&!Object.hasOwn(saved,'dashboardStopDistance')&&!Object.hasOwn(saved,'bulkPriceTime')&&localStorage.getItem('trade-risk-revision:trade-risk-v01')!==previous&&!GuardedStorage.isBusy();
  },revision11);
  // Keep the transient threshold populated across other tab operations and reload.
  if(!await page.locator('[data-tab="home"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="home"]').click();
  assert.ok((await page.locator('#homeIssues').innerText()).includes('信用建玉が未登録'),'home shows missing credit issue');
  if(!await page.locator('[data-tab="stress"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="stress"]').click();
  await page.locator('#stressAccount').selectOption('husband');
  await page.waitForFunction(()=>!GuardedStorage.isBusy());
  assert.equal(await page.evaluate(()=>Object.hasOwn(JSON.parse(localStorage.getItem('trade-risk-v01')||'{}'),'dashboardStopDistance')),false,'other settings save must not include transient threshold');
  assert.ok((await page.locator('#portfolioSummary').innerText()).includes('信用建玉が未登録'),'portfolio summary warns on missing credit rows');
  assert.ok((await page.locator('#marginSummary').innerText()).includes('信用建玉が未登録'),'portfolio margin summary gate');
  // An explicit malformed credit document with zero registered credit rows
  // is not evidence of zero credit, and cannot be laundered by restoration.
  await page.evaluate(async()=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const data=JSON.parse(JSON.stringify(original));
   const h=data.accounts.find(a=>a.id==='husband');h.margin={...h.margin,principal:-1};h.reconciledAt=null;h.reconciliationEvidence=null;
   if(!StopHistoryIntegration.onPortfolioChange(original,data).valid)throw Error('synthetic history setup failed');if(!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(data)})).valid)throw Error('synthetic malformed credit setup failed');
  });
  await page.reload({waitUntil:'load'});
  assert.equal(await page.locator('#dashboardStopDistance').inputValue(),'','transient threshold not hydrated after first reload');
  await page.locator('[data-tab="pretrade"]').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('[data-direction-pick="cash"]').click();
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  assert.equal(await page.locator('#pretradeResult h3').textContent(),'情報不足で未判定');
  assert.match(await page.locator('#pretradeResult').innerText(),/不明・不正/);
  assert.equal(await page.locator('#pretradeFocus .risk-scenarios').count(),0);
  if(!await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="dashboard"]').click();
  await page.locator('#dashboardScope').selectOption('all');
  assert.match(await page.locator('#dashboardAudit').innerText(),/不明・不正/);
  assert.match(await page.locator('#qualityReport').innerText(),/不明・不正/);
  await page.locator('[data-tab="settings"]').evaluate(b=>b.click());
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').dashboardScope==='all'&&!GuardedStorage.isBusy());
  const malformedBackup=await page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const h=s.accounts.find(a=>a.id==='husband');h.margin=null;h.reconciliationEvidence={count:0,principal:'不明'};
   return {portfolioRaw:localStorage.getItem('trade-risk-portfolio-v1'),settingsRaw:localStorage.getItem('trade-risk-v01'),restore:JSON.stringify({format:'trade-risk-backup',version:1,portfolio:s,settings:null})};
  });
  await page.locator('#backupFile').setInputFiles({name:'invalid-credit-synthetic.json',mimeType:'application/json',buffer:Buffer.from(malformedBackup.restore)});
  await page.locator('#backupImport').click();
  await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('復元できません'));
  assert.match(await page.locator('#backupStatus').innerText(),/信用資料/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('trade-risk-portfolio-v1')),malformedBackup.portfolioRaw);
  assert.equal(await page.evaluate(()=>localStorage.getItem('trade-risk-v01')),malformedBackup.settingsRaw);
  // A positive historical reconciliation is not erased by ordinary
  // holding edits, even when no margin document survives.
  await page.evaluate(async()=>{
   const prior=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const next=JSON.parse(JSON.stringify(prior));
   const h=next.accounts.find(a=>a.id==='husband');h.margin=null;h.reconciledAt=new Date().toISOString();h.reconciliationEvidence={source:'manual-comparison',count:1,principal:500000,verifiedAt:h.reconciledAt};
   if(!StopHistoryIntegration.onPortfolioChange(prior,next).valid||!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(next)})).valid)throw Error('synthetic historic evidence setup failed');
  });
  await page.reload({waitUntil:'load'});
  await page.locator('[data-tab="portfolio"]').click();
  await page.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();
  await page.locator('#positionForm [name="theme"]').fill('半導体、合成追加');
  await page.locator('#positionForm button.primary').click();
  await page.waitForFunction(()=>{
   const s=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));
   return s.positions.find(p=>p.account==='husband').theme==='半導体、合成追加'&&!GuardedStorage.isBusy();
  });
  const retained=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband'));
  assert.equal(retained.reconciledAt,null);assert.equal(retained.reconciliationEvidence.principal,500000,'ordinary edit retains prior credit data');
  await page.locator('[data-tab="pretrade"]').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('[data-direction-pick="cash"]').click();
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  assert.equal(await page.locator('#pretradeResult h3').textContent(),'情報不足で未判定');
  if(!await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  if(!await page.locator('[data-tab="stress"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="stress"]').click();
  await page.locator('#stressAccount').selectOption('husband');
  for(const [name,val] of Object.entries({effective:50000,principal:0,collateral:0,threshold:20}))await page.locator('#marginForm [name="'+name+'"]').fill(String(val));
  await page.locator('#marginForm button.primary').click();
  await page.waitForFunction(()=>{
   const a=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband');
   return a.margin?.principal===0&&!GuardedStorage.isBusy();
  });
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband').reconciliationEvidence.principal),500000,'margin editing alone does not erase positive evidence');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband').creditHistoryRequired),true,'prior credit requires explicit reconciliation');
  // A legitimate older cash-only file may lack today's outstanding credit
  // marker. The real restore path must carry it for the same account ID.
  const earlierFile=await page.evaluate(()=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const target=structuredClone(original);
   const h=target.accounts.find(a=>a.id==='husband');delete h.creditHistoryRequired;h.margin=null;h.marginUpdatedAt=null;h.reconciledAt=null;h.reconciliationEvidence=null;
   return JSON.stringify(BackupCore.make(target,JSON.parse(localStorage.getItem('trade-risk-v01')||'{}')));
  });
  await page.locator('[data-tab="settings"]').evaluate(b=>b.click());
  await page.locator('#backupFile').setInputFiles({name:'old-cash-only-synthetic.json',mimeType:'application/json',buffer:Buffer.from(earlierFile)});
  page.once('dialog',d=>d.accept());
  await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),page.locator('#backupImport').click()]);
  await page.waitForLoadState('load');await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  const afterOlder=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')));
  assert.equal(afterOlder.accounts.find(a=>a.id==='husband').creditHistoryRequired,true,'same-ID old restore keeps current historical credit requirement');
  assert.equal(afterOlder.accounts.find(a=>a.id==='husband').margin,null,'old file margin replaces previous values, only marker survives');
  const currentQuoteTime=await page.evaluate(()=>{const d=new Date(Date.now()-60000);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);});
  await page.locator('[data-tab="portfolio"]').click();
  await page.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();
  await page.locator('#positionForm [name="quoteObservation"]').fill(currentQuoteTime);
  await page.locator('#positionForm button.primary').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='husband').quoteSource==='manual-confirmation'&&!GuardedStorage.isBusy());
  assert.equal(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));return Portfolio.creditReconciliation(s.accounts.find(a=>a.id==='husband'),s.positions).valid;}),false,'fresh price alone after old restore cannot clear credit requirement');
  if(!await page.locator('#extraTools').evaluate(x=>x.open))await page.locator('#extraTools > summary').click();
  if(!await page.locator('[data-tab="stress"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="stress"]').click();
  await page.locator('#stressAccount').selectOption('husband');
  for(const [name,val] of Object.entries({effective:50000,principal:0,collateral:0,threshold:20}))await page.locator('#marginForm [name="'+name+'"]').fill(String(val));
  await page.locator('#marginForm button.primary').click();
  await page.waitForFunction(()=>{
   const a=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband');
   return a.margin?.principal===0&&!GuardedStorage.isBusy();
  });
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband').creditHistoryRequired),true,'zero margin alone after old restore remains unverified');

  await page.locator('[data-tab="portfolio"]').click();
  const zeroDetails=page.locator('#accountsList > .result').first().locator('details');
  await zeroDetails.locator('summary').click();
  await zeroDetails.locator('[data-sbi-field="count"]').fill('0');await zeroDetails.locator('[data-sbi-field="principal"]').fill('0');
  page.once('dialog',d=>d.accept());
  await zeroDetails.getByRole('button',{name:'件数・建代金を照合する'}).click();
  await page.waitForFunction(()=>{
   const a=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband');
   return a.reconciliationEvidence?.count===0&&a.reconciliationEvidence?.principal===0&&a.reconciledAt&&!GuardedStorage.isBusy();
  });
  assert.equal(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));return Portfolio.creditReconciliation(s.accounts.find(a=>a.id==='husband'),s.positions).valid;}),true,'explicit zero reconciliation clears old positive evidence');
  assert.equal(await page.evaluate(()=>Object.hasOwn(JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).accounts.find(a=>a.id==='husband'),'creditHistoryRequired')),false,'explicit zero reconciliation clears historical marker');
  // Quote freshness is independent from metadata edits. Use a synthetic
  // 48h-old cash holding and a second account as an isolation control.
  const oldQuote=new Date(Date.now()-48*3600000).toISOString();
  await page.evaluate(async oldQuote=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const data=JSON.parse(JSON.stringify(original));
   const h=data.accounts.find(a=>a.id==='husband');h.margin=null;h.reconciledAt=null;h.reconciliationEvidence=null;
   Object.assign(data.positions.find(p=>p.account==='husband'),{updatedAt:oldQuote,quoteObservedAt:oldQuote,quoteSource:'manual-confirmation'});
   if(!StopHistoryIntegration.onPortfolioChange(original,data).valid)throw Error('synthetic history setup failed');if(!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(data)})).valid)throw Error('synthetic fixture setup failed');
  },oldQuote);
  await page.reload({waitUntil:'load'});
  assert.equal(await page.locator('#dashboardStopDistance').inputValue(),'','transient threshold not hydrated after reload');
  const secondBefore=await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='wife')));
  const editHolding=async updates=>{
   await page.locator('[data-tab="portfolio"]').click();
   await page.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();
   for(const [key,value] of Object.entries(updates))await page.locator('#positionForm [name="'+key+'"]').fill(value);
   await page.locator('#positionForm button.primary').click();
   await page.waitForFunction(()=>!document.querySelector('main').inert);
   return page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='husband'));
  };
  const quoteOrder=async()=>{
   await page.locator('[data-tab="pretrade"]').click();
   await page.locator('#pretradeForm [name="account"]').selectOption('husband');
   await page.locator('[data-direction-pick="cash"]').click();
   await page.locator('#pretradeThemePicker').selectOption('半導体');
   await page.locator('#pretradeForm [name="entry"]').fill('5000');
   await page.locator('#pretradeQtyPicker').selectOption('100');
   await page.locator('[data-stop-percent="3"]').click();
   return page.locator('#pretradeResult h3').textContent();
  };
  const edited=await editHolding({theme:'半導体、光通信',stop:'4950'});
  assert.equal(edited.quoteObservedAt,oldQuote,'metadata edit keeps real 48h-old quote');
  assert.ok(edited.updatedAt>oldQuote,'editing time advances independently');
  assert.equal(await quoteOrder(),'情報不足で未判定','metadata edit cannot make old quote fresh');
  assert.ok((await page.locator('#pretradeResult').innerText()).includes('価格時点'),'real price time warning');
  const changed=await editHolding({current:'5150'});
  assert.equal(changed.quoteSource,null,'price changed without observation invalidates provenance');
  assert.equal(changed.quoteObservedAt,null,'price changed cannot inherit timestamp');
  assert.equal(await quoteOrder(),'情報不足で未判定','unobserved price change remains unverified');
  // Legacy updatedAt is also never trusted, even if apparently recent.
  await page.evaluate(async()=>{
   const original=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));const d=JSON.parse(JSON.stringify(original));const p=d.positions.find(p=>p.account==='husband');delete p.quoteObservedAt;delete p.quoteSource;if(!StopHistoryIntegration.onPortfolioChange(original,d).valid)throw Error('synthetic history setup failed');if(!(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(d)})).valid)throw Error('synthetic fixture setup failed');
  });
  await page.reload({waitUntil:'load'});
  assert.equal(await quoteOrder(),'情報不足で未判定','legacy recent edit timestamp cannot establish price provenance');
  const localTime=await page.evaluate(()=>{const d=new Date(Date.now()-2*60000);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);});
  const confirmed=await editHolding({quoteObservation:localTime});
  assert.equal(confirmed.quoteSource,'manual-confirmation','explicit observed time sets provenance');
  assert.ok(confirmed.quoteObservedAt&&confirmed.quoteObservedAt!==confirmed.updatedAt,'explicit observed time distinct from edit');
  assert.equal(await quoteOrder(),'登録値では損失予算内／現在未確認','registered quote restores reference arithmetic, not current verification');
  await page.locator('[data-tab="portfolio"]').click();
  await page.locator('#bulkPricePanel > summary').click();
  await page.locator('#bulkPriceAccount').selectOption('husband');
  await page.locator('#bulkPriceRows [data-price-id="h1"]').fill('5160');
  const bulkTime=await page.evaluate(()=>{const d=new Date(Date.now()-60000);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);});
  await page.locator('#bulkPriceTime').fill(bulkTime);
  // A newly pasted list is a distinct price observation; even the previous
  // entered time must not be silently reused.
  await page.locator('#bulkPricePanel details > summary').click();
  await page.locator('#bulkPricePaste').fill('5803,5160');
  const beforePaste=await page.evaluate(()=>localStorage.getItem('trade-risk-portfolio-v1'));
  await page.locator('#bulkPriceFill').click();
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'','new pasted list clears previous quote time');
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/未入力[0-9]+件/);
  await page.locator('#bulkPriceSave').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('trade-risk-portfolio-v1')),beforePaste,'list without its own time cannot save');
  // Invalid replacement must discard both the old candidate and its time.
  await page.locator('#bulkPriceTime').fill(bulkTime);
  await page.locator('#bulkPricePaste').fill('5803,5170\n5803,5180');
  assert.equal(await page.locator('#bulkPriceRows [data-price-id="h1"]').inputValue(),'','replacement text alone discards candidate');
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'','replacement text alone discards time');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  await page.locator('#bulkPriceFill').click();
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/重複コード/);
  assert.equal(await page.locator('#bulkPriceRows [data-price-id="h1"]').inputValue(),'','invalid replacement cannot retain prior draft');
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'','invalid replacement clears time');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  await page.locator('#bulkPriceSave').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('trade-risk-portfolio-v1')),beforePaste,'invalid replacement plus new time cannot save old price');
  // A decimal text can be inside the absolute range yet round to a
  // different in-range Number. Reject both paste and manual candidate.
  const precisionKeys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
  const precisionRaw=()=>page.evaluate(async keys=>{await GuardedStorage.readConsistent();return keys.map(k=>localStorage.getItem(k));},precisionKeys);
  const precisionBefore=await precisionRaw();
  await page.locator('#bulkPricePaste').fill('5803,900719925474.0987');
  await page.locator('#bulkPriceFill').click();
  assert.equal(await page.locator('#bulkPriceRows [data-price-id="h1"]').inputValue(),'');
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'');
  assert.deepEqual(await precisionRaw(),precisionBefore,'non-roundtripping pasted list rejects all four persisted keys');
  await page.locator('#bulkPriceRows [data-price-id="h1"]').fill('900719925474.0987');
  // Price observation time now belongs only to this candidate and must
  // not write settings, even before the later rejected update.
  await page.locator('#bulkPriceTime').fill(bulkTime);
  const manualPrecisionBefore=await precisionRaw();
  assert.deepEqual(manualPrecisionBefore,precisionBefore,'explicit time draft itself writes none of four keys');
  await page.locator('#bulkPriceSave').click();
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/価格/);
  assert.deepEqual(await precisionRaw(),manualPrecisionBefore,'non-roundtripping manual price rejection writes none of four keys');
  await page.locator('#bulkPricePaste').fill('5803,5170\n5803,5180');
  await page.locator('#bulkPriceFill').click();
  // Explicit fresh hand input still works after a failed pasted list.
  await page.locator('#bulkPriceRows [data-price-id="h1"]').fill('5160');
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'','fresh manual candidate requires its own time');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  const silentBefore=await precisionRaw();
  await page.evaluate(async()=>{document.querySelector('#bulkPriceRows [data-price-id="h1"]').value='5191';await document.querySelector('#bulkPriceSave').onclick();});
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/時点を入力し直/);
  assert.deepEqual(await precisionRaw(),silentBefore,'unconfirmed DOM-only price does not inherit timestamp');
  await page.locator('#bulkPriceRows [data-price-id="h1"]').fill('5160');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  const expireBefore=await precisionRaw();
  await page.evaluate(async()=>{
   const originalNow=Date.now,originalConfirm=window.confirm;
   const observed=Date.parse(document.querySelector('#bulkPriceTime').value);
   try{Date.now=()=>observed+86400000-1000;window.confirm=()=>{Date.now=()=>observed+86400000+1000;return true;};await document.querySelector('#bulkPriceSave').onclick();}
   finally{Date.now=originalNow;window.confirm=originalConfirm;}
  });
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/確認中に価格時点が無効/);
  assert.equal(await page.locator('#bulkPriceTime').inputValue(),'');
  assert.equal(await page.locator('#bulkPriceRows [data-price-id="h1"]').inputValue(),'5160');
  assert.deepEqual(await precisionRaw(),expireBefore,'confirmation time expiry writes none of four keys');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  const confirmBefore=await precisionRaw();
  await page.evaluate(async()=>{
   const original=window.confirm;
   try{window.confirm=()=>{document.querySelector('#bulkPriceRows [data-price-id="h1"]').value='5190';return true;};await document.querySelector('#bulkPriceSave').onclick();}
   finally{window.confirm=original;}
  });
  assert.match(await page.locator('#bulkPriceInfo').innerText(),/確認中.*保存しません/);
  assert.equal(await page.locator('#bulkPriceRows [data-price-id="h1"]').inputValue(),'5190','changed draft preserved');
  assert.deepEqual(await precisionRaw(),confirmBefore,'changed confirmed price cannot write any of four keys');
  await page.locator('#bulkPriceRows [data-price-id="h1"]').fill('5160');
  await page.locator('#bulkPriceTime').fill(bulkTime);
  page.once('dialog',async d=>d.accept());
  await page.locator('#bulkPriceSave').click();
  await page.waitForFunction(()=>!document.querySelector('main').inert);
  const bulk=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='husband'));
  assert.equal(bulk.current,5160,'confirmed bulk quote writes price');
  assert.equal(bulk.quoteSource,'manual-confirmation','confirmed bulk price uses independent provenance');
  assert.ok(bulk.quoteObservedAt>confirmed.quoteObservedAt,'bulk observation time advances separately');
  // Candidate intentionally blocks the old remote OCR loader until an offline
  // audited bundle exists. Local text and manual draft routes still work.
  const outsideRequests=[];const trackRequest=r=>{if(!r.url().startsWith(url))outsideRequests.push(r.url());};page.on('request',trackRequest);
  if(!await page.locator('[data-tab="import"]').isVisible())await page.locator('#extraTools > summary').click();
  await page.locator('[data-tab="import"]').click();
  assert.equal(await page.locator('#importFiles').isDisabled(),true);
  assert.equal(await page.locator('#importScan').isDisabled(),true);
  await page.locator('#importAccount').selectOption('husband');
  await page.locator('#ocrText').fill('未解析の文字資料');
  assert.equal(await page.locator('#importAddRow').isDisabled(),true);
  await page.evaluate(()=>document.querySelector('#importAddRow').onclick());
  assert.equal(await page.locator('#importRows .importrow').count(),0);
  await page.locator('#ocrText').fill('');
  await page.locator('#importAddRow').click();
  assert.equal(await page.locator('#importRows .importrow').count(),1,'manual candidate available while OCR paused');
  await page.evaluate(()=>{
   const f=document.querySelector('#importFiles'),transfer=new DataTransfer();
   transfer.items.add(new File(['synthetic only'],'synthetic.png',{type:'image/png'}));f.files=transfer.files;
   f.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#importScan').dispatchEvent(new Event('click',{bubbles:true}));
  });
  assert.equal(await page.locator('#importRows .importrow').count(),1,'synthetic file event does not replace manual draft');
  assert.match(await page.locator('#importInfo').innerText(),/一時停止中/);
  assert.equal(await page.evaluate(()=>typeof window.Tesseract),'undefined','no OCR dependency loaded');
  assert.equal(await page.evaluate(()=>typeof SbiImageOcr),'undefined','paused image module not executed');
  await page.locator('#ocrText').fill('5803 現物 特定\n保有数量 200株\n取得単価 5,000円\n現在値 5,200円\n評価額 1,040,000円');
  page.once('dialog',async d=>d.accept()); // explicit replacement of prior manual candidate
  await page.locator('#importParse').click();
  assert.equal(await page.locator('#importRows .importrow').count(),1,'local text still produces one reviewable candidate');
  assert.match(await page.locator('#importRows').innerText(),/5803/);

  // Two recognizable rows within the same pasted document must never shrink
  // into one candidate or be silently totaled. Keep independent rows separate.
  await page.waitForFunction(()=>!GuardedStorage.isBusy());
  const repeatedBefore=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)])));
  const originalSource=await page.locator('#ocrText').inputValue();
  for(const raw of [originalSource+'\n'+originalSource,'信用建玉\n合成銘柄\n5803 買建 特定\n建株数 100株\n合成銘柄\n5803 買建 特定\n建株数 100株']){
   await page.locator('#ocrText').fill(raw);page.once('dialog',d=>d.accept());await page.locator('#importParse').click();
   assert.match(await page.locator('#importCount').innerText(),/認識 2行／重複等で全件保留 2行／0候補/);
   assert.equal(await page.locator('#importRows .importrow').count(),0);
   assert.equal(await page.locator('#importSave').isDisabled(),true);
   await page.locator('#importBlockedRows summary').click();
   assert.match(await page.locator('#importBlockedRows').innerText(),/認識順 1 \/ 2行（明細IDではない）[\s\S]*認識順 2 \/ 2行（明細IDではない）/);
   await page.evaluate(()=>document.querySelector('#importSave').onclick());
   assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)]))),repeatedBefore,'all duplicate source rows held without four-key writes');
  }
  await page.locator('#ocrText').fill('保有証券\n架空甲\n5803 現物 特定\n架空乙（コード欠落）\n保有数量 200株\n取得単価 3,000円\n現在値 2,800円\n評価額 560,000円');
  page.once('dialog',d=>d.accept());await page.locator('#importParse').click();
  assert.equal(await page.locator('#importRows .importrow').count(),0,'unknown next row cannot transfer its quantities to preceding code');
  assert.equal(await page.locator('#importSave').isDisabled(),true);
  assert.match(await page.locator('#importCount').innerText(),/未識別箇所/);
  await page.locator('#importBlockedRows summary').filter({hasText:'未識別箇所の確認'}).click();
  assert.match(await page.locator('#importBlockedRows').innerText(),/後続値は割り当てない/);
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)]))),repeatedBefore,'unknown source boundary does not persist anything');
  await page.locator('#ocrText').fill('保有証券\n架空\n5803 現物 特定\n保有数量 1株\n取得単価 900719925474.0987円\n現在値 100円');
  page.once('dialog',d=>d.accept());await page.locator('#importParse').click();
  assert.equal(await page.locator('#importRows .importrow').count(),0,'non-roundtripping original price holds whole source');
  assert.equal(await page.locator('#importSave').isDisabled(),true);
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)]))),repeatedBefore,'precision source cannot persist any guessed values');
  await page.locator('#ocrText').fill(originalSource+'\n'+originalSource+'\n7011 現物 特定\n保有数量 100株\n取得単価 1,000円\n現在値 1,200円');
  page.once('dialog',d=>d.accept());await page.locator('#importParse').click();
  assert.match(await page.locator('#importCount').innerText(),/認識 3行／重複等で全件保留 2行／1候補/);
  assert.match(await page.locator('#importRows').innerText(),/7011[\s\S]*認識順 3 \/ 3行（明細IDではありません）/);
  assert.equal(await page.locator('#importSave').isDisabled(),true,'independent third row also held until the entire source is resolved');
  assert.match(await page.locator('#importGuardBanner').innerText(),/保存できません／資料全体を確認/);
  assert.equal(await page.locator('#importRows input,#importRows select').count(),0,'all-held source shows independent candidate as read-only');

  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.match(await page.locator('#importInfo').innerText(),/独立候補を含め全候補を保存しません/);
  assert.equal(await page.locator('#importAddRow').isDisabled(),true);
  await page.evaluate(()=>document.querySelector('#importAddRow').onclick());
  assert.match(await page.locator('#importInfo').innerText(),/貼付欄を空にした場合のみ/);
  assert.equal(await page.locator('#importRows .importrow').count(),1);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)]))),repeatedBefore,'unresolved source is wholly read-only');

  const remove=page.locator('#importRows').getByRole('button',{name:'候補を除外（登録済みは維持）'});
  page.once('dialog',d=>d.dismiss());await remove.click();assert.equal(await page.locator('#importRows .importrow').count(),1);
  page.once('dialog',d=>d.accept());await remove.click();assert.equal(await page.locator('#importRows .importrow').count(),0);
  assert.match(await page.locator('#importCount').innerText(),/候補除外 1件/);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)]))),repeatedBefore,'explicit exclusion cannot delete any registered position or write settings');
  await page.locator('#ocrText').fill(originalSource);page.once('dialog',d=>d.accept());await page.locator('#importParse').click();
  assert.equal(await page.locator('#importSave').isDisabled(),false,'single source row remains importable after explicit reparse');

  // No real holdings; stale candidate can never reach persistent state.
  const readImportStorage=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('trade-risk')).map(k=>[k,localStorage.getItem(k)])));
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').importAccount==='husband'&&!GuardedStorage.isBusy());
  const importBaseline=await readImportStorage();
  const sourceText=await page.locator('#ocrText').inputValue();
  await page.locator('#ocrText').fill('');
  assert.equal(await page.locator('#importSave').isDisabled(),true);
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  page.once('dialog',d=>d.accept());
  await page.locator('#importParse').click();
  assert.equal(await page.locator('#importSave').isDisabled(),true,'failed parse leaves old candidates unsavable');
  await page.locator('#ocrText').fill(sourceText);
  page.once('dialog',d=>d.accept());
  await page.locator('#importParse').click();
  assert.equal(await page.locator('#importSave').isDisabled(),false);
  assert.deepEqual(await readImportStorage(),importBaseline,'text/failed-parse stale save attempts preserve all four keys');
  // The pre-existing app settings handler intentionally persists the selected
  // account. Test that separate committed change, then compare *all four*
  // raw/revision keys around each prohibited stale save.
  await page.locator('#importAccount').selectOption('wife');
  await page.waitForFunction(prev=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').importAccount==='wife'&&localStorage.getItem('trade-risk-revision:trade-risk-v01')!==prev&&!GuardedStorage.isBusy(),importBaseline['trade-risk-revision:trade-risk-v01']);
  const wifeBaseline=await readImportStorage();
  assert.equal(wifeBaseline['trade-risk-portfolio-v1'],importBaseline['trade-risk-portfolio-v1']);
  assert.equal(wifeBaseline['trade-risk-revision:trade-risk-portfolio-v1'],importBaseline['trade-risk-revision:trade-risk-portfolio-v1']);
  assert.deepEqual(JSON.parse(wifeBaseline['trade-risk-v01']),{...JSON.parse(importBaseline['trade-risk-v01']),importAccount:'wife'});
  assert.equal(await page.locator('#importSave').isDisabled(),true,'cross-account stale candidate invalidated');
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.deepEqual(await readImportStorage(),wifeBaseline,'stale save while selected account B preserves all four keys');
  await page.locator('#importAccount').selectOption('husband');
  await page.waitForFunction(prev=>JSON.parse(localStorage.getItem('trade-risk-v01')||'{}').importAccount==='husband'&&localStorage.getItem('trade-risk-revision:trade-risk-v01')!==prev&&!GuardedStorage.isBusy(),wifeBaseline['trade-risk-revision:trade-risk-v01']);
  const returnedBaseline=await readImportStorage();
  assert.equal(returnedBaseline['trade-risk-portfolio-v1'],importBaseline['trade-risk-portfolio-v1']);
  assert.equal(returnedBaseline['trade-risk-revision:trade-risk-portfolio-v1'],importBaseline['trade-risk-revision:trade-risk-portfolio-v1']);
  assert.equal(returnedBaseline['trade-risk-v01'],importBaseline['trade-risk-v01']);
  assert.equal(await page.locator('#importSave').isDisabled(),true,'switching back cannot revalidate previous batch');
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.deepEqual(await readImportStorage(),returnedBaseline,'returning to account A cannot save old batch; four keys unchanged');
  page.once('dialog',d=>d.accept());
  await page.locator('#importParse').click();
  assert.equal(await page.locator('#importSave').isDisabled(),false,'fresh explicit parse can proceed');
  // Direct DOM mutation (no input event) is not a confirmed candidate.
  await page.evaluate(()=>{document.querySelector('#importRows input[data-key="株数"]').value='500';});
  await page.evaluate(()=>document.querySelector('#importSave').onclick());
  assert.match(await page.locator('#importInfo').innerText(),/表示と編集値が一致しません/);
  await page.locator('#importRows input[data-key="株数"]').fill('200');
  await page.evaluate(async()=>{const original=window.confirm;window.confirm=()=>{const q=document.querySelector('#importRows input[data-key="株数"]');q.value='500';q.dispatchEvent(new Event('input',{bubbles:true}));return true;};try{await document.querySelector('#importSave').onclick();}finally{window.confirm=original;}});
  assert.match(await page.locator('#importInfo').innerText(),/確認中に候補が変わりました/);
  await page.evaluate(()=>{const original=window.confirm;window.confirm=()=>{document.querySelector('#ocrText').value+='別資料';return true;};try{document.querySelector('#importParse').onclick();}finally{window.confirm=original;}});
  assert.equal(await page.locator('#importSave').isDisabled(),true,'replacement confirmation cannot relabel old source');
  assert.deepEqual(await readImportStorage(),returnedBaseline,'direct/confirm-time mutation attempts preserve all four keys');
  assert.deepEqual(outsideRequests,[],'paused image route and text parser make no external request');
  page.off('request',trackRequest);
  const directBefore=await readImportStorage();
  page.once('dialog',d=>d.accept());
  const duplicateResult=await page.evaluate(()=>TradeRiskPortfolio.importPositions([{account:'husband',code:'5803',name:'銘柄A',kind:'cash',entry:5000,current:5170,qty:100,theme:'半導体'},{account:'husband',code:'5803',name:'銘柄A',kind:'cash',entry:5000,current:5180,qty:200,theme:'半導体'}]));
  assert.equal(duplicateResult.valid,false,'direct conflicting duplicates cannot persist first row');
  assert.deepEqual(await readImportStorage(),directBefore,'conflicting duplicate preserves all four keys');
  // Exercise the real import event handler with synthetic OCR output, not real images.
  page.once('dialog',async d=>d.accept());
  const importedResult=await page.evaluate(()=>TradeRiskPortfolio.importPositions([{account:'husband',code:'5803',name:'銘柄A',kind:'cash',entry:5000,current:5170,qty:100,theme:'半導体'}]));
  assert.equal(importedResult.valid,true,'OCR save awaited successful persistence');
  const imported=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='husband'));
  assert.equal(imported.current,5170,'synthetic OCR import updates matching holding');
  assert.equal(imported.quoteSource,null,'OCR import cannot establish quote provenance');
  assert.equal(imported.quoteObservedAt,null,'OCR import clears prior observation time');
  assert.equal(imported.stop,4950,'OCR update retains stop');
  assert.equal(await quoteOrder(),'情報不足で未判定','OCR updated price remains unverified');
  assert.equal(await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')).positions.find(p=>p.account==='wife'))),secondBefore,'other account unmodified');
  // Browser-level restore with synthetic data, never broker information.
  await page.evaluate(()=>{const b=BackupCore.make({accounts:[{id:'restored',name:'試験口座',equity:1000000,reconciledAt:new Date().toISOString()}],positions:[{id:'r1',account:'restored',kind:'long',entry:1000,current:1100,qty:100,stop:950,updatedAt:new Date().toISOString()}]},null);window.__fixtureBackup=JSON.stringify(b);});
  const backupText=await page.evaluate(()=>window.__fixtureBackup);
  await page.evaluate(()=>{document.querySelector('[data-tab="settings"]').click();});
  const restorePrecisionBefore=await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k)));
  const precisionBackup=backupText.replace('"entry":1000','"entry":900719925474.0987');
  assert.notEqual(precisionBackup,backupText);
  await page.locator('#backupFile').setInputFiles({name:'non-roundtripping-synthetic.json',mimeType:'application/json',buffer:Buffer.from(precisionBackup)});
  await page.locator('#backupImport').click();
  await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('丸め'));
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),restorePrecisionBefore,'backup refusal before confirm retains all persisted keys');
  const periodPrecisionBackup=await page.evaluate(()=>{
   const b=JSON.parse(window.__fixtureBackup),C=PeriodLossCore,ids=['restored'],now=Date.now(),date=C.dateJST(now-86400000);
   let l=C.setLimits(C.empty(),ids,'restored',{day:100,week:100,themes:{'架空X':{day:100,week:100}}}).state;
   const u=C.upsert(l,ids,{accountId:'restored',dateJST:date,loss:100,scope:'closed',basis:'gross-loss',observedAt:new Date(now).toISOString(),themesComplete:true,themeLosses:{'架空X':100}},now);
   if(!u.valid)throw Error(u.reason);b.portfolio.periodLossBudget=u.state;const raw=JSON.stringify(b);
   if(!BackupCore.check(BackupCore.parseRaw(raw)))throw Error('synthetic valid backup failed');
   return raw.replace('"loss":100','"loss":100.000000000000001').replace('"themeLosses":{"架空X":100}','"themeLosses":{"架空X":100.000000000000001}');
  });
  await page.locator('#backupFile').setInputFiles({name:'non-roundtripping-ledger-synthetic.json',mimeType:'application/json',buffer:Buffer.from(periodPrecisionBackup)});
  await page.locator('#backupImport').click();
  await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('丸め'));
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),restorePrecisionBefore,'dynamic theme and confirmed loss backup refusal retains all four keys');
  await page.locator('#backupFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(backupText)});
  page.once('dialog',async d=>d.accept());
  // The handlers write storage before reloading; inspect only the new document.
  const clickAndWaitForReload=async locator=>{
   await Promise.all([
    page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame(),timeout:10000}),
    locator.click()
   ]);
   await page.waitForLoadState('load');
  };
  await clickAndWaitForReload(page.locator('#backupImport'));
  const recovered=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')));
  assert.equal(recovered.accounts[0]?.id,'restored','restored account survives reload');
  assert.equal(recovered.positions[0].stop,950,'restore retains stop');
  assert.equal(recovered.positions[0].updatedAt,null,'restore invalidates edit timestamp');
  assert.equal(recovered.positions[0].quoteObservedAt,null,'restore invalidates real price observation time');
  assert.equal(recovered.positions[0].quoteSource,null,'restore invalidates price provenance');
  assert.equal(recovered.accounts[0].reconciledAt,null,'restore invalidates reconciliation');
  await page.evaluate(()=>document.querySelector('[data-tab="settings"]').click());
  await page.locator('#backupDeleteAll').evaluate(b=>b.closest('details').open=true);
  const accept=d=>d.accept();page.on('dialog',accept);
  try{await clickAndWaitForReload(page.locator('#backupDeleteAll'));}
  finally{page.off('dialog',accept);}
  const erased=await page.evaluate(()=>JSON.parse(localStorage.getItem('trade-risk-portfolio-v1')));
  assert.equal(erased.accounts.length,0,'all accounts erased');
  assert.equal(erased.positions.length,0,'all positions erased');
  // Chromium's service-worker support can be reliably exercised in this runner.
  if(engine===chromium){
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.reload({waitUntil:'load'});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await context.setOffline(true);
   await page.reload({waitUntil:'load'});
   await page.locator('[data-tab="pretrade"]').click();
   await page.locator('#pretradeForm input[name="entry"]').fill('5000');
   await page.locator('#pretradeQtyPicker').selectOption('100');
   await page.locator('[data-stop-percent="7"]').click();
   assert.ok((await page.locator('#pretradeFocus').innerText()).includes('35,000円'),'offline standalone calculation');
   await context.setOffline(false);
  }
  console.log('PASS '+name+' '+width+'px touch-screen browser scenario');
  await context.close();
 }finally{await browser.close();}
}
// Isolated synthetic mixed-risk fixture. Browser clock crosses the actual
// expiry timer; no real broker, storage mutation, or waiting 24h.
async function coverageScenario(engine,name,url){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await context.newPage(),base=Date.parse('2026-12-28T10:30:00+09:00'),stamp=new Date(base-86400000+60000).toISOString(),fresh=new Date(base-1000).toISOString(),old=new Date(base-86400000).toISOString();
  const ac=id=>({id,name:'合成'+id,equity:1000000,limit:5,themeLimit:3}),row=(id,account,extra={})=>({id,account,name:'合成'+id,kind:'cash',code:'1000',entry:1000,current:1100,stop:1000,qty:100,theme:'合成テーマ',updatedAt:fresh,quoteObservedAt:fresh,quoteSource:'manual-confirmation',...extra});
  const fixture={accounts:[ac('a'),{...ac('all'),name:'合成同名'},{...ac('c'),name:'合成同名',margin:{principal:400000,effective:40000,collateral:0,threshold:20},marginUpdatedAt:fresh,reconciledAt:null},ac('d')],positions:[row('a1','a',{quoteObservedAt:stamp}),row('c1','c',{kind:'long',qty:400}),row('d1','d',{kind:'short',current:1200,stop:1100,quoteObservedAt:old})]};
  const history=require('./stop-history-core').plan({previous:{...fixture,positions:fixture.positions.map(p=>p.id==='a1'?{...p,stop:1050}:p)},next:fixture,now:base-1000});
  assert.equal(history.valid,true);fixture.stopHistory=history.state;
  await context.addInitScript(data=>{if(!localStorage.getItem('trade-risk-portfolio-v1'))localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));},fixture);
  page.on('pageerror',e=>errors.push(name+' coverage: '+e.message));
  await page.clock.install({time:base});
  await page.goto(url,{waitUntil:'load'});
  await page.locator('[data-tab="pretrade"]').click();
  await page.waitForSelector('#openingRiskOverview h3');
  assert.match(await page.locator('#openingRiskOverview').innerText(),/4口座 \/ 3件/);
  assert.match(await page.locator('#openingRiskOverview').innerText(),/撤退突破相当/);
  assert.match(await page.locator('#openingRiskOverview').innerText(),/登録保証金比率/);
  assert.match(await page.locator('#openingRiskOverview').innerText(),/現在価格・実口座・予算判断は未確認/);
  // RC40: retained highest-severity representatives and exact hidden count.
  const compact=await page.evaluate(()=>{const m=RiskDashboard.overview(TradeRiskPortfolio.snapshot(),{shock:10,collateralShock:10,threshold:''},Date.now());const c=RiskDashboard.compactPriority(m.issues,m.result.byAccount);return {primary:c.primary.map(i=>i.account+'：'+i.shortLabel),urgent:c.urgent,all:m.issues.length};});
  assert.deepEqual(await page.locator('#openingRiskOverview .compact-risk-issue').allTextContents(),compact.primary);
  assert.match(await page.locator('#openingRiskOverview').innerText(),new RegExp('最優先 '+compact.urgent.count+'件・'+compact.urgent.accountCount+'口座.*残り'+compact.urgent.hidden+'件は詳細'));
  assert.equal(await page.locator('#openingRiskOverview details[data-warning-list] summary').textContent(),'全 '+compact.all+'項目の詳細');
  await page.locator('#openingRiskOverview details[data-warning-list] > summary').click();
  assert.match(await page.locator('#openingRiskOverview').innerText(),/テーマ予算を登録値で超過/);
  assert.match(await page.locator('#openingRiskOverview').innerText(),/登録保証金\/信用建代金の比率が基準以下[\s\S]*実維持率は未判定/);
  await page.locator('#openingRiskOverview details[data-warning-list] > summary').click();
  await page.locator('#openingRiskDetail').click();
  assert.match(await page.locator('#dashboardAccounts > .result').filter({has:page.getByRole('heading',{name:'合成同名（口座2）',exact:true})}).innerText(),/口座リスク予算超過[\s\S]*未判定/);
  assert.match(await page.locator('#dashboardAccounts > .result').filter({has:page.getByRole('heading',{name:'合成同名（口座3）',exact:true})}).innerText(),/維持率は未判定[\s\S]*比率が基準以下/);
  const actualAll=await page.locator('#dashboardScope option').filter({hasText:'合成同名（口座2）'}).getAttribute('value');
  assert.ok(actualAll&&actualAll!=='all','actual account ID all never collides with global filter');
  await page.locator('#dashboardScope').selectOption(actualAll);
  assert.equal(await page.locator('#dashboardAccounts > .result').count(),1);
  assert.match(await page.locator('#dashboardAccounts').innerText(),/口座リスク予算超過[\s\S]*未判定/);
  assert.match(await page.locator('#dashboardScope option[value="c"]').textContent(),/口座3/);
  await page.locator('#dashboardScope').selectOption('a');
  assert.match(await page.locator('#dashboardAccounts').innerText(),/登録値の試算範囲内/);
  await page.locator('[data-tab="pretrade"]').click();
  await page.locator('#pretradeForm [name="account"]').selectOption('a');
  await page.locator('[data-direction-pick="cash"]').click();
  await page.locator('#pretradeThemePicker').selectOption('__custom__');
  await page.locator('#pretradeForm [name="theme"]').fill('合成テーマ');
  await page.locator('#pretradeForm [name="entry"]').fill('1000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('#pretradeForm [name="stop"]').fill('950');
  assert.match(await page.locator('#pretradeResult h3').textContent(),/損失予算内/);
  assert.match(await page.locator('#pretradeResult h3').textContent(),/現在未確認/);
  assert.match(await page.locator('#pretradeMarketStatus').innerText(),/現在価格・予算判定は未確認/);

  const raw=await page.evaluate(async()=>{await GuardedStorage.readConsistent();return ['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k));});
  await page.clock.fastForward(61000);
  assert.equal(await page.locator('#pretradeResult h3').textContent(),'情報不足で未判定','exact expiry changes displayed pretrade verdict without interaction');
  assert.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'1000','expiry does not discard order draft');
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'950');
  await page.locator('[data-tab="dashboard"]').click();
  assert.match(await page.locator('#dashboardAccounts').innerText(),/口座リスク予算超過[\s\S]*未判定/);
  assert.match(await page.locator('#dashboardPriority').innerText(),/テーマ予算を登録値で超過/);
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'].map(k=>localStorage.getItem(k))),raw,'expiry and navigation are read-only');
  // RC31: in-holding review composes existing functions without writing or
  // discarding an unrelated account's pending inputs.
  await page.locator('#holdingReviewPanel > summary').click();
  assert.match(await page.locator('#holdingReviewContents').innerText(),/イベントは未確認/);
  assert.match(await page.locator('#holdingReviewContents').innerText(),/撤退条件の|不利方向の変更/);
  // RC39 holding event observation: one local selection, separate account
  // context, no persistence and no change to existing warnings/order draft.
  const eventKeys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
  const eventRaw=()=>page.evaluate(async keys=>{await GuardedStorage.readConsistent();return keys.map(k=>localStorage.getItem(k));},eventKeys);
  const eventSelect=()=>page.locator('#holdingReviewContents select[data-holding-event]');
  assert.equal(await eventSelect().inputValue(),'unknown');
  const eventBefore=await eventRaw();
  await eventSelect().selectOption('scheduled');
  assert.equal(await eventSelect().inputValue(),'scheduled');
  assert.equal(await eventSelect().locator('option:checked').textContent(),'重要イベントあり（本人申告）');
  assert.match(await page.locator('#holdingReviewContents summary').first().innerText(),/予定あり（本人）/);
  assert.match(await page.locator('#holdingReviewContents').innerText(),/全件性・現在価格・持越し可否は未確認/);
  assert.deepEqual(await eventRaw(),eventBefore,'holding event selection does not write any of four keys');
  assert.match(await page.locator('#dashboardPriority').innerText(),/テーマ予算を登録値で超過/);
  await page.setViewportSize({width:320,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=2,'compact event UI has no horizontal overflow');
  fs.mkdirSync(path.join(root,'mobile-artifacts'),{recursive:true});
  await page.screenshot({path:path.join(root,'mobile-artifacts',name+'-rc39-holding-event-320.png'),fullPage:false});
  await page.setViewportSize({width:390,height:844});
  await page.locator('#holdingReviewContents select[data-holding-event]').scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(root,'mobile-artifacts',name+'-rc39-holding-event-390.png'),fullPage:false});
  // Account scopes may be selected independently but their observations never mix.
  await page.locator('#dashboardScope').selectOption('c');
  assert.equal(await eventSelect().inputValue(),'unknown');
  const cBefore=await eventRaw();
  await eventSelect().selectOption('none-in-checked-scope');
  assert.equal(await eventSelect().inputValue(),'none-in-checked-scope');
  assert.equal(await eventSelect().locator('option:checked').textContent(),'確認範囲で予定なし（本人申告）');
  assert.match(await page.locator('#holdingReviewContents summary').first().innerText(),/予定なし（本人の確認範囲）/);
  assert.match(await page.locator('#holdingReviewContents').innerText(),/実口座の全件性・予定変更・持越し可否は未確認/);
  assert.deepEqual(await eventRaw(),cBefore);
  await page.locator('#dashboardScope').selectOption(actualAll);
  assert.equal(await eventSelect().count(),0,'empty registered account does not get a checked-scope option');
  await page.locator('#dashboardScope').selectOption('a');
  assert.equal(await eventSelect().inputValue(),'scheduled','same account only retains its own session observation');
  const resumedBefore=await eventRaw();
  // An already-cleared map must still redraw restored DOM on pageshow.
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;});
  assert.equal(await eventSelect().inputValue(),'scheduled','hidden event clears memory before restored DOM redraw');
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  assert.equal(await eventSelect().inputValue(),'unknown','page resume invalidates old observation');
  assert.deepEqual(await eventRaw(),resumedBefore);
  await page.locator('#dashboardScope').selectOption('c');
  assert.equal(await eventSelect().inputValue(),'unknown','resume invalidates other account observation too');
  await page.locator('#dashboardScope').selectOption('a');
  // The explicit C→A filter round-trip has its own settings commit.
  // Capture the completed switch before testing clock invalidation.
  const clockBefore=await eventRaw();
  assert.deepEqual(clockBefore.slice(0,3),resumedBefore.slice(0,3),'scope round-trip preserves portfolio raw/revision and all settings values');
  // Clock rollback inside same JST/session must revoke before user action.
  await eventSelect().selectOption('scheduled');
  const observedClock=await page.evaluate(()=>Date.now());
  await page.clock.setSystemTime(observedClock-180000);
  await page.clock.fastForward(61000);
  assert.equal(await eventSelect().inputValue(),'unknown','minute watch invalidates future observation even in same session');
  await page.clock.setSystemTime(observedClock+1000);
  await page.clock.fastForward(61000);
  assert.equal(await eventSelect().inputValue(),'unknown','clock restoration cannot resurrect revoked observation');
  assert.deepEqual(await eventRaw(),clockBefore,'clock rollback and resume are read-only');

  await page.locator('#holdingReviewContents').getByRole('button',{name:'保有縮小を試算',exact:true}).click();
  assert.equal(await page.locator('#stressAccount').inputValue(),'a');
  assert.match(await page.locator('#portfolioSummary').innerText(),/現在価格・実口座・予算判断は未確認/);
  await page.locator('[data-reduction-id="a1"]').fill('50');
  await page.locator('[name="allHoldings"]').check();
  await page.locator('#holdingReductionForm button[type="submit"]').click();
  assert.match(await page.locator('#holdingReductionResult').innerText(),/現在価格・実口座・予算判断は未確認/);
  assert.match(await page.locator('#holdingReductionResult').innerText(),/未確認事項が残っています/);
  await page.locator('[data-tab="dashboard"]').click();
  await page.locator('#dashboardScope').selectOption('c');
  await page.locator('#holdingReviewContents').getByRole('button',{name:'保有縮小を試算',exact:true}).click();
  assert.equal(await page.locator('#stressAccount').inputValue(),'a','uncommitted reduction kept rather than silently switching');
  assert.equal(await page.locator('[data-reduction-id="a1"]').inputValue(),'50');
  assert.match(await page.locator('#holdingReductionPanel .holding-navigation-notice').innerText(),/切替はしていません/);
  // Same account price update navigation, then attempt unrelated account
  // while a synthetic paste is still pending.
  await page.locator('[data-tab="dashboard"]').click();
  await page.locator('#dashboardScope').selectOption('a');
  await page.locator('#holdingReviewContents').getByRole('button',{name:'価格時点を更新',exact:true}).click();
  assert.equal(await page.locator('#bulkPriceAccount').inputValue(),'a');
  await page.locator('#bulkPricePaste').evaluate(x=>x.closest('details').open=true);
  await page.locator('#bulkPricePaste').fill('1000,1200');
  await page.locator('[data-tab="dashboard"]').click();
  await page.locator('#dashboardScope').selectOption('c');
  await page.locator('#holdingReviewContents').getByRole('button',{name:'価格時点を更新',exact:true}).click();
  assert.equal(await page.locator('#bulkPriceAccount').inputValue(),'a','uncommitted price paste kept');
  assert.equal(await page.locator('#bulkPricePaste').inputValue(),'1000,1200');
  assert.match(await page.locator('#bulkPricePanel .holding-navigation-notice').innerText(),/切替はしていません/);
  await page.locator('[data-tab="dashboard"]').click();
  await page.locator('#dashboardScope').selectOption('a');
  await page.locator('#holdingReviewContents').getByRole('button',{name:'撤退条件の履歴',exact:true}).click();
  assert.equal(await page.locator('#stopHistoryPanel [name="historyAccount"]').inputValue(),'a');
  assert.match(await page.locator('#stopHistoryRows').innerText(),/緩和/);
  await page.locator('[data-tab="pretrade"]').click();
  assert.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'1000','holding-review actions preserve the existing order draft');
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'950');
  assert.deepEqual(await page.evaluate(()=>['trade-risk-portfolio-v1','trade-risk-revision:trade-risk-portfolio-v1'].map(k=>localStorage.getItem(k))),[raw[0],raw[2]],'holding navigation and scenarios do not change portfolio raw/revision');

  console.log('PASS '+name+' opening global priority, mixed stale/breach/empty, detail isolation and automatic expiry');await context.close();
 }finally{await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';try{await coverageScenario(chromium,'chromium',url);await coverageScenario(webkit,'webkit',url);await scenario(chromium,'chromium-390',url,390);await scenario(webkit,'webkit-390',url,390);await scenario(chromium,'chromium-320',url,320);await scenario(webkit,'webkit-320',url,320);assert.deepEqual(errors,[],'no unhandled JS page errors');console.log('PASS mobile smoke verification');}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

