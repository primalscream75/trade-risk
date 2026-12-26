'use strict';
const StopHistory=(()=>{
 const L=typeof module!=='undefined'?require('./lot-core'):LotCore;
 const MAX=10000,VERSION=1;
 const id=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=120;
 const clean=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const integer=n=>Number.isSafeInteger(n)&&n>0;
 const price=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER;
 const iso=ms=>Number.isSafeInteger(ms)&&Math.abs(ms)<=8640000000000000?new Date(ms).toISOString():null;
 const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s?Date.parse(s):null;
 const stop=v=>v===null||v===undefined||v===0?{status:'unset',value:null}:price(v)?{status:'set',value:v}:{status:'invalid',value:null};
 const absent=()=>({status:'absent',value:null});
 const equivalent=(a,b)=>a.status===b.status&&a.value===b.value;
 const stopValid=s=>clean(s)&&['set','unset','invalid','absent'].includes(s.status)&&(s.status==='set'?price(s.value):s.value===null);
 const validIdentity=x=>clean(x)&&id(x.accountId)&&id(x.positionId)&&typeof x.security==='string'&&id(x.security)&&/^(code|name):.+$/.test(x.security)&&['cash','long','short'].includes(x.kind)&&typeof x.lotKey==='string'&&x.lotKey.length<=120;
 const normalize=x=>String(x||'').trim().normalize('NFKC');
 function identity(p){
  if(!clean(p)||!id(p.id)||!id(p.account)||!['cash','long','short'].includes(p.kind)||['code','name','lotKey'].some(k=>p[k]!==null&&p[k]!==undefined&&typeof p[k]!=='string'))return null;
  const code=normalize(L.code(p)).toUpperCase(),name=normalize(p.name);
  const r={accountId:p.account,positionId:p.id,security:code?'code:'+code:'name:'+name,kind:p.kind,lotKey:normalize(p.lotKey)};
  return (code||name)&&validIdentity(r)?r:null;
 }
 const sameIdentity=(a,b)=>['accountId','positionId','security','kind','lotKey'].every(k=>a[k]===b[k]);
 function classify(before,after,kind){
  if(equivalent(before,after))return null;
  if(after.status==='invalid')return 'invalidated';
  if(before.status==='invalid')return 'corrected-unverified';
  if(before.status==='unset'&&after.status==='set')return 'set';
  if(before.status==='set'&&after.status==='unset')return 'stop-removed';
  if(before.status==='set'&&after.status==='set')return (kind==='short'?after.value>before.value:after.value<before.value)?'loosened':'tightened';
  return null;
 }
 const attention=(kind,after)=>['loosened','stop-removed','invalidated'].includes(kind)||after?.status==='invalid';
 const cloneEvent=e=>({seq:e.seq,at:e.at,type:e.type,identity:{...e.identity},before:{...e.before},after:{...e.after},attention:e.attention});
 const empty=()=>({schemaVersion:VERSION,nextSeq:1,events:[]});
 const fail=reason=>({valid:false,reason});
 function validEvent(e){
  if(!clean(e)||!integer(e.seq)||stamp(e.at)===null||!validIdentity(e.identity)||!stopValid(e.before)||!stopValid(e.after)||typeof e.attention!=='boolean'||e.attention!==attention(e.type,e.after))return false;
  if(['registered','identity-started'].includes(e.type))return e.before.status==='absent'&&e.after.status!=='absent';
  if(['record-removed','identity-ended'].includes(e.type))return e.after.status==='absent'&&e.before.status!=='absent';
  if(e.before.status==='absent'||e.after.status==='absent')return false;
  return classify(e.before,e.after,e.identity.kind)===e.type&&e.type!==null;
 }
 function validate(h){
  if(!clean(h)||h.schemaVersion!==VERSION||!integer(h.nextSeq)||!Array.isArray(h.events)||h.events.length>MAX)return false;
  let previousSeq=0,previousTime=-Infinity;
  for(const ev of h.events){if(!validEvent(ev)||ev.seq<=previousSeq||stamp(ev.at)<previousTime)return false;previousSeq=ev.seq;previousTime=stamp(ev.at);}
  return h.nextSeq>previousSeq;
 }
 function viewState(state){
  if(!clean(state)||!Array.isArray(state.accounts)||!Array.isArray(state.positions)||state.accounts.length>100||state.positions.length>10000)return null;
  const accounts=new Set();
  for(const a of state.accounts){if(!clean(a)||!id(a.id)||accounts.has(a.id))return null;accounts.add(a.id);}
  const positions=new Map();
  for(const p of state.positions){const i=identity(p);if(!i||!accounts.has(i.accountId)||positions.has(i.positionId))return null;positions.set(i.positionId,{identity:i,stop:stop(p.stop)});}
  return {accounts,positions};
 }
 function plan(input){
  if(!clean(input))return fail('変更前後の登録データを確認');
  const before=viewState(input.previous),after=viewState(input.next),at=iso(input.now),history=input.history===undefined?empty():input.history;
  if(!before||!after||!at)return fail('口座・登録明細ID・変更時刻の不正または重複');
  if(!validate(history))return fail('既存撤退履歴の形式不正。履歴を保全してください');
  if(history.events.some(e=>!before.accounts.has(e.identity.accountId)))return fail('履歴と口座の対応を確認');
  const last=history.events.at(-1);if(last&&stamp(last.at)>input.now)return fail('前回より古い記録時刻。端末時計を確認してください');
  const purgedAccountIds=[...before.accounts].filter(x=>!after.accounts.has(x));
  const purged=new Set(purgedAccountIds);
  const events=history.events.filter(e=>!purged.has(e.identity.accountId)).map(cloneEvent),added=[];
  let seq=history.nextSeq;
  function add(type,i,b,a){
   added.push({seq:seq++,at,type,identity:{...i},before:{...b},after:{...a},attention:attention(type,a)});
  }
  for(const [pid,old] of before.positions){
   const next=after.positions.get(pid);
   if(!next){if(!purged.has(old.identity.accountId)&&old.stop.status!=='unset')add('record-removed',old.identity,old.stop,absent());continue;}
   if(!sameIdentity(old.identity,next.identity)){
    if(!purged.has(old.identity.accountId)&&old.stop.status!=='unset')add('identity-ended',old.identity,old.stop,absent());
    if(next.stop.status!=='unset')add('identity-started',next.identity,absent(),next.stop);
    continue;
   }
   const type=classify(old.stop,next.stop,next.identity.kind);
   if(type)add(type,next.identity,old.stop,next.stop);
  }
  for(const [pid,next] of after.positions)if(!before.positions.has(pid)&&next.stop.status!=='unset')add('registered',next.identity,absent(),next.stop);
  if(events.length+added.length>MAX||!integer(seq))return fail('撤退履歴の上限です。履歴保全後に操作してください');
  const state={schemaVersion:VERSION,nextSeq:seq,events:[...events,...added]};
  if(!validate(state))return fail('撤退履歴を確定できません。元データを保全してください');
  return {valid:true,state,added:added.map(cloneEvent),purgedAccountIds,notice:'アプリ登録上の変更履歴です。証券会社の逆指値・発注・決済を確認するものではありません。'};
 }
 function list(history,accounts,accountId){
  if(!validate(history)||!Array.isArray(accounts)||accounts.some(a=>!clean(a)||!id(a.id))||new Set(accounts.map(a=>a.id)).size!==accounts.length||!accounts.some(a=>a.id===accountId)||history.events.some(e=>!accounts.some(a=>a.id===e.identity.accountId)))return fail('履歴・選択口座未確認');
  const events=history.events.filter(e=>e.identity.accountId===accountId).map(cloneEvent);
  return {valid:true,accountId,events,notice:'アプリで記録した範囲に限ります。以前の履歴が存在しないことを保証しません。'};
 }
 return {empty,validate,plan,list};
})();if(typeof module!=='undefined')module.exports=StopHistory;
