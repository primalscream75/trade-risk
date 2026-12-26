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
 {id:'h1',account:'husband',code:'5803',name:'銘柄A',kind:'long',entry:5000,current:5100,qty:100,stop:4900,theme:'半導体',updatedAt:now},
 {id:'w1',account:'wife',code:'7011',name:'銘柄B',kind:'long',entry:2000,current:2200,qty:100,stop:2100,theme:'防衛',updatedAt:now}
]};
let errors=[];
async function scenario(engine,name,url,width=390){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(data=>{
   if(!localStorage.getItem('trade-risk-portfolio-v1'))localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));
  },portfolio);
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(name+': '+e.message));
  await page.goto(url,{waitUntil:'load'});
  await page.waitForSelector('#pretradeResult h3');
  assert.equal(await page.locator('section#pretrade').isVisible(),true,'pretrade is startup screen');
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
  await page.locator('#pretradeThemeCandidates').getByRole('button',{name:'光通信',exact:true}).click();
  assert.equal(await page.locator('#pretradeThemePicker').inputValue(),'光通信','code candidate selected deliberately');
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
  await page.locator('#pretradeQtyPicker').selectOption('1000');
  assert.ok(await page.locator('#pretradeFocus .risk-scenarios').isVisible(),'quantity comparison visible');
  await page.getByRole('button',{name:'800株で再計算',exact:true}).click();
  assert.equal(await page.locator('#pretradeQtyPicker').inputValue(),'800','comparison updates picker');
  await page.locator('#pretradeQtyPicker').selectOption('600');
  assert.ok((await page.locator('#pretradeResult h3').textContent()).includes('損失予算を超過'),name+' theme cap exceeded');
  const reduce=page.getByRole('button',{name:'通常予算の上限 500株で再計算',exact:true});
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
  for(const field of ['entry','qty','stop','theme'])assert.equal(await page.locator('#pretradeForm [name="'+field+'"]').inputValue(),'','security change clears '+field);
  await page.locator('#pretradeNewOrder').click();
  for(const field of ['entry','qty','stop','theme'])assert.equal(await page.locator('#pretradeForm [name="'+field+'"]').inputValue(),'','next order clears '+field);
  assert.equal(await page.locator('#pretradeForm [name="account"]').inputValue(),'husband','account stays');
  assert.equal(await page.locator('#pretradeForm [name="direction"]').inputValue(),'long','direction stays');
  await page.locator('#pretradeForm [name="entry"]').fill('9999');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm [name="account"]').selectOption('wife');
  assert.equal(await page.locator('#pretradeForm [name="entry"]').inputValue(),'','switch account clears draft price');
  assert.equal(await page.locator('#pretradeForm [name="theme"]').inputValue(),'','switch account clears draft theme');
  const choices=await page.locator('#pretradeThemes option').evaluateAll(xs=>xs.map(x=>x.value));
  assert.ok(choices.includes('防衛')&&choices.includes('半導体')&&choices.includes('光通信'),'standard themes available for every account');
  await page.locator('[data-direction-pick="short"]').click();
  await page.locator('#pretradeForm [name="entry"]').fill('5000');
  await page.locator('[data-stop-percent="5"]').click();
  assert.equal(await page.locator('#pretradeForm [name="stop"]').inputValue(),'5250','sell stop above entry');
  await page.locator('[data-tab="home"]').click();
  assert.equal(await page.locator('section#home').isVisible(),true,'navigation to home works');
  await page.locator('[data-tab="pretrade"]').click();
  assert.equal(await page.locator('section#pretrade').isVisible(),true,'navigation back works');
  await page.locator('#extraTools summary').click();
  await page.locator('[data-tab="position"]').click();
  assert.equal(await page.locator('section#position').isVisible(),true,'secondary navigation works');
  assert.equal(await page.locator('#extraTools').evaluate(x=>x.open),true,'secondary menu stays open');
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
  await page.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));
   const x=data.positions.find(p=>p.account==='husband');
   data.positions.push({...x,id:'badDuplicate',lotKey:'2026-A'});
   localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));
  });
  await page.reload({waitUntil:'load'});
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  const verdict=await page.locator('#pretradeResult h3').textContent();
  assert.ok(!verdict.includes('入力上は損失予算内'),name+' corrupted holdings cannot show clean budget within');
  const warningText=await page.locator('#pretradeResult').innerText();
  assert.ok(warningText.includes('重複'),name+' duplicate holdings warning: '+warningText.slice(0,750));
  assert.equal(await page.getByRole('button',{name:'建玉・口座データを確認'}).isVisible(),true,'actionable warning shortcut visible');
  await page.getByRole('button',{name:'建玉・口座データを確認'}).click();
  assert.equal(await page.locator('section#portfolio').isVisible(),true,'warning shortcut goes to holdings');
  await page.screenshot({path:path.join(screenshotDir,name+'-duplicate-warning.png'),fullPage:true});
  // Positive credit principal with no registered credit rows must not
  // silently become a clean cash-order risk verdict. Other account stays intact.
  await page.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem('trade-risk-portfolio-v1'));
   data.positions=data.positions.filter(p=>p.id!=='badDuplicate').map(p=>p.account==='husband'?{...p,kind:'cash'}:p);
   localStorage.setItem('trade-risk-portfolio-v1',JSON.stringify(data));
  });
  await page.reload({waitUntil:'load'});
  await page.locator('#pretradeForm [name="account"]').selectOption('husband');
  await page.locator('[data-direction-pick="cash"]').click();
  await page.locator('#pretradeThemePicker').selectOption('半導体');
  await page.locator('#pretradeForm input[name="entry"]').fill('5000');
  await page.locator('#pretradeQtyPicker').selectOption('100');
  await page.locator('[data-stop-percent="3"]').click();
  assert.equal(await page.locator('#pretradeResult h3').textContent(),'情報不足で未判定','cash order with missing credit rows remains unverified');
  assert.ok((await page.locator('#pretradeResult').innerText()).includes('信用建玉が未登録'),'missing credit warning visible');
  assert.equal(await page.locator('#pretradeFocus .risk-scenarios').count(),0,'no stock sizing suggestion for incomplete account');
  // Browser-level restore with synthetic data, never broker information.
  await page.evaluate(()=>{const b=BackupCore.make({accounts:[{id:'restored',name:'試験口座',equity:1000000,reconciledAt:new Date().toISOString()}],positions:[{id:'r1',account:'restored',kind:'long',entry:1000,current:1100,qty:100,stop:950,updatedAt:new Date().toISOString()}]},null);window.__fixtureBackup=JSON.stringify(b);});
  const backupText=await page.evaluate(()=>window.__fixtureBackup);
  await page.evaluate(()=>{document.querySelector('[data-tab="settings"]').click();});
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
  assert.equal(recovered.positions[0].updatedAt,null,'restore invalidates price time');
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
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';try{await scenario(chromium,'chromium-390',url,390);await scenario(webkit,'webkit-390',url,390);await scenario(chromium,'chromium-320',url,320);await scenario(webkit,'webkit-320',url,320);assert.deepEqual(errors,[],'no unhandled JS page errors');console.log('PASS mobile smoke verification');}finally{server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
