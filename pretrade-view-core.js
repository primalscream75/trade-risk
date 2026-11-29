'use strict';
/* One-glance decision helper. Warning states are NOT order permissions. */
const PretradeView=(()=>{
 function summarize(r,margin,direction){
  if(!r||r.status==='unavailable')return {kind:'unavailable',headline:'口座情報が必要',detail:'取引口座と建玉を登録してください',canShowMax:false};
  if(r.status==='invalid')return {kind:'invalid',headline:'注文条件を確認',detail:'建値・撤退価格・株数などを修正してください',canShowMax:false};
  // A known limit breach must not be hidden even with stale other data.
  if(r.exceeds||r.themeExceeds||r.status==='exceeded'){
    return {kind:'exceeded',headline:'損失予算を超過',detail:!r.complete?'予算超過が検出されました。ほかに未確認データもあります':'口座またはテーマの損失上限を超えています',canShowMax:false};
  }
  if(r.status!=='within-budget'||!r.complete){
    return {kind:'unverified',headline:'情報不足で未判定',detail:'保有建玉・撤退価格・更新時点の確認が必要です',canShowMax:false};
  }
  if(direction!=='cash'){
    if(!margin||!margin.valid)return {kind:'unverified',headline:'損失予算内／信用条件は未判定',detail:'SBI保証金・新規建余力の確認が必要です',canShowMax:true};
    if(margin.warningLevel!=='hypothetical-only')return {kind:'caution',headline:'損失予算内／信用リスクを再確認',detail:'維持率は参考シナリオです。SBI公式条件を確認してください',canShowMax:true};
  }
  return {kind:'budget-only',headline:'入力上は損失予算内',detail:'発注可能・安全を意味しません。SBIの余力・規制を別途確認してください',canShowMax:true};
 }
 function metrics(r){
  if(!r)return [];
  const rows=[];
  if(Number.isFinite(r.newRisk))rows.push({label:'今回の撤退損失',value:r.newRisk});
  if(Number.isFinite(r.total))rows.push({label:'既存建玉を含む撤退リスク（計算可能分）',value:r.total,partial:!r.complete});
  if(Number.isFinite(r.budget))rows.push({label:'口座の損失予算',value:r.budget});
  return rows;
 }
 return {summarize,metrics};
})();
if(typeof module!=='undefined')module.exports=PretradeView;
