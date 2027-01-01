'use strict';
// Browser coordinator for a unified exclusive lock and optimistic per-key snapshot.
const GuardedStorage=(()=>{
 const P='trade-risk-portfolio-v1',S='trade-risk-v01',keys=[P,S],blocked=new Set();
 const canWrite=()=>!!navigator.locks?.request&&StorageFence.available();
 let expected={},pending=Promise.resolve(),busy=false,critical=false,initializing=canWrite(),portfolioInvalidReason='';
 try{expected=StorageGuard.capture(localStorage,keys);}catch{for(const k of keys)blocked.add(k);}
 const el=id=>document.getElementById(id);
 function accountDataAllowed(){return canWrite()&&!initializing&&!blocked.has(P)&&!critical;}
 function show(){
  const banner=el('storageConflict'),msg=el('storageConflictText'),reload=el('storageConflictReload'),main=document.querySelector('main');
  if(main){main.inert=initializing||busy||blocked.has(P)||critical;main.hidden=initializing||blocked.has(P)||critical;}
  for(const b of document.querySelectorAll('[data-tab]'))if(['portfolio','import','home','dashboard','stress'].includes(b.dataset.tab)){b.hidden=!canWrite();b.disabled=!canWrite();}
  // Today needs a verified account view; when this browser cannot guard
  // storage, retain the previous standalone order reference instead.
  const active=document.querySelector('[data-tab].active');
  if(active?.disabled){
   const fallback=document.querySelector('[data-tab="pretrade"]');
   if(fallback?.onclick)fallback.click();
   else if(fallback){
    document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b===fallback);if(b===fallback)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    document.querySelectorAll('section').forEach(s=>s.hidden=s.id!=='pretrade');
   }
  }
  if(!banner||!msg)return;
  const problem=initializing||critical||blocked.size||!canWrite();
  banner.hidden=!problem;
  msg.textContent=initializing?'保存データを照合しています。完了までお待ちください。':critical?'保存と復旧に失敗。再読み込みせずデータを保全してください':blocked.has(P)?(portfolioInvalidReason||'別タブの更新を検出しました。保存と建玉の判定を停止しました。保存済みデータを守るため再読み込みしてください。'):blocked.has(S)?'別タブで基本設定が変更されました。設定保存は停止しています。再読み込みしてください。':!canWrite()?'このブラウザでは排他ロックと保存整合性を確認できません。口座・建玉・期間の判定と保存は停止しました。単体の参考計算だけ利用できます。':'';
  reload.hidden=initializing||critical||!blocked.size;
  const recovery=el('storageRecoveryExport');if(recovery)recovery.hidden=initializing||!problem;
 }
 el('storageConflictReload')?.addEventListener('click',()=>location.reload());
 function mark(key){blocked.add(key);show();}
 function blockPortfolio(reason){portfolioInvalidReason=String(reason||'登録データの整合性を確認できません。元データを保全してください。');mark(P);}
 window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage)return;
  for(const k of keys)if(e.key===null||e.key===k||e.key===StorageGuard.revisionKey(k))mark(k);
 });
 // Do not initialize account or settings UI from unchecked raw values.
 function read(k){return canWrite()?expected[k]?.raw??null:null;}
 function recoveryRaw(){
  const entries=[];for(const k of keys.flatMap(k=>[k,StorageGuard.revisionKey(k)])){try{entries.push({key:k,raw:localStorage.getItem(k),readAt:new Date().toISOString()});}catch{entries.push({key:k,error:'読み取り失敗',readAt:new Date().toISOString()});}}
  return {format:'trade-risk-unverified-recovery',version:1,coherent:false,notice:'未照合の個別raw。別時点が混在する可能性があり、通常バックアップとして復元不可。',entries};
 }
 function isBlocked(k){return critical||blocked.has(k);}
 function writeOperation(target,prepare){
  const run=async()=>{
   if(target.some(isBlocked))return {valid:false,conflict:true,reason:'別タブの変更または保存不整合のため未保存。再読み込みしてください'};
   if(!canWrite())return {valid:false,reason:'排他ロック・保存整合性確認が利用できません'};
   let result;
   try{result=await navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},async()=>{
    let before;
    try{before=await StorageFence.coherent(localStorage,keys);}catch(e){return {valid:false,conflict:true,allConflict:true,reason:e.message};}
    if(target.some(k=>!expected[k]||before[k].raw!==expected[k].raw||before[k].revision!==expected[k].revision))return {valid:false,conflict:true,reason:'別タブの更新を検出しました。保存せず再読み込みしてください'};
    // Build restore changes from the exact coherent state while retaining
    // the same lock and expected-revision lease through commit/fence advance.
    // The builder is synchronous and receives a detached read-only value copy.
    let updates;
    try{
     const snapshot=Object.freeze(Object.fromEntries(keys.map(k=>[k,Object.freeze({...before[k]})])));
     updates=prepare(snapshot);
     if(!updates||typeof updates!=='object'||Array.isArray(updates)||Object.keys(updates).length!==target.length||target.some(k=>!Object.prototype.hasOwnProperty.call(updates,k)||(updates[k]!==null&&typeof updates[k]!=='string')))throw Error('保存予定データの形式が不正です');
    }catch(e){return {valid:false,reason:String(e?.message||'復元データの準備に失敗しました')};}
    const written=StorageGuard.commitLocked(localStorage,expected,updates,()=> 'fence-v1:'+crypto.randomUUID());
    if(!written.valid)return written;
    const after={...before,...written.snapshot};
    try{await StorageFence.advance(after,keys);return written;}
    catch(e){
     if(!StorageGuard.restoreExact(localStorage,before,keys))return {valid:false,critical:true,reason:'保存整合性の記録と復旧に失敗。データを保全してください'};
     return {valid:false,reason:'保存整合性の記録に失敗したため元データに戻しました'};
    }
   });}catch{return {valid:false,reason:'保存できませんでした。端末の保存機能を確認してください。'};}
   if(result.valid)Object.assign(expected,result.snapshot);
   else if(result.conflict){for(const k of (result.allConflict?keys:target))mark(k);}
   else if(result.critical){critical=true;show();}
   return result;
  };
  const result=pending.then(run,run);pending=result.catch(()=>{});return result;
 }
 function write(updates){return writeOperation(Object.keys(updates),()=>updates);}
 function writePrepared(target,prepare){
  if(!Array.isArray(target)||!target.length||target.some(k=>!keys.includes(k))||new Set(target).size!==target.length||typeof prepare!=='function')return Promise.resolve({valid:false,reason:'保存対象または準備処理が不正です'});
  return writeOperation([...target],prepare);
 }
 async function readConsistent(){
  const run=async()=>{
   try{
    if(canWrite()){
     const snapshot=await navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>StorageFence.coherent(localStorage,keys));
     return {valid:true,coherent:true,snapshot};
    }
    // Read-only recovery is possible even without a lock, but never assert
    // cross-key atomicity. Abort if even this immediate consistency check fails.
    const before=StorageGuard.capture(localStorage,keys),after=StorageGuard.capture(localStorage,keys);
    if(keys.some(k=>before[k].raw!==after[k].raw||before[k].revision!==after[k].revision))return {valid:false,reason:'保存中の別タブがあるためバックアップを保留しました'};
    return {valid:true,coherent:false,snapshot:after};
   }catch{return {valid:false,reason:'保存データの読み取りに失敗しました'};}
  };
  const result=pending.then(run,run);pending=result.catch(()=>{});return result;
 }
 function setBusy(v){busy=Boolean(v);show();}
 if(initializing){pending=navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},async()=>{const now=await StorageFence.coherent(localStorage,keys,{initialize:true});for(const k of keys)if(now[k].raw!==expected[k]?.raw||now[k].revision!==expected[k]?.revision)mark(k);}).catch(()=>{for(const k of keys)mark(k);}).finally(()=>{initializing=false;
  // Refresh dependent views only when the original hydrated raw was matched.
  // If verification fails the main UI remains hidden.
  if(accountDataAllowed())document.dispatchEvent(new Event('trade-risk-portfolio-change'));
  show();
 });}
 show();
 return {P,S,read,readConsistent,recoveryRaw,accountDataAllowed,blockPortfolio,write,writePrepared,isBlocked,setBusy,isBusy:()=>busy||initializing};
})();

