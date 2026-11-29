'use strict';
/* Suggest conservative share-count reductions within a manually defined loss budget.
 * This is NOT an order quantity recommendation or brokerage buying-power check.
 */
const PretradeAdjust=(()=>{
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 function reduce(r,requestedQty){
  const qty=Number(requestedQty);
  if(!r||!integer(qty)||qty===0)return {available:false,reason:'予定株数を確認してください'};
  if(!r.complete)return {available:false,reason:'建玉・価格・予算のデータが未確認です。株数調整案は表示できません'};
  if(!Number.isFinite(r.upperQty)||!integer(r.upperQty))return {available:false,reason:'口座・テーマの予算上限が計算できません'};
  if(!Number.isSafeInteger(r.lotSize)||r.lotSize<=0)return {available:false,reason:'売買単位が不正です'};
  if(r.upperQty>=qty)return {available:false,reason:'登録された損失予算を超過していません'};
  const capped=Math.floor(r.upperQty/r.lotSize)*r.lotSize;
  return {available:true,qty:capped,removeQty:qty-capped,allStop:capped===0,
   limiting:r.themeUpperQty<r.accountUpperQty?'theme':r.accountUpperQty<r.themeUpperQty?'account':'both',
   disclaimer:'損失予算だけの理論値です。信用余力、担保、追証、流動性、価格ギャップ、SBI規制を考慮していません。'};
 }
 function gapCap(r,requestedQty,gap){
  const qty=Number(requestedQty),lot=r?.lotSize;
  if(!r?.complete||!integer(qty)||qty===0||!integer(lot)||lot===0||qty%lot!==0)return null;
  if(![r.newRisk,r.existingRisk,r.themeRisk,r.budget,r.themeBudget,gap?.loss].every(Number.isFinite)||r.newRisk<=0||gap.loss<r.newRisk||r.existingRisk<0||r.themeRisk<0||r.budget<=0||r.themeBudget<=0)return null;
  const per=gap.loss/qty, remaining=Math.max(0,Math.min(r.budget-r.existingRisk,r.themeBudget-r.themeRisk));
  let cap=Math.floor(remaining/per/lot)*lot;
  if(!integer(cap))return null;
  if(cap*per>remaining)cap=Math.max(0,cap-lot);
  return cap;
 }
 function scenarios(r,requestedQty,gap){
  const qty=Number(requestedQty),lot=r?.lotSize;
  if(!r?.complete||!integer(qty)||qty===0||!integer(lot)||lot===0||qty%lot!==0)return [];
  if(![r.newRisk,r.existingRisk,r.themeRisk,r.budget,r.themeBudget].every(Number.isFinite)||r.newRisk<=0||r.existingRisk<0||r.themeRisk<0||r.budget<=0||r.themeBudget<=0)return [];
  const per=r.newRisk/qty,stress=gap&&Number.isFinite(gap.loss)&&gap.loss>=r.newRisk?gap.loss/qty:null;
  const sizes=[qty,...[.8,.5,.3].map(x=>Math.floor(qty*x/lot)*lot)];
  if(integer(r.upperQty)&&r.upperQty>0&&r.upperQty<qty)sizes.push(Math.floor(r.upperQty/lot)*lot);
  const cap=gapCap(r,qty,gap);if(cap!==null&&cap>0&&cap<qty)sizes.push(cap);
  return [...new Set(sizes)].filter(q=>q>0&&q<=qty).sort((a,b)=>b-a).map(q=>{
   const loss=per*q,account=(r.existingRisk+loss)/r.budget*100,theme=(r.themeRisk+loss)/r.themeBudget*100;
   const gapLoss=stress===null?null:stress*q;
   const gapOver=gapLoss!==null&&(r.existingRisk+gapLoss>r.budget||r.themeRisk+gapLoss>r.themeBudget);
   return {qty:q,loss,account,theme,gapLoss,gapOver,over:account>100||theme>100,current:q===qty};
  });
 }
 return {reduce,scenarios,gapCap};
})();
if(typeof module!=='undefined')module.exports=PretradeAdjust;
