'use strict';
/* Actionable opening screen. Read-only: no claim of live safety or trade advice. */
const TradeRiskHome=(()=>{
 const priority=issue=>{
  const m=issue.msg||'';
  if(issue.severity==='error')return 0;
  if(/追証基準以下|口座IDが重複|建代金.*不一致|全件との照合が未確認/.test(m))return 1;
  if(/撤退価格が既に|撤退価格が未設定/.test(m))return 2;
  if(/24時間|建玉登録0件|登録口座は/.test(m))return 3;
  return 4;
 };
 function summarize(snapshot,now=Date.now()){
  const validator=typeof TradeRiskQuality!=='undefined'?TradeRiskQuality:require('./quality-core');
  const audit=validator.audit(snapshot,now,4);
  const all=audit.issues.map((x,i)=>({...x,rank:priority(x),index:i})).sort((a,b)=>a.rank-b.rank||a.index-b.index);
  const urgent=all.filter(x=>x.rank<=2);
  const accounts=snapshot.accounts.map(a=>{
   const holdings=snapshot.positions.filter(p=>p.account===a.id);
   const scoped=all.filter(x=>x.scope===(a.name||'無名口座'));
   const credit=holdings.some(p=>p.kind==='long'||p.kind==='short');
   return {id:a.id,name:String(a.name||'無名口座'),positions:holdings.length,credit,issues:scoped.length,errors:scoped.filter(x=>x.severity==='error').length,needsReview:scoped.length>0||!holdings.length};
  });
  return {accounts,accountCount:snapshot.accounts.length,positionCount:snapshot.positions.length,errors:audit.errors,warnings:audit.warnings,
   urgent:urgent.slice(0,5),issues:all.slice(0,7),
   status:snapshot.accounts.length===0?'口座登録が必要':audit.errors?'入力データに問題あり':audit.warnings?'確認事項があります':'入力条件を確認済み（実口座は未判定）',
   neverLive:true};
 }
 return {summarize,priority};
})();
if(typeof module!=='undefined')module.exports=TradeRiskHome;
