'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=process.env.APP_ROOT||__dirname,{now,...fixture}=require(path.join(root,'test-pretrade-period-cap.js')),P=require(path.join(root,'trade-plan-core.js'));
const keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
const plan=JSON.parse(P.demo(Date.parse(now)));Object.assign(plan,{classification:'external-unverified',planId:'ux-fabricated-plan',source:{kind:'muse-security',modelVersion:'demo-v1'},security:{code:'0001',name:'架空UX銘柄'},direction:'cash',theme:['AI'],entry:{price:'1000',condition:'架空の条件が成立した場合のみ'},exit:{stop:'990',targets:['1100']},rationale:'架空の操作性確認'});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 for(const width of (process.env.BENCHMARK_ONLY?[390]:[320,390,400])){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});await page.clock.setFixedTime(new Date(now));await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
  A.equal(await page.evaluate(async fixture=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,fixture),true);await page.reload();await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
  const raw=()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),base=await raw();A.ok(base.every(x=>x!==null));
  const p=n=>page.locator('[data-plan="'+n+'"]'),field=n=>page.locator('#pretradeForm [name="'+n+'"]'),decision=page.locator('[data-order-decision]'),newVersion=!!await page.locator('#pretradeGapReturn').count(),ops=[];
  async function step(label,loc,act){
   const before=await page.evaluate(()=>({y:scrollY,h:document.documentElement.scrollHeight})),rect=await loc.boundingBox(),targetY=rect?.y??null;
   await loc.scrollIntoViewIfNeeded();const mid=await page.evaluate(()=>scrollY);await act();const after=await page.evaluate(()=>({y:scrollY,h:document.documentElement.scrollHeight}));ops.push({step:ops.length+1,label,targetY,before:before.y,mid,after:after.y,height:after.h});
  }
  await step('注文前',page.locator('[data-tab="pretrade"]'),()=>page.locator('[data-tab="pretrade"]').click());
  A.equal(await field('account').count(),1);
  const accountY=await field('account').evaluate(el=>el.getBoundingClientRect().top+scrollY),planY=await page.locator('[data-trade-plan]>summary').evaluate(el=>el.getBoundingClientRect().top+scrollY);
  if(newVersion)A.ok(accountY<planY);else A.ok(accountY>planY);
  if(newVersion&&process.env.EVIDENCE_DIR&&width===390){fs.mkdirSync(process.env.EVIDENCE_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'pretrade-account-first-390.png')});}
  await step('口座選択',field('account'),()=>field('account').selectOption('a'));
  await step('計画取込展開',page.locator('[data-trade-plan]>summary'),()=>page.locator('[data-trade-plan]>summary').click());
  await step('架空計画JSON',p('raw'),()=>p('raw').fill(JSON.stringify(plan)));
  await step('計画プレビュー',p('makePreview'),()=>p('makePreview').click());
  await step('本人登録確認',p('confirm'),()=>p('confirm').check());
  await step('登録',p('register'),()=>p('register').click());
  await step('利確候補',p('target'),()=>p('target').selectOption('1100'));
  await step('転記確認',p('applyConfirm'),()=>p('applyConfirm').check());
  await step('転記',p('apply'),()=>p('apply').click());A.equal(ops.length,10);A.equal(await field('entry').inputValue(),'1000');A.equal(await field('stop').inputValue(),'990');A.equal(await field('account').inputValue(),'a');
  await step('予定700株',page.locator('#pretradeQtyPicker'),()=>page.locator('#pretradeQtyPicker').selectOption('700'));await step('個別許容額3000円',field('lossBudget'),()=>field('lossBudget').fill('3000'));
  A.match(await decision.textContent(),/総合上限は未判定/);A.match(await decision.textContent(),/300株/);A.match(await decision.textContent(),/0株/);A.equal(await page.locator('[data-order-decision-apply]').count(),0);
  if(newVersion){
   A.equal(await decision.locator('[data-pretrade-gap-jump]').count(),1);A.equal(await decision.locator('[data-pretrade-period-jump]').count(),1);A.match(await decision.textContent(),/確認済み範囲に超過/);
   await step('急落仮定へ',decision.locator('[data-pretrade-gap-jump]'),()=>decision.locator('[data-pretrade-gap-jump]').click());
   const g=await field('gapRate').boundingBox();A.ok(g.y>=0&&g.y+g.height<=844,JSON.stringify(g));A.equal(await field('gapRate').inputValue(),'5');
  }else await step('急落仮定詳細展開',page.locator('.pretrade-advanced>summary'),()=>page.locator('.pretrade-advanced>summary').click());
  await step('急落仮定1%',field('gapRate'),()=>field('gapRate').fill('1'));
  if(newVersion){
   // The same existing holdings confirmation is now adjacent to the gap
   // assumptions; no need to return to the result just to jump again.
   A.equal(await page.locator('#periodHoldingsConfirm').isVisible(),true);
  }else await step('期間予算詳細展開',page.locator('#periodDetails>summary'),()=>page.locator('#periodDetails>summary').click());
  A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);
  await step('既存保有本人照合',page.locator('#periodHoldingsConfirm'),()=>page.locator('#periodHoldingsConfirm').check());
  A.match(await decision.textContent(),/300株/);A.match(await decision.textContent(),/100株/);A.equal(await field('qty').inputValue(),'700');
  if(newVersion)await step('参考結果へ戻る',page.locator('#pretradePeriodReturn'),()=>page.locator('#pretradePeriodReturn').click());
  const normal=page.locator('[data-order-decision-apply="applyNormal"]');A.match(await normal.textContent(),/300株/);A.match(await page.locator('[data-order-decision-apply="applyGap"]').textContent(),/100株/);
  if(newVersion){const b=await normal.boundingBox();A.ok(b.y>=0&&b.y+b.height<=844,JSON.stringify(b));}
  await step('通常300株で再試算',normal,()=>normal.click());A.equal(await field('qty').inputValue(),'300');
  if(newVersion){
   // Independently verify both return buttons and the other direct link.
   A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),true);
   await decision.locator('[data-pretrade-period-jump]').click();const c=await page.locator('#periodHoldingsConfirm').boundingBox();A.ok(c.y>=0&&c.y+c.height<=844,JSON.stringify(c));A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),true);await page.locator('#pretradePeriodReturn').click();
   await decision.locator('[data-pretrade-gap-jump]').click();A.equal(await field('gapRate').inputValue(),'1');await page.locator('#pretradeGapReturn').click();
   if(process.env.EVIDENCE_DIR&&width===390){fs.mkdirSync(process.env.EVIDENCE_DIR,{recursive:true});await decision.evaluate(e=>e.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'pretrade-decision-390.png')});await page.locator('#periodHoldingsConfirm').uncheck();A.match(await decision.textContent(),/総合上限は未判定/);A.equal(await page.locator('[data-order-decision-apply]').count(),0);await decision.evaluate(e=>e.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'pretrade-decision-unconfirmed-390.png')});}
  }
  // Safety regression: account change still wipes temporary order and approvals.
  await field('account').selectOption('b');A.equal(await field('entry').inputValue(),'');A.equal(await field('qty').inputValue(),'');A.equal(await field('stop').inputValue(),'');A.equal(await field('securityCode').inputValue(),'');A.equal(await field('lossBudget').inputValue(),'');A.equal(await p('applyConfirm').isChecked(),false);A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);A.deepEqual(await raw(),base);A.deepEqual(errors,[]);A.deepEqual(external,[]);A.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log(JSON.stringify({version:newVersion?'RC72':'RC71',width,accountY,planY,transferSteps:10,allSteps:ops.length,transferScroll:ops.slice(0,10).reduce((s,x)=>s+Math.abs(x.mid-x.before)+Math.abs(x.after-x.mid),0),totalScroll:ops.reduce((s,x)=>s+Math.abs(x.mid-x.before)+Math.abs(x.after-x.mid),0),ops}));
  await context.close();console.log('PASS UX normal flow and account clear',width);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
