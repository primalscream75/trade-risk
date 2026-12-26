'use strict';
/* Same portfolio transaction, no separate storage key; safe migration/restore. */
const PeriodLossIntegration=(()=>{
 const Core=typeof module!=='undefined'?require('./period-loss-core'):PeriodLossCore;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const clone=o=>JSON.parse(JSON.stringify(o));
 const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const ids=s=>s.accounts.map(a=>a.id);
 const has=s=>own(s,'periodLossBudget');
 function check(s,now=Date.now()){
  if(!has(s))return {valid:true,ledger:Core.empty(),legacy:true};
  const l=s.periodLossBudget,a=ids(s);
  if(!object(l)||l.schemaVersion!==1||!object(l.limits)||!object(l.snapshots)||Object.keys(l.snapshots).length>10000)return {valid:false,reason:'期間損失の保存形式が不正です'};
  for(const [k,v] of Object.entries(l.limits))if(!Core.setLimits(Core.empty(),a,k,v).valid)return {valid:false,reason:'期間予算の口座または上限が不正です'};
  for(const [k,v] of Object.entries(l.snapshots))if(!object(v)||k!==Core.key(v.accountId,v.dateJST)||!Core.validateSnapshot(v,a,now).valid)return {valid:false,reason:'期間損失の口座・日付・金額が不正です'};
  return {valid:true,ledger:l,legacy:false};
 }
 function change(s,accountId,action,now=Date.now()){
  const c=check(s,now);
  if(!c.valid)return c;
  let result;
  if(action?.kind==='limits')result=Core.setLimits(c.ledger,ids(s),accountId,action.value);
  else if(action?.kind==='snapshot'&&action.value?.accountId===accountId)result=Core.upsert(c.ledger,ids(s),action.value,now);
  else return {valid:false,reason:'対象口座・操作が不正です'};
  return result.valid?{valid:true,ledger:result.state}:result;
 }
 function invalidateToday(l,accountIds,now){
  const result=clone(l);
  for(const id of accountIds){const k=Core.key(id,Core.dateJST(now)),v=result.snapshots[k];if(v)v.scope='incomplete';}
  return result;
 }
 function onPortfolioChange(previous,next,now=Date.now()){
  if(!has(next))return {valid:true};
  const c=check(previous,now);
  if(!c.valid)return c;
  let ledger=next.periodLossBudget;
  // No amount changed by position updates; today's coverage is no longer confirmed.
  const changed=previous.accounts.filter(a=>next.accounts.some(n=>n.id===a.id)).filter(a=>{
   const n=next.accounts.find(n=>n.id===a.id);
   return JSON.stringify(previous.positions.filter(p=>p.account===a.id))!==JSON.stringify(next.positions.filter(p=>p.account===a.id))||
    a.reconciledAt!==n.reconciledAt||a.marginUpdatedAt!==n.marginUpdatedAt||JSON.stringify(a.reconciliationEvidence)!==JSON.stringify(n.reconciliationEvidence)||JSON.stringify(a.margin)!==JSON.stringify(n.margin);
  }).map(a=>a.id);
  if(changed.length){ledger=invalidateToday(ledger,changed,now);for(const a of next.accounts)if(changed.includes(a.id))a.periodLossRequiredAt=new Date(now).toISOString();}
  const removed=previous.accounts.filter(a=>!next.accounts.some(n=>n.id===a.id)).map(a=>a.id);
  if(removed.length){
   ledger=clone(ledger);
   for(const id of removed)delete ledger.limits[id];
   for(const [k,v] of Object.entries(ledger.snapshots))if(removed.includes(v.accountId))delete ledger.snapshots[k];
  }
  const test=check({...next,periodLossBudget:ledger},now);
  if(test.valid)next.periodLossBudget=ledger;
  return test;
 }
 function requiredObservedAt(s,accountId){
  const a=s.accounts.find(x=>x.id===accountId),positions=s.positions.filter(p=>p.account===accountId);
  // Use known later edits/reconciliations as a lower bound, not a price timestamp.
  // Missing edit times after restore still cannot certify whole-account currency.
  const dates=[a?.periodLossRequiredAt,a?.updatedAt,a?.reconciledAt,a?.marginUpdatedAt,...positions.map(p=>p.updatedAt)].filter(t=>t!==undefined&&t!==null&&t!=='');
  if(dates.some(t=>typeof t!=='string'||!Number.isFinite(Date.parse(t))))return 'unknown';
  return dates.length?new Date(Math.max(...dates.map(Date.parse))).toISOString():null;
 }
 function restored(s,now=Date.now()){
  const c=check(s,now);if(!c.valid)throw Error(c.reason);
  if(c.legacy)return s;
  return {...s,accounts:s.accounts.map(a=>({...a,periodLossRequiredAt:new Date(now).toISOString()})),periodLossBudget:invalidateToday(c.ledger,ids(s),now)};
 }
 return {check,change,onPortfolioChange,restored,requiredObservedAt};
})();if(typeof module!=='undefined')module.exports=PeriodLossIntegration;
