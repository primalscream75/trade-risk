'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),{now,st,seed,rev,shortPlan,cashPlan}=require('./test-holding-plan-compare');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
const fixture={accounts:st.accounts,positions:st.positions.filter(x=>!['nameOnly','badCode'].includes(x.id)).map(x=>x.id==='p2'?{...x,quoteObservedAt:null,quoteSource:null,stop:0}:x)};
fixture.positions.push(...Array.from({length:105},(_,i)=>({...fixture.positions[0],id:'many'+i,name:'架空多銘柄'+i,code:String(2000+i),lotKey:'明細多'+i})));
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 for(const width of [320,390,400]){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await ctx.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
  await page.clock.install({time:new Date(now)});await page.goto(url);const ready=async()=>page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);await ready();
  A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
  await page.reload();await ready();const raw=async()=>page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),before=await raw();A.ok(before.every(x=>x!==null));
  const q=n=>page.locator('[data-holding-plan="'+n+'"]'),plan=n=>page.locator('[data-plan="'+n+'"]'),result=q('result');
  await page.locator('[data-tab="pretrade"]').click();await page.locator('[data-trade-plan]>summary').click();
  const reg=async p=>{await plan('raw').fill(JSON.stringify(p));await plan('makePreview').click();await plan('confirm').check();await plan('register').click();};
  await reg(seed);await reg(rev);await reg(shortPlan);await reg(cashPlan);
  async function open(){await page.locator('[data-tab="portfolio"]').click();if(!await page.locator('[data-holding-plan-compare]').evaluate(x=>x.open))await page.locator('[data-holding-plan-compare]>summary').click();}
  await open();A.equal(await q('compare').isDisabled(),true);await q('account').selectOption('a');A.match(await q('positionInfo').innerText(),/先頭100件/);
  await q('filter').fill('2104');A.equal(await q('position').locator('option').count(),2);await q('position').selectOption('many104');A.equal(await q('plan').locator('option').count(),1);A.equal(await q('compare').isDisabled(),true);await q('planEntry').click();A.equal(await page.locator('#pretradeForm').isVisible(),true);A.equal(await page.locator('[data-trade-plan]').evaluate(x=>x.open),true);await open();
  await q('filter').fill('1234');A.equal(await q('position').inputValue(),'');A.equal(await q('plan').inputValue(),'');
  await q('position').selectOption('p1');A.match(await q('planInfo').innerText(),/未確認計画 2版/);A.equal(await q('plan').inputValue(),'');A.equal(await q('compare').isDisabled(),true);
  await q('plan').selectOption('private-plan#1');await q('compare').click();A.match(await result.innerText(),/登録値の参照比較/);A.match(await result.innerText(),/旧版・歴史参照/);A.match(await result.innerText(),/950円[\s\S]*930円/);A.match(await result.innerText(),/不利方向/);A.match(await result.innerText(),/実取得日・保有期間[\s\S]*未確認/);A.match(await result.innerText(),/計画候補 2版/);
  const immediate=await page.evaluate(()=>{const e=document.querySelector('[data-holding-plan-delta]'),r=e.getBoundingClientRect(),box=document.querySelector('[data-holding-plan="result"]'),tab=box.querySelector('table').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),viewport:innerHeight,scrollY:Math.round(scrollY),tableTop:Math.round(tab.top),resultHeight:Math.round(box.getBoundingClientRect().height)};});A.ok(immediate.top>=0&&immediate.bottom<=immediate.viewport,'key withdrawal difference must be visible immediately '+JSON.stringify(immediate));if(width===390){console.log('RC67 R2 immediate delta',JSON.stringify(immediate));await evidence(page,'rc67-immediate-delta-390.png');await result.locator('table').scrollIntoViewIfNeeded();await evidence(page,'rc67-compare-390.png');}
  await result.getByText('元計画の根拠・分析時点・条件を確認',{exact:true}).click();A.match(await result.innerText(),/架空の撤退条件|否定条件/);
  A.deepEqual(await raw(),before);
  await page.clock.fastForward(300001);await page.waitForFunction(()=>document.querySelector('[data-holding-plan="result"]').textContent==='');A.match(await q('status').innerText(),/再比較/);
  await q('compare').click();A.match(await result.innerText(),/5分以上/);A.match(await result.innerText(),/現在価格・到達判定は行いません/);
  await q('position').selectOption('p2');await q('plan').selectOption('private-plan#2');await q('compare').click();A.match(await result.innerText(),/価格観測時点（登録申告）[\s\S]*未確認/);A.match(await result.innerText(),/実際の価格時点は未確認/);A.match(await result.locator('[data-holding-plan-delta]').innerText(),/登録 未確認.*差は未判定/);
  await q('position').selectOption('p4');A.equal(await q('plan').locator('option').count(),2);await q('plan').selectOption('short-plan#1');await q('compare').click();A.match(await result.innerText(),/信用売り/);A.match(await result.innerText(),/不利方向/);
  await q('position').selectOption('p5');A.equal(await q('plan').locator('option').count(),2);await q('plan').selectOption('cash-plan#1');await q('compare').click();A.match(await result.innerText(),/現物買い/);
  await q('account').selectOption('b');A.equal(await q('position').inputValue(),'');A.equal(await result.innerText(),'');A.equal(await q('position').locator('option[value="p1"]').count(),0);await q('position').selectOption('p3');await q('plan').selectOption('private-plan#1');await q('compare').click();A.match(await result.innerText(),/架空B/);A.doesNotMatch(await result.innerText(),/架空A/);
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));A.equal(await result.innerText(),'');
  await q('account').selectOption('a');await q('position').selectOption('p1');await q('plan').selectOption('private-plan#1');await q('compare').click();await page.locator('[data-tab="dashboard"]').click();await open();A.equal(await result.innerText(),'');
  A.deepEqual(await raw(),before);
  await q('compare').click();A.match(await result.innerText(),/930円/);
  // Intentional existing edit: compare must clear and not change the saved
  // data itself. Compare again only after the committed registered edit.
  await page.locator('#positionsList > .result').first().getByRole('button',{name:'編集',exact:true}).click();await page.locator('#positionForm [name="stop"]').fill('940');await page.locator('#positionForm button').click();await page.waitForFunction(()=>!GuardedStorage.isBusy()&&TradeRiskPortfolio.snapshot().positions.find(x=>x.id==='p1').stop===940);
  A.equal(await result.innerText(),'');const edited=await raw();A.notDeepEqual(edited,before);
  await q('account').selectOption('a');await q('position').selectOption('p1');await q('plan').selectOption('private-plan#1');await q('compare').click();A.match(await result.innerText(),/940円/);A.deepEqual(await raw(),edited);
  await result.getByRole('button',{name:'既存の登録撤退履歴へ（対象口座を確認）'}).click();A.equal(await page.locator('#stopHistoryPanel').evaluate(x=>x.open),true);A.deepEqual(await raw(),edited);
  await page.clock.fastForward(3600001);await q('compare').click();A.match(await result.innerText(),/期限切れ/);A.match(await result.innerText(),/安全判定・現在到達判定・予測・注文変更なし/);A.deepEqual(await raw(),edited);
  if(width===390){await result.locator('table').scrollIntoViewIfNeeded();await evidence(page,'rc67-expired-390.png');}
  A.deepEqual(errors,[]);A.deepEqual(outside,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await ctx.close();
 }
 console.log('PASS actual holdings view: 100+ positions filter, explicit account/lot/plan, old/expired historical, price ageing and unknown, type isolation, existing edit invalidation/stop history route, 4 keys unchanged per compare and external 0 at 320/390/400');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
