'use strict';
// Guarded storage transaction core. Runtime integration remains a release candidate.
const StorageGuard=(()=>{
 const lockName='trade-risk-storage-v1', revisionKey=k=>'trade-risk-revision:'+k;
 function capture(storage,keys){return Object.fromEntries(keys.map(k=>[k,{raw:storage.getItem(k),revision:storage.getItem(revisionKey(k))}]));}
 function equal(a,b){return a.raw===b.raw&&a.revision===b.revision;}
 function write(storage,k,v){if(v===null)storage.removeItem(k);else storage.setItem(k,v);}
 async function commit(storage,locks,expected,updates,newRevision){
  if(!locks||typeof locks.request!=='function')return {valid:false,reason:'書き込み安全性未確認：排他ロックを使えません'};
  const keys=Object.keys(updates);
  return locks.request(lockName,{mode:'exclusive'},()=>{
   const before=capture(storage,keys),revisions={};
   if(keys.some(k=>!expected[k]||!equal(before[k],expected[k])))return {valid:false,conflict:true,reason:'別タブの更新を検出しました。保存せず再読み込みしてください'};
   try{
    for(const k of keys){const rev=newRevision();if(!rev||rev===before[k].revision)throw Error('revision generation failed');revisions[k]=rev;write(storage,k,updates[k]);write(storage,revisionKey(k),rev);}
    const after=capture(storage,keys);
    if(keys.some(k=>after[k].raw!==updates[k]||after[k].revision!==revisions[k]))throw Error('readback mismatch');
    return {valid:true,snapshot:after};
   }catch(error){
    try{for(const k of keys){write(storage,k,before[k].raw);write(storage,revisionKey(k),before[k].revision);}
     const restored=capture(storage,keys);if(keys.some(k=>!equal(restored[k],before[k])))throw Error('rollback mismatch');
    }catch{return {valid:false,critical:true,reason:'保存と復旧に失敗。再読み込みせずデータを保全してください'};}
    return {valid:false,reason:'保存できませんでした。元データは保全されています'};
   }
  });
 }
 return {capture,commit,revisionKey,lockName};
})();if(typeof module!=='undefined')module.exports=StorageGuard;
