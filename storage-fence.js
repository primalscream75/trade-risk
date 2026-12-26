'use strict';
// A Web Lock serializes writers, but localStorage can be propagated to other
// renderer processes at different times per key. An IndexedDB committed digest
// of the entire raw/revision pair is the cross-renderer visibility fence.
// No portfolio, prices, or raw settings are duplicated into IndexedDB.
const StorageFence=(()=>{
 const DB='trade-risk-storage-fence-v1',STORE='commit',ID='pair';
 function available(){try{return !!globalThis.indexedDB&&!!globalThis.crypto?.subtle?.digest;}catch{return false;}}
 let opened=null;
 function open(){
  if(!available())return Promise.reject(Error('保存整合性確認に必要なブラウザ機能を利用できません'));
  if(!opened)opened=new Promise((resolve,reject)=>{
   const req=indexedDB.open(DB,1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opened=null;};resolve(db);};
   req.onerror=()=>{opened=null;reject(req.error||Error('保存整合性記録を開けません'));};
   req.onblocked=()=>{opened=null;reject(Error('保存整合性記録の更新がブロックされました'));};
  });
  return opened;
 }
 async function transaction(mode,run){
  const db=await open();
  return new Promise((resolve,reject)=>{
   let req;
   try{const tx=db.transaction(STORE,mode);req=run(tx.objectStore(STORE));
    tx.oncomplete=()=>resolve(req.result);
    tx.onerror=()=>{}; // Abort is final; do not release lock before IDB rollback completes.
    tx.onabort=()=>reject(tx.error||Error('保存整合性記録が中断されました'));
   }catch(e){reject(e);}
  });
 }
 const read=()=>transaction('readonly',s=>s.get(ID));
 const write=fence=>transaction('readwrite',s=>s.put(fence,ID));
 async function digest(snapshot,keys){
  const payload=JSON.stringify(keys.map(k=>[k,snapshot[k]?.raw??null,snapshot[k]?.revision??null]));
  const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
  return [...new Uint8Array(result)].map(n=>n.toString(16).padStart(2,'0')).join('');
 }
 const valid=value=>value&&value.version===1&&typeof value.digest==='string'&&/^[0-9a-f]{64}$/.test(value.digest);
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function coherent(storage,keys,{initialize=false,attempts=40}={}){
  const fence=await read();
  if(fence===undefined){
   if(!initialize)throw Error('保存整合性記録がありません。再読み込みしてください。');
   const snapshot=StorageGuard.capture(storage,keys);
   if(keys.some(k=>String(snapshot[k].revision||'').startsWith('fence-v1:')))throw Error('保存整合性記録が失われています。データを保全してください。');
   const token={version:1,digest:await digest(snapshot,keys)};
   await write(token);return snapshot;
  }
  if(!valid(fence))throw Error('保存整合性記録が不正です。データを保全してください。');
  for(let i=0;i<attempts;i++){
   const snapshot=StorageGuard.capture(storage,keys);
   if(await digest(snapshot,keys)===fence.digest)return snapshot;
   if(i+1<attempts)await sleep(25);
  }
  throw Error('保存データの同期を確認できません。別タブを閉じ、再読み込みしてください。');
 }
 async function advance(snapshot,keys){await write({version:1,digest:await digest(snapshot,keys)});}
 return {available,coherent,advance};
})();
