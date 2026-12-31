'use strict';
// Synthetic opportunity replay only. No input from account storage, price APIs,
// settlement history, live trading, or actual securities.
const OpportunityReplay=(()=>{
 const DAY=86400000n, BPS=10000n, MAX_CASES=200, MAX_MARKS=1000;
 const RULES=Object.freeze([
  Object.freeze({id:'baseline',name:'従来'}),
  Object.freeze({id:'stop',name:'損切',stopBps:400}),
  Object.freeze({id:'take',name:'利確',takeBps:600}),
  Object.freeze({id:'size',name:'数量半分',half:true}),
  Object.freeze({id:'market',name:'地合い',market:true}),
  Object.freeze({id:'combo',name:'複合',stopBps:400,takeBps:600,half:true,market:true})
 ]);
 const x=(date,minutes)=>new Date(Date.parse(date+'T00:00:00Z')+minutes*60000).toISOString().replace('.000Z','Z');
 function opportunity(id,date,side,market,take,qty,prices,offsets=[60,120,180,240],unavailable=[]){
  const entry=x(date,0);
  return {id,signalAt:x(date,-30),entryAt:entry,plannedExitAt:x(date,offsets.at(-1)),entryPrice:1000,entryExecutable:true,side,market,baselineTake:take,qty,
    commission:100,financingBpsPerDay:2,slip:2,
    quotes:prices.map((price,i)=>({at:x(date,offsets[i]),price,executable:!unavailable.includes(i)}))};
 }
 // All dates and prices are invented, not actual market sessions/observations.
 // Train/test cut and rule numbers were fixed for this demo; no fitting.
 const DEMO={source:'synthetic',capital:1000000,lot:100,trainStart:'2026-11-01T00:00:00Z',splitAt:'2026-12-01T00:00:00Z',testEnd:'2027-01-01T00:00:00Z',opportunities:[
  opportunity('tr1','2026-11-02','long','calm',true,200,[1050,1080,1100,1060]),
  opportunity('tr2','2026-11-04','short','calm',true,200,[1045,1075,1030,1000]),
  opportunity('tr3','2026-11-06','long','adverse',true,400,[970,940,920,900]),
  opportunity('tr4','2026-11-09','long','unknown',false,200,[1030,1080,1100,1110]),
  opportunity('tr5','2026-11-12','short','calm',true,400,[940,900,950,930],[60,120,1440,1500]),
  opportunity('tr6','2026-11-16','short','adverse',true,200,[970,900,880,870]),
  opportunity('tr7','2026-11-18','long','calm',true,100,[945,900,1000,1070]),
  opportunity('tr8','2026-11-20','long','calm',true,1000,[1020,1040,1080,1090]),
  opportunity('te1','2026-12-02','long','calm',true,200,[1070,1080,980,970]),
  opportunity('te2','2026-12-03','long','calm',true,200,[950,880,920,1050],[60,120,180,240],[0]),
  opportunity('te3','2026-12-05','short','calm',true,400,[1055,1090,1100,1130]),
  opportunity('te4','2026-12-07','short','calm',true,400,[930,920,1040,1020],[60,120,1440,1500]),
  opportunity('te5','2026-12-10','long','adverse',true,200,[1040,1060,1090,1110]),
  opportunity('te6','2026-12-12','long','unknown',true,400,[980,920,900,890]),
  opportunity('te7','2026-12-14','short','calm',false,200,[995,970,940,930]),
  opportunity('te8','2026-12-16','short','adverse',false,200,[1040,1055,1100,1140]),
  opportunity('te9','2026-12-18','long','calm',true,100,[1020,1010,990,1030]),
  opportunity('te10','2026-12-21','short','calm',true,1000,[990,1000,1010,950])
 ]};
 const cloneDemo=()=>JSON.parse(JSON.stringify(DEMO));
 const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 function instant(s){
  if(typeof s!=='string'||!/^20\d{2}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s))return null;
  const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString().replace('.000Z','Z')===s?n:null;
 }
 function validate(data){
  const fail=reason=>({valid:false,reason});
  if(!data||data.source!=='synthetic')return fail('合成固定データ以外は対象外');
  if(!integer(data.capital,1,100000000000)||!integer(data.lot,1,100000))return fail('資金・売買単位不正');
  const trainStart=instant(data.trainStart),split=instant(data.splitAt),testEnd=instant(data.testEnd);
  if([trainStart,split,testEnd].includes(null)||!(trainStart<split&&split<testEnd))return fail('期間境界不正');
  if(!Array.isArray(data.opportunities)||!data.opportunities.length||data.opportunities.length>MAX_CASES)return fail('候補件数不正');
  let previousExit=-Infinity;const ids=new Set(),train=[],test=[];
  for(const o of data.opportunities){
   if(!o||typeof o.id!=='string'||!/^[-A-Za-z0-9_]{1,40}$/.test(o.id)||ids.has(o.id))return fail('候補ID不正・重複');
   ids.add(o.id);
   const signal=instant(o.signalAt),entry=instant(o.entryAt),end=instant(o.plannedExitAt);
   if([signal,entry,end].includes(null)||!(signal<entry&&entry<end)||entry<=previousExit)return fail('事前時刻・時系列・同時保有が不正');
   if(entry<trainStart||end>=testEnd||(entry<split&&end>=split))return fail('期間外・分割をまたぐ取引');
   // A test signal must also be in the held-out period; avoid mixed-boundary
   // decision state. No training parameters are fitted in this demonstration.
   if(signal<(entry<split?trainStart:split))return fail('事前情報時刻が期間境界をまたぐ');
   previousExit=end;
   if(!['long','short'].includes(o.side)||!['calm','adverse','unknown'].includes(o.market)||typeof o.baselineTake!=='boolean'||o.entryExecutable!==true)return fail('売買・事前判断・約定可能性不明');
   if(!integer(o.entryPrice,1,10000000)||!integer(o.qty,1,1000000)||o.qty%data.lot||
      !integer(o.commission,0,10000000)||!integer(o.financingBpsPerDay,0,10000)||!integer(o.slip,0,1000000)||o.slip>=o.entryPrice)return fail('価格・株数・費用不正');
   if(!Array.isArray(o.quotes)||!o.quotes.length||o.quotes.length>MAX_MARKS)return fail('価格観測不足');
   let last=entry;const quotes=[];
   for(const q of o.quotes){
    const at=instant(q?.at);
    if(at===null||at<=last||at>end||!integer(q.price,1,10000000)||q.price<=o.slip||typeof q.executable!=='boolean')return fail('価格観測時刻・価格・約定可能性不正／同時刻');
    last=at;quotes.push({at,price:q.price,executable:q.executable});
   }
   if(last!==end||!quotes.at(-1).executable)return fail('予定決済の観測・約定可能価格不足');
   const rec={id:o.id,signal,entry,end,entryPrice:o.entryPrice,side:o.side,market:o.market,baselineTake:o.baselineTake,qty:o.qty,
    commission:o.commission,financingBpsPerDay:o.financingBpsPerDay,slip:o.slip,quotes};
   (entry<split?train:test).push(rec);
  }
  if(!train.length||!test.length)return fail('訓練・検証期間の片方が空');
  return {valid:true,train,test,capital:data.capital,lot:data.lot};
 }
 const ceil=(a,b)=>(a+b-1n)/b;
 function entryExec(o){return BigInt(o.entryPrice+(o.side==='long'?o.slip:-o.slip));}
 function finance(o,qty,at){
  // Simple explicit assumption: ceil holding days (minimum 1), daily bps,
  // rounded up to JPY. Not SBI official credit-interest calculation.
  const days=at===o.entry?1n:ceil(BigInt(at-o.entry),DAY);
  return ceil(entryExec(o)*BigInt(qty)*BigInt(o.financingBpsPerDay)*days,BPS);
 }
 function requirement(o,qty){
  // No leverage: same conservative full entry notional + both commissions
  // + maximum planned financing reserve for longs and shorts.
  return BigInt(o.entryPrice+o.slip)*BigInt(qty)+2n*BigInt(o.commission)+finance(o,qty,o.end);
 }
 function valuation(o,qty,price,at){
  const entry=entryExec(o),exit=BigInt(price+(o.side==='long'?-o.slip:o.slip)),gross=(exit-entry)*BigInt(qty)*(o.side==='long'?1n:-1n);
  const commission=2n*BigInt(o.commission),financing=finance(o,qty,at);
  return {entry,exit,gross,commission,financing,slippage:BigInt(o.slip)*BigInt(qty)*2n,net:gross-commission-financing};
 }
 function trade(o,qty,rule){
  let triggered=null,triggerAt=null,exit=null;const marks=[{at:o.entry,net:valuation(o,qty,o.entryPrice,o.entry).net}];
  for(const q of o.quotes){
   const m=valuation(o,qty,q.price,q.at);marks.push({at:q.at,net:m.net});
   // A stop/take signal can arise from a non-executable observation. Fill
   // strictly later, never at that trigger quote or the threshold itself.
   if(triggered&&q.executable){exit={...m,reason:triggered,at:q.at,quote:q.price,triggerAt};break;}
   if(q.at===o.end){exit={...m,reason:'planned',at:q.at,quote:q.price,triggerAt:null};break;}
   if(!triggered){
    const move=BigInt(q.price-o.entryPrice)*BigInt(o.side==='long'?1:-1)*BPS;
    if(rule.stopBps&&move<= -BigInt(o.entryPrice)*BigInt(rule.stopBps)){triggered='stop';triggerAt=q.at;}
    else if(rule.takeBps&&move>=BigInt(o.entryPrice)*BigInt(rule.takeBps)){triggered='take';triggerAt=q.at;}
   }
  }
  if(!exit)throw Error('検証済みデータに予定決済がない');
  return {...exit,marks,qty};
 }
 function runPeriod(rows,capital,lot,rule){
  let equity=BigInt(capital),peak=equity,maxDD=0n,maxDDRate=0,net=0n,commissions=0n,financing=0n,slippage=0n,executed=0,missedProfit=0n,avoidedLoss=0n,unpricedSkipped=0;
  const records=[],curve=[{at:rows[0].signal,equity,kind:'opening'}];
  function mark(at,value,kind){
   if(value>peak)peak=value;
   const dd=peak-value;
   if(dd>maxDD)maxDD=dd;
   if(peak>0n)maxDDRate=Math.max(maxDDRate,Number(dd)/Number(peak));
   curve.push({at,equity:value,kind});
  }
  for(const o of rows){
   // All decision inputs below are fixed before entry or current entry quote
   // and current simulated capital. No future quotes in this decision.
   const before=equity;const qty=rule.half?Math.floor(o.qty/(2*lot))*lot:o.qty;
   let skip=!o.baselineTake?'baseline-skip':rule.market&&o.market!=='calm'?'market':qty===0?'lot':requirement(o,qty)>equity?'capital':null;
   if(skip){
    // After the hypothetical opportunity period, compute a separately
    // labelled baseline-size counterfactual only if feasible at entry.
    let hypothetical=null;
    if(requirement(o,o.qty)<=before){hypothetical=trade(o,o.qty,RULES[0]).net;
      if(hypothetical>0n)missedProfit+=hypothetical;
      else avoidedLoss-=hypothetical;
    }else unpricedSkipped++;
    mark(o.entry,equity,'skip');mark(o.end,equity,'skip-end');
    records.push({id:o.id,side:o.side,market:o.market,decision:'skip',reason:skip,qty:0,equityBefore:before,equityAfter:equity,net:0n,hypotheticalBaseline:hypothetical});
    continue;
   }
   const t=trade(o,qty,rule);
   for(const m of t.marks)mark(m.at,before+m.net,m.at===t.at?'exit':'observed-mark');
   equity+=t.net;net+=t.net;commissions+=t.commission;financing+=t.financing;slippage+=t.slippage;executed++;
   records.push({id:o.id,side:o.side,market:o.market,decision:'execute',reason:t.reason,qty,entry:o.entry,triggerAt:t.triggerAt,exitAt:t.at,exitQuote:t.quote,entryExec:t.entry,exitExec:t.exit,gross:t.gross,commission:t.commission,financing:t.financing,slippage:t.slippage,equityBefore:before,equityAfter:equity,net:t.net,hypotheticalBaseline:null});
  }
  return {rule:rule.id,name:rule.name,opportunities:rows.length,executed,skipped:rows.length-executed,endingEquity:equity,net,commissions,financing,slippage,maxDD,maxDDRate,meanPerOpportunity:Number(net)/rows.length,meanPerExecuted:executed?Number(net)/executed:null,missedProfit,avoidedLoss,unpricedSkipped,records,curve};
 }
 function run(data=cloneDemo()){
  const v=validate(data);
  if(!v.valid)return v;
  return {valid:true,source:'synthetic-only',train:RULES.map(r=>runPeriod(v.train,v.capital,v.lot,r)),test:RULES.map(r=>runPeriod(v.test,v.capital,v.lot,r)),capital:v.capital,lot:v.lot,trainStart:data.trainStart,splitAt:data.splitAt,testEnd:data.testEnd,noFitting:true};
 }
 return {RULES,cloneDemo,validate,run};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OpportunityReplay;
