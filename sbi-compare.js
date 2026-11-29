'use strict';
/* User-entered SBI displayed ratio comparison. Not independent verification of broker data.
 * Never persist confirmation or assume different types of SBI ratios share a denominator.
 */
const SbiCompare=(()=>{
 const numeric=v=>typeof v==='string'&&v.trim()===''?NaN:Number(v);
 function check(account,displayed,confirmed,{tolerance=0.15}={}){
  const blocked=reason=>({matched:false,reason});
  if(!account)return blocked('口座が未選択です');
  if(!confirmed)return blocked('同一口座・同一時点のSBI画面で数値を確認してください');
  const observed=numeric(displayed);
  if(!Number.isFinite(observed)||observed<0||observed>1000)return blocked('SBI画面に表示された保証金率（％）を入力してください');
  const margin=account.margin;
  if(!margin||!Number.isFinite(Number(margin.effective))||!Number.isFinite(Number(margin.principal))||Number(margin.principal)<=0)return blocked('アプリの保証金または信用建代金が未登録・不正です');
  const computed=Number(margin.effective)/Number(margin.principal)*100;
  if(!Number.isFinite(computed)||computed<0)return blocked('計算可能な保証金率がありません');
  const diff=Math.abs(observed-computed);
  if(diff>tolerance)return {matched:false,reason:'入力されたSBI表示値とアプリ計算値に差があります。率の種類・評価時点・保証金と建代金を再確認してください',observed,computed,diff};
  return {matched:true,observed,computed,diff,note:'入力された表示率と計算率の差が許容内です。SBI画面の真正性、建玉全件、新規建余力、追証判定を保証しません'};
 }
 return {check};
})();
if(typeof module!=='undefined')module.exports=SbiCompare;
