'use strict';
/* Pure period loss ledger; no storage, market access, or order actions.
 * Inputs are user-observed gross realized losses, not broker-verified results.
 */
const PeriodLossCore=(()=>{
 const money=(typeof module!=='undefined'?require('./risk'):Risk).money,MAX_TICKS=BigInt(Number.MAX_SAFE_INTEGER)*money.SCALE;
 const riskTicks=n=>Number.isSafeInteger(n)&&n>=0?BigInt(n)*money.SCALE:money.decimalTicks(n,{allowZero:true});
 function exactText(t){if(typeof t!=='bigint'||t<0n)return null;const frac=String(t%money.SCALE).padStart(4,'0').replace(/0+$/,'');return String(t/money.SCALE)+(frac?'.'+frac:'');}
 function displayTicks(t){const s=exactText(t);return s===null||t>MAX_TICKS||!money.numberPreserves(s)?null:Number(s);}
 const DAY=86400000, JST=9*3600000, VERSION=1;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
 const yen=n=>Number.isSafeInteger(n)&&n>=0;
 const budget=n=>Number.isSafeInteger(n)&&n>0;
 const amount=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
 const boundedSum=(a,b)=>amount(a)&&amount(b)&&amount(a+b)?a+b:null;
 const id=x=>typeof x==='string'&&x.length>0&&x.length<=100&&x.trim()===x&&!/[\u0000-\u001f]/.test(x);
 const stamp=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===x?Date.parse(x):null;
 const dateJST=ms=>Number.isFinite(ms)&&Math.abs(ms+JST)<8640000000000000?new Date(ms+JST).toISOString().slice(0,10):null;
 const dateStart=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00+09:00'))&&dateJST(Date.parse(d+'T00:00:00+09:00'))===d?Date.parse(d+'T00:00:00+09:00'):null;
 const key=(accountId,d)=>JSON.stringify([accountId,d]);
 const tag=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=100&&x.normalize('NFKC')===x&&!/[、,，\u0000-\u001f]/.test(x);
 const cleanRecord=o=>record(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
 const accountList=a=>Array.isArray(a)&&a.length<=100&&a.every(id)&&new Set(a).size===a.length;
 const empty=()=>({schemaVersion:VERSION,limits:{},snapshots:{}});
 const validLedger=l=>cleanRecord(l)&&l.schemaVersion===VERSION&&cleanRecord(l.limits)&&cleanRecord(l.snapshots);
 function weekDates(now){
  const today=dateJST(now),start=dateStart(today);
  if(start===null)return [];
  const shift=(new Date(start+JST).getUTCDay()+6)%7,first=start-shift*DAY;
  return Array.from({length:shift+1},(_,i)=>dateJST(first+i*DAY));
 }
 // Coverage sum is a necessary check only: overlapping tags can make it large
 // without proving every underlying loss classified. The explicit confirmation
 // remains required; known shortfall and explicit unclassified loss disprove it.
 function themeShortfall(s){
  if(!yen(s.loss)||!cleanRecord(s.themeLosses))return null;
  let remaining=s.loss;
  for(const [t,n] of Object.entries(s.themeLosses))if(t!=='未分類'&&yen(n))remaining=Math.max(0,remaining-n);
  return Math.max(remaining,yen(s.themeLosses['未分類'])&&own(s.themeLosses,'未分類')?s.themeLosses['未分類']:0);
 }
 function validateSnapshot(s,accountIds,now){
  const out=(valid,reason)=>({valid,reason});
  if(!cleanRecord(s)||!accountList(accountIds)||!accountIds.includes(s.accountId))return out(false,'口座IDを確認');
  const begin=dateStart(s.dateJST),obs=stamp(s.observedAt),today=dateJST(now);
  if(begin===null||!today||s.dateJST>today||obs===null||obs<begin||obs>now)return out(false,'日付JST・価格ではなく確定損失の確認時刻を確認');
  if(!['through','closed','none','incomplete'].includes(s.scope)||!['gross-loss','unknown'].includes(s.basis))return out(false,'確認範囲と損失基準を確認');
  if(s.loss!==null&&!yen(s.loss))return out(false,'確定損失は非負整数円または未確認');
  if(s.basis==='gross-loss'&&s.scope!=='incomplete'&&!yen(s.loss))return out(false,'確認済みには金額が必要');
  if(s.basis==='unknown'&&(s.loss!==null||s.scope!=='incomplete'))return out(false,'損失基準不明は未確認のみ');
  if(s.scope==='none'&&(s.loss!==0||s.basis!=='gross-loss'))return out(false,'取引なし確認には0円');
  if(s.scope==='through'&&dateJST(obs)!==s.dateJST)return out(false,'当日途中の確認時刻は同じJST日付');
  if(typeof s.themesComplete!=='boolean'||!cleanRecord(s.themeLosses))return out(false,'テーマ確認範囲を確認');
  if(Object.keys(s.themeLosses).length>100)return out(false,'テーマ件数が上限を超えています');
  for(const [t,n] of Object.entries(s.themeLosses))if(!tag(t)||!yen(n)||!yen(s.loss)||n>s.loss)return out(false,'テーマ損失は各々口座損失以内の非負整数円');
  if(s.themesComplete&&!yen(s.loss))return out(false,'テーマ全件確認には口座損失額が必要');
  return out(true,null);
 }
 function setLimits(ledger,accountIds,accountId,value){
  if(!validLedger(ledger)||!accountList(accountIds)||!accountIds.includes(accountId)||!cleanRecord(value))return {valid:false,reason:'口座・期間予算データを確認'};
  const validLimit=n=>n===null||n===undefined||budget(n);
  if(!validLimit(value.day)||!validLimit(value.week)||!cleanRecord(value.themes)||Object.keys(value.themes).length>100)return {valid:false,reason:'日週上限は正の整数円・未設定'};
  for(const [t,v] of Object.entries(value.themes))if(!tag(t)||!cleanRecord(v)||!validLimit(v.day)||!validLimit(v.week))return {valid:false,reason:'テーマ名と日週上限を確認'};
  const limits=Object.fromEntries(Object.entries(ledger.limits));
  Object.defineProperty(limits,accountId,{value:{day:value.day??null,week:value.week??null,themes:Object.fromEntries(Object.entries(value.themes).map(([t,v])=>[t,{day:v.day??null,week:v.week??null}]))},enumerable:true,configurable:true,writable:true});
  return {valid:true,state:{...ledger,limits}};
 }
 function upsert(ledger,accountIds,s,now){
  if(!validLedger(ledger))return {valid:false,reason:'期間記録の形式を確認'};
  const check=validateSnapshot(s,accountIds,now);
  if(!check.valid)return check;
  const k=key(s.accountId,s.dateJST),snapshots=ledger.snapshots;
  // Refuse ambiguous alias duplicates, do not overwrite/delete arbitrary records.
  if(Object.entries(snapshots).some(([other,x])=>other!==k&&record(x)&&x.accountId===s.accountId&&x.dateJST===s.dateJST))return {valid:false,reason:'同じ口座・日付の重複記録を確認'};
  const prev=own(snapshots,k)?snapshots[k]:null;
  if(prev&&record(prev)&&stamp(prev.observedAt)!==null&&stamp(prev.observedAt)>stamp(s.observedAt))return {valid:false,reason:'登録済みより古い確認時点には戻せません'};
  if(!prev&&Object.keys(snapshots).length>=10000)return {valid:false,reason:'期間記録が上限を超えています'};
  const value={accountId:s.accountId,dateJST:s.dateJST,loss:s.loss,observedAt:s.observedAt,scope:s.scope,basis:s.basis,themesComplete:s.themesComplete&&themeShortfall(s)===0,themeLosses:Object.fromEntries(Object.entries(s.themeLosses))};
  return {valid:true,state:{...ledger,snapshots:{...snapshots,[k]:value}}};
 }
 function getDaily(ledger,accountIds,accountId,d,theme,now,requireObservedAt,duplicates){
  const unknown=reason=>({dateJST:d,known:null,complete:false,observedAt:null,reason});
  if(!validLedger(ledger))return unknown('期間記録の形式不明');
  const k=key(accountId,d),s=own(ledger.snapshots,k)?ledger.snapshots[k]:null;
  if(duplicates.has(d))return unknown('重複記録');
  if(!s)return unknown('未記録');
  if(s.accountId!==accountId||s.dateJST!==d||!validateSnapshot({...s,themesComplete:false,themeLosses:{}},accountIds,now).valid)return unknown('不正な記録');
  if(theme!==null&&!validateSnapshot(s,accountIds,now).valid)return unknown('テーマ記録不正');
  if(s.basis!=='gross-loss'||!yen(s.loss))return unknown('損失基準または金額未確認');
  const today=dateJST(now),obs=stamp(s.observedAt);
  // Historical whole-day coverage needs explicit closed/none observation after
  // the JST calendar day ended. Same-day confirmation is as-of only.
  const finalScope=s.scope==='none'||s.scope==='closed';
  let complete=(d===today&&(finalScope||s.scope==='through'))||(finalScope&&dateJST(obs)>d),reason=complete?null:'当日全件未確認';
  // If a known later reconciliation/position-edit timestamp is supplied,
  // an earlier today snapshot cannot establish a combined current period.
  if(d===today&&requireObservedAt!==undefined&&requireObservedAt!==null){
   const required=stamp(requireObservedAt);
   if(required===null||required>now||obs<required){complete=false;reason='更新後の確定損失未確認';}
  }
  let known=s.loss;
  if(theme!==null){
   const unclassified=themeShortfall(s)>0,covered=s.themesComplete&&!unclassified;
   if(s.scope==='none')known=0;
   else if(own(s.themeLosses,theme))known=s.themeLosses[theme];
   else if(covered)known=0;
   else known=null;
   if(!covered&&s.scope!=='none'){complete=false;reason=unclassified?'テーマ未分類・全件未確認':'テーマ全件未確認';}
  }
  return {dateJST:d,known,complete,observedAt:s.observedAt,reason};
 }
 function period(days,limit,future){
  let knownLoss=null,overflow=false;
  for(const d of days)if(d.known!==null){const sum=boundedSum(knownLoss??0,d.known);if(sum===null){overflow=true;break;}knownLoss=sum;}
  if(overflow)knownLoss=null;
  const complete=days.length>0&&!overflow&&days.every(d=>d.complete&&d.known!==null);
  const configured=limit!==null&&limit!==undefined,validLimit=budget(limit);
  const realizedLoss=complete?knownLoss:null;
  const realizedExceeded=validLimit&&(overflow||(knownLoss!==null&&knownLoss>limit));
  const realizedStatus=!configured?'unconfigured':!validLimit?'invalid-limit':realizedExceeded?'exceeded':!complete?'unverified':'within-as-of';
  const futureTicks=future===null?null:future.ticks,futureRisk=displayTicks(futureTicks);
  const combinedTicks=complete&&futureTicks!==null?BigInt(realizedLoss)*money.SCALE+futureTicks:null;
  const lowerTicks=futureTicks!==null&&!overflow?BigInt(knownLoss??0)*money.SCALE+futureTicks:null;
  const combinedLoss=displayTicks(combinedTicks),lowerBound=displayTicks(lowerTicks);
  const combinedOverflow=futureTicks!==null&&(overflow||lowerTicks>MAX_TICKS);
  const combinedExceeded=validLimit&&(combinedOverflow||(lowerTicks!==null&&lowerTicks>BigInt(limit)*money.SCALE));
  const combinedStatus=!configured?'unconfigured':!validLimit?'invalid-limit':combinedExceeded?(combinedTicks!==null&&!combinedOverflow?'hypothetical-exceeded':'hypothetical-exceeded-partial'):combinedTicks===null?'unverified':'hypothetical-within-as-of';
  return {limit:validLimit?limit:null,knownLoss,realizedLoss,complete,overflow,combinedOverflow,missingDates:days.filter(d=>!d.complete||d.known===null).map(d=>d.dateJST),days,
   realizedStatus,realizedExceeded,realizedRemaining:complete&&validLimit?Math.max(0,limit-realizedLoss):null,
   futureRisk,futureExact:futureTicks===null?null:exactText(futureTicks),combinedLoss,combinedExact:combinedTicks===null||combinedOverflow?null:exactText(combinedTicks),combinedLowerBound:combinedLoss===null?lowerBound:null,combinedStatus,combinedExceeded};
 }
 function getFuture(input,theme){
  const r=input.openRisk;
  if(!record(r)||r.accountId!==input.accountId||r.complete!==true||input.positionsAfterRealizedConfirmed!==true||!amount(r.newRisk)||!amount(r.existingRisk))return null;
  let row=null;
  if(theme!==null){
   const rows=r.themeBreakdown;
   if(!Array.isArray(rows)||!rows.length||rows.length>100||rows.some(t=>!record(t)||!tag(t.name)||t.name==='未分類'||!amount(t.risk)||t.risk>r.existingRisk)||new Set(rows.map(t=>t.name)).size!==rows.length)return null;
   row=rows.find(t=>t.name===theme);if(!row)return null;
  }
  if(r.exactRisk){
   const e=r.exactRisk,parse=v=>typeof v==='string'&&/^\d{1,24}$/.test(v)?BigInt(v):null;
   if(!Array.isArray(e.themes))return null;
   const existing=theme===null?e.account:e.themes.find(t=>t?.name===theme);
   const known=parse(existing?.known),per=parse(e.normalPer),units=parse(e.units);
   if(known===null||per===null||per<=0n||units===null||units<=0n||units>BigInt(Number.MAX_SAFE_INTEGER))return null;
   const added=per*units,total=known+added;
   if(total>MAX_TICKS||Number(exactText(known))!==(theme===null?r.existingRisk:row.risk)||Number(exactText(added))!==r.newRisk)return null;
   return {ticks:total};
  }
  const existing=riskTicks(theme===null?r.existingRisk:row.risk),added=riskTicks(r.newRisk);
  return existing===null||added===null||existing+added>MAX_TICKS?null:{ticks:existing+added};
 }
 function assess(input){
  if(!record(input)||!accountList(input.accountIds)||!input.accountIds.includes(input.accountId)||dateStart(dateJST(input.now))===null)return {valid:false,reason:'口座・時点未確認'};
  const ledger=input.ledger,days=weekDates(input.now),today=days[days.length-1],accountId=input.accountId;
  const limits=validLedger(ledger)&&own(ledger.limits,accountId)&&cleanRecord(ledger.limits[accountId])?ledger.limits[accountId]:{};
  const duplicates=new Set();if(validLedger(ledger)){for(const [alias,x] of Object.entries(ledger.snapshots))if(record(x)&&x.accountId===accountId&&alias!==key(accountId,x.dateJST))duplicates.add(x.dateJST);}
  const scope=(theme,lim)=>{
   const list=days.map(d=>getDaily(ledger,input.accountIds,accountId,d,theme,input.now,input.requiredObservedAt,duplicates));
   const future=getFuture(input,theme);
   return {day:period(list.slice(-1),lim.day,future),week:period(list,lim.week,future)};
  };
  const orderTags=Array.isArray(input.openRisk?.themeBreakdown)?input.openRisk.themeBreakdown.filter(t=>record(t)&&tag(t.name)).map(t=>t.name):[];
  const themeLimits=cleanRecord(limits.themes)?limits.themes:{};
  const themeNames=[...new Set([...Object.keys(themeLimits).filter(tag),...orderTags])];
  if(themeNames.length>100)return {valid:false,reason:'テーマ件数上限超過。期間予算未確認'};
  return {valid:true,accountId,today,weekStart:days[0],ledgerRecognized:validLedger(ledger),account:scope(null,limits),
   themes:themeNames.map(t=>({theme:t,...scope(t,own(themeLimits,t)&&cleanRecord(themeLimits[t])?themeLimits[t]:{})})),
   notice:'登録時点までの確定損失と未約定の想定を分離。SBI実口座の全件・注文可否を保証しません。'};
 }
 return {empty,setLimits,upsert,assess,dateJST,weekDates,key,validateSnapshot};
})();if(typeof module!=='undefined')module.exports=PeriodLossCore;
