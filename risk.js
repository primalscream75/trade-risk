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
 function capFromBudget(b,knownTicks,perShareTicks,rawLot){
  const lot=qty(rawLot);if(!b||!bounded(knownTicks)||knownTicks<0n||!bounded(perShareTicks)||perShareTicks<=0n||lot===null)return null;
  const remaining=b.numerator-knownTicks*b.denominator;
  if(remaining<=0n)return 0;
  const n=remaining/(perShareTicks*b.denominator*lot)*lot;return bounded(n)?Number(n):null;
 }
 function display(ticks){if(!bounded(ticks))return null;const sign=ticks<0n?'-':'',u=ticks<0n?-ticks:ticks,q=u/SCALE,r=String(u%SCALE).padStart(4,'0').replace(/0+$/,'');return sign+q+(r?'.'+r:'');}
 return {SCALE,MAX,decimalTicks,qty,amount,loss,costBasis,atStop,meanForDisplay,budget,assess,capFromBudget,display};
})();

const Risk={
 money:MoneyRange,
 validate(...v){if(v.some(x=>!Number.isFinite(x)||x<=0))throw Error('正の数値を入力してください');},
 position(a,r,p,s,t,u,d){this.validate(a,r,p,s,t,u);if(r>100||MoneyRange.decimalTicks(a)===null||MoneyRange.decimalTicks(p)===null||s>Number(MoneyRange.MAX)/Number(MoneyRange.SCALE)||MoneyRange.qty(u)===null)throw Error('設定値・金額の精度を確認してください');let sign=d==='sell'?-1:1,dist=(p-s)*sign,reward=(t-p)*sign;if(dist<=0||reward<=0)throw Error('損切り・利確価格の方向を確認してください');let budget=a*r/100,qty=Math.floor(budget/dist/u)*u;if(!Number.isSafeInteger(qty)||[budget,qty*dist,qty*p,qty*reward].some(x=>!Number.isFinite(x)||Math.abs(x)>Number(MoneyRange.MAX)/Number(MoneyRange.SCALE)))throw Error('金額の計算範囲を確認してください');return {budget,qty,loss:qty*dist,value:qty*p,ratio:reward/dist,profit:qty*reward};},
 add(p,q,p2,q2,s,d){this.validate(p,q,p2,q2,s);if(!Number.isInteger(q)||!Number.isInteger(q2))throw Error('株数は整数で入力してください');let total=q+q2,avg=(p*q+p2*q2)/total,loss=(avg-s)*total*(d==='sell'?-1:1);return {total,avg,loss};},
 // Hypothetical add-on comparison: original withdrawal condition is optional.
 // Unknown original condition never becomes the new condition implicitly.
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
