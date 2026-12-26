'use strict';
const assert=require('node:assert/strict'),B=require('./backup-core');let n=0;
const ok=(v,msg)=>{assert.ok(v,msg);n++;};
const p={accounts:[{id:'a',name:'夫',equity:1e7},{id:'b',name:'妻',equity:2e7},{id:'c',name:'子1',equity:1e6},{id:'d',name:'子2',equity:1e6}],positions:[{id:'p',account:'b',kind:'long',code:'5803',entry:5000,current:5100,qty:100,stop:4900,lotKey:'2026-11-29-A'}]};
const backup=B.make(p,{assets:'10000000'});
function fake(initial={},failure=null){
 const map=new Map(Object.entries(initial));let writes=0;
 return {getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){writes++;if(failure&&failure(k,v,writes))throw Error('storage quota');map.set(k,String(v));},removeItem:k=>map.delete(k),data:map};
}
const oldPortfolio=JSON.stringify({accounts:[],positions:[]});
let s=fake({[B.PORTFOLIO_KEY]:oldPortfolio,[B.SETTINGS_KEY]:'OLD_SETTINGS'});
ok(B.restore(s,backup).accounts===4,'4 accounts restored');
ok(JSON.parse(s.getItem(B.PORTFOLIO_KEY)).positions[0].lotKey==='2026-11-29-A','lot preserved');
ok(JSON.parse(s.getItem(B.SETTINGS_KEY)).assets==='10000000','settings preserved');
s=fake({[B.PORTFOLIO_KEY]:oldPortfolio,[B.SETTINGS_KEY]:'OLD_SETTINGS'},(k,v,writes)=>writes===2);
assert.throws(()=>B.restore(s,backup),/元データに戻しました/);n++;
ok(s.getItem(B.PORTFOLIO_KEY)===oldPortfolio,'portfolio rollback');
ok(s.getItem(B.SETTINGS_KEY)==='OLD_SETTINGS','settings rollback');
s=fake({[B.PORTFOLIO_KEY]:oldPortfolio,[B.SETTINGS_KEY]:'OLD_SETTINGS'});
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

// Explicit missing/invalid credit evidence cannot disappear on restoration.
const cash={id:'cash',account:'a',kind:'cash',entry:1000,current:1100,qty:100,stop:1000};
const normal={id:'a',name:'合成A',equity:1000000};
for(const account of [
 {...normal,reconciliationEvidence:{count:1,principal:100000}},
 {...normal,reconciliationEvidence:{count:0,principal:'不明'}},
 {...normal,reconciliationEvidence:{count:0}},
 {...normal,reconciliationEvidence:{count:-1,principal:0}},
 {...normal,margin:{principal:100000,effective:50000,collateral:0,threshold:20}},
 {...normal,margin:{principal:-1,effective:50000,collateral:0,threshold:20}}
]){
 const bad={format:'trade-risk-backup',version:1,portfolio:{accounts:[account],positions:[cash]},settings:null};
 assert.throws(()=>B.make(bad.portfolio,null),/信用/);
 assert.throws(()=>B.prepare(bad),/信用/);
 const store=fake({[B.PORTFOLIO_KEY]:'ORIGINAL_RAW',[B.SETTINGS_KEY]:'ORIGINAL_SETTINGS'});
 assert.throws(()=>B.restore(store,bad),/信用/);
 assert.equal(store.getItem(B.PORTFOLIO_KEY),'ORIGINAL_RAW');assert.equal(store.getItem(B.SETTINGS_KEY),'ORIGINAL_SETTINGS');
}
for(const account of [normal,{...normal,margin:null,reconciliationEvidence:null},{...normal,margin:{principal:0,effective:50000,collateral:0,threshold:20},reconciliationEvidence:{count:0,principal:0}}]){
 const valid=B.make({accounts:[account],positions:[cash]},null),restored=JSON.parse(B.prepare(valid)[B.PORTFOLIO_KEY]);
 assert.equal(restored.positions[0].qty,100);assert.equal(restored.positions[0].quoteObservedAt,null);assert.equal(restored.accounts[0].reconciliationEvidence,null);
}
console.log('PASS zero-row credit evidence backup/restore rejection, raw preservation, absent and explicit zero legacy compatibility');

// Full replacement with an older backup must not erase *current* same-ID
// credit uncertainty. Only the marker is carried, not prior assets or names.
const G=require('./portfolio-core'),P=require('./pretrade-core');
const creditNow=Date.now(),stamp=new Date(creditNow-60000).toISOString();
const acc=id=>({id,name:'合成'+id,equity:1000000,limit:5,themeLimit:3});
const lot=(id,account,kind='cash')=>({id,account,kind,name:'合成明細'+id,entry:1000,current:1100,qty:100,stop:1000,theme:'合成X',quoteSource:'manual-confirmation',quoteObservedAt:stamp,updatedAt:stamp});
const currentPortfolio={accounts:[
 {...acc('a'),creditHistoryRequired:true},acc('b'),acc('c'),{...acc('d'),margin:{principal:'不明'}},
 {...acc('e'),margin:{principal:0,effective:50000,collateral:0,threshold:20},marginUpdatedAt:stamp,reconciledAt:stamp,reconciliationEvidence:{source:'manual-comparison',count:0,principal:0,verifiedAt:stamp}},
 {...acc('f'),creditHistoryRequired:true},acc('g'),{...acc('h'),margin:{principal:0,effective:50000,collateral:0,threshold:20},reconciliationEvidence:{count:0,principal:0}}
],positions:[
 lot('old-a','a'),lot('old-b','b'),lot('old-c','c','long'),lot('old-d','d'),lot('old-e','e'),lot('old-f','f'),lot('old-g','g','unknown'),lot('old-h','h')
]};
const targetIds=['a','b','c','d','e','g','h','new'];
const incoming={accounts:targetIds.map(id=>id==='new'?{...acc(id),name:'合成a'}:acc(id)),positions:targetIds.map(id=>lot('new-'+id,id))};
const oldFile=B.make(incoming,{assets:'synthetic'}),beforeCurrent=JSON.stringify(currentPortfolio),beforeIncoming=JSON.stringify(oldFile);
const carried=JSON.parse(B.prepare(oldFile,currentPortfolio)[B.PORTFOLIO_KEY]);
assert.deepEqual(carried.accounts.filter(x=>x.creditHistoryRequired).map(x=>x.id),['a','c','d','e','g']);
assert.equal(carried.accounts.some(x=>x.id==='f'),false);assert.equal(carried.accounts.find(x=>x.id==='new').creditHistoryRequired,undefined);
assert.equal(carried.accounts.find(x=>x.id==='d').margin,undefined,'only confirmation requirement, no prior document copied');
assert.equal(carried.positions.every(x=>x.id.startsWith('new-')&&x.quoteObservedAt===null),true);
assert.equal(JSON.stringify(currentPortfolio),beforeCurrent);assert.equal(JSON.stringify(oldFile),beforeIncoming);
const reobserved=carried.positions.map(p=>({...p,quoteObservedAt:stamp,quoteSource:'manual-confirmation',updatedAt:stamp}));
for(const a of carried.accounts){
 const gated=['a','c','d','e','g'].includes(a.id),o={account:a.id,direction:'cash',entry:1000,stop:950,qty:100,theme:'合成X'};
 assert.equal(G.creditReconciliation(a,reobserved,creditNow).valid,!gated);
 assert.equal(P.assess(carried.accounts,reobserved,o,creditNow).status,gated?'unverified':'within-budget');
}
let legacyRestore=fake({[B.PORTFOLIO_KEY]:beforeCurrent,[B.SETTINGS_KEY]:'OLD_SETTINGS'});
B.restore(legacyRestore,oldFile);
assert.deepEqual(JSON.parse(legacyRestore.getItem(B.PORTFOLIO_KEY)).accounts.filter(x=>x.creditHistoryRequired).map(x=>x.id),['a','c','d','e','g']);
assert.equal(JSON.parse(B.prepare(B.make({accounts:[],positions:[]},null),currentPortfolio)[B.PORTFOLIO_KEY]).accounts.length,0,'explicit full delete does not resurrect accounts');
for(const invalid of [{accounts:null,positions:[]},{accounts:[acc('a'),acc('a')],positions:[]},{accounts:[acc('a')],positions:[lot('orphan','z')]}])assert.throws(()=>B.prepare(oldFile,invalid),/現行/);
const malformedCurrent=fake({[B.PORTFOLIO_KEY]:'malformed raw',[B.SETTINGS_KEY]:'KEEP'});
assert.throws(()=>B.restore(malformedCurrent,oldFile),/現行/);
assert.equal(malformedCurrent.getItem(B.PORTFOLIO_KEY),'malformed raw');assert.equal(malformedCurrent.getItem(B.SETTINGS_KEY),'KEEP');
console.log('PASS same-ID historical credit carry through old backup and actual synchronous restore, other IDs isolated, no mutation, invalid raw preserved');
