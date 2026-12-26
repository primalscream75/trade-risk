'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),B=require('./backup-core');
const p='trade-risk-portfolio-v1',s='trade-risk-v01';
const fixture={accounts:[{id:'a',name:'合成A',equity:123456}],positions:[]};
async function scenario({locks,available}){
 const map=new Map([[p,JSON.stringify(fixture)],[s,JSON.stringify({assets:'999'})],['trade-risk-revision:'+p,'fence-v1:synthetic'],['trade-risk-revision:'+s,'fence-v1:synthetic2']]);
 const raw=JSON.stringify([...map]);
 const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,{hidden:false,disabled:false,inert:false,textContent:'',addEventListener(){},files:[]});return elements.get(id);};
 const nav=['pretrade','portfolio','import','home','dashboard','stress','position','add','gap','settings'].map(tab=>({...el(tab),dataset:{tab}}));
 let downloads=0,generated=null;
 const document={getElementById:el,querySelector:()=>el('main'),querySelectorAll:()=>nav,body:{append(){}},createElement:()=>({click(){downloads++},remove(){}})};
 const context=vm.createContext({navigator:{locks},StorageFence:{available:()=>available},localStorage:{getItem:k=>map.get(k)??null},document,window:{addEventListener(){}},location:{reload(){}},confirm:()=>true,Blob:class{constructor(parts){generated=JSON.parse(parts.join(''));}},URL:{createObjectURL:()=>'',revokeObjectURL(){}},setTimeout:()=>{},console});
 vm.runInContext(fs.readFileSync('storage-guard-core.js','utf8'),context);vm.runInContext(fs.readFileSync('guarded-storage.js','utf8'),context);vm.runInContext(fs.readFileSync('backup.js','utf8'),context);
 A.equal(vm.runInContext('GuardedStorage.accountDataAllowed()',context),false);
 A.equal(vm.runInContext('GuardedStorage.read(GuardedStorage.P)',context),null,'unchecked fenced holdings never hydrate account UI');
 A.equal(vm.runInContext('GuardedStorage.read(GuardedStorage.S)',context),null);
 A.equal(el('main').hidden,false,'standalone remains usable');
 A.match(el('storageConflictText').textContent,/口座・建玉・期間.*停止/);
 for(const n of nav)if(['portfolio','import','home','dashboard','stress'].includes(n.dataset.tab)){A.equal(n.hidden,true);A.equal(n.disabled,true);}else A.equal(n.hidden,false);
 A.equal((await vm.runInContext('GuardedStorage.write({[GuardedStorage.P]:"bad"})',context)).valid,false);
 const result=await vm.runInContext('GuardedStorage.readConsistent()',context);A.equal(result.coherent,false);
 await el('backupExport').onclick();A.equal(downloads,0,'normal backup rejects unchecked data');A.match(el('backupStatus').textContent,/通常バックアップ/);
 el('storageRecoveryExport').onclick();A.equal(downloads,1);A.equal(generated.format,'trade-risk-unverified-recovery');A.equal(generated.coherent,false);A.throws(()=>B.check(generated));
 A.equal(generated.entries.find(x=>x.key===p).raw,JSON.stringify(fixture));A.equal(JSON.stringify([...map]),raw,'raw recovery read-only');
}
async function initializationScenario(success){
 const map=new Map([[p,JSON.stringify(fixture)],[s,JSON.stringify({assets:'999'})],['trade-risk-revision:'+p,'fence-v1:synthetic']]);
 const els=new Map(),el=id=>{if(!els.has(id))els.set(id,{hidden:false,inert:false,disabled:false,textContent:'',addEventListener(){}});return els.get(id);};
 let release,refresh=0;const pending=new Promise((resolve,reject)=>{release=success?()=>resolve({[p]:{raw:map.get(p),revision:map.get('trade-risk-revision:'+p)},[s]:{raw:map.get(s),revision:null}}):()=>reject(Error('synthetic mismatch'));});
 const document={getElementById:el,querySelector:()=>el('main'),querySelectorAll:()=>[],dispatchEvent:e=>{if(e.type==='trade-risk-portfolio-change')refresh++;}};
 const context=vm.createContext({navigator:{locks:{request:(name,opts,fn)=>fn()}},StorageFence:{available:()=>true,coherent:()=>pending},localStorage:{getItem:k=>map.get(k)??null},document,window:{addEventListener(){}},location:{reload(){}},Event:class{constructor(type){this.type=type;}},console});
 vm.runInContext(fs.readFileSync('storage-guard-core.js','utf8'),context);vm.runInContext(fs.readFileSync('guarded-storage.js','utf8'),context);
 A.equal(el('main').hidden,true,'no initial unverified paint');A.equal(el('main').inert,true);
 A.equal(el('storageConflict').hidden,false);A.match(el('storageConflictText').textContent,/照合しています/);
 A.equal(el('storageRecoveryExport').hidden,true);A.equal(vm.runInContext('GuardedStorage.accountDataAllowed()',context),false);
 A.equal(vm.runInContext('GuardedStorage.read(GuardedStorage.P)',context),map.get(p),'internal hydration preserves captured raw while main hidden');
 release();await new Promise(r=>setImmediate(r));
 A.equal(el('main').hidden,!success);A.equal(vm.runInContext('GuardedStorage.accountDataAllowed()',context),success);A.equal(refresh,success?1:0,'refresh hydrated views only after verification');
 A.equal(el('storageConflict').hidden,success);A.equal(el('storageRecoveryExport').hidden,success);
 if(!success)A.match(el('storageConflictText').textContent,/判定を停止/);
 A.equal(map.get(p),JSON.stringify(fixture),'no raw mutation');
}
(async()=>{A.match(fs.readFileSync('index.html','utf8'),/<main hidden>/,'main hidden in initial markup before scripts');await initializationScenario(true);await initializationScenario(false);await scenario({locks:undefined,available:true});await scenario({locks:{request(){throw Error('must not acquire without IDB');}},available:false});console.log('PASS fenced data isolation, unsupported lock/IDB, standalone availability, normal-backup rejection, unverified raw rescue')})().catch(e=>{console.error(e);process.exitCode=1;});

// Test the real GuardedStorage/backup.js coordination with two isolated
// JS contexts sharing an actual StorageGuard core and a FIFO origin lock.
// The fake fence and lock are intentionally lightweight: browser/fence
// implementation regressions remain covered by test-two-tab-storage.cjs.
async function preparedRestoreScenario(){
 const G=require('./storage-guard-core');
 const mk=(equity)=>({accounts:[{id:'a',name:'合成A',equity}],positions:[{id:'x',account:'a',kind:'cash',entry:1000,current:1100,qty:100,stop:950}]});
 const create=async(initial=mk(1000000))=>{
  const map=new Map([[p,JSON.stringify(initial)],[s,JSON.stringify({assets:'old'})],['trade-risk-revision:'+p,'fence-v1:beforeA'],['trade-risk-revision:'+s,'fence-v1:beforeB']]);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
  let chain=Promise.resolve(),requests=0,sequence=0,abortAdvance=false,abortRead=false;
  const locks={request(_name,_options,fn){requests++;const next=chain.then(fn);chain=next.catch(()=>{});return next;}};
  const fence={available:()=>true,coherent:async()=>{if(abortRead)throw Error('synthetic malformed fence');return G.capture(storage,[p,s]);},advance:async()=>{if(abortAdvance)throw Error('synthetic digest failure');}};
  async function context(){
   const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,{hidden:false,disabled:false,inert:false,textContent:'',addEventListener(){},files:[]});return elements.get(id);};
   let downloaded,downloads=0,reloads=0,confirmed=true;
   const doc={getElementById:el,querySelector:()=>el('main'),querySelectorAll:()=>[],dispatchEvent(){},body:{append(){}},createElement:()=>({click(){downloads++;},remove(){}})};
   const ctx=vm.createContext({navigator:{locks},StorageFence:fence,localStorage:storage,document:doc,window:{addEventListener(){}},location:{reload(){reloads++;}},confirm:()=>confirmed,Blob:class{constructor(parts){downloaded=JSON.parse(parts.join(''));}},URL:{createObjectURL:()=>'',revokeObjectURL(){}},Event:class{},setTimeout:()=>{},crypto:{randomUUID:()=>String(++sequence)},BackupCore:B,console});
   vm.runInContext(fs.readFileSync('storage-guard-core.js','utf8'),ctx);vm.runInContext(fs.readFileSync('guarded-storage.js','utf8'),ctx);vm.runInContext(fs.readFileSync('backup.js','utf8'),ctx);
   await chain;await new Promise(r=>setImmediate(r));
   A.equal(vm.runInContext('GuardedStorage.accountDataAllowed()',ctx),true);
   return {ctx,el,restore:doc=>{el('backupFile').files=[{size:100,text:async()=>JSON.stringify(doc)}];return el('backupImport').onclick();},export:()=>el('backupExport').onclick(),download:()=>downloaded,downloads:()=>downloads,reloads:()=>reloads,cancel:()=>{confirmed=false;}};
  }
  const waitRequests=async expected=>{for(let i=0;i<100;i++){if(requests>=expected)return;await new Promise(r=>setImmediate(r));}throw Error('expected queued lock request did not arrive');};
  const hold=async()=>{ let release;let entered;const ready=new Promise(r=>entered=r);locks.request('',{},()=>new Promise(r=>{release=r;entered();}));await ready;return release;};
  return {context,storage,exact:()=>JSON.stringify(G.capture(storage,[p,s])),requests:()=>requests,waitRequests,hold,abortAdvance:()=>{abortAdvance=true;},abortRead:()=>{abortRead=true;}};
 };
 const incoming=B.make(mk(2000000),{assets:'new'});
 for(const restoreFirst of [true,false]){
  const box=await create(),reader=await box.context(),writer=await box.context(),release=await box.hold(),base=box.requests();
  const first=restoreFirst?writer.restore(incoming):reader.export();await box.waitRequests(base+1);
  const second=restoreFirst?reader.export():writer.restore(incoming);await box.waitRequests(base+2);
  release();await Promise.all([first,second]);
  A.equal(writer.reloads(),1);A.equal(reader.downloads(),1);
  A.equal(reader.download().portfolio.accounts[0].equity,restoreFirst?2000000:1000000);
  A.equal(reader.download().settings.assets,restoreFirst?'new':'old');
  A.equal(box.requests(),base+2,'one lock per restore/export, no split read');
 }
 // Actual same-ID older-file restore carries only current uncertainty and
 // invalidates quote time; it cannot reclassify an old marker as safe.
 const initial=mk(1000000);initial.accounts[0].creditHistoryRequired=true;
 const box=await create(initial),writer=await box.context();
 await writer.restore(incoming);A.equal(writer.reloads(),1);
 const restored=JSON.parse(box.storage.getItem(p));A.equal(restored.accounts[0].creditHistoryRequired,true);A.equal(restored.accounts[0].equity,2000000);
 A.equal(restored.positions[0].quoteObservedAt,null);
 // Failed builder/unknown keys, malformed current raw, fence failure, stale
 // expected revision, cancellation, and explicit delete all preserve safety.
 let check=await create(),w=await check.context(),before=check.exact();
 const bad=await vm.runInContext('GuardedStorage.writePrepared([GuardedStorage.P],()=>({[GuardedStorage.S]:"unsafe"}))',w.ctx);
 A.equal(bad.valid,false);A.equal(check.exact(),before);
 const rejected=await vm.runInContext('GuardedStorage.writePrepared([GuardedStorage.P],()=>{throw Error("synthetic prepare rejection")})',w.ctx);
 A.match(rejected.reason,/synthetic prepare rejection/);A.equal(check.exact(),before);
 w.cancel();await w.restore(incoming);A.equal(check.exact(),before);A.equal(w.reloads(),0);
 check=await create();w=await check.context();before=check.exact();check.abortAdvance();await w.restore(incoming);
 A.equal(check.exact(),before);A.equal(w.reloads(),0);A.match(w.el('backupStatus').textContent,/復元できません/);
 check=await create();w=await check.context();before=check.exact();check.abortRead();await w.restore(incoming);
 A.equal(check.exact(),before);A.equal(w.reloads(),0);
 check=await create({accounts:null,positions:[]});w=await check.context();before=check.exact();await w.restore(incoming);
 A.equal(check.exact(),before);A.equal(w.reloads(),0);A.match(w.el('backupStatus').textContent,/現行口座データ/);
 check=await create();w=await check.context();const other=await check.context();
 A.equal((await vm.runInContext('GuardedStorage.write({[GuardedStorage.S]:"{\\"assets\\":\\"changed\\"}"})',other.ctx)).valid,true);
 before=check.exact();await w.restore(incoming);A.equal(check.exact(),before);A.equal(w.reloads(),0);A.match(w.el('backupStatus').textContent,/復元できません/);
 check=await create(initial);w=await check.context();await w.el('backupDeleteAll').onclick();
 A.equal(w.reloads(),1);A.equal(JSON.parse(check.storage.getItem(p)).accounts.length,0);
 console.log('PASS actual prepared restore single-lock FIFO ahead/behind export, historical marker, rejection, cancellation, conflict, rollback and delete');
}
preparedRestoreScenario().catch(e=>{console.error(e);process.exitCode=1;});
