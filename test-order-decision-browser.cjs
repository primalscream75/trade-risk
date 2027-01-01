'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright'),{now,...fixture}=require('./test-pretrade-period-cap');
const root=__dirname,keys=['trade-risk-portfolio-v1','trade-risk-v01','trade-risk-revision:trade-risk-portfolio-v1','trade-risk-revision:trade-risk-v01'];
const legacy=process.env.LEGACY_COMPARE==='1';
const server=http.createServer((req,res)=>{let route=new URL(req.url,'http://localhost').pathname,before=route.startsWith('/r63/');if(before)route=route.slice(4);if(before&&route==='/pretrade.js')route='/pretrade-r63.js';if(before&&route==='/pretrade-period-cap.js')route='/pretrade-period-cap-r63.js';if(before&&(route==='/'||route==='/index.html'))route='/index-r63.html';if(before&&route==='/sw.js')return res.writeHead(404).end();const p=path.resolve(root,'.'+route);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
 browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
 const evidence=(p,name)=>process.env.EVIDENCE_DIR?p.screenshot({path:path.join(process.env.EVIDENCE_DIR,name)}):Promise.resolve();
 async function setup(width,before){
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await ctx.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))outside.push(r.url());});
  await page.clock.setFixedTime(new Date(now));await page.goto(url+(before?'r63/':''));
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

 if(legacy){
  const {ctx,page}=await setup(390,true);
  await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  A.equal(await page.locator('#standaloneBudgetPanel').isVisible(),false);
  await page.locator('#pretradeQtyPicker').selectOption('700');await page.locator('[data-period-cap]').scrollIntoViewIfNeeded();await evidence(page,'rc63-order-390.png');await ctx.close();
 }
 for(const width of [320,390,400]){
  const {ctx,page,errors,outside,raw,f}=await setup(width,false),d=page.locator('[data-order-decision]');
  A.equal(await f('lossBudget').isVisible(),true);
  A.match(await d.innerText(),/総合上限は未判定/);
  await f('lossBudget').fill('3000');await page.locator('#pretradeQtyPicker').selectOption('700');
  A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  A.match(await d.innerText(),/個別許容額の通常／急落[\s\S]*300株／100株/);
  A.match(await d.innerText(),/全設定予算の参考上限：通常[\s\S]*300株/);
  if(width===390){await d.scrollIntoViewIfNeeded();await evidence(page,'rc64-order-390.png');}
  await d.locator('[data-order-decision-apply="applyNormal"]').click();
  A.equal(await f('qty').inputValue(),'300');A.equal(await f('lossBudget').inputValue(),'3000');A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),true);
  await d.locator('[data-order-decision-apply="applyGap"]').click();
  A.equal(await f('qty').inputValue(),'100');A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  await page.locator('#pretradeQtyPicker').selectOption('700');await f('lossBudget').fill('20000');
  A.match(await d.innerText(),/全設定予算の参考上限：通常[\s\S]*500株/);
  await f('lossBudget').fill('99');A.match(await d.innerText(),/参考上限0株/);A.equal(await f('qty').inputValue(),'700');A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  await f('lossBudget').fill('');A.match(await d.innerText(),/未設定/);A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  await f('lossBudget').fill('3000');await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="pretrade"]').click();A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  if(!await page.locator('#periodHoldingsConfirm').isVisible())await page.locator('#periodDetails>summary').click();await page.locator('#periodHoldingsConfirm').check();
  await page.clock.setFixedTime(new Date(Date.parse(now)+86400000));
  // Existing button must not apply a stale captured decision even if the
  // visibility/date polling event has not fired before the click.
  await d.locator('[data-order-decision-apply="applyNormal"]').click();
  A.equal(await f('qty').inputValue(),'700');A.equal(await d.locator('[data-order-decision-apply]').count(),0);
  await page.clock.setFixedTime(new Date(now));
  await f('account').selectOption('b');A.equal(await f('lossBudget').inputValue(),'');A.equal(await page.locator('#periodHoldingsConfirm').isChecked(),false);
  await f('account').selectOption('a');await page.locator('[data-direction-pick="cash"]').click();await page.locator('#pretradeThemePicker').selectOption('AI');await f('entry').fill('1000');await page.locator('#pretradeQtyPicker').selectOption('100');await f('stop').fill('990');
  await d.getByRole('button',{name:'既存建玉の縮小比較へ（対象口座を確認）'}).click();A.equal(await page.locator('#stress').isVisible(),true);A.equal(await page.locator('#holdingReductionPanel').evaluate(x=>x.open),true);A.equal(await page.locator('#stressAccount').evaluate(x=>document.activeElement===x),true);
  A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));A.deepEqual(await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys),raw);A.deepEqual(errors,[]);A.deepEqual(outside,[]);await ctx.close();
 }
 console.log('PASS RC64 individual+period order cap/recalculation, stale click rejection, zero/unconfigured/unknown, account isolation, reduction navigation, 320/390/400, storage/network safety');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
