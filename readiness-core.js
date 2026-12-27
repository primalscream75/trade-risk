'use strict';
const ReadinessPortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
const ReadinessQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
/* No raw account data is exported; this only audits the local snapshot. */
const RiskReadiness=(()=>{
 const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 function audit(accounts,positions,now=Date.now(),context={accounts,positions}){
  if(!Array.isArray(accounts)||!Array.isArray(positions))throw Error('データ形式が不正です');
  const ids=new Map();for(const a of context.accounts)if(ReadinessPortfolio.validAccountId(a?.id))ids.set(a.id,(ids.get(a.id)||0)+1);
  const unmatched=context.positions.filter(p=>!ReadinessPortfolio.validAccountId(p?.account)||ids.get(p.account)!==1).length;
  const globalNotice=unmatched?'全口座の建玉紐付け未確認 '+unmatched+'件。他口座との関係・全件性は未確認です。':'';
  return {globalNotice,accounts:accounts.map(a=>{
   const evidence=ReadinessPortfolio.holdingEvidence(a,positions,now),messages=[...evidence.reasons];
   if(accounts.filter(x=>x.id===a.id).length!==1)messages.push('口座IDが重複しています');
   if(evidence.accountBudget===null||evidence.themeBudget===null)messages.push('口座・テーマ損失予算が未設定または不正です。');
   return {id:a.id,name:String(a.name||'無名口座'),status:messages.length?'要確認':'登録条件を満たす（最新・完全を保証しません）',messages:messages.length?messages:['登録入力条件は揃っていますが、現在価格・実保有全件・予算は未確認です。SBI実画面で確認してください。'],marketNotice:evidence.marketEvidence.market.label+'。登録価格 '+evidence.marketEvidence.count+'件、同一予定ザラ場5分未満 '+evidence.marketEvidence.recent+'件（最新価格・遅延は未確認）。'};
  })};
 }
 return {audit};
})();if(typeof module!=='undefined')module.exports=RiskReadiness;
