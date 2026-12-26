'use strict';
// Browser coordinator for a unified exclusive lock and optimistic per-key snapshot.
const GuardedStorage=(()=>{
 const P='trade-risk-portfolio-v1',S='trade-risk-v01',keys=[P,S],blocked=new Set();
 let expected={},pending=Promise.resolve(),busy=false,critical=false,initializing=Boolean(navigator.locks?.request);
 try{expected=StorageGuard.capture(localStorage,keys);}catch{for(const k of keys)blocked.add(k);}
 const el=id=>document.getElementById(id);
 function show(){
  const banner=el('storageConflict'),msg=el('storageConflictText'),reload=el('storageConflictReload'),main=document.querySelector('main');
  if(main){main.inert=initializing||busy||blocked.has(P)||critical;main.hidden=blocked.has(P)||critical;}
  if(!banner||!msg)return;
  const problem=critical||blocked.size||!navigator.locks?.request;
  banner.hidden=!problem;
  msg.textContent=critical?'保存と復旧に失敗。再読み込みせずデータを保全してください':blocked.has(P)?'別タブの更新を検出しました。保存と建玉の判定を停止しました。保存済みデータを守るため再読み込みしてください。':blocked.has(S)?'別タブで基本設定が変更されました。設定保存は停止しています。再読み込みしてください。':!navigator.locks?.request?'このブラウザでは排他ロックを確認できません。保存はできません。単体の参考計算は利用できます。':'';
  reload.hidden=critical||!blocked.size;
 }
 el('storageConflictReload')?.addEventListener('click',()=>location.reload());
 function mark(key){blocked.add(key);show();}
 window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage)return;
  for(const k of keys)if(e.key===null||e.key===k||e.key===StorageGuard.revisionKey(k))mark(k);
 });
 function read(k){return expected[k]?.raw??null;}
 function isBlocked(k){return critical||blocked.has(k);}
 function write(updates){
  const run=async()=>{
   const target=Object.keys(updates);
   if(target.some(isBlocked))return {valid:false,conflict:true,reason:'別タブの変更または保存不整合のため未保存。再読み込みしてください'};
   let result;
   try{result=await StorageGuard.commit(localStorage,navigator.locks,expected,updates,()=>crypto.randomUUID());}
   catch{return {valid:false,reason:'保存できませんでした。端末の保存機能を確認してください。'};}
   if(result.valid)Object.assign(expected,result.snapshot);
   else if(result.conflict){for(const k of target)mark(k);}
   else if(result.critical){critical=true;show();}
   return result;
  };
  const result=pending.then(run,run);pending=result.catch(()=>{});return result;
 }
 async function readConsistent(){
  const run=async()=>{
   try{
    if(navigator.locks?.request){
     const snapshot=await navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>StorageGuard.capture(localStorage,keys));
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
 if(initializing){pending=navigator.locks.request(StorageGuard.lockName,{mode:'exclusive'},()=>{const now=StorageGuard.capture(localStorage,keys);for(const k of keys)if(now[k].raw!==expected[k]?.raw||now[k].revision!==expected[k]?.revision)mark(k);}).catch(()=>{for(const k of keys)mark(k);}).finally(()=>{initializing=false;show();});}
 show();
 return {P,S,read,readConsistent,write,isBlocked,setBusy,isBusy:()=>busy||initializing};
})();
