'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),{now,...fixture}=require('./test-pretrade-period-cap');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const legacy=process.env.LEGACY_COMPARE==='1';
const server=http.createServer((req,res)=>{let route=new URL(req.url,'http://localhost').pathname,before=route.startsWith('/r61/');if(before)route=route.slice(4);if(before&&route==='/pretrade.js')route='/pretrade-r61.js';if(before&&route==='/period-loss-ui.js')route='/period-loss-ui-r61.js';if(before&&route==='/app.js')route='/app-r60.js';if(before&&(route==='/'||route==='/index.html'))route='/index-r61.html';if(before&&route==='/sw.js')return res.writeHead(404).end();const p=path.resolve(root,'.'+route);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 async function setup(width,before){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
  await page.clock.setFixedTime(new Date(now));await page.goto(url+(before?'r61/':''));
  await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  A.equal(await page.evaluate(async({fixture})=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,{fixture}),true);
  await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert&&!document.querySelector('main').hidden);
  const raw=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys);A.ok(raw.every(x=>x!==null));
  await page.locator('[data-tab="pretrade"]').click();const f=n=>page.locator('#pretradeForm [name="'+n+'"]');
  await f('account').selectOption('a');await page.locator('[data-direction-pick="cash"]').click();await page.locator('#pretradeThemePicker').selectOption('AI');
  await f('entry').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('100');await f('stop').fill('990');
  const advanced=f('gapRate').locator('xpath=ancestor::details[1]/summary');if(!await f('gapRate').isVisible())await advanced.click();await f('gapRate').fill('1');
  return {ctx,page,errors,outside,raw,f};
 }
 const legacyCaps=page=>page.locator('#pretradeFocus .metric').evaluateAll(rows=>rows.map(r=>r.textContent).filter(t=>t.includes('従来予算のみ')&&t.includes('上限株数')));
 const plan=async page=>{
  await page.locator('#pretradeForm [name="account"]').selectOption('');await page.locator('[data-trade-plan]>summary').click();
  const q=n=>page.locator('[data-plan="'+n+'"]');await q('demo').click();await q('makePreview').click();await q('confirm').check();await q('register').click();await q('target').selectOption('1100');await q('applyConfirm').check();await q('apply').click();
  return await page.evaluate(()=>({focused:document.activeElement?.id||document.activeElement?.getAttribute('data-plan'),qtyY:document.querySelector('#pretradeQtyPicker').getBoundingClientRect().y,qtyH:document.querySelector('#pretradeQtyPicker').getBoundingClientRect().height,viewport:window.innerHeight}));
 };
 let oldCaps=null;
 if(legacy){
  const {ctx,page}=await setup(390,true);await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  oldCaps=await legacyCaps(page);await page.locator('#pretradeFocus').scrollIntoViewIfNeeded();await evidence(page,'rc61-budget-390.png');
  console.log('before plan transfer',JSON.stringify(await plan(page)));await evidence(page,'rc61-plan-390.png');await ctx.close();
 }
 for(const width of [320,390,400]){
  const {ctx,page,errors,outside,raw,f}=await setup(width,false),decision=page.locator('[data-period-cap]');
  A.match(await decision.innerText(),/総合上限は未判定/);A.doesNotMatch(await decision.innerText(),/参考最小：通常/);
  await decision.getByRole('button',{name:'日週損失・保有明細の照合へ'}).click();A.equal(await page.locator('#periodDetails').evaluate(x=>x.open),true);
  await page.locator('#periodHoldingsConfirm').check();
  A.match(await decision.innerText(),/参考最小：通常[\s\S]*500株/);A.match(await decision.innerText(),/参考最小：急落[\s\S]*200株/);
  if(width===390){if(oldCaps!==null)A.deepEqual(await legacyCaps(page),oldCaps,'old conventional caps unchanged');await decision.scrollIntoViewIfNeeded();await evidence(page,'rc62-budget-390.png');}
  await decision.locator('summary').click();A.match(await decision.innerText(),/口座・本日[\s\S]*確定損失のみ残額 7,000円[\s\S]*追加余地 5,000円[\s\S]*通常 500株／急落 200株/);
  await page.locator('#pretradeQtyPicker').selectOption('700');A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),true);A.match(await decision.innerText(),/参考最小：通常[\s\S]*500株/);
  await f('account').selectOption('b');A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);if(await decision.count())A.doesNotMatch(await decision.innerText(),/参考最小：通常/);
  await page.locator('[data-direction-pick="cash"]').click();await page.locator('#pretradeThemePicker').selectOption('AI');await f('entry').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('100');await f('stop').fill('990');A.match(await decision.innerText(),/総合上限は未判定/);A.doesNotMatch(await decision.innerText(),/参考最小：通常/);
  await f('account').selectOption('a');await page.locator('[data-direction-pick="cash"]').click();await page.locator('#pretradeThemePicker').selectOption('AI');await f('entry').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('100');await f('stop').fill('990');if(!await page.locator('#periodHoldingsConfirm').isVisible())await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="pretrade"]').click();A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);A.match(await decision.innerText(),/総合上限は未判定/);
  if(!await page.locator('#periodHoldingsConfirm').isVisible())await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  await page.clock.setFixedTime(new Date(Date.parse(now)+86400000));await f('entry').fill('1001');A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);A.match(await decision.innerText(),/総合上限は未判定/);
  await page.clock.setFixedTime(new Date(now));
  const r=await plan(page);A.equal(r.focused,'pretradeQtyPicker');A.ok(r.qtyY>=0&&r.qtyY+r.qtyH<=r.viewport);A.equal(await f('qty').inputValue(),'');A.equal(await f('lossBudget').inputValue(),'');
  if(width===390){console.log('after plan transfer',JSON.stringify(r));await evidence(page,'rc62-plan-390.png');}
  A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),raw);A.deepEqual(errors,[]);A.deepEqual(outside,[]);await ctx.close();
 }
 console.log('PASS conditional exact period-cap UI, account isolation, confirmation expiry, quantity invariance, transfer focus, 320/390/400, 4-key/network safety; legacy '+legacy);
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
