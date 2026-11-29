'use strict';
/* Human-assisted comparison. Only accepts same-formula rate explicitly selected.
 * Not a verification that the SBI page is genuine or the broker margin rules match.
 */
const SbiCompare=(()=>{
 const numeric=v=>typeof v==='string'&&v.trim()===''?NaN:Number(v);
 const descriptions={
  'same-formula':'同じ定義で比較可能な率（同一時点の実質保証金÷信用建代金）',
  'realtime':'リアル委託保証金率',
  'next-business-day':'翌営業日基準の委託保証金率',
  'planned':'予定委託保証金率・信用新規建余力関連',
  'unknown':'表示率の定義が不明'
 };
 function check(account,displayed,confirmed,{basis='unknown',tolerance=0.15}={}){
  const blocked=reason=>({matched:false,reason});
  if(!account)return blocked('口座が未選択です');
  if(!confirmed)return blocked('SBI画面の同一口座・同一時点の照合確認が必要です');
  if(basis!=='same-formula')return blocked('表示率の種類（'+(descriptions[basis]||'未選択')+'）はアプリの単純計算式と同一と確認できません。比較を保留します');
  const observed=numeric(displayed);
  if(!Number.isFinite(observed)||observed<0||observed>1000)return blocked('比較対象となるSBI表示率（％）を入力してください');
  const m=account.margin;
  if(!m||!Number.isFinite(Number(m.effective))||!Number.isFinite(Number(m.principal))||Number(m.principal)<=0)return blocked('登録された保証金または信用建代金が未登録・不正です');
  const computed=Number(m.effective)/Number(m.principal)*100;
  if(!Number.isFinite(computed)||computed<0)return blocked('計算可能な保証金率がありません');
  const diff=Math.abs(observed-computed);
  if(diff>tolerance)return {matched:false,reason:'SBI表示値と登録値の計算に差があります。率の定義・基準時刻・保証金と建代金を見直してください',observed,computed,diff};
  return {matched:true,observed,computed,diff,note:'入力者が選んだ比較条件で差が許容内という意味のみです。SBIの実余力・追証判定を保証しません'};
 }
 return {check,descriptions};
})();
if(typeof module!=='undefined')module.exports=SbiCompare;
