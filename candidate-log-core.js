'use strict';
/* Local candidate intent only. No orders, fills, realized P/L or returns. */
const CandidateLog=(()=>{
 const P=typeof module!=='undefined'?require('./trade-plan-core'):TradePlanCore;
 const SCHEMA='trade-risk-candidate-log-v0.1',SCOPE='unverified-local-intent-only',MAX_RECORDS=100,MAX_EVENTS=300,MAX_BYTES=1048576;
 const choices=['adopt-candidate','skip-candidate','hold'],reasons=['risk-budget','concentration','entry-condition','event-risk','market-context','insufficient-data','plan-fit','other'];
 const fail=m=>{throw Error(m);},copy=x=>JSON.parse(JSON.stringify(x)),iso=t=>new Date(t).toISOString(),day=t=>iso(t+9*3600000).slice(0,10);
 const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.slice().sort().join('|');
 function ms(s){const t=typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)?Date.parse(s):NaN;return Number.isFinite(t)&&iso(t)===s?t:NaN;}
 const id=(v,p)=>typeof v==='string'&&new RegExp('^'+p+'-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$').test(v);
 const newId=p=>{if(!globalThis.crypto?.randomUUID)fail('この端末では記録IDを生成できません。');return p+'-'+crypto.randomUUID();};
 function fields(o){
  if(!keys(o,['choice','reason','note'])||!choices.includes(o.choice)||!reasons.includes(o.reason)||typeof o.note!=='string'||o.note.length>240||/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(o.note)||o.note!==o.note.trim())fail('判断・理由・任意メモ（240文字以内）を確認してください。');
  return {choice:o.choice,reason:o.reason,note:o.note};
 }
 const identity=r=>P.identity(r.basis.planArchive.records.at(-1).plan);
 const planOf=r=>r.basis.planArchive.records.at(-1).plan;
 function ensureSize(records,t){
  const raw=JSON.stringify({schema:SCHEMA,scope:SCOPE,exportedAt:iso(t),records},null,2)+'\n';
  if(new TextEncoder().encode(raw).length>MAX_BYTES)fail('候補判断履歴の容量上限1MiBです。保存済み原本を保全してください。');
  return raw;
 }
 function selectedChain(planRecords,key,t){
  if(!Array.isArray(planRecords)||!Number.isFinite(t))fail('計画・時点を確認してください。');
  const record=planRecords.find(x=>P.identity(x.plan)===key);
  if(!record||planRecords.some(x=>x.plan.planId===record.plan.planId&&x.plan.revision>record.plan.revision))fail('最新版の登録計画を選んでください。');
  if(t>=Date.parse(record.plan.expiresAt))fail('期限切れは事前の新規判断として記録できません。');
  const chain=planRecords.filter(x=>x.plan.planId===record.plan.planId);
  // Existing full-history validator checks each claimed registration, prior
  // revisions and times. Do not apply the plan or recover its approval.
  const checked=P.previewArchive(P.snapshot(chain,t),[],t);
  if(checked.states.at(-1)?.historical||P.identity(checked.records.at(-1).plan)!==key)fail('有効な最新版を確認してください。');
  return checked.archive;
 }
 function initialPreview(planRecords,records,key,input,t=Date.now()){
  if(!Array.isArray(records)||records.length>=MAX_RECORDS||records.some(r=>identity(r)===key))fail('同じ計画版は既に記録済み、または件数上限です。訂正は追記してください。');
  const f=fields(input),archive=selectedChain(planRecords,key,t);
  const view={区分:'当時の判断候補（実績・発注未確認）',プレビュー時点:iso(t),判断:f,元計画:archive};
  return {at:t,view,token:JSON.stringify([key,f,archive,records,day(t)])};
 }
 function confirmInitial(planRecords,records,key,input,preview,confirmed,t=Date.now(),decisionId=newId('cd')){
  if(confirmed!==true||!preview||!id(decisionId,'cd')||records.some(x=>x.decisionId===decisionId)||!Number.isFinite(t)||t<preview.at||t-preview.at>300000||day(t)!==day(preview.at))fail('現在の本人確認・5分以内の同日プレビューが必要です。');
  const checked=initialPreview(planRecords,records,key,input,preview.at);
  if(checked.token!==preview.token)fail('計画・判断・現履歴が変化しました。再プレビューしてください。');
  const archive=selectedChain(planRecords,key,t),basis={decisionAt:iso(t),planArchive:archive,...fields(input),executionStatus:'unverified',execution:null,settlement:null,realizedPnl:null,opportunityOutcome:null};
  const next=validateRecords([...records,{decisionId,basis,events:[]}],t);ensureSize(next,t);return next;
 }
 function followPreview(records,decisionId,input,t=Date.now()){
  const r=records.find(x=>x.decisionId===decisionId);
  if(!r||!Number.isFinite(t)||t<ms(r.events.at(-1)?.recordedAt||r.basis.decisionAt)||records.reduce((n,x)=>n+x.events.length,0)>=MAX_EVENTS)fail('訂正対象・記録時点・件数を確認してください。');
  const f=fields(input),view={区分:'後日の訂正・補足（当時判断を変更しない）',プレビュー時点:iso(t),元判断:r.basis,追記:f};
  return {at:t,view,token:JSON.stringify([decisionId,f,records,day(t)])};
 }
 function confirmFollow(records,decisionId,input,preview,confirmed,t=Date.now(),eventId=newId('ce')){
  if(confirmed!==true||!preview||!id(eventId,'ce')||records.some(r=>r.events.some(x=>x.eventId===eventId))||!Number.isFinite(t)||t<preview.at||t-preview.at>300000||day(t)!==day(preview.at))fail('現在の本人確認・5分以内の同日プレビューが必要です。');
  if(followPreview(records,decisionId,input,preview.at).token!==preview.token)fail('判断・履歴が変化しました。再プレビューしてください。');
  followPreview(records,decisionId,input,t);
  const next=copy(records),r=next.find(x=>x.decisionId===decisionId);
  r.events.push({eventId,priorId:r.events.at(-1)?.eventId||r.decisionId,recordedAt:iso(t),kind:'later-correction-not-initial-decision',...fields(input),executionStatus:'unverified'});
  const normalized=validateRecords(next,t);ensureSize(normalized,t);return normalized;
 }
 function validateRecords(records,exportedAt){
  if(!Array.isArray(records)||records.length<1||records.length>MAX_RECORDS)fail('履歴の件数は1〜100件です。');
  let ids=new Set(),pairs=new Set(),events=0,planVersions=new Map(),judgments=[];
  const normalizedRecords=records.map(r=>{
   if(!keys(r,['decisionId','basis','events'])||!id(r.decisionId,'cd')||ids.has(r.decisionId)||!Array.isArray(r.events))fail('判断ID・履歴構造が不正または重複です。');ids.add(r.decisionId);
   const b=r.basis;
   if(!keys(b,['decisionAt','planArchive','choice','reason','note','executionStatus','execution','settlement','realizedPnl','opportunityOutcome'])||b.executionStatus!=='unverified'||b.execution!==null||b.settlement!==null||b.realizedPnl!==null||b.opportunityOutcome!==null)fail('実績・約定・損益を候補判断として復元できません。');
   const t=ms(b.decisionAt);if(!Number.isFinite(t)||t>exportedAt||b.planArchive?.exportedAt!==b.decisionAt)fail('判断時点・保存時点が不正です。');
   const checked=P.previewArchive(JSON.stringify(b.planArchive),[],t),last=checked.records.at(-1);
   if(!last||checked.states.at(-1)?.historical||checked.records.some(x=>x.plan.planId!==last.plan.planId)||pairs.has(P.identity(last.plan)))fail('判断元計画が不正・旧版・期限切れ・重複です。');pairs.add(P.identity(last.plan));
   for(const item of checked.records){const key=P.identity(item.plan),old=planVersions.get(key);if(old&&JSON.stringify(old)!==JSON.stringify(item))fail('判断元の同一計画版・原登録時刻が衝突しています。');planVersions.set(key,item);}
   judgments.push({plan:last.plan,time:t});
   const f=fields({choice:b.choice,reason:b.reason,note:b.note});
   let prior=r.decisionId,lastTime=t;
   const normalized=r.events.map(e=>{
    events++;if(events>MAX_EVENTS||!keys(e,['eventId','priorId','recordedAt','kind','choice','reason','note','executionStatus'])||!id(e.eventId,'ce')||ids.has(e.eventId)||e.priorId!==prior||e.kind!=='later-correction-not-initial-decision'||e.executionStatus!=='unverified')fail('訂正履歴・順序・重複を確認してください。');
    const et=ms(e.recordedAt);if(!Number.isFinite(et)||et<lastTime||et>exportedAt)fail('訂正時点が不正です。');
    ids.add(e.eventId);prior=e.eventId;lastTime=et;
    return {eventId:e.eventId,priorId:e.priorId,recordedAt:e.recordedAt,kind:e.kind,...fields({choice:e.choice,reason:e.reason,note:e.note}),executionStatus:'unverified'};
   });
   return {decisionId:r.decisionId,basis:{decisionAt:b.decisionAt,planArchive:checked.archive,...f,executionStatus:'unverified',execution:null,settlement:null,realizedPnl:null,opportunityOutcome:null},events:normalized};
  });
  // If another recorded chain proves that a higher revision was registered
  // strictly earlier, the old version cannot be a new contemporaneous
  // judgment. Equal millisecond timestamps do not establish order.
  for(const j of judgments)if([...planVersions.values()].some(r=>r.plan.planId===j.plan.planId&&r.plan.revision>j.plan.revision&&Date.parse(r.registeredAt)<j.time))fail('判断時点より前に登録された新版との不整合です。');
  return normalizedRecords;
 }
 function snapshot(records,t=Date.now()){
  if(!Number.isFinite(t))fail('端末時点を確認してください。');
  return ensureSize(validateRecords(records,t),t);
 }
 function previewRestore(raw,records=[],t=Date.now(),currentPlans=[]){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES||!Number.isFinite(t))fail('候補判断履歴はUTF-8・1MiB以内です。');
  const v=P.parseStrictArchive(raw);if(!keys(v,['schema','scope','exportedAt','records'])||v.schema!==SCHEMA||v.scope!==SCOPE)fail('候補判断履歴専用の形式を選んでください。');
  const when=ms(v.exportedAt);if(!Number.isFinite(when)||when>t)fail('履歴保存時点が不正です。');
  const checked=validateRecords(v.records,when);let next=copy(records),added=0,duplicates=0;
  if(!Array.isArray(currentPlans))fail('現セッション計画を確認してください。');
  // A saved intent archive is independent; overlapping live plan versions
  // must nevertheless be exactly the same source record, not a false link.
  for(const r of checked){
   const original=planOf(r);
   if(currentPlans.some(x=>x.plan.planId===original.planId&&x.plan.revision>original.revision&&Date.parse(x.registeredAt)<ms(r.basis.decisionAt)))fail('現セッションでは判断時点より前に新版登録済みです。全件保留します。');
   for(const version of r.basis.planArchive.records){
    const current=currentPlans.find(x=>P.identity(x.plan)===P.identity(version.plan));
    if(current&&JSON.stringify(current)!==JSON.stringify(version))fail('現セッションの元計画版・原登録時刻と衝突。全件保留します。');
   }
  }
  for(const r of checked){
   const same=next.find(x=>x.decisionId===r.decisionId||identity(x)===identity(r));
   if(same){if(JSON.stringify(same)!==JSON.stringify(r))fail('同じ判断ID・計画版の内容または訂正履歴が衝突。全件保留します。');duplicates++;continue;}
   next.push(r);added++;
  }
  next=validateRecords(next,t);ensureSize(next,t);
  const normalized={schema:SCHEMA,scope:SCOPE,exportedAt:v.exportedAt,records:checked},preview=JSON.stringify(normalized,null,2)+'\n';
  return {preview,token:JSON.stringify([normalized,records,currentPlans,day(t)]),records:next,added,duplicates};
 }
 function restore(raw,records,previewToken,confirmed,t=Date.now(),currentPlans=[]){
  if(confirmed!==true)fail('今回の本人確認が必要です。');
  const p=previewRestore(raw,records,t,currentPlans);if(p.token!==previewToken)fail('履歴・現記録・日付が変化しました。再プレビューしてください。');return p;
 }
 function summarize(records,classification){
  const subset=records.filter(r=>planOf(r).classification===classification),cnt=c=>subset.filter(r=>r.basis.choice===c).length;
  return {initialCount:subset.length,adoptCandidate:cnt('adopt-candidate'),skipCandidate:cnt('skip-candidate'),hold:cnt('hold'),followupCount:subset.reduce((n,r)=>n+r.events.length,0)};
 }
 function anonymousSynthetic(records){return {schema:'trade-risk-candidate-intent-summary-v0.1',classification:'synthetic-only',scope:'original-intent-counts-not-execution',...summarize(records,'synthetic'),actualA:null,actualB:null,actualC:null,actualD:null,realizedPnl:null,opportunityOutcome:null,winRate:null};}
 return {choices,reasons,MAX_BYTES,identity,planOf,initialPreview,confirmInitial,followPreview,confirmFollow,snapshot,previewRestore,restore,summarize,anonymousSynthetic};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CandidateLog;
