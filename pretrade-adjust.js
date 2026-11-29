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
 return {reduce};
})();
if(typeof module!=='undefined')module.exports=PretradeAdjust;
