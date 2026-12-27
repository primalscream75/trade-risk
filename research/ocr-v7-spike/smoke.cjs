'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs/promises'), path=require('node:path');
const root=__dirname, origin='http://127.0.0.1:'+Number(process.env.OCR_SPIKE_PORT||18764);
(async()=>{
 const report={synthetic:true,startedAt:new Date().toISOString(),requests:[],failures:[],console:[],serverRequestsBefore:0,serverRequestsAfter:0};
 let browser;
 const lock=path.join(root,'network-locked'),log=path.join(root,'logs/server-requests.jsonl');
 const count=async()=>((await fs.readFile(log,'utf8').catch(()=>'' )).trim().split('\n').filter(Boolean).length);
 try{
  await fs.unlink(lock).catch(()=>{});
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--proxy-server=direct://']});
  let context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort('blockedbyclient'));
  context.on('request',r=>report.requests.push({url:r.url(),ts:new Date().toISOString()}));
  context.on('requestfailed',r=>report.failures.push({url:r.url(),error:r.failure()}));
  let p=await context.newPage();p.on('console',m=>report.console.push(m.type()+': '+m.text().slice(0,300)));p.on('pageerror',e=>report.console.push('error: '+e.message));
  await p.goto(origin+'/');
  await p.click('#prepare');
  await p.waitForFunction(()=>document.querySelector('#out').textContent.startsWith('準備完了')||document.querySelector('#out').textContent.startsWith('停止：'),{},{timeout:90000});
  report.prepare=await p.textContent('#out');
  if(!report.prepare.startsWith('準備完了'))throw Error(report.prepare);
  report.serverRequestsBefore=await count();
  report.networkRequestCountBefore=report.requests.length;
  // The process has no permitted foreign hosts in the browser context.
  // Local server ALSO switches to deny all; context offline independently.
  await fs.writeFile(lock,'synthetic network test\n');
  await context.setOffline(true);
  await p.click('#run');
  await p.waitForFunction(()=>document.querySelector('#out').textContent.startsWith('認識時間')||document.querySelector('#out').textContent.startsWith('停止：'),{},{timeout:90000});
  report.output=await p.textContent('#out');
  report.serverRequestsAfter=await count();
  report.networkRequestCountAfter=report.requests.length;
  report.pass=report.output.startsWith('認識時間') && report.serverRequestsBefore===report.serverRequestsAfter && report.networkRequestCountBefore===report.networkRequestCountAfter && /1000/.test(report.output);
  if(!report.pass)process.exitCode=1;
 }catch(e){report.error=e.message;report.pass=false;process.exitCode=1}
 finally{
  if(browser)await browser.close();
  await fs.unlink(lock).catch(()=>{});
  report.finishedAt=new Date().toISOString();
  await fs.writeFile(path.join(root,'logs/smoke.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({pass:report.pass,prepare:report.prepare,output:report.output,error:report.error,before:report.serverRequestsBefore,after:report.serverRequestsAfter},null,2));
 }
})();
