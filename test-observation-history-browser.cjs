'use strict';
const A=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=process.env.APP_ROOT||__dirname,{now,...fixture}=require(path.join(root,'test-pretrade-period-cap.js'));
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)&&p!==root)return res.writeHead(403).end();const f=p===root?path.join(root,'index.html'):p;fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b));});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
const opts={headless:true};if(process.env.CHROME_BIN&&process.env.ENGINE!=='webkit'){opts.executablePath=process.env.CHROME_BIN;opts.args=['--disable-dev-shm-usage','--no-sandbox'];}
browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch(opts);const url='http://127.0.0.1:'+server.address().port+'/';
for(const width of [320,390,400]){
const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true}),page=await context.newPage(),external=[],errors=[];
page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
await page.goto(url);await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
A.equal(await page.evaluate(async fixture=>(await GuardedStorage.write({'trade-risk-portfolio-v1':JSON.stringify(fixture),'trade-risk-v01':JSON.stringify({assets:'1000000',risk:'2'})})).valid,fixture),true);await page.reload();await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);
const storage=()=>page.evaluate(async()=>({ls:Object.entries(localStorage).sort(),db:await indexedDB.databases().then(x=>x.map(v=>v.name).sort())})),base=await storage();A.equal(base.ls.length,4);
await page.locator('[data-tab="portfolio"]').click();const panel=page.locator('[data-observation-demo]'),q=n=>panel.locator('[data-observation="'+n+'"]'),result=q('result');
await panel.locator('summary').click();A.match(await panel.textContent(),/実際の口座・保有・価格の読み取り、保存、自動観測はしません/);
await q('next').click();A.match(await result.textContent(),/観測 1点/);A.match(await result.textContent(),/2点未満/);
await q('next').click();await q('next').click();A.match(await result.textContent(),/観測 3点/);A.match(await result.textContent(),/7000円 ／ 1000円/);A.match(await result.textContent(),/縮小4000円/);
if(width===390&&process.env.EVIDENCE_DIR){fs.mkdirSync(process.env.EVIDENCE_DIR,{recursive:true});await result.evaluate(e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,'observation-demo-390.png')});}
await q('next').click();A.match(await result.textContent(),/観測 3点/);
await q('interrupt').click();A.match(await result.textContent(),/観測未成立/);A.doesNotMatch(await result.textContent(),/7000円/);
await q('next').click();A.match(await result.textContent(),/区間 2・観測 1点/);A.match(await result.textContent(),/2点未満/);
await q('direction').selectOption('short');A.match(await result.textContent(),/観測未成立/);await q('next').click();await q('next').click();await q('next').click();A.match(await result.textContent(),/縮小4000円/);
await page.locator('[data-tab="dashboard"]').click();await page.locator('[data-tab="portfolio"]').click();A.match(await result.textContent(),/観測未成立/);
await page.reload();await page.waitForFunction(()=>!document.querySelector('main').hidden&&!document.querySelector('main').inert);A.match(await result.textContent(),/観測未成立/);
A.deepEqual(await storage(),base);A.deepEqual(external,[]);A.deepEqual(errors,[]);A.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
console.log('PASS observation synthetic-only entry, exact values, interrupted interval, reset on reload, storage/DB unchanged and external 0, width '+width);await context.close();
}
}finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
