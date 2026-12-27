'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs/promises'), path=require('node:path');
const root=__dirname, origin='http://127.0.0.1:'+Number(process.env.OCR_SPIKE_PORT||18764);
const names=['synthetic-1-dark','synthetic-1-light','synthetic-5-dark','synthetic-5-light','synthetic-5-dark-small','synthetic-5-dark-cut','synthetic-15-dark','synthetic-15-light'];
const normalize=s=>String(s).normalize('NFKC').replace(/[\t ]/g,'').replace(/,/g,'').replace(/\u3000/g,'');
function score(output,truth){
 // Strict line/row shape; no value inferred, no fuzzy correction or positional shifting.
 const raw=output.split('\n').slice(1).join('\n');
 const lines=raw.split('\n').map(x=>normalize(x)).filter(Boolean);
 const blocks=new Map(),duplicates=[];let cur=null;
 for(const line of lines){
  const key=line.match(/^(\d{4})(?![\d/])/)?.[1];
  if(key){if(blocks.has(key))duplicates.push(key);cur=key;if(!blocks.has(cur))blocks.set(cur,[])}
  if(cur)blocks.get(cur).push(line);
 }
 const fields=['code','name','qty','current','entry','kind','lot'];
 const rows=truth.rows.map(t=>{
  const b=blocks.get(t.code)||[],joined=b.join('');
  // First and second lines need exact layouts; a mismatch remains unresolved.
  const first=b[0]?.match(/^(\d{4})(.*?)((?:\d+))株([\d.]+)円$/);
  const second=b[1]?.match(/^(\d{4}\/\d{2}\/\d{2})(買建|売建)([\d.]+)円$/);
  const got={code:b.length?t.code:null,name:first?.[2]??null,qty:first?Number(first[3]):null,current:first?.[4]??null,entry:second?.[3]??null,kind:second?.[2]??null,lot:second?.[1]??null};
  // The strict parser may see the name consume part of the qty. The lazy capture and regex trailing digits preserve the intended boundary.
  const exact=Object.fromEntries(fields.map(k=>[k,got[k]===t[k]]));
  return {code:t.code,recognized:joined,expected:t,got,exact,complete:fields.every(k=>exact[k])&&b.length===2&&!duplicates.includes(t.code)};
 });
 const wrong=rows.flatMap(r=>fields.filter(k=>!r.exact[k]).map(k=>({code:r.code,field:k,expected:r.expected[k],observed:r.got[k],missing:r.got[k]===null})));
 return {rows:rows.length,completeRows:rows.filter(r=>r.complete).length,fields:rows.length*fields.length,exactFields:rows.reduce((a,r)=>a+fields.filter(k=>r.exact[k]).length,0),unresolvedOrWrong:wrong,unexpectedCodes:[...blocks.keys()].filter(x=>!truth.rows.some(r=>r.code===x)),duplicates,details:rows};
}
(async()=>{
 const report={synthetic:true,startedAt:new Date().toISOString(),cases:[],requests:[],failures:[],console:[]};
 let browser; const lock=path.join(root,'network-locked'),log=path.join(root,'logs/server-requests.jsonl');
 const model=path.join(root,'dist/lang/jpn.traineddata.gz'),modelHold=model+'.missing-case';
 const count=async()=>((await fs.readFile(log,'utf8').catch(()=>'' )).trim().split('\n').filter(Boolean).length);
 try{
  await fs.unlink(lock).catch(()=>{});
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--proxy-server=direct://']});
  let context=await browser.newContext({serviceWorkers:'block'}),session=await browser.newBrowserCDPSession();
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort('blockedbyclient'));
  context.on('request',r=>report.requests.push({url:r.url(),ts:new Date().toISOString()}));
  context.on('requestfailed',r=>report.failures.push({url:r.url(),error:r.failure()}));
  let p=await context.newPage();p.on('console',m=>report.console.push(m.type()+': '+m.text().slice(0,300)));p.on('pageerror',e=>report.console.push('error: '+e.message));
  async function memory(){
   try{const proc=(await session.send('SystemInfo.getProcessInfo')).processInfo;
    const v=await Promise.all(proc.map(async x=>({type:x.type,id:x.id,kb:Number((await fs.readFile('/proc/'+x.id+'/status','utf8')).match(/VmRSS:\s+(\d+)/)?.[1]??0)})));
    return {processes:v,sumRSSKiB:v.reduce((a,x)=>a+x.kb,0),note:'point-in-time RSS, shared pages may be double counted; not peak/iPhone'};
   }catch(e){return {unavailable:e.message}}
  }
  await p.goto(origin+'/');
  for(const name of names){
   const c={fixture:name};report.cases.push(c);
   await context.setOffline(false);await fs.unlink(lock).catch(()=>{});
   await p.selectOption('#fixture',name);await p.click('#prepare');
   await p.waitForFunction(()=>document.querySelector('#out').textContent.startsWith('準備完了')||document.querySelector('#out').textContent.startsWith('停止：'),{},{timeout:60000});
   c.prepare=await p.textContent('#out');if(!c.prepare.startsWith('準備完了'))continue;
   c.memoryPrepared=await memory();c.serverBefore=await count();c.browserBefore=report.requests.length;
   await fs.writeFile(lock,'synthetic test');await context.setOffline(true);
   await p.click('#run');
   await p.waitForFunction(()=>document.querySelector('#out').textContent.startsWith('認識時間')||document.querySelector('#out').textContent.startsWith('停止：'),{},{timeout:60000});
   c.output=await p.textContent('#out');
   await p.waitForFunction(()=>!document.querySelector('#preview').hasAttribute('src'),{},{timeout:10000});
   for(let i=0;i<30&&p.workers().length;i++)await p.waitForTimeout(100);
   c.workersAfter=p.workers().length;c.memoryAfter=await memory();
   c.serverAfter=await count();c.browserAfter=report.requests.length;
   c.networkZero=c.serverAfter===c.serverBefore&&c.browserAfter===c.browserBefore;
   c.ocr=score(c.output,JSON.parse(await fs.readFile(path.join(root,'fixtures',name+'.json'),'utf8')));
   console.log(name,c.prepare,c.output.split('\n')[0],c.ocr.completeRows+'/'+c.ocr.rows,c.ocr.exactFields+'/'+c.ocr.fields,'networkZero',c.networkZero,'workersAfter',c.workersAfter);
   // Save incremental evidence for interruption.
   await fs.writeFile(path.join(root,'logs/batch-smoke.json'),JSON.stringify(report,null,2)+'\n');
  }
  await context.setOffline(false);await fs.unlink(lock).catch(()=>{});
  await fs.rename(model,modelHold);
  try{
   await p.click('#prepare');
   await p.waitForFunction(()=>document.querySelector('#out').textContent.startsWith('停止：'),{},{timeout:20000});
   report.missing={message:await p.textContent('#out'),runDisabled:await p.locator('#run').isDisabled(),workers:p.workers().length};
  }finally{await fs.rename(modelHold,model)}
  report.passNetwork=report.cases.length===8&&report.cases.every(c=>c.networkZero&&c.workersAfter===0)&&report.missing?.runDisabled&&report.missing?.workers===0;
 }catch(e){report.error=e.message;process.exitCode=1}
 finally{
  if(browser)await browser.close();
  await fs.unlink(lock).catch(()=>{});
  // interrupted rename recovery on this isolated copy only
  if(await fs.access(modelHold).then(()=>true,()=>false))await fs.rename(modelHold,model);
  report.finishedAt=new Date().toISOString();
  await fs.writeFile(path.join(root,'logs/batch-smoke.json'),JSON.stringify(report,null,2)+'\n');
  console.log('FINAL',JSON.stringify({passNetwork:report.passNetwork,missing:report.missing,error:report.error}));
 }
})();
