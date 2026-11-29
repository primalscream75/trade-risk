'use strict';
/* Independent adverse scenarios, not forecasts or broker calculations. */
const PretradeStress=(()=>{
 const num=v=>v===null||v===undefined||(typeof v==='string'&&!v.trim())?NaN:Number(v);
 function gap(order,rate){
  const e=num(order.entry),s=num(order.stop),q=num(order.qty),r=num(rate);
  if(![e,s,q,r].every(Number.isFinite)||e<=0||s<=0||!Number.isSafeInteger(q)||q<=0||r<0||r>99||!['long','short','cash'].includes(order.direction))return null;
  const short=order.direction==='short';
  if(short?s<=e:s>=e)return null;
  const fill=s*(1+(short?1:-1)*r/100);
  const normal=Math.abs(e-s)*q,loss=Math.abs(e-fill)*q;
  return {fill,normal,loss,extra:loss-normal};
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
