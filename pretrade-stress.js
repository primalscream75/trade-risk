'use strict';
/* Independent adverse scenarios, not forecasts or broker calculations. */
const PretradeStress=(()=>{
 const money=(typeof module!=='undefined'?require('./risk'):Risk).money;
 const num=v=>v===null||v===undefined||(typeof v==='string'&&!v.trim())?NaN:Number(v);
 function gap(order,rate){
  const e=num(order.entry),s=num(order.stop),q=num(order.qty),r=num(rate);
  if(![e,s,q,r].every(Number.isFinite)||e<=0||s<=0||!Number.isSafeInteger(q)||q<=0||r<0||r>99||!['long','short','cash'].includes(order.direction))return null;
  const short=order.direction==='short';
  if(short?s<=e:s>=e)return null;
  const m=money.gapDistance(order.entry,order.stop,rate,order.direction),units=money.qty(order.qty);
  if(!m||units===null||money.amount(order.entry,order.qty)===null||money.amount(order.stop,order.qty)===null)return null;
  const fill=money.ratioDisplay(m.fillNumerator,m.denominator),normal=money.ratioDisplay(m.normal*units,1n),loss=money.ratioDisplay(m.numerator*units,m.denominator),extra=money.ratioDisplay((m.numerator-m.normal*m.denominator)*units,m.denominator);
  if([fill,normal,loss,extra].some(x=>x===null))return null;
  return {fill,normal,loss,extra,exact:{n:String(m.numerator),d:String(m.denominator)}};
 }
 function ladder(margin){
  if(!margin?.valid)return [];
  return [0,5,10,15,20].map(rate=>{
   const loss=(margin.existingLongExposure+margin.existingShortExposure+margin.newExposure)*rate/100;
   const effective=margin.baselineEffective-loss-margin.collateralLoss;
   return {rate,loss,ratio:effective/margin.modeledPrincipal*100,below:effective<=margin.modeledPrincipal*margin.threshold/100};
  });
 }
 return {gap,ladder};
})();
if(typeof module!=='undefined')module.exports=PretradeStress;
