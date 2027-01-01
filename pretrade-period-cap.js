'use strict';
// A conditional view of existing period-loss and pretrade evidence.  No writes,
// no new order calculations or broker powers; each constraint is independent.
const PretradePeriodCap=(()=>{
 const M=typeof module==='object'&&module.exports?require('./risk').money:Risk.money;
 const integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min;
 const positive=s=>typeof s==='string'&&/^\d{1,24}$/.test(s)&&BigInt(s)>0n?BigInt(s):null;
 const nonnegative=s=>typeof s==='string'&&/^\d{1,24}$/.test(s)?BigInt(s):null;
 function assess(r,period,gap,traditionalGap,accountId){
  const model=period?.model,allowed=period?.positionsAfterRealizedConfirmed===true&&model?.valid===true&&model.accountId===accountId;
  const groups=model?.valid&&model.accountId===accountId?[{name:'口座',day:model.account.day,week:model.account.week,prior:r?.exactRisk?.account},
   ...(r?.themeBreakdown||[]).map(t=>{const x=(model.themes||[]).find(y=>y.theme===t.name);return {name:t.name,day:x?.day,week:x?.week,prior:r?.exactRisk?.themes?.find(y=>y?.name===t.name)};})]:[];
  const exact=r?.exactRisk,per=positive(exact?.normalPer),units=positive(exact?.units),gn=positive(gap?.exact?.n),gd=positive(gap?.exact?.d);
  const baseUsable=r?.complete===true&&!r.standalone&&!r.precisionBlocked&&per!==null&&units!==null&&integer(r.lotSize,1);
  function build(label,s,prior){
   const base={label,kind:'unknown',realizedRemaining:null,addedRemaining:null,normal:null,gap:null};
   if(!s)return base;
   if(s.realizedStatus==='unconfigured')return {...base,kind:'unconfigured'};
   const remaining=integer(s.realizedRemaining)?s.realizedRemaining:null;
   const knownExceeded=s.realizedExceeded===true;
   const candidate={...base,realizedRemaining:remaining,kind:knownExceeded?'known-exceeded':'unknown'};
   if(!allowed||!baseUsable||s.complete!==true||!integer(s.realizedLoss)||!integer(s.limit,1)||remaining===null)return candidate;
   const existing=nonnegative(prior?.known),lim=M.decimalTicks(String(s.limit)),realized=M.decimalTicks(String(s.realizedLoss),{allowZero:true}),future=M.decimalTicks(s.futureExact,{allowZero:true}),combined=M.decimalTicks(s.combinedExact,{allowZero:true});
   if(existing===null||lim===null||realized===null||future===null||future!==existing+per*units||combined===null||combined!==future+realized)return candidate;
   // Each independent cap subtracts its realized loss and its existing
   // position reserve exactly once.  The new order from futureExact is not
   // treated as an existing holding.  No day+week or account+theme addition.
   const b={numerator:lim,denominator:1n},reserved=existing+realized;
   const normal=M.capRational(b,reserved,per,1n,r.lotSize),acute=gn===null||gd===null||gn<per*gd?null:M.capRational(b,reserved,gn,gd,r.lotSize);
   const addedRemaining=M.display(lim>reserved?lim-reserved:0n);
   if(normal===null||addedRemaining===null)return candidate;
   return {...candidate,kind:knownExceeded?'confirmed-exceeded':'as-of',addedRemaining,normal,gap:acute};
  }
  const rows=groups.flatMap(g=>[['本日',g.day],['今週',g.week]].map(([part,s])=>build(g.name+'・'+part,s,g.prior)));
  const configured=rows.filter(s=>s.kind!=='unconfigured'),known=configured.filter(s=>s.normal!==null);
  const traditionalNormal=baseUsable&&integer(r.upperQty)?r.upperQty:null,oldGap=baseUsable&&integer(traditionalGap)?traditionalGap:null;
  const minimum=(field,base)=>{const limits=[base,...known.map(s=>s[field])].filter(x=>integer(x));return limits.length?Math.min(...limits):null;};
  // Never treat an absent/unknown constraint as an unrestricted budget.
  const missing=!model?.valid||model.accountId!==accountId||rows.length===0||rows.some(s=>s.kind==='unconfigured'||s.normal===null||s.gap===null)||traditionalNormal===null||oldGap===null;
  return {rows,knownCount:known.length,configuredCount:configured.length,traditionalNormal,traditionalGap:oldGap,referenceNormal:minimum('normal',traditionalNormal),referenceGap:minimum('gap',oldGap),allBudgetGatesKnown:!missing,confirmation:allowed,neverOrder:true};
 }
 // The individual order budget concerns this order only. Reuse the
 // existing standalone calculator result, never subtract existing reserves
 // again or add independent caps together.
 function orderDecision(period,individual,raw,qty){
  const configured=raw!==null&&raw!==undefined&&String(raw).trim()!=='';
  const valid=configured&&/^\d+(?:\.\d+)?$/.test(String(raw))&&individual?.status==='standalone'&&integer(individual.standaloneCap);
  const individualKind=!configured?'unconfigured':valid?'registered-input':'invalid';
  const individualNormal=valid?individual.standaloneCap:null,individualGap=valid&&integer(individual.standaloneGapCap)?individual.standaloneGapCap:null;
  const min=(...values)=>{const v=values.filter(x=>integer(x));return v.length?Math.min(...v):null;};
  const normal=min(period?.referenceNormal,individualNormal),gap=min(period?.referenceGap,individualGap);
  const allKnown=period?.allBudgetGatesKnown===true&&valid&&individualGap!==null&&normal!==null&&gap!==null;
  const requested=Number(qty),canReduce=q=>allKnown&&integer(requested,1)&&integer(q,1)&&q<requested;
  return {individualKind,individualNormal,individualGap,budget:valid?individual.lossBudget:null,
   individualNormalExceeded:valid?individual.standaloneExceeds:null,individualGapExceeded:valid?individual.standaloneGapExceeds:null,
   referenceNormal:normal,referenceGap:gap,allKnown,applyNormal:canReduce(normal)?normal:null,applyGap:canReduce(gap)?gap:null,
   zero:normal===0||gap===0,neverOrder:true};
 }
 return {assess,orderDecision};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PretradePeriodCap;
