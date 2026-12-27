'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),B=require('./backup-core');
async function runRestoreCandidateTests(source,B,A,expectBug=false){
 const P=B.PORTFOLIO_KEY,S=B.SETTINGS_KEY,RP='trade-risk-revision:'+P,RS='trade-risk-revision:'+S;
 const account={id:'a',name:'合成',equity:1000000};
 const portfolio=qty=>({accounts:[account],positions:[{id:'p',account:'a',kind:'cash',entry:2000,current:2000,qty,stop:1800}]});
 const oldDoc=B.make(portfolio(100),{assets:'1000000'}),newDoc=B.make(portfolio(300),{assets:'3000000'});
 const original=[JSON.stringify(portfolio(200)),JSON.stringify({assets:'2000000'}),'r1','r2'];
 const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};
 function harness({approval=true,hold=null,fail=false}={}){
  const els=new Map(),get=id=>{if(!els.has(id)){const handlers={};els.set(id,{files:[],textContent:'',addEventListener:(type,cb)=>(handlers[type]??=[]).push(cb),emit:type=>(handlers[type]??[]).forEach(cb=>cb())});}return els.get(id);};
  let raw=original.slice(),busy=false,commits=0,calls=0,reloads=0;const prompts=[];
  const guard={
   isBusy:()=>busy,setBusy:v=>{busy=v;},
   writePrepared:async(keys,fn)=>{calls++;if(hold)await hold.promise;A.deepEqual(keys,[P,S]);try{
    const result=fn({[P]:{raw:raw[0]},[S]:{raw:raw[1]}});
    if(fail)return {valid:false,reason:'合成rollback'};raw=[result[P],result[S],'new1','new2'];commits++;return {valid:true};
   }catch(e){return {valid:false,reason:e.message};}}
  };
  const confirm=msg=>{prompts.push(msg);return typeof approval==='function'?approval():approval;};
  new Function('document','GuardedStorage','BackupCore','location','confirm',source)({getElementById:get},guard,B,{reload:()=>{reloads++;}},confirm);
  const select=(file,emit=true)=>{get('backupFile').files=[file];if(emit){get('backupFile').emit('input');get('backupFile').emit('change');}};
  const click=()=>get('backupImport').onclick();
  const file=(name,doc,pending=null)=>({name,size:JSON.stringify(doc).length,text:()=>pending?pending.promise:Promise.resolve(JSON.stringify(doc))});
  return {get,click,select,file,prompts,state:()=>({raw:raw.slice(),busy,commits,reloads,calls,status:get('backupStatus').textContent})};
 }
 const unchanged=h=>{A.deepEqual(h.state().raw,original);A.equal(h.state().commits,0);A.equal(h.state().reloads,0);A.equal(h.state().busy,false);};
 // Exact independent RC40 reproduction: old and new file have same counts.
 for(const back of [false,true]){
  const h=harness(),hold=deferred(),a=h.file('old-synthetic.json',oldDoc,hold),b=h.file('new-synthetic.json',newDoc);
  h.select(a);const p=h.click();h.select(b);if(back)h.select(a);hold.resolve(JSON.stringify(oldDoc));await p;
  if(expectBug){A.equal(JSON.parse(h.state().raw[0]).positions[0].qty,100);A.equal(h.state().reloads,1);continue;}
  unchanged(h);A.equal(h.prompts.length,0);A.match(h.state().status,/選択したバックアップが変わった/);
  h.select(b);await h.click();A.equal(JSON.parse(h.state().raw[0]).positions[0].qty,300);A.equal(h.state().commits,1);A.equal(h.state().reloads,1);
  A.match(h.prompts[0],/new-synthetic\.json/);A.match(h.prompts[0],/作成日時（UTC）：\d{4}-/);
 }
 if(expectBug)return;
 // Silent file change is caught by identity even when no input event fired.
 {const h=harness(),hold=deferred();h.select(h.file('a.json',oldDoc,hold));const p=h.click();h.select(h.file('b.json',newDoc),false);hold.resolve(JSON.stringify(oldDoc));await p;unchanged(h);}
 // A file change in the confirm callback (simulated re-entry) is refused.
 {let h;h=harness({approval:()=>{h.select(h.file('b.json',newDoc));return true;}});h.select(h.file('a.json',oldDoc));await h.click();unchanged(h);A.equal(h.state().calls,0);}
 // Busy from before asynchronous File.text prevents duplicate starts.
 {const h=harness(),hold=deferred();h.select(h.file('one.json',newDoc,hold));const p=h.click();await h.click();hold.resolve(JSON.stringify(newDoc));await p;A.equal(h.prompts.length,1);A.equal(h.state().commits,1);A.equal(h.state().calls,1);}
 for(const rollback of [false,true]){const h=harness({approval:rollback,fail:rollback});h.select(h.file('cancel-or-rollback.json',newDoc));await h.click();unchanged(h);A.equal(h.state().calls,rollback?1:0);}
 // GuardedStorage builder runs after async lock wait. The final check must
 // reject changed selection without calling commit (or modifying revisions).
 for(const back of [false,true]){
  const hold=deferred(),h=harness({hold}),a=h.file('a.json',oldDoc),b=h.file('b.json',newDoc);h.select(a);const p=h.click();
  await Promise.resolve();await Promise.resolve();A.equal(h.state().calls,1);h.select(b);if(back)h.select(a);await h.click();hold.resolve();await p;unchanged(h);A.equal(h.state().calls,1);A.match(h.state().status,/選択したバックアップが変わった/);
 }
 // File read rejection unwinds busy, then a valid newly selected file succeeds.
 {const h=harness(),hold=deferred();h.select(h.file('bad.json',oldDoc,hold));const p=h.click();hold.reject(Error('read failed'));await p;unchanged(h);h.select(h.file('valid.json',newDoc));await h.click();A.equal(h.state().commits,1);}
}
const root=process.env.APP_ROOT||__dirname;
runRestoreCandidateTests(fs.readFileSync(path.join(root,'backup.js'),'utf8'),B,A,process.env.EXPECT_RC40_BUG==='1').then(()=>console.log('PASS backup candidate identity, generation, cancellation, duplicate, lock, rollback, successful retry')).catch(e=>{console.error(e);process.exitCode=1;});
