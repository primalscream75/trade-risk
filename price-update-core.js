'use strict';
const PriceMoney=(typeof module!=='undefined'?require('./risk'):Risk).money;
const PriceUpdate=(()=>{
 const source='manual-confirmation';
 const stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 // Legacy updatedAt conflated edits and observation. Never infer quote
 // freshness from it, even if it was populated by a previous bulk update.
 function observedTime(p){if(p?.quoteSource!==source||typeof p.quoteObservedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.quoteObservedAt))return null;const t=stamp(p.quoteObservedAt);return t!==null&&new Date(t).toISOString()===p.quoteObservedAt?t:null;}
 function fresh(p,now=Date.now()){const t=observedTime(p);return t!==null&&t<=now&&now-t<86400000;}
 // Calendar advisory only. JPX cash-market schedule/2026-27 holidays checked
 // 2026-12-27: https://www.jpx.co.jp/equities/trading/domestic/01.html
 // https://www.jpx.co.jp/corporate/about-jpx/calendar/index.html
 // Static calendar may change; never certifies real exchange/price status.
 const sessionsHolidays=new Set(('2026-01-01 2026-01-02 2026-01-03 2026-01-12 2026-02-11 2026-02-23 2026-03-20 2026-04-29 2026-05-03 2026-05-04 2026-05-05 2026-05-06 2026-07-20 2026-08-11 2026-09-21 2026-09-22 2026-09-23 2026-10-12 2026-11-03 2026-11-23 2026-12-31 2027-01-01 2027-01-02 2027-01-03 2027-01-11 2027-02-11 2027-02-23 2027-03-21 2027-03-22 2027-04-29 2027-05-03 2027-05-04 2027-05-05 2027-07-19 2027-08-11 2027-09-20 2027-09-23 2027-10-11 2027-11-03 2027-11-23 2027-12-31').split(' '));
 function marketContext(now=Date.now()){
  const unknown={kind:'unknown',label:'東証の予定時刻未確認',note:'休業日・市場の状況と価格時点をSBIで確認してください。',neverLive:true,referenceAfter:null};
  if(!Number.isFinite(now)||Math.abs(now)>=8640000000000000-32400000)return unknown;
  const j=new Date(now+32400000),date=j.toISOString().slice(0,10),year=j.getUTCFullYear(),min=j.getUTCHours()*60+j.getUTCMinutes(),start=Date.parse(date+'T00:00:00+09:00');
  if(![2026,2027].includes(year))return unknown;
  let kind,label,note,referenceAfter=null;
  if(j.getUTCDay()===0||j.getUTCDay()===6||sessionsHolidays.has(date)){kind='closed';label='東証予定：休場日';note='前営業日の値でも現在価格ではありません。24時間判定は延長しません。';}
  else if(min<540){kind='preopen';label='東証予定：寄り前';note='前営業日引け値や寄り前気配の区別を確認。実価格・寄り付きは未確認です。';}
  else if(min<690){kind='morning';label='東証予定：前場';referenceAfter=start+540*60000;note='寄り前や以前の登録価格は更新を確認。場中の実価格を保証しません。';}
  else if(min<750){kind='break';label='東証予定：昼休み';referenceAfter=start+690*60000;note='前場引けの価格時点を確認。後場の価格は未確認です。';}
  else if(min<925){kind='afternoon';label='東証予定：後場';referenceAfter=start+750*60000;note='前場・寄り前の登録価格は更新を確認。場中の実価格を保証しません。';}
  else if(min<930){kind='closing';label='東証予定：プレクロージング';referenceAfter=start+925*60000;note='15:25〜15:30は引け前の注文受付区分。表示値を終値と仮定しません。';}
  else {kind='postclose';label='東証予定：引け後';referenceAfter=start+930*60000;note='終値時点の確認を推奨。翌営業日のギャップは未確認です。';}
  return {kind,label,note,referenceAfter,neverLive:true};
 }
 // Registration evidence is not live-price evidence. Market schedule and
 // elapsed time are advisory only; never confer current verification.
 function marketEvidence(p,now=Date.now()){
  const market=marketContext(now),at=observedTime(p);
  const out=(kind,detail)=>({kind,detail,market,observed:at,registrationConfirmed:fresh(p,now),currentConfirmed:false,neverLive:true,age:at!==null&&Number.isFinite(now)&&now>=at?now-at:null});
  if(at===null||!Number.isFinite(now))return out('unknown','実際の価格時点は未確認です。');
  if(at>now)return out('future','価格時点が未来です。端末時計と実際の価格時点を確認してください。');
  if(!fresh(p,now))return out('expired','登録価格時点が24時間以上前です。現在価格は未確認です。');
  if(market.kind==='unknown')return out('unknown-session','市場予定区分は未確認です。');
  if(!['morning','afternoon'].includes(market.kind))return out('outside-session','ザラ場外の予定区分です。気配・終値・実価格を確認してください。');
  if(market.referenceAfter===null||at<market.referenceAfter)return out('earlier-session','現在の予定ザラ場開始前の登録価格です。価格を更新してください。');
  if(now-at>=300000)return out('age-5m','価格時点から5分以上です（注意の目安）。最新価格を確認してください。');
  return out('recent-session','予定上は同じザラ場・5分未満の観測です。遅延の有無と現在価格は未確認です。');
 }
 function summarizeMarketEvidence(positions,now=Date.now()){
  const market=marketContext(now),counts={},list=Array.isArray(positions)?positions:[],times=[];
  for(const p of list){const r=marketEvidence(p,now);counts[r.kind]=(counts[r.kind]||0)+1;if(r.observed!==null&&r.observed<=now)times.push(r.observed);}
  return {market,counts,count:list.length,oldest:times.length?Math.min(...times):null,recent:counts['recent-session']||0,outsideRecentSession:list.length-(counts['recent-session']||0),currentConfirmed:false,neverLive:true};
 }
 function nextMarketDeadline(positions,now=Date.now()){
  if(!Number.isFinite(now))return null;let next=null;
  const consider=t=>{if(Number.isFinite(t)&&t>now&&(next===null||t<next))next=t;};
  const j=new Date(now+32400000);if(!Number.isFinite(j.getTime()))return null;
  const day=Date.parse(j.toISOString().slice(0,10)+'T00:00:00+09:00');
  for(const m of [540,690,750,925,930,1440])consider(day+m*60000);
  for(const p of positions){const t=observedTime(p);if(t!==null&&t<=now)consider(t+300000);}
  return next;
 }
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
   if(!p||positions.filter(x=>x?.id===row.id).length!==1||seen.has(row.id)||row.price===null||typeof row.price==='boolean'||!Number.isFinite(price)||price<=0||String(row.price).trim()===''||!PriceMoney.storableMoney(row.price))return {valid:false,reason:'対象建玉・価格・重複を確認してください'};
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
   if(!m||!PriceMoney.storableMoney(m[2]))return {valid:false,reason:(i+1)+'行目：コード,価格 の形式を確認'};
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
 return {plan,parseQuotes,symbols,observedTime,fresh,marketContext,marketEvidence,summarizeMarketEvidence,nextMarketDeadline,latestChange,manualEdit};
})();
if(typeof module!=='undefined')module.exports=PriceUpdate;
