'use strict';
/* Pre-trade risk budget calculation. This does NOT compute broker buying power,
 * margin calls, or offer trading approval. Pure, deterministic, no network.
 */
const PretradeCore=(()=>{
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
 const positiveInt=v=>Number.isSafeInteger(v)&&v>0;
 function assess(accounts,positions,order){
  if(!Array.isArray(accounts)||!Array.isArray(positions))throw Error('口座データが不正です');
  const a=accounts.find(x=>x.id===order.account);
  if(!a)return {status:'unavailable',reasons:['口座を選択してください']};
  const entry=Number(order.entry),stop=Number(order.stop),qty=Number(order.qty),direction=order.direction,theme=String(order.theme||'未分類').trim()||'未分類';
  const reasons=[];
  if(!valid(entry)||!valid(stop)||!positiveInt(qty)||!['long','short','cash'].includes(direction)||!(direction==='short'?stop>entry:stop<entry))reasons.push('新規注文の価格・株数・撤退方向を確認してください');
  const budget=Number(a.equity)*Number(a.limit)/100;
  if(!valid(Number(a.equity))||!valid(Number(a.limit))||Number(a.limit)>100||!valid(budget))reasons.push('口座の損失予算が未設定です');
  const existing=positions.filter(p=>p.account===a.id);
  if(!existing.length)reasons.push('既存建玉が0件です。保有なしとは確認できません');
  let existingRisk=0,themeRisk=0,missing=0;
  for(const p of existing){
   const current=Number(p.current),exit=Number(p.stop),n=Number(p.qty);
   if(!valid(current)||!positiveInt(n)||!['cash','long','short'].includes(p.kind)){missing++;continue;}
   const d=p.kind==='short'?exit-current:current-exit;
   if(!valid(exit)||!(d>0)){missing++;continue;}
   const risk=d*n;existingRisk+=risk;
   if(String(p.theme||'未分類').trim()===theme)themeRisk+=risk;
  }
  if(missing)reasons.push('既存建玉の撤退価格が未設定・突破済み・不正：'+missing+'件');
  const now=Date.now();
  const stale=existing.filter(p=>!p.updatedAt||!Number.isFinite(Date.parse(p.updatedAt))||now-Date.parse(p.updatedAt)>=86400000||Date.parse(p.updatedAt)>now+300000).length;
  if(stale)reasons.push('既存建玉の価格更新日時が24時間以内と確認できない：'+stale+'件');
  const newRisk=valid(entry)&&valid(stop)&&positiveInt(qty)&&(['long','short','cash'].includes(direction))?Math.max(0,(direction==='short'?stop-entry:entry-stop)*qty):null;
  const total=newRisk===null?null:existingRisk+newRisk;
  const themeBudget=Number(a.equity)*Number(a.themeLimit)/100;
  const themeOk=valid(themeBudget)&&Number(a.themeLimit)<=100;
  if(!themeOk)reasons.push('テーマ別の損失予算が未設定です');
  const complete=reasons.length===0;
  const exceeds=total!==null&&valid(budget)&&total>budget;
  const themeExceeds=newRisk!==null&&themeOk&&themeRisk+newRisk>themeBudget;
  const remaining=Math.max(0,budget-existingRisk);
  const riskPerShare=newRisk===null||!positiveInt(qty)?null:newRisk/qty;
  const upperQty=riskPerShare>0&&valid(budget)?Math.floor(remaining/riskPerShare):null;
  return {status:reasons.some(x=>x.includes('新規注文'))?'invalid':!complete?'unverified':exceeds||themeExceeds?'exceeded':'within-budget',
   reasons,account:a.name,existingRisk,newRisk,total,budget,remaining,themeRisk,themeBudget:themeOk?themeBudget:null,themeExceeds,exceeds,upperQty,complete,
   warning:'損失予算だけの試算です。買付余力・信用余力・実際の追証・約定価格を保証しません。'};
 }
 return {assess};
})();
if(typeof module!=='undefined')module.exports=PretradeCore;
