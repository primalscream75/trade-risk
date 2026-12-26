'use strict';
const A=require('node:assert/strict'),G=require('./storage-guard-core');
const data=new Map([['p','original'],['s','settings']]);const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
let q=Promise.resolve();const locks={request(n,o,fn){const result=q.then(fn);q=result.catch(()=>{});return result;}};
let n=0;const rev=()=>String(++n);
(async()=>{
 const a=G.capture(storage,['p','s']),b=G.capture(storage,['p','s']);
 const results=await Promise.all([G.commit(storage,locks,a,{p:'A-added'},rev),G.commit(storage,locks,b,{p:'B-stale'},rev)]);
 A.equal(results.filter(x=>x.valid).length,1);A.equal(results[1].conflict,true);A.equal(storage.getItem('p'),'A-added');
 const old=G.capture(storage,['p','s']);A.equal((await G.commit(storage,locks,old,{p:null,s:null},rev)).valid,true);
 const cleared=G.capture(storage,['p','s']);A.equal((await G.commit(storage,locks,cleared,{p:'A-added',s:'settings'},rev)).valid,true);
 A.equal((await G.commit(storage,locks,old,{p:'stale resurrection'},rev)).conflict,true,'ABA blocked by revision');
 A.equal(storage.getItem('p'),'A-added');
 A.equal((await G.commit(storage,null,G.capture(storage,['p']),{p:'unsafe'},rev)).valid,false);
 const before=G.capture(storage,['p','s']);let fail=true;const failing={...storage,setItem(k,v){if(k==='s'&&fail){fail=false;throw Error('quota');}return storage.setItem(k,v);}};
 const r=await G.commit(failing,locks,before,{p:'changed',s:'fail'},rev);A.equal(r.valid,false);A.deepEqual(G.capture(storage,['p','s']),before);
 console.log('PASS prototype serialized conflict, stale tab, ABA, no lock, two-key rollback');
})().catch(e=>{console.error(e);process.exitCode=1;});
