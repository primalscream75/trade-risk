'use strict';
const MarginQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
/* Conservative hypothetical margin-impact display; not an SBI margin-call calculation.
 * No guarantees about execution, cash collateral, regulatory initial margin, or broker adjustments.
 */
const PretradeMargin=(()=>{
 const valid=x=>typeof x==='number'&&Number.isFinite(x);
 const numeric=v=>v==null||(typeof v==='string'&&!v.trim())?NaN:Number(v);
 const stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 function calculate(account,positions,order,now=Date.now()){
  const unavailable=reason=>({valid:false,reason});
  if(!account)return unavailable('取引口座が未選択です');
  if(!['long','short'].includes(order.direction))return unavailable('現物注文は信用維持率の新規建玉試算の対象外です');
  const entry=numeric(order.entry),qty=numeric(order.qty),shock=numeric(order.shock);
  if(!valid(entry)||entry<=0||!Number.isSafeInteger(qty)||qty<=0||!valid(shock)||shock<0||shock>99)return unavailable('注文の価格・株数・逆行率が不正です');
  const credit=positions.filter(p=>p.account===account.id&&(p.kind==='long'||p.kind==='short'));
  if(!credit.length)return unavailable('既存の信用建玉情報がありません。SBIの信用建玉と保証金を確認してください');
  const m=account.margin;
  if(!m||!valid(numeric(m.effective))||!valid(numeric(m.principal))||Number(m.principal)<=0||!valid(numeric(m.collateral))||Number(m.collateral)<0||!valid(numeric(m.threshold))||Number(m.threshold)<=0||Number(m.threshold)>100)return unavailable('保証金の金額・追証基準が未入力または不正です');
  const basis=credit.reduce((n,p)=>n+Number(p.entry)*Number(p.qty),0);
  if(credit.some(p=>!valid(Number(p.entry))||Number(p.entry)<=0||!valid(Number(p.current))||Number(p.current)<=0||!Number.isSafeInteger(Number(p.qty))||Number(p.qty)<=0))return unavailable('登録済み信用建玉に不正な価格・株数があります');
  if(Math.abs(basis-Number(m.principal))>Math.max(1,Number(m.principal)*.001))return unavailable('登録済み信用建玉代金が保証金画面と一致しません');
  const marginTime=stamp(account.marginUpdatedAt),reconciled=stamp(account.reconciledAt);
  if(!marginTime||marginTime>now+300000||now-marginTime>=86400000)return unavailable('保証金情報の更新時刻が24時間以内と確認できません');
  if(!reconciled||reconciled>now+300000||now-reconciled>=86400000)return unavailable('SBI信用建玉の照合時刻が24時間以内と確認できません');
  const ev=account.reconciliationEvidence;
  if(!ev||ev.source!=='manual-comparison'||stamp(ev.verifiedAt)!==reconciled||
    ev.count!==credit.length||!Number.isFinite(numeric(ev.principal))||
    Math.abs(numeric(ev.principal)-basis)>Math.max(1,basis*.001))
    return unavailable('SBI信用建玉の明細件数・建代金の手動照合記録が未確認、または不一致です');
  const bad=credit.some(p=>{return !MarginQuote.fresh(p,now)||reconciled<MarginQuote.latestChange(p);});
  if(bad)return unavailable('既存信用建玉の価格が古い、またはSBI全件照合後に変更されています');
  const collateralShock=numeric(order.collateralShock??0);
  if(!valid(collateralShock)||collateralShock<0||collateralShock>100)return unavailable('担保逆行率が不正です');
  const before=Number(m.effective)/Number(m.principal)*100;
  const existingLongExposure=credit.filter(p=>p.kind==='long').reduce((n,p)=>n+Number(p.current)*Number(p.qty),0);
  const existingShortExposure=credit.filter(p=>p.kind==='short').reduce((n,p)=>n+Number(p.current)*Number(p.qty),0);
  const existingCreditStress=(existingLongExposure+existingShortExposure)*shock/100;
  const newPositionStress=entry*qty*shock/100;
  const collateralLoss=Number(m.collateral)*collateralShock/100;
  const modeledPrincipal=Number(m.principal)+entry*qty;
  const modeledEffective=Number(m.effective)-existingCreditStress-newPositionStress-collateralLoss;
  const after=modeledEffective/modeledPrincipal*100;
  const warningLevel=after<=Number(m.threshold)?'below-maintenance':after<=31?'new-order-recheck':'hypothetical-only';
  if(![before,after,modeledPrincipal,modeledEffective].every(Number.isFinite))return unavailable('試算値が計算範囲を超えています');
  return {valid:true,before,after,existingLongExposure,existingShortExposure,newExposure:entry*qty,baselineEffective:Number(m.effective),modeledPrincipal,modeledEffective,existingCreditStress,newPositionStress,collateralLoss,warningLevel,
   belowThreshold:after<=Number(m.threshold),threshold:Number(m.threshold),
   modeledGap:Math.max(0,modeledPrincipal*Number(m.threshold)/100-modeledEffective),
   note:'独自の単純仮定：新規建代金を分母に加算、信用建玉と担保の下落を保証金から控除。SBIの「翌営業日基準」、31%超の信用建余力判定、新規必要保証金・入出金・受渡・規制・SBI独自条件は反映していません。追証額や新規建可能額の予測ではありません。'};
 }
 return {calculate};
})();
if(typeof module!=='undefined')module.exports=PretradeMargin;
