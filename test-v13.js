'use strict';
const assert=require('node:assert/strict'),R=require('./dashboard-core'),Q=require('./readiness-core');
let count=0;const check=(condition,msg)=>{assert.ok(condition,msg);count++;};
const now=Date.now(), stamp=new Date(now).toISOString(), old=new Date(now-2*86400000).toISOString();
const account=(id)=>({id,name:id,equity:1e7,limit:2,themeLimit:1,margin:{principal:5e6,effective:2e6,collateral:5e5,threshold:20},marginUpdatedAt:stamp});
const position=(account,id='p')=>({id,account,code:'5803',kind:'long',name:'sample',entry:5000,current:5200,stop:4800,qty:1000,theme:'AI',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation'});
const a=account('a'),p=position('a');
let z=R.calculate([a],[p],10,10);
check(z.totalGross===5200000,'total gross');check(z.totalUnrealized===200000,'pnl');check(z.totalRisk===400000,'risk');check(z.totalStopPnl===-200000,'stop pnl');check(z.totalStress===520000,'stress');check(z.totalCreditStress===520000,'credit stress');check(z.byAccount[0].margin.valid===false,'unverified no margin');check(Q.audit([a],[p],now).accounts[0].messages.some(x=>x.includes('照合')),'audit unverified');
a.reconciledAt=stamp;a.reconciliationEvidence={source:'manual-comparison',verifiedAt:stamp,count:1,principal:5000000};z=R.calculate([a],[p],10,10);check(z.byAccount[0].margin.valid===true,'verified margin');check(Math.abs(z.byAccount[0].margin.after-28.6)<1e-9,'stressed margin');check(z.byAccount[0].margin.buffer===1000000,'margin buffer');
p.updatedAt=new Date(now+1000).toISOString();z=R.calculate([a],[p],10,10);check(!z.byAccount[0].margin.valid,'edit invalidates');p.updatedAt=stamp;
a.marginUpdatedAt=old;z=R.calculate([a],[p],10,10);check(!z.byAccount[0].margin.valid,'stale margin');a.marginUpdatedAt=stamp;
a.margin.principal=5400000;z=R.calculate([a],[p],10,10);check(!z.byAccount[0].margin.valid,'principal mismatch');a.margin.principal=5000000;
const b=account('b');b.reconciledAt=stamp;const short={...position('b','s'),kind:'short',entry:5400,current:5200,stop:5500};z=R.calculate([a,b],[p,short],10,10);check(z.positionCount===2,'multi accounts');check(z.totalUnrealized===400000,'mixed pnl');check(z.totalRisk===700000,'mixed risk');
check(Q.audit([account('c')],[],now).accounts[0].messages.some(x=>x.includes('未登録')),'empty not safe');
check(Q.audit([a],[{...p,stop:0}],now).accounts[0].messages.some(x=>x.includes('損切り')),'missing stop');
console.log(`PASS ${count} regression assertions`);

// Observation-only exit approach for registered holdings: no live claims or
// unknown-as-safe, no account mixing, no persistence or mutation.
const recent=new Date(now-60000).toISOString(),at24h=new Date(now-86400000).toISOString(),future=new Date(now+1000).toISOString();
const qbase={...position('a'),current:1000,stop:980,quoteObservedAt:recent};
const qrows=[
 {...qbase,id:'long-near'},
 {...qbase,id:'short-near',kind:'short',stop:1020},
 {...qbase,id:'cash-reached',kind:'cash',stop:1000},
 {...qbase,id:'short-past',kind:'short',stop:990},
 {...qbase,id:'outside',stop:970},
 {...qbase,id:'stale-breach',stop:1010,quoteObservedAt:at24h},
 {...qbase,id:'future',quoteObservedAt:future},
 {...qbase,id:'legacy',quoteObservedAt:null,quoteSource:null,updatedAt:stamp},
 {...qbase,id:'missing',stop:0},
 {...qbase,id:'invalid',current:true},
 {...qbase,id:'unknown-kind',kind:'other'},
 {...qbase,id:'other',account:'b'}
];
const before=JSON.stringify(qrows),q=R.stopProximity([a],qrows,'2',now);
assert.deepEqual(q.counts,{registered:11,reached:2,near:2,outside:1,unconfigured:0,unknown:6});
assert.equal(q.rows.find(x=>x.id==='short-near').distance,2);
assert.equal(q.rows.find(x=>x.id==='stale-breach').status,'unknown');
assert.equal(q.rows.find(x=>x.id==='stale-breach').registeredReached,true);
assert.equal(q.rows.find(x=>x.id==='future').status,'unknown');
assert.equal(q.rows.find(x=>x.id==='legacy').status,'unknown');
assert.equal(q.rows.some(x=>x.id==='other'),false);
assert.equal(q.neverLive,true);assert.equal(JSON.stringify(qrows),before);
for(const raw of ['',0,-1,.001,.009,101,true,'Infinity','1e1','not a number']){
 const x=R.stopProximity([a],qrows,raw,now);
 assert.equal(x.configured,false);assert.equal(x.counts.near,0);assert.equal(x.counts.reached,2);assert.equal(x.counts.unknown,6);assert.equal(x.counts.unconfigured,3);
}
assert.equal(R.stopProximity([b],qrows,'2',now).counts.near,1);
assert.equal(R.stopProximity([a],[],'2',now).counts.registered,0);
console.log('PASS observation-only stop proximity, threshold, long/short/cash, reached, stale/future/unknown, account isolation and no mutation');

// Inclusive exact decimal boundary, including ratios that a Float comparison
// incorrectly places just outside. Adjacent prices outside remain outside.
for(const kind of ['cash','long','short']){
 const direction=kind==='short'?-1:1;
 const state=(current,stop,width,observed=recent)=>R.stopProximity([a],[{...qbase,kind,current,stop,quoteObservedAt:observed}],width,now).rows[0].status;
 assert.equal(state(100,100-direction*7,'7'),'near',kind+' integer 7% boundary');
 assert.equal(state(110,kind==='short'?112.2:107.8,'2'),'near',kind+' decimal 2% boundary');
 assert.equal(state(100,kind==='short'?107.000000000001:92.999999999999,'7'),'outside',kind+' decimal just outside boundary');
 assert.equal(state(110,kind==='short'?112.200000000001:107.799999999999,'2'),'outside',kind+' decimal just outside 2%');
 assert.equal(state(100,100,'7'),'reached');
 assert.equal(state(100,100+direction,'7'),'reached');
 assert.equal(state(100,100-direction*7,'7',at24h),'unknown');
 assert.equal(state(100,100-direction*7,'7',future),'unknown');
 assert.equal(state(1e-7,kind==='short'?1.07e-7:9.3e-8,'7'),'near','canonical scientific notation');
}
console.log('PASS inclusive exact decimal boundary and strict adjacent outside with freshness gate');

assert.equal(R.stopProximity([a],[{...qbase,current:10000,stop:9999}],'.01',now).rows[0].status,'near','minimum 0.01% inclusive');
assert.equal(R.stopProximity([a],[{...qbase,current:10000,stop:9999}],'.009',now).rows[0].status,'unconfigured','below displayed minimum is unconfigured');

// Optional prior withdrawal comparison; separate stop relaxation from added quantity.
{
 const Risk=require('./risk');
 const long=Risk.addComparison(100,100,90,100,80,'buy',95);
 assert.deepEqual([long.priorLoss,long.stopChange,long.addition,long.totalChange,long.relaxed],[500,1500,1000,2500,true]);
 assert.equal(long.loss,3000);
 const short=Risk.addComparison(100,100,110,100,120,'sell',105);
 assert.deepEqual([short.priorLoss,short.stopChange,short.addition,short.totalChange,short.relaxed],[500,1500,1000,2500,true]);
 assert.equal(short.loss,3000);
 const tighter=Risk.addComparison(100,100,96,100,95,'buy',90);
 assert.deepEqual([tighter.stopChange,tighter.addition,tighter.totalChange,tighter.relaxed],[-500,100,-400,false]);
 assert.equal(Risk.addComparison(100,100,90,100,80,'buy',80).stopChange,0);
 for(const prior of [null,undefined,0,-1,NaN,Infinity,'95',true]){
  const x=Risk.addComparison(100,100,90,100,80,'buy',prior);
  assert.equal(x.priorKnown,false);assert.equal(x.priorLoss,undefined);assert.equal(x.stopChange,undefined);assert.equal(x.totalChange,undefined);
  assert.equal(x.sameStopBefore,2000);assert.equal(x.addition,1000);
 }
 assert.throws(()=>Risk.addComparison(100,100,90,100,80,'unknown',95));
 assert.throws(()=>Risk.addComparison(1e308,100,90,100,80,'buy',95));
 console.log('PASS supplementary add-on prior-stop/quantity-risk comparison');
}
