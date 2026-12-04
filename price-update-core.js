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
   if(!p||seen.has(row.id)||row.price===null||typeof row.price==='boolean'||!Number.isFinite(price)||price<=0||String(row.price).trim()==='')return {valid:false,reason:'対象建玉・価格・重複を確認してください'};
   const previous=Date.parse(p.updatedAt);
   if(Number.isFinite(previous)&&previous>t)return {valid:false,reason:'登録済み価格より古い時刻です'};
   seen.add(row.id);updates.push({id:p.id,current:price,updatedAt:new Date(t).toISOString()});
  }
  return {valid:true,updates};
 }
 function codeOf(p){return String(p.code||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||'').normalize('NFKC').trim().toUpperCase();}
 function symbols(positions,account){return [...new Set(positions.filter(p=>p.account===account).map(codeOf).filter(c=>/^(\d{4}|\d{3}[A-Z])$/.test(c)))].sort();}
 function parseQuotes(text,positions,account){
  const lines=String(text||'').trim().split(/\r?\n/).filter(x=>x.trim()),quotes=new Map();
  if(!lines.length||!lines[0].trim())return {valid:false,reason:'価格一覧が空です'};
  for(const [i,line] of lines.entries()){
   if(i===0&&/^(?:code|銘柄コード)[,\t](?:price|現在値)$/i.test(line.trim()))continue;
   const m=line.normalize('NFKC').trim().match(/^(\d{4}|\d{3}[A-Z])[,\t ]+(\d+(?:\.\d+)?)$/i);
   if(!m||!Number.isFinite(Number(m[2]))||Number(m[2])<=0)return {valid:false,reason:(i+1)+'行目：コード,価格 の形式を確認'};
   const code=m[1].toUpperCase();if(quotes.has(code))return {valid:false,reason:'重複コード '+code};quotes.set(code,Number(m[2]));
  }
  const rows=[],matched=new Set();
  for(const p of positions.filter(p=>p.account===account)){
   const code=codeOf(p);
   if(quotes.has(code)){rows.push({id:p.id,price:quotes.get(code)});matched.add(code);}
  }
  if(!rows.length)return {valid:false,reason:'対象口座に一致する銘柄がありません'};
  return {valid:true,rows,unmatched:[...quotes.keys()].filter(c=>!matched.has(c))};
 }
 return {plan,parseQuotes,symbols};
})();
if(typeof module!=='undefined')module.exports=PriceUpdate;
