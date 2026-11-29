'use strict';
const PriceUpdate=(()=>{
 function plan(positions,account,rows,observedAt,now=Date.now()){
  const t=Date.parse(observedAt);
  if(!account||!Number.isFinite(t)||t>now||now-t>=86400000)return {valid:false,reason:'価格確認時刻は過去24時間以内を指定してください'};
  if(!Array.isArray(rows)||!rows.length)return {valid:false,reason:'更新対象がありません'};
  const seen=new Set(),updates=[];
  for(const row of rows){
   const p=positions.find(p=>p.id===row.id&&p.account===account);
   const price=Number(row.price);
   if(!p||seen.has(row.id)||!Number.isFinite(price)||price<=0||String(row.price).trim()==='')return {valid:false,reason:'対象建玉・価格・重複を確認してください'};
   const previous=Date.parse(p.updatedAt);
   if(Number.isFinite(previous)&&previous>t)return {valid:false,reason:'登録済み価格より古い時刻です'};
   seen.add(row.id);updates.push({id:p.id,current:price,updatedAt:new Date(t).toISOString()});
  }
  return {valid:true,updates};
 }
 return {plan};
})();
if(typeof module!=='undefined')module.exports=PriceUpdate;
