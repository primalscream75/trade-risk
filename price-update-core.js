'use strict';
const PriceUpdate=(()=>{
 const source='manual-confirmation';
 const stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 // Legacy updatedAt conflated edits and observation. Never infer quote
 // freshness from it, even if it was populated by a previous bulk update.
 function observedTime(p){if(p?.quoteSource!==source||typeof p.quoteObservedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.quoteObservedAt))return null;const t=stamp(p.quoteObservedAt);return t!==null&&new Date(t).toISOString()===p.quoteObservedAt?t:null;}
 function fresh(p,now=Date.now()){const t=observedTime(p);return t!==null&&t<=now&&now-t<86400000;}
 function latestChange(p){return Math.max(stamp(p?.updatedAt)||0,observedTime(p)||0);}
 const validTime=(t,now)=>Number.isFinite(t)&&t<=now&&now-t<86400000;
 function manualEdit(previous,d,observedAt,now=Date.now()){
  const provided=typeof observedAt==='string'&&observedAt.trim()!=='';
  const t=provided?Date.parse(observedAt):null;
  if(provided&&(!validTime(t,now)||!Number.isFinite(Number(d.current))||Number(d.current)<=0))
   return {valid:false,reason:'現在値の価格時点は過去24時間以内を指定するか、空欄（未確認）にしてください'};
  const sameIdentity=previous&&['account','name','kind','lotKey'].every(k=>String(previous[k]||'')===String(d[k]||''));
  const old=sameIdentity?observedTime(previous):null;
  if(provided&&old!==null&&old>t)return {valid:false,reason:'登録済み価格より古い時点です'};
  const verified=provided?t:sameIdentity&&Number(previous.current)===Number(d.current)?old:null;
  return {valid:true,fields:{updatedAt:new Date(now).toISOString(),quoteObservedAt:verified===null?null:new Date(verified).toISOString(),quoteSource:verified===null?null:source}};
 }

 function plan(positions,account,rows,observedAt,now=Date.now()){
  const t=Date.parse(observedAt);
  if(!account||!Number.isFinite(t)||t>now||now-t>=86400000)return {valid:false,reason:'価格確認時刻は過去24時間以内を指定してください'};
  if(!Array.isArray(rows)||!rows.length)return {valid:false,reason:'更新対象がありません'};
  const seen=new Set(),updates=[];
  for(const row of rows){
   const p=positions.find(p=>p.id===row.id&&p.account===account);
   const price=Number(row.price);
   if(!p||seen.has(row.id)||row.price===null||typeof row.price==='boolean'||!Number.isFinite(price)||price<=0||String(row.price).trim()==='')return {valid:false,reason:'対象建玉・価格・重複を確認してください'};
   const previous=observedTime(p);
   if(previous!==null&&previous>t)return {valid:false,reason:'登録済み価格より古い時刻です'};
   seen.add(row.id);updates.push({id:p.id,current:price,updatedAt:new Date(now).toISOString(),quoteObservedAt:new Date(t).toISOString(),quoteSource:source});
  }
  return {valid:true,updates,coverage:{total:positions.filter(p=>p.account===account).length,updated:updates.length,omitted:positions.filter(p=>p.account===account&&!seen.has(p.id)).length}};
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
  return {valid:true,rows,unmatched:[...quotes.keys()].filter(c=>!matched.has(c)),coverage:{total:positions.filter(p=>p.account===account).length,updated:rows.length,omitted:positions.filter(p=>p.account===account&&!quotes.has(codeOf(p))).length}};
 }
 return {plan,parseQuotes,symbols,observedTime,fresh,latestChange,manualEdit};
})();
if(typeof module!=='undefined')module.exports=PriceUpdate;
