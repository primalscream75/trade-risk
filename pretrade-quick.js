'use strict';
/* Pure quick-entry functions; never silently carry a previous order into a new trade. */
const PretradeQuick=(()=>{
 const n=v=>typeof v==='string'&&v.trim()===''?NaN:Number(v);
 function stopFromPercent(entry,percent,direction){
  const price=n(entry),rate=n(percent);
  if(!Number.isFinite(price)||price<=0||!Number.isFinite(rate)||rate<=0||rate>=100||!['long','cash','short'].includes(direction))return null;
  const stop=price*(direction==='short'?1+rate/100:1-rate/100);
  if(!Number.isFinite(stop)||stop<=0)return null;
  return Number(stop.toFixed(4));
 }
 function elapsedSeconds(start,end){return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?Math.round((end-start)/1000):null;}
 const FOR_NEW_TRADE=['entry','qty','stop','theme'];
 return {stopFromPercent,elapsedSeconds,FOR_NEW_TRADE};
})();
if(typeof module!=='undefined')module.exports=PretradeQuick;
