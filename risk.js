'use strict';
const MoneyRange=(()=>{
 const SCALE=10000n,MAX=BigInt(Number.MAX_SAFE_INTEGER),PERCENT_DEN=SCALE*100n;
 function parseScaled(raw,places,{signed=false,allowZero=false}={}){
  if(typeof raw!=='number'&&typeof raw!=='string')return null;
  if(typeof raw==='number'&&!Number.isFinite(raw))return null;
  const s=String(raw).trim();if(!s||s.length>64)return null;
  const m=s.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,3}))?$/);
  if(!m)return null;
  const sign=m[1]==='-'?-1n:1n,whole=m[2]||'0',frac=m[3]??m[4]??'',exp=Number(m[5]||0);
  if(!Number.isSafeInteger(exp)||Math.abs(exp)>64||(!signed&&sign<0n))return null;
  let digits=(whole+frac).replace(/^0+/,'');if(!digits)return allowZero?0n:null;
  let shift=places+exp-frac.length;
  if(shift<0){const n=-shift;if(n>digits.length||!/^0*$/.test(digits.slice(-n)))return null;digits=digits.slice(0,-n);shift=0;}
  if(digits.length+shift>16)return null;
  const ticks=BigInt(digits+'0'.repeat(shift))*sign;
  if(ticks===0n&&!allowZero||ticks>MAX||ticks<-MAX)return null;
  return ticks;
 }
 function decimalTicks(raw,options){return parseScaled(raw,4,options);}
 function qty(raw){return parseScaled(raw,0);}
 // Canonical decimal lexeme comparison detects Number conversion loss even
 // when both the original and rounded value independently satisfy the range.
 function canonical(raw){
  if(typeof raw!=='string'&&typeof raw!=='number')return null;
  const text=String(raw).trim();if(!text||text.length>128)return null;
  const m=text.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,4}))?$/);if(!m)return null;
  const frac=m[3]??m[4]??'',exp=Number(m[5]||0);if(!Number.isSafeInteger(exp)||Math.abs(exp)>1000)return null;
  let digits=((m[2]||'0')+frac).replace(/^0+/,'');
  if(!digits)return '0';
  const trailing=digits.match(/0*$/)[0].length;if(trailing)digits=digits.slice(0,-trailing);
  return (m[1]==='-'?'-':'')+digits+'e'+(exp-frac.length+trailing);
 }
 function numberPreserves(raw){
  const a=canonical(raw),n=Number(raw);return a!==null&&Number.isFinite(n)&&a===canonical(n);
 }
 function storableMoney(raw,options){return decimalTicks(raw,options)!==null&&numberPreserves(raw);}
 function storableQty(raw){return qty(raw)!==null&&numberPreserves(raw);}
 function bounded(n){return typeof n==='bigint'&&n>=-MAX&&n<=MAX;}
 function amount(rawPrice,rawQty){const p=decimalTicks(rawPrice),q=qty(rawQty);if(p===null||q===null)return null;const n=p*q;return bounded(n)?n:null;}
 function loss(rawCurrent,rawStop,rawQty,direction){
  const c=decimalTicks(rawCurrent),s=decimalTicks(rawStop),q=qty(rawQty);
  if(c===null||s===null||q===null||!['cash','long','short'].includes(direction))return {kind:'unknown',ticks:null};
  const d=(c-s)*(direction==='short'?-1n:1n);
  // Preserve a known price/stop direction even if the associated exposure
  // cannot be displayed or compared with a budget.
  const breached=d<=0n;
  if(!bounded(c*q)||!bounded(s*q))return {kind:'unknown',ticks:null,breached};
  if(breached)return {kind:'breached',ticks:null,breached:true};
  const n=d*q;return bounded(n)?{kind:'known',ticks:n,breached:false}:{kind:'unknown',ticks:null,breached:false};
 }
 // Exact cost basis from each original lot, never parse a derived mean.
 function costBasis(lots){
  if(!Array.isArray(lots)||!lots.length)return null;
  let units=0n,principal=0n;
  for(const lot of lots){const p=decimalTicks(lot.entry),q=qty(lot.qty);if(p===null||q===null||!bounded(p*q))return null;
   units+=q;principal+=p*q;if(!bounded(units)||!bounded(principal))return null;}
  return {units,principal};
 }
 function atStop(basis,rawStop,direction){
  const s=decimalTicks(rawStop);
  if(!basis||!bounded(basis.units)||basis.units<=0n||!bounded(basis.principal)||s===null||!['cash','long','short'].includes(direction))return null;
  const exit=s*basis.units;if(!bounded(exit))return null;
  const pnl=(exit-basis.principal)*(direction==='short'?-1n:1n);
  return bounded(pnl)?pnl:null;
 }
 function meanForDisplay(basis){return basis&&basis.units>0n?Number(basis.principal)/Number(basis.units)/Number(SCALE):null;}
 function budget(rawEquity,rawPercent){
  const e=decimalTicks(rawEquity),r=decimalTicks(rawPercent);
  if(e===null||r===null||r>SCALE*100n)return null;
  return {numerator:e*r,denominator:PERCENT_DEN};
 }
 function assess(rawEquity,rawPercent,rows){
  const b=budget(rawEquity,rawPercent);if(!Array.isArray(rows))return {kind:'unknown',knownTicks:null,complete:false,displayable:false};
  let sum=0n,unknown=0;
  for(const row of rows){
   if(!row||row.kind!=='known'||!bounded(row.ticks)||row.ticks<=0n){unknown++;continue;}
   sum+=row.ticks; // exact, even if later display bound is exceeded
  }
  const exceeds=!!b&&sum*b.denominator>b.numerator,displayable=bounded(sum),complete=!!b&&rows.length>0&&unknown===0&&displayable;
  return {kind:exceeds?'exceeded':complete?'reference':'unknown',knownTicks:displayable?sum:null,complete,unknown,displayable};
 }
 function capRational(b,knownTicks,perNumerator,perDenominator,rawLot){
  const lot=qty(rawLot);
  if(!b||!bounded(knownTicks)||knownTicks<0n||typeof perNumerator!=='bigint'||perNumerator<=0n||typeof perDenominator!=='bigint'||perDenominator<=0n||lot===null)return null;
  const remaining=b.numerator-knownTicks*b.denominator;
  if(remaining<=0n)return 0;
  const n=remaining*perDenominator/(perNumerator*b.denominator*lot)*lot;return bounded(n)?Number(n):null;
 }
 function capFromBudget(b,knownTicks,perShareTicks,rawLot){return capRational(b,knownTicks,perShareTicks,1n,rawLot);}
 function percentDistance(rawPrice,rawPercent){
  const price=decimalTicks(rawPrice),percent=decimalTicks(rawPercent);
  return price===null||percent===null||percent>SCALE*100n?null:{numerator:price*percent,denominator:PERCENT_DEN};
 }
 function gapDistance(rawEntry,rawStop,rawPercent,direction){
  const e=decimalTicks(rawEntry),s=decimalTicks(rawStop),rate=decimalTicks(rawPercent,{allowZero:true});
  if(e===null||s===null||rate===null||rate>SCALE*99n||!['cash','long','short'].includes(direction))return null;
  const sign=direction==='short'?-1n:1n,normal=(e-s)*sign;
  if(normal<=0n)return null;
  const fill=s*(PERCENT_DEN-sign*rate),per=(e*PERCENT_DEN-fill)*sign;
  return {numerator:per,denominator:PERCENT_DEN,fillNumerator:fill,normal};
 }
 function withinRatio(n,d){return typeof n==='bigint'&&typeof d==='bigint'&&d>0n&&n>=-MAX*d&&n<=MAX*d;}
 function ratioDisplay(n,d){return withinRatio(n,d)?Number(n)/Number(d)/Number(SCALE):null;}
 function exceedsRational(b,known,perN,perD,units){
  return !!b&&((known*perD+perN*units)*b.denominator>b.numerator*perD);
 }
 function display(ticks){if(!bounded(ticks))return null;const sign=ticks<0n?'-':'',u=ticks<0n?-ticks:ticks,q=u/SCALE,r=String(u%SCALE).padStart(4,'0').replace(/0+$/,'');return sign+q+(r?'.'+r:'');}
 return {SCALE,MAX,decimalTicks,qty,numberPreserves,storableMoney,storableQty,amount,loss,costBasis,atStop,meanForDisplay,budget,assess,capFromBudget,capRational,percentDistance,gapDistance,withinRatio,ratioDisplay,exceedsRational,display};
})();

const Risk={
 money:MoneyRange,
 validate(...v){if(v.some(x=>!Number.isFinite(x)||x<=0))throw Error('正の数値を入力してください');},
 position(a,r,p,s,t,u,d,options={}){
  this.validate(a,r,p,s,t,u);const M=MoneyRange,price=M.decimalTicks(p),equity=M.decimalTicks(a),lot=M.qty(u);
  if(r>100||price===null||equity===null||lot===null)throw Error('設定値・金額の精度を確認してください');
  const sign=d==='sell'?-1:1,reward=(t-p)*sign;
  if(reward<=0||!['sell','buy'].includes(d))throw Error('損切り・利確価格の方向を確認してください');
  const budgetDirect=options.budgetYen===undefined?null:M.decimalTicks(options.budgetYen),b=options.budgetYen===undefined?M.budget(a,r):budgetDirect!==null&&budgetDirect<=equity?{numerator:budgetDirect,denominator:1n}:null;
  let distance;
  if(options.stopPercent!==undefined)distance=M.percentDistance(p,options.stopPercent);
  else {const stop=M.decimalTicks(s);distance=stop===null?null:{numerator:(price-stop)*BigInt(sign),denominator:1n};}
  if(!b||!distance||distance.numerator<=0n||(p-s)*sign<=0)throw Error('損失予算・撤退価格の精度を確認してください');
  const qty=M.capRational(b,0n,distance.numerator,distance.denominator,u),dist=M.ratioDisplay(distance.numerator,distance.denominator),budget=M.ratioDisplay(b.numerator,b.denominator);
  if(qty===null||dist===null||budget===null)throw Error('リスク上限株数の精度・計算範囲を確認してください');
  const loss=M.ratioDisplay(distance.numerator*BigInt(qty),distance.denominator),value=M.ratioDisplay(price*BigInt(qty),1n),profit=qty*reward;
  if(loss===null||value===null||!Number.isFinite(profit)||Math.abs(profit)>Number(M.MAX)/Number(M.SCALE))throw Error('金額の計算範囲を確認してください');
  const out={budget,qty,loss,value,ratio:reward/dist,profit};
  if(options.plannedQty!==undefined){const q=M.qty(options.plannedQty);if(q===null||q%lot!==0n||!M.withinRatio(price*q,1n))throw Error('予定株数の精度・計算範囲を確認してください');const l=M.ratioDisplay(distance.numerator*q,distance.denominator);if(l===null)throw Error('予定損失の計算範囲を確認してください');out.plannedLoss=l;out.plannedExceeds=M.exceedsRational(b,0n,distance.numerator,distance.denominator,q);}
  return out;
 },
 add(p,q,p2,q2,s,d){const x=this.addComparison(p,q,p2,q2,s,d);return {total:x.total,avg:x.avg,loss:x.loss};},
 addComparison(p,q,p2,q2,s,d,prior=null){
  if(!['buy','sell'].includes(d))throw Error('売買方向を確認してください');
  const direction=d==='sell'?'short':'long',before=MoneyRange.costBasis([{entry:p,qty:q}]),extra=MoneyRange.costBasis([{entry:p2,qty:q2}]),all=MoneyRange.costBasis([{entry:p,qty:q},{entry:p2,qty:q2}]);
  const oldAtNew=MoneyRange.atStop(before,s,direction),addAtNew=MoneyRange.atStop(extra,s,direction),allAtNew=MoneyRange.atStop(all,s,direction);
  if(!all||oldAtNew===null||addAtNew===null||allAtNew===null)throw Error('金額の精度・計算範囲を確認してください');
  const n=t=>Number(MoneyRange.display(t)),result={total:Number(all.units),avg:MoneyRange.meanForDisplay(all),loss:n(-allAtNew),sameStopBefore:n(-oldAtNew),addition:n(-addAtNew)};
  if(prior===null||typeof prior!=='number'||MoneyRange.decimalTicks(prior)===null)return {...result,priorKnown:false};
  const priorPnl=MoneyRange.atStop(before,prior,direction);
  if(priorPnl===null||MoneyRange.display(priorPnl-oldAtNew)===null||MoneyRange.display(priorPnl-allAtNew)===null)return {...result,priorKnown:false};
  return {...result,priorKnown:true,priorLoss:n(-priorPnl),stopChange:n(priorPnl-oldAtNew),totalChange:n(priorPnl-allAtNew),relaxed:priorPnl>oldAtNew};
 },
 gap(p,q,g,d){this.validate(p,q,g);if(g>=100||MoneyRange.amount(p,q)===null)throw Error('株数・価格・変動率の精度・計算範囲を確認してください');return {price:p*(1+(d==='sell'?1:-1)*g/100),loss:p*q*g/100};}
};
if(typeof module!=='undefined')module.exports=Risk;
