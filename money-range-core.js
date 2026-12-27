'use strict';
/* Isolated proposed exact 4-decimal price/yen contract.
 * NOT production app code, no persistence, no trading.
 * BigInt ticks preserve exact decimal comparison before any Number display.
 */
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
  // Both price exposures must fit the display/aggregate range, even when a
  // tiny difference might otherwise hide an enormous corrupted exposure.
  if(!bounded(c*q)||!bounded(s*q))return {kind:'unknown',ticks:null};
  const d=(c-s)*(direction==='short'?-1n:1n);
  if(d<=0n)return {kind:'breached',ticks:null};
  const n=d*q;return bounded(n)?{kind:'known',ticks:n}:{kind:'unknown',ticks:null};
 }
 function budget(rawEquity,rawPercent){
  const e=decimalTicks(rawEquity),r=decimalTicks(rawPercent);
  if(e===null||r===null||r>SCALE*100n)return null;
  return {numerator:e*r,denominator:PERCENT_DEN};
 }
 function assess(rawEquity,rawPercent,rows){
  const b=budget(rawEquity,rawPercent);if(!b||!Array.isArray(rows))return {kind:'unknown',knownTicks:null,complete:false};
  let sum=0n,unknown=0;
  for(const row of rows){
   if(!row||row.kind!=='known'||!bounded(row.ticks)||row.ticks<0n){unknown++;continue;}
   sum+=row.ticks; // exact, even if later display bound is exceeded
  }
  const exceeds=sum*b.denominator>b.numerator,displayable=bounded(sum),complete=rows.length>0&&unknown===0&&displayable;
  return {kind:exceeds?'exceeded':complete?'reference':'unknown',knownTicks:displayable?sum:null,complete,unknown,displayable};
 }
 function display(ticks){return bounded(ticks)?Number(ticks)/Number(SCALE):null;}
 return {SCALE,MAX,decimalTicks,qty,amount,loss,budget,assess,display};
})();
if(typeof module!=='undefined')module.exports=MoneyRange;
