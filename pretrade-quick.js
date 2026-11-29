'use strict';
const QuickThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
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
 const known={
 '5803':['光通信','電線','データセンター','AI・生成AI'],'5801':['電線','光通信'],'5802':['電線','光通信'],'6857':['半導体','AI・生成AI'],'8035':['半導体'],'6920':['半導体'],'6146':['半導体'],'6526':['半導体'],'285A':['半導体'],'6777':['光通信'],'7011':['重工','防衛','宇宙'],'7012':['重工','防衛'],'7013':['重工','防衛','宇宙'],'6501':['電力・原子力','IT・SaaS'],'6503':['ロボット・FA','防衛'],'7203':['自動車','EV・電池'],'8306':['銀行'],'8316':['銀行'],'8411':['銀行'],'9984':['AI・生成AI'],'9432':['通信'],'9433':['通信']
 };
 const code=v=>String(v||'').normalize('NFKC').trim().toUpperCase();
 function themeCandidates(raw,positions,account){
  const c=code(raw);if(!/^(\d{4}|\d{3}[A-Z])$/.test(c))return [];
  const own=(positions||[]).filter(p=>p.account===account&&code(p.code||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1])===c).flatMap(p=>QuickThemeTags.list(p.theme));
  return [...new Set([...own,...(known[c]||[])])];
 }
 const FOR_NEW_TRADE=['entry','qty','stop','theme','securityCode'];
 return {stopFromPercent,elapsedSeconds,themeCandidates,FOR_NEW_TRADE};
})();
if(typeof module!=='undefined')module.exports=PretradeQuick;
