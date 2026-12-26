'use strict';
const assert=require('node:assert/strict'),B=require('./backup-core');let n=0;
const ok=(v,msg)=>{assert.ok(v,msg);n++;};
const p={accounts:[{id:'a',name:'夫',equity:1e7},{id:'b',name:'妻',equity:2e7},{id:'c',name:'子1',equity:1e6},{id:'d',name:'子2',equity:1e6}],positions:[{id:'p',account:'b',kind:'long',code:'5803',entry:5000,current:5100,qty:100,stop:4900,lotKey:'2026-11-29-A'}]};
const backup=B.make(p,{assets:'10000000'});
function fake(initial={},failure=null){
 const map=new Map(Object.entries(initial));let writes=0;
 return {getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){writes++;if(failure&&failure(k,v,writes))throw Error('storage quota');map.set(k,String(v));},removeItem:k=>map.delete(k),data:map};
}
let s=fake({[B.PORTFOLIO_KEY]:'OLD_PORTFOLIO',[B.SETTINGS_KEY]:'OLD_SETTINGS'});
ok(B.restore(s,backup).accounts===4,'4 accounts restored');
ok(JSON.parse(s.getItem(B.PORTFOLIO_KEY)).positions[0].lotKey==='2026-11-29-A','lot preserved');
ok(JSON.parse(s.getItem(B.SETTINGS_KEY)).assets==='10000000','settings preserved');
s=fake({[B.PORTFOLIO_KEY]:'OLD',[B.SETTINGS_KEY]:'OLD_SETTINGS'},(k,v,writes)=>writes===2);
assert.throws(()=>B.restore(s,backup),/元データに戻しました/);n++;
ok(s.getItem(B.PORTFOLIO_KEY)==='OLD','portfolio rollback');
ok(s.getItem(B.SETTINGS_KEY)==='OLD_SETTINGS','settings rollback');
s=fake({[B.PORTFOLIO_KEY]:'OLD',[B.SETTINGS_KEY]:'OLD_SETTINGS'});
B.restore(s,B.make(p,null));
ok(s.getItem(B.SETTINGS_KEY)===null,'stale settings removed when backup has none');
assert.throws(()=>B.check({...backup,portfolio:{...p,positions:[{...p.positions[0],id:'duplicate'}, {...p.positions[0],id:'duplicate'}]}}),/建玉/);n++;
assert.throws(()=>B.check({...backup,portfolio:{...p,positions:[{...p.positions[0],current:NaN}]}}),/建玉/);n++;
assert.throws(()=>B.check({...backup,portfolio:{...p,positions:[{...p.positions[0],qty:1.5}]}}),/建玉/);n++;
assert.throws(()=>B.check({...backup,portfolio:{...p,accounts:[{...p.accounts[0],equity:-1},...p.accounts.slice(1)]}}),/口座/);n++;
assert.throws(()=>B.check({...backup,portfolio:{...p,accounts:[{...p.accounts[0],margin:{principal:1000,effective:1,collateral:-2,threshold:20}},...p.accounts.slice(1)]}}),/信用保証金/);n++;
console.log('PASS '+n+' backup restore safety tests');

const verified=B.make({accounts:[{id:'a',name:'検証用',equity:1000000,reconciledAt:'2026-12-05T01:00:00Z',marginUpdatedAt:'2026-12-05T01:00:00Z',reconciliationEvidence:{count:1}}],positions:[{id:'p',account:'a',kind:'long',entry:1000,current:1100,qty:100,stop:900,updatedAt:'2026-12-05T01:00:00Z',quoteObservedAt:'2026-12-05T01:00:00.000Z',quoteSource:'manual-confirmation'}]},null);
B.restore(s,verified);const recovered=JSON.parse(s.getItem(B.PORTFOLIO_KEY));
ok(recovered.accounts[0].reconciliationEvidence===null&&recovered.accounts[0].marginUpdatedAt===null&&recovered.accounts[0].reconciledAt===null,'restored broker evidence invalidated');
ok(recovered.positions[0].updatedAt===null&&recovered.positions[0].quoteObservedAt===null&&recovered.positions[0].quoteSource===null&&recovered.positions[0].stop===900,'restored position remains but quote freshness invalidated');
