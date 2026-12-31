/* Independent manual JSON journal. No browser storage, network or rule application. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AnalysisJournal=api;})(globalThis,function(){
'use strict';
const format='trade-risk-analysis-journal',version=1,MAX_BYTES=1024*1024,MAX_RECORDS=250,MAX_EVENTS=500,purposes=['morning','intraday','security','close','week','month'];
const clone=x=>JSON.parse(JSON.stringify(x)),keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.slice().sort().join('|'),text=(x,n=1200)=>typeof x==='string'&&x.trim().length>0&&x.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(x),id=(x,p)=>typeof x==='string'&&new RegExp('^'+p+'-[a-z0-9-]{8,80}$').test(x),hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function fail(m){throw Error(m);}
function ms(s){if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s))return NaN;const v=Date.parse(s);return Number.isFinite(v)&&new Date(v).toISOString()===s?v:NaN;}
const iso=t=>new Date(t).toISOString(),ordered=(...times)=>times.every(Number.isFinite)&&times.every((v,i)=>i===0||times[i-1]<=v);
function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';}
async function digest(x){if(!globalThis.crypto?.subtle)fail('記録の変更検知に必要な機能がありません');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x)));return Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');}
function newId(prefix){if(!crypto?.randomUUID)fail('記録IDを生成できません');return prefix+'-'+crypto.randomUUID();}
function makeDraft(fields,now=Date.now(),sourceId=newId('si')){
 if(!purposes.includes(fields?.purpose)||!id(sourceId,'si')||!Number.isFinite(now)||now<3600000)fail('合成分析の条件が不正です');
 const draft={purpose:fields.purpose,analysisAt:iso(now),source:{kind:'synthetic-demo-not-real',scope:'合成口座1（登録口座とは無関係）',inputId:sourceId,generatedAt:iso(now-3600000),confirmation:'synthetic-unverified',reference:'合成の価格・撤退条件例、実口座とは無関係'},basisKind:'retrospective-synthetic-draft',hypothesis:fields.hypothesis,conditions:fields.conditions,decisionBasis:fields.decisionBasis,planCandidate:fields.planCandidate};
 validateDraft(draft,now);return draft;
}
function validateSource(s,analysisAt,now){if(!keys(s,['kind','scope','inputId','generatedAt','confirmation','reference'])||s.kind!=='synthetic-demo-not-real'||s.scope!=='合成口座1（登録口座とは無関係）'||!id(s.inputId,'si')||s.confirmation!=='synthetic-unverified'||s.reference!=='合成の価格・撤退条件例、実口座とは無関係'||!ordered(ms(s.generatedAt),ms(analysisAt),now))fail('元データ時点・種別・範囲が不正です');}
function validateDraft(d,now){if(!keys(d,['purpose','analysisAt','source','basisKind','hypothesis','conditions','decisionBasis','planCandidate'])||!purposes.includes(d.purpose)||d.basisKind!=='retrospective-synthetic-draft'||![d.hypothesis,d.conditions,d.decisionBasis,d.planCandidate].every(x=>text(x)))fail('分析記録候補の項目が不正です');validateSource(d.source,d.analysisAt,now);}
const eventFields=['eventId','recordId','priorDigest','recordedAt','resultObservedAt','actualResult','improvementProposal','validationStatus','confirmationClaim','applied'];
async function validate(j,now=Date.now()){
 if(!keys(j,['format','version','records'])||j.format!==format||j.version!==version||!Array.isArray(j.records)||j.records.length<1||j.records.length>MAX_RECORDS||!Number.isFinite(now))fail('独立記録形式・件数が不正です');
 const seen=new Set(),sourceIds=new Set();let count=0;
 for(const r of j.records){
  if(!keys(r,['recordId','basis','basisDigest','events'])||!id(r.recordId,'jr')||seen.has(r.recordId)||!hash(r.basisDigest)||!Array.isArray(r.events))fail('記録ID重複・形式が不正です');seen.add(r.recordId);
  const b=r.basis;if(!keys(b,['draft','createdAt','sourceDigest','confirmationClaim','applied'])||b.confirmationClaim!=='prior-file-save-claim-not-current-approval'||b.applied!==false||!hash(b.sourceDigest))fail('記録確認・適用状態が不正です');
  validateDraft(b.draft,now);if(!ordered(ms(b.draft.source.generatedAt),ms(b.draft.analysisAt),ms(b.createdAt),now))fail('分析時刻・記録時刻の順序が不正です');
  if(sourceIds.has(b.draft.source.inputId))fail('元入力IDが重複しています');sourceIds.add(b.draft.source.inputId);
  if(await digest(b.draft.source)!==b.sourceDigest||await digest({recordId:r.recordId,basis:b})!==r.basisDigest)fail('元データ・当時根拠の変更を検出しました');
  let prior=r.basisDigest,last=ms(b.createdAt),lastObserved=ms(b.draft.analysisAt);
  for(const e of r.events){
   count++;if(count>MAX_EVENTS||!keys(e,[...eventFields,'eventDigest'])||!id(e.eventId,'ev')||seen.has(e.eventId)||e.recordId!==r.recordId||e.priorDigest!==prior||!hash(e.eventDigest)||e.validationStatus!=='synthetic-unverified'||e.confirmationClaim!=='prior-file-save-claim-not-current-approval'||e.applied!==false||!text(e.actualResult)||!text(e.improvementProposal))fail('追記ID・承認・検証状態が不正です');seen.add(e.eventId);
   if(!ordered(ms(b.draft.analysisAt),lastObserved,ms(e.resultObservedAt),ms(e.recordedAt),now)||!ordered(last,ms(e.recordedAt),now))fail('結果追記の時刻順序が不正です');
   const eventData=Object.fromEntries(eventFields.map(k=>[k,e[k]]));if(await digest(eventData)!==e.eventDigest)fail('結果追記の変更を検出しました');
   prior=e.eventDigest;last=ms(e.recordedAt);lastObserved=ms(e.resultObservedAt);
  }
 }
 return true;
}
async function confirmDraft(d,confirmed,now=Date.now(),recordId=newId('jr')){
 if(confirmed!==true||!id(recordId,'jr'))fail('現在の本人確認が必要です');validateDraft(d,now);
 const basis={draft:clone(d),createdAt:iso(now),sourceDigest:await digest(d.source),confirmationClaim:'prior-file-save-claim-not-current-approval',applied:false};
 const journal={format,version,records:[{recordId,basis,basisDigest:await digest({recordId,basis}),events:[]}]};await validate(journal,now);return journal;
}
// Add a fresh basis without mutating or replacing any existing record or result.
async function appendBasis(j,d,confirmed,now=Date.now(),recordId=newId('jr')){
 if(confirmed!==true)fail('現在の本人確認が必要です');
 await validate(j,now);if(j.records.length>=MAX_RECORDS)fail('記録件数の上限に達しました');
 const addition=await confirmDraft(d,true,now,recordId),copy=clone(j);
 copy.records.push(addition.records[0]);await validate(copy,now);return copy;
}
async function appendResult(j,recordId,fields,confirmed,now=Date.now(),eventId=newId('ev')){
 if(confirmed!==true)fail('現在の本人確認が必要です');await validate(j,now);
 const copy=clone(j),r=copy.records.find(x=>x.recordId===recordId);if(!r||!id(eventId,'ev'))fail('対象記録を選択してください');
 const e={eventId,recordId,priorDigest:r.events.at(-1)?.eventDigest||r.basisDigest,recordedAt:iso(now),resultObservedAt:fields?.resultObservedAt,actualResult:fields?.actualResult,improvementProposal:fields?.improvementProposal,validationStatus:'synthetic-unverified',confirmationClaim:'prior-file-save-claim-not-current-approval',applied:false};
 if(!text(e.actualResult)||!text(e.improvementProposal)||!Number.isFinite(ms(e.resultObservedAt)))fail('合成結果と次の改善案を確認してください');e.eventDigest=await digest(e);r.events.push(e);await validate(copy,now);return copy;
}
async function serialize(j,now=Date.now()){await validate(j,now);const raw=JSON.stringify(j,null,2)+'\n';if(new TextEncoder().encode(raw).length>MAX_BYTES)fail('ファイルの容量上限を超えています');return raw;}
async function parse(raw,now=Date.now()){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_BYTES)fail('ファイル形式・容量が不正です');
 const normalized=raw.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();let data;try{data=JSON.parse(normalized);}catch{fail('JSON形式が不正です');}
 if(JSON.stringify(data,null,2)!==normalized)fail('振り返り記録の原文形式が不正・変更されています。元ファイルを保全してください');
 await validate(data,now);return {journal:data,currentApproval:false,applied:false,verification:'synthetic-structure-only-not-authenticity'};
}
return {makeDraft,confirmDraft,appendBasis,appendResult,serialize,parse,validate,MAX_BYTES};
});
