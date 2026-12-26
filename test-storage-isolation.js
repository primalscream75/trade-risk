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
(async()=>{await scenario({locks:undefined,available:true});await scenario({locks:{request(){throw Error('must not acquire without IDB');}},available:false});console.log('PASS fenced data isolation, unsupported lock/IDB, standalone availability, normal-backup rejection, unverified raw rescue')})().catch(e=>{console.error(e);process.exitCode=1;});
