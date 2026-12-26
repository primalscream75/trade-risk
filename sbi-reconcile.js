'use strict';
/* Explicit manual comparison of SBI screen counts and principal.
 * It validates entered figures against app data, NOT the authenticity
 * or completeness of a brokerage screen.
 */
const SbiReconcile=(()=>{
 const number=v=>typeof v==='number'?v:typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())?Number(v):NaN;
 const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))?Date.parse(s):null;
 function compare(account,positions,observedCount,observedPrincipal,now=Date.now()){
  const stop=reason=>({valid:false,reason});
  if(!account||!Array.isArray(positions))return stop('口座と登録建玉が不明です');
  const count=number(observedCount),principal=number(observedPrincipal);
  if(!Number.isSafeInteger(count)||count<0)return stop('SBIで確認した信用建玉の明細件数を入力してください');
  if(!Number.isFinite(principal)||principal<0)return stop('SBIで確認した信用建代金の合計額を入力してください');
  const credit=positions.filter(p=>p.account===account.id&&(p.kind==='long'||p.kind==='short'));
  if(count===0||principal===0){
   if(count!==0||principal!==0||credit.length!==0)return stop('0件・0円の両方と登録信用建玉0件が一致していません');
   const m=account.margin,updated=stamp(account.marginUpdatedAt);
   if(!m||number(m.principal)!==0)return stop('SBI画面で確認した信用建代金0円を保証金資料に登録してください');
   if(updated===null||updated>now||now-updated>=86400000)return stop('SBI保証金資料の登録時刻が24時間以内と確認できません');
   return {valid:true,count:0,principal:0,registeredPrincipal:0,difference:0,note:'本人が入力した0件・0円と登録値の一致のみ。SBI実画面・全件性の自動保証ではありません。'};
  }
  if(!credit.length)return stop('この口座に信用建玉がありません');
  if(credit.length!==count)return stop('SBI明細件数とアプリの信用建玉件数が一致しません');
  const ids=new Set(), lots=new Map();
  let sum=0;
  for(const p of credit){
   if(p.id&&ids.has(p.id))return stop('保存済み建玉IDに重複があります');
   if(p.id)ids.add(p.id);
   const entry=number(p.entry),qty=number(p.qty);
   if(!Number.isFinite(entry)||entry<=0||!Number.isSafeInteger(qty)||qty<=0)return stop('建単価または株数が不正です');
   sum+=entry*qty;
   const code=String(p.code||'').trim().toUpperCase()||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||String(p.name||'').trim().normalize('NFKC').toUpperCase();
   const key=code+'|'+p.kind,lot=String(p.lotKey||'').trim().normalize('NFKC'),g=lots.get(key)||{aggregates:0,detail:new Set()};
   if(lot){if(g.detail.has(lot))return stop('同一建日・明細IDの重複があります');g.detail.add(lot);}else g.aggregates++;
   lots.set(key,g);
  }
  for(const g of lots.values())if(g.aggregates>1||(g.aggregates&&g.detail.size))return stop('同銘柄の集約建玉が複数、または集約と明細が混在しています');
  const tolerance=Math.max(1,principal*0.001);
  if(!Number.isFinite(sum)||Math.abs(principal-sum)>tolerance)return stop('SBI信用建代金とアプリの建単価×株数の合計が一致しません');
  const m=account.margin;
  if(!m||!Number.isFinite(number(m.principal))||Math.abs(number(m.principal)-principal)>tolerance)return stop('登録された保証金画面の建代金がSBIの入力額と一致しません');
  const updated=stamp(account.marginUpdatedAt);
  if(!updated||updated>now+300000||now-updated>=86400000)return stop('保証金画面の登録時刻が24時間以内と確認できません');
  return {valid:true,count,principal,registeredPrincipal:sum,difference:sum-principal,
   note:'手入力したSBI画面の件数と建代金が登録データに一致しただけです。実画面の真正性や全件性を機械的に保証しません。'};
 }
 return {compare};
})();
if(typeof module!=='undefined')module.exports=SbiReconcile;
