'use strict';
const ReadinessPortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
const ReadinessQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
/* No raw account data is exported; this only audits the local snapshot. */
const RiskReadiness=(()=>{
 const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 function audit(accounts,positions,now=Date.now()){
  if(!Array.isArray(accounts)||!Array.isArray(positions))throw Error('データ形式が不正です');
  return {accounts:accounts.map(a=>{
   const evidence=ReadinessPortfolio.holdingEvidence(a,positions,now),messages=[...evidence.reasons];
   if(accounts.filter(x=>x.id===a.id).length!==1)messages.push('口座IDが重複しています');
   if(evidence.accountBudget===null||evidence.themeBudget===null)messages.push('口座・テーマ損失予算が未設定または不正です。');
   return {id:a.id,name:String(a.name||'無名口座'),status:messages.length?'要確認':'登録条件を満たす（最新・完全を保証しません）',messages:messages.length?messages:['入力条件は揃っています。SBI実画面で最新値を再確認してください。']};
  })};
 }
 return {audit};
})();if(typeof module!=='undefined')module.exports=RiskReadiness;
