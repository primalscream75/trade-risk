'use strict';
// A display projection of existing dashboard evidence, not a new risk or P/L calculation.
const TodaySummary=(()=>{
 function slot(s,duplicate=false){
  if(duplicate||!s||!Number.isFinite(s.limit)&&s.status!=='unconfigured')return {kind:'unknown',remaining:null};
  if(s.status==='unconfigured')return {kind:'unconfigured',remaining:null};
  const usable=Number.isSafeInteger(s.remaining)&&s.remaining>=0;
  if(s.status==='exceeded')return {kind:'exceeded',remaining:usable?s.remaining:null};
  if(s.status==='within-as-of'&&usable)return {kind:'as-of',remaining:s.remaining};
  return {kind:'unknown',remaining:null};
 }
 function stamp(v,now){
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))return null;
  const t=Date.parse(v);return Number.isFinite(t)&&t<=now&&new Date(t).toISOString()===v?t:null;
 }
 function accountTimes(rows,key,now){
  // Per-account last *recorded* event; an absent row is never a zero.
  const times=rows.map(r=>r.duplicate?null:stamp(r[key],now)).filter(x=>x!==null);
  return {recordedCount:times.length,registeredCount:rows.length,oldest:times.length?Math.min(...times):null};
 }
 function project(model,now=Date.now()){
  if(!model?.result||!Array.isArray(model.result.byAccount)||!Number.isFinite(now))throw Error('未確認');
  const rows=model.result.byAccount,periods=Array.isArray(model.periodRows)?model.periodRows:[],seen=new Set();
  const accounts=rows.map(r=>{
   const p=periods.filter(x=>x.id===r.id),ambiguous=r.duplicate||seen.has(r.id)||p.length!==1||rows.filter(x=>x.id===r.id).length!==1;seen.add(r.id);
   return {name:r.name,day:slot(p[0]?.slots?.find(s=>s.label==='本日'),ambiguous),week:slot(p[0]?.slots?.find(s=>s.label==='今週'),ambiguous)};
  });
  const counts=kind=>({remainingKnown:accounts.filter(x=>x[kind].remaining!==null).length,exceeded:accounts.filter(x=>x[kind].kind==='exceeded').length});
  const e=model.marketEvidence||{},n=Number.isInteger(e.count)&&e.count>=0?e.count:null,knownCounts=e.counts&&typeof e.counts==='object'&&Object.values(e.counts).every(v=>Number.isInteger(v)&&v>=0)&&Object.values(e.counts).reduce((sum,v)=>sum+v,0)===n;
  const missing=knownCounts?(e.counts.unknown||0)+(e.counts.future||0):null;
  return {netRealized:{status:'not-linked-unconfirmed',yen:null},registeredAccounts:rows.length,day:counts('day'),week:counts('week'),accounts,price:{registeredCount:n,recordedCount:n===null||missing===null?null:Math.max(0,n-missing),oldest:knownCounts&&Number.isFinite(e.oldest)&&e.oldest<=now?e.oldest:null},holding:accountTimes(rows,'lastPositionChange',now),margin:accountTimes(rows,'marginUpdatedAt',now),neverLive:true,openRiskCombined:false};
 }
 return {project};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=TodaySummary;
