'use strict';
const StopHistoryIntegration=(()=>{
 const Core=typeof module!=='undefined'?require('./stop-history-core'):StopHistory;
 const has=s=>Object.prototype.hasOwnProperty.call(s,'stopHistory');
 function check(s){
  if(!s||!Array.isArray(s.accounts)||!Array.isArray(s.positions))return {valid:false,reason:'口座・建玉形式を確認'};
  if(!has(s))return {valid:true,legacy:true,history:Core.empty()};
  const r=Core.validateAgainst(s.stopHistory,s);
  return r.valid?{valid:true,legacy:false,history:s.stopHistory}:r;
 }
 function onPortfolioChange(previous,next,now=Date.now()){
  const prior=check(previous);if(!prior.valid)return prior;
  if(has(next)!==has(previous)||(has(next)&&JSON.stringify(next.stopHistory)!==JSON.stringify(previous.stopHistory)))return {valid:false,reason:'撤退履歴の独立変更はできません。元データを保全してください'};
  const plan=Core.plan({previous,next,history:prior.legacy?undefined:prior.history,now});
  if(!plan.valid)return plan;
  // Existing legacy data is not retroactively given an invented history.
  if(!prior.legacy||plan.added.length)next.stopHistory=plan.state;
  return {...plan,legacy:!has(next)};
 }
 return {check,onPortfolioChange};
})();if(typeof module!=='undefined')module.exports=StopHistoryIntegration;
