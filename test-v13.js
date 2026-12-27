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

// RC29: dashboard/pretrade/readiness use the same registered-holding evidence.
{
 const A=require('node:assert/strict'),P=require('./pretrade-core'),G=require('./portfolio-core'),Q=require('./quality-core'),L=require('./period-loss-core'),B=require('./backup-core'),F=require('./price-update-core');
 const now=Date.parse('2026-12-28T10:30:00+09:00'),stamp=new Date(now-60000).toISOString(),old=new Date(now-86400000).toISOString();
 const ac=id=>({id,name:'合成'+id,equity:1000000,limit:5,themeLimit:3});
 const p=(id,account,extra={})=>({id,account,name:'合成'+id,code:'1000',kind:'cash',entry:1000,current:1100,stop:1000,qty:100,theme:'半導体、AI',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation',...extra});
 const accounts=['a','b','c','d'].map(ac),positions=[p('a1','a'),p('b1','b'),p('d1','d')];
 const order={account:'a',direction:'cash',entry:1000,stop:950,qty:100,theme:'半導体',lotSize:100};
 const d=(ps=positions,as=accounts)=>R.calculate(as,ps,10,10,now),pt=(ps=positions,as=accounts,o=order)=>P.assess(as,ps,o,now);
 let model=d();A.equal(model.riskComplete,false);A.equal(model.emptyAccounts,1);A.equal(model.byAccount[2].budgetStatus,'unknown');A.equal(model.byAccount[2].budgetRemaining,null);A.equal(model.byAccount[0].budgetStatus,'reference');A.equal(pt().complete,true);
 A.equal(d([positions[0]],[accounts[0]]).riskComplete,true,'other account must remain isolated');
 for(const corrupted of [
  [p('a1','a',{quoteObservedAt:old}),...positions.slice(1)],
  [p('a1','a',{entry:false}),...positions.slice(1)],
  [p('a1','a',{theme:''}),...positions.slice(1)],
  [p('a1','a',{qty:true}),...positions.slice(1)],
  [p('a1','a'),p('a2','a',{lotKey:'detail'}),...positions.slice(1)],
  [p('duplicate','a'),p('duplicate','b'),positions[2]]
 ]){
  A.equal(d(corrupted).byAccount[0].riskComplete,false);A.equal(pt(corrupted).complete,false);
  A.notEqual(d(corrupted).byAccount[0].budgetStatus,'reference');
  A.equal(Q.audit({accounts,positions:corrupted},now).readiness,'要確認・未判定');
 }
 const noThemeBudget=accounts.map(a=>a.id==='a'?{...a,themeLimit:'不明'}:a);
 A.equal(d(positions,noThemeBudget).byAccount[0].themeRisks[0].status,'unknown');A.equal(pt(positions,noThemeBudget).complete,false);
 const breach=[p('a1','a',{qty:400}),p('a2','a',{code:'2000',quoteObservedAt:old,stop:1090}),positions[1],positions[2]];
 model=d(breach);let a=model.byAccount[0];A.equal(a.riskComplete,false);A.equal(a.themeRisks.find(t=>t.theme==='半導体').status,'exceeded');
 A.equal(pt(breach).status,'exceeded');A.equal(pt(breach).complete,false);
 // Missing entry cannot erase the risk known from current/stop/qty.
 const noEntry=[p('a1','a',{entry:false,qty:600}),positions[1],positions[2]];
 A.equal(d(noEntry).byAccount[0].risk,60000);A.equal(d(noEntry).byAccount[0].budgetStatus,'exceeded');A.equal(pt(noEntry).status,'exceeded');
 // Explicit credit zero is not proof of zero cash holdings; known cash position remains supported.
 const zero={...accounts[2],margin:{principal:0,effective:0,collateral:0,threshold:20},reconciliationEvidence:{count:0,principal:0,source:'manual-comparison',verifiedAt:stamp},reconciledAt:stamp,marginUpdatedAt:stamp};
 A.equal(G.creditReconciliation(zero,positions,now).valid,true);A.equal(d(positions,accounts.map(a=>a.id==='c'?zero:a)).byAccount[2].budgetStatus,'unknown');
 // Expiry and restored observations.
 A.equal(G.evidenceExpiry(accounts,positions,now),Date.parse(stamp)+86400000);
 A.equal(G.evidenceExpiry(accounts,positions,Date.parse(stamp)+86400000),null);
 const restored=JSON.parse(B.prepare(B.make({accounts,positions},null),null)[B.PORTFOLIO_KEY]);A.equal(d(restored.positions,restored.accounts).riskComplete,false);
 A.equal(pt(restored.positions,restored.accounts).complete,false);
 for(const [t,k] of [['2026-12-28T08:59:59+09:00','preopen'],['2026-12-28T09:00:00+09:00','morning'],['2026-12-28T11:30:00+09:00','break'],['2026-12-28T12:30:00+09:00','afternoon'],['2026-12-28T15:30:00+09:00','postclose'],['2027-01-01T10:00:00+09:00','closed'],['2026-12-27T10:00:00+09:00','closed'],['2026-09-22T10:00:00+09:00','closed'],['2028-01-05T10:00:00+09:00','unknown']])A.equal(F.marketContext(Date.parse(t)).kind,k);
 A.equal(F.fresh(p('a1','a',{quoteObservedAt:old}),now),false,'no weekend or session extension');
 // Period warnings use realized scope only; never combine unconfirmed risk.
 let ledger=L.setLimits(L.empty(),accounts.map(a=>a.id),'a',{day:10000,week:50000,themes:{'半導体':{day:5000,week:10000}}}).state;
 ledger=L.upsert(ledger,accounts.map(a=>a.id),{accountId:'a',dateJST:L.dateJST(now),loss:12000,scope:'incomplete',basis:'gross-loss',observedAt:stamp,themesComplete:false,themeLosses:{'半導体':12000}},now).state;
 const snap={accounts,positions:[...breach,p('d2','d',{code:'3000',kind:'short',current:1200,stop:1100,quoteObservedAt:old})],periodLossBudget:ledger};
 const before=JSON.stringify(snap),view=R.overview(snap,{threshold:'7'},now);
 A.ok(view.issues.some(i=>i.kind==='period-breach'&&i.account==='合成a'));
 A.ok(view.issues.some(i=>i.kind==='theme-breach'&&i.account==='合成a'));
 A.ok(view.issues.some(i=>i.kind==='stop-breach'&&i.account==='合成d'&&/未確認/.test(i.label)));
 A.equal(view.issues[0].kind,'stop-breach');A.equal(view.periodRows.find(a=>a.id==='a').slots[0].remaining,null);
 A.equal(view.allRegisteredComplete,false);A.equal(JSON.stringify(snap),before);
 // Four synthetic accounts, 1000 holdings, multi-theme and same code by account.
 const many=[];for(const a of accounts)for(let i=0;i<250;i++)many.push(p(a.id+'-'+i,a.id,{code:String(1000+i),theme:'半導体、AI'}));
 model=d(many);A.equal(model.positionCount,1000);A.equal(model.totalRisk,10000000);A.equal(model.riskComplete,true);
 A.ok(model.byAccount.every(a=>a.risk===2500000&&a.budgetStatus==='exceeded'&&a.themeRisks.every(t=>t.risk===2500000)));
 A.equal(R.overview({accounts,positions:many},{},now).issues.filter(i=>i.kind==='budget-breach').length,4);
 console.log('PASS RC29 shared holding evidence, empty/duplicate/unclassified, known breaches, expiry, calendar advisory, period priority, four-account 1000-row fixture');
}

// Independent RC29 review: historical low ratio stays visible; malformed/
// ambiguous accounts are never matched through undefined or duplicate IDs.
{
 const G=require('./portfolio-core'),P=require('./pretrade-core'),Q=require('./quality-core');
 const now=Date.parse('2026-12-28T10:30:00+09:00'),stamp=new Date(now-60000).toISOString();
 const a={id:'a',name:'同名',equity:1000000,limit:5,themeLimit:3,margin:{principal:100000,effective:10000,collateral:0,threshold:20},marginUpdatedAt:stamp,reconciledAt:null};
 const b={id:'b',name:'同名',equity:1000000,limit:5,themeLimit:3};
 const p={id:'p',account:'a',kind:'long',entry:1000,current:900,stop:800,qty:100,theme:'合成',quoteObservedAt:stamp,quoteSource:'manual-confirmation',updatedAt:stamp};
 const q={...p,id:'q',account:'b',kind:'cash',qty:400};
 const model=R.overview({accounts:[a,b],positions:[p,q]},{},now);
 assert.equal(model.result.byAccount[0].margin.valid,false,'unreconciled actual margin remains unidentified');
 assert.deepEqual(model.result.byAccount[0].recordedMargin,{ratio:10,threshold:20});
 assert.equal(model.issues[0].kind,'margin-breach');assert.equal(model.issues[0].rank,0);
 assert.match(model.issues[0].label,/未判定/);
 assert.equal(model.issues[0].account,'同名（口座1）');
 assert.ok(model.issues.some(i=>i.account==='同名（口座2）'&&i.kind==='theme-breach'));
 for(const m of [{principal:true,effective:1,threshold:20},{principal:0,effective:1,threshold:20},{principal:100000,effective:false,threshold:20},{principal:'不明',effective:1,threshold:20},{principal:100000,effective:1},{principal:100000,effective:1,threshold:101}]){
  assert.equal(G.recordedMarginRatio({...a,margin:m}),null);
  assert.ok(!R.overview({accounts:[{...a,margin:m}],positions:[p]},{},now).issues.some(i=>i.kind==='margin-breach'));
 }
 for(const id of [undefined,null,'',' a ',true]){
  const bad={...b,id},badRow={...q,account:id};const z=R.calculate([bad],[badRow],10,10,now);
  assert.equal(z.riskComplete,false);assert.equal(z.unmatched,1);assert.equal(z.totalRisk,0);
  assert.equal(z.byAccount[0].budgetStatus,'unknown');assert.ok(Q.audit({accounts:[bad],positions:[badRow]},now).errors>0);
 }
 const dup=R.calculate([a,{...b,id:'a'}],[p],10,10,now);
 assert.equal(dup.riskComplete,false);assert.equal(dup.unmatched,1);assert.equal(dup.totalRisk,0);
 assert.equal(P.assess([a,{...b,id:'a'}],[p],{account:'a',direction:'long',entry:1000,stop:950,qty:100,theme:'合成'},now).status,'unavailable');
 const orphan={...q,id:p.id,account:'missing'};
 assert.equal(R.calculate([a],[p],10,10,now,[p,orphan]).byAccount[0].riskComplete,false,'detail scope detects ID collision in full snapshot');
 console.log('PASS RC29 independent low recorded margin, same-name separation, invalid/duplicate account IDs and ambiguous orphan scope');
}

// RC30: preserve registered-time mathematics, never promote current market safety.
{
 const G=require('./portfolio-core'),P=require('./pretrade-core'),V=require('./pretrade-view-core'),F=require('./price-update-core');
 const now=Date.parse('2026-12-28T10:30:00+09:00'),a={id:'a',name:'合成A',equity:1000000,limit:5,themeLimit:3};
 const p={id:'x',account:'a',code:'1000',kind:'cash',entry:1000,current:1100,stop:1000,qty:100,theme:'合成',quoteObservedAt:new Date(now-1000).toISOString(),quoteSource:'manual-confirmation'};
 const order={account:'a',direction:'cash',entry:1000,stop:950,qty:100,theme:'合成',lotSize:100};
 let res=P.assess([a],[p],order,now);
 assert.equal(res.status,'within-budget','registration arithmetic remains unchanged');
 assert.equal(res.currentAssessment,'unverified');assert.equal(res.marketEvidence.currentConfirmed,false);
 assert.match(V.summarize(res,{valid:false},'cash').headline,/現在未確認/);
 assert.equal(V.focus(res,{valid:false},{loss:1000},'cash').top.kind,'unknown');
 res=P.assess([a],[{...p,qty:400,quoteObservedAt:new Date(now-86400000).toISOString()}],order,now);
 assert.equal(res.status,'exceeded');assert.equal(res.complete,false);
 assert.match(V.summarize(res,{valid:false},'cash').headline,/登録値で損失予算を超過/);
 assert.equal(V.focus(res,{valid:false},{loss:1000},'cash').top.kind,'danger');
 const dashboard=R.overview({accounts:[a],positions:[p]},{},now);
 assert.equal(dashboard.marketEvidence.currentConfirmed,false);
 assert.equal(dashboard.marketEvidence.recent,1);
 assert.equal(dashboard.result.byAccount[0].marketEvidence.currentConfirmed,false);
 assert.equal(F.nextMarketDeadline([p],now),now+299000);
 assert.equal(G.holdingEvidence(a,[p],now).currentAssessment,'unverified');
 console.log('PASS RC30 current unverified across reference math, dashboard and known breaches');
}

// RC31 registered holdings, stress, readiness and in-holding review share evidence.
{
 const G=require('./portfolio-core'),P=require('./pretrade-core'),S=require('./stop-history-core');
 const now=Date.parse('2026-12-28T15:26:00+09:00'),stamp=new Date(now-1000).toISOString(),older=new Date(now-86400000).toISOString();
 const a={id:'a',name:'同名',equity:1000000,limit:5,themeLimit:3},b={...a,id:'b'},c={...a,id:'c',limit:null};
 const p={id:'p',account:'a',name:'合成A',code:'1000',kind:'cash',entry:1000,current:1100,stop:1000,qty:600,theme:'合成',quoteObservedAt:older,quoteSource:'manual-confirmation',updatedAt:stamp};
 const q={...p,id:'q',account:'b',name:'合成B',qty:100,quoteObservedAt:stamp};
 const state={accounts:[a,b,c],positions:[p,q]};
 const prior={...state,positions:[{...p,stop:1050},q]};
 const planned=S.plan({previous:prior,next:state,now:now-1000});assert.equal(planned.valid,true);
 const snapshot={...state,stopHistory:planned.state},m=R.overview(snapshot,{},now);
 const review=R.holdingReview(snapshot,m,'a');
 assert.equal(review.accounts.length,1);assert.equal(review.accounts[0].id,'a');assert.equal(review.accounts[0].name,'同名（口座1）');
 assert.equal(review.accounts[0].attention.length,1);assert.equal(review.accounts[0].attention[0].type,'loosened');
 assert.ok(m.issues.some(i=>i.kind==='stop-history-attention'&&i.accountId==='a'));
 assert.ok(review.accounts[0].warnings.some(i=>i.kind==='budget-breach'&&i.accountId==='a'));
 assert.equal(R.holdingReview(snapshot,m,'b').accounts[0].attention.length,0);
 assert.ok(!R.holdingReview(snapshot,m,'b').accounts[0].warnings.some(i=>i.accountId==='a'));
 assert.equal(review.eventStatus,'unverified');assert.equal(review.market.kind,'closing');
 assert.equal(review.accounts[0].currentAssessment,'unverified');
 const corrupt={...snapshot,stopHistory:{...snapshot.stopHistory,nextSeq:0}};
 const invalid=R.overview(corrupt,{},now);assert.equal(R.holdingReview(corrupt,invalid,'a').historyStatus,'invalid');assert.equal(R.holdingReview(corrupt,invalid,'a').accounts[0].attention.length,0);
 assert.equal(R.holdingReview(state,R.overview(state,{},now),'a').historyStatus,'unrecorded');
 // Actual portfolio summary does not drop known risk when entry is missing.
 const badEntry={...p,entry:null};
 const reg=G.summarize([badEntry],a.equity,10,a,now,[badEntry,q]);
 assert.equal(reg.risk,60000);assert.equal(reg.riskComplete,false);assert.equal(reg.accountBudget,50000);assert.equal(reg.currentAssessment,'unverified');
 assert.equal(P.assess([a,b,c],[badEntry,q],{account:'a',direction:'cash',entry:1000,stop:950,qty:100,theme:'合成'},now).status,'exceeded');
 const empty=G.summarize([],c.equity,10,c,now,[p,q]);assert.equal(empty.riskComplete,false);assert.equal(empty.accountBudget,null);
 const dup={...q,id:'p'};assert.equal(G.summarize([p],a.equity,10,a,now,[p,dup]).duplicate,true);
 assert.ok(G.summarize([p],a.equity,10,a,now,[p,q]).marketEvidence.currentConfirmed===false);
 assert.deepEqual(G.accountChoices([a,b,c]).map(x=>x.label),['同名（口座1）','同名（口座2）','同名（口座3）']);
 assert.equal(G.accountChoices([a,{...b,id:'a'},c]).length,1);
 assert.equal(Q.audit([a,b,c],[p,q],now).accounts[0].marketNotice.includes('最新価格'),true);
 console.log('PASS RC31 holding review ID scope, historical loosening, stale known risk, empty budget, market context and account choice safety');
}

// Invalid/ambiguous account cards cannot display zero counts as if checked.
{
 const now=Date.parse('2026-12-28T15:26:00+09:00'),a={id:'a',name:'合成A',equity:1000000,limit:5,themeLimit:3};
 const p={id:'p',account:'a',code:'1000',kind:'cash',entry:1000,current:1100,stop:1000,qty:100,theme:'合成',quoteObservedAt:new Date(now-1000).toISOString(),quoteSource:'manual-confirmation'};
 for(const accounts of [[a,{...a}],[{...a,id:' '}],[{...a,id:undefined}]]){
  const snapshot={accounts,positions:[p]},view=R.overview(snapshot,{},now),review=R.holdingReview(snapshot,view,null);
  assert.equal(review.unmatched,1);assert.ok(review.globalWarnings.some(i=>i.kind==='unmatched'));
  assert.ok(review.accounts.every(x=>!x.canNavigate&&x.positionCount===null&&x.registeredRisk===null&&x.warnings===null&&x.attention===null&&x.reached===null&&x.unknownStops===null));
 }
 const full={accounts:[a],positions:[p,{...p,id:'orphan',account:'missing'}]};
 const r=Q.audit([a],[p],now,full);assert.match(r.globalNotice,/紐付け未確認 1件/);
 assert.match(r.accounts[0].status,/登録条件/,'valid scoped registration does not conceal global unmatched note');
 assert.match(R.holdingReview(full,R.overview(full,{},now),'a').globalWarnings[0].label,/紐付けが不明/);
 console.log('PASS RC31 ambiguous account review totals unknown and full-scope orphan warning retained');
}

// Shared position identity validity: invalid IDs and unidentified securities
// retain calculable historical warning, but never satisfy registration checks.
{
 const G=require('./portfolio-core'),P=require('./pretrade-core'),Quality=require('./quality-core');
 const now=Date.parse('2026-12-28T15:26:00+09:00'),a={id:'all',name:'合成',equity:1000000,limit:5,themeLimit:3};
 const p={id:'p',account:'all',code:'1000',kind:'cash',entry:1000,current:1100,stop:400,qty:100,theme:'合成',quoteObservedAt:new Date(now-1000).toISOString(),quoteSource:'manual-confirmation'},order={account:'all',direction:'cash',entry:1000,stop:950,qty:100,theme:'合成'};
 for(const damaged of [{...p,id:'p\u0000'},{...p,id:' p '},{...p,id:'p'.repeat(121)},{...p,code:'',name:''},{...p,code:'不明',name:null}]){
  const e=G.holdingEvidence(a,[damaged],now),d=R.calculate([a],[damaged],10,10,now),summary=G.summarize([damaged],a.equity,10,a,now);
  assert.equal(e.complete,false);assert.equal(d.riskComplete,false);assert.equal(summary.riskComplete,false);
  assert.equal(d.totalRisk,70000);assert.equal(summary.risk,70000);assert.equal(d.byAccount[0].budgetStatus,'exceeded');assert.equal(P.assess([a],[damaged],order,now).status,'exceeded');
  assert.equal(Q.audit([a],[damaged],now).accounts[0].status,'要確認');
  assert.equal(Quality.audit({accounts:[a],positions:[damaged]},now).readiness,'要確認・未判定');
 }
 assert.equal(G.validPositionId('p'),true);assert.equal(G.validAccountId('all'),true);
 assert.equal(G.holdingEvidence(a,[p],now).complete,true);
}

// Scoped readiness retains entire-ledger duplicate identity evidence.
{
 const R=require('./readiness-core'),D=require('./dashboard-core');
 const now=Date.parse('2026-12-28T15:26:00+09:00'),a={id:'a',name:'A',equity:1000000,limit:5,themeLimit:3},b={...a,id:'b',name:'B'};
 const p={id:'p',account:'a',code:'1000',kind:'cash',entry:1000,current:1100,stop:1000,qty:100,theme:'合成',quoteObservedAt:new Date(now-1000).toISOString(),quoteSource:'manual-confirmation'},q={...p,account:'b'};
 const full={accounts:[a,b],positions:[p,q]};
 assert.equal(D.calculate([a],[p],10,10,now,full.positions).riskComplete,false);
 assert.equal(R.audit([a],[p],now,full).accounts[0].status,'要確認');
 assert.match(R.audit([a],[p],now,{accounts:[a,b],positions:[p,{...q,id:'q'}]}).accounts[0].status,/登録条件/);
}

// RC37 exact input/registered risk comparison; original values are never
// rounded into a safe determination. Everything in this fixture is synthetic.
{
 const G=require('./portfolio-core'),P=require('./pretrade-core'),D=require('./dashboard-core'),V=require('./pretrade-view-core'),B=require('./backup-core'),Batch=require('./batch-core'),Price=require('./price-update-core'),I=require('./import-core'),Risk=require('./risk'),M=Risk.money;
 const now=Date.parse('2026-12-25T03:00:00Z'),iso=new Date(now).toISOString(),a={id:'a',name:'架空A',equity:250,limit:1,themeLimit:1};
 const mk=(id,account,code='1000',kind='cash',entry=100,current=100,stop=99.9,qty=1)=>({id,account,code,name:'架空',kind,entry,current,stop,qty,theme:'X',quoteObservedAt:iso,quoteSource:'manual-confirmation',updatedAt:iso});
 const p=mk('p1','a'),order={account:'a',direction:'cash',entry:'9007199254740993',stop:'9007199254740990',qty:'1',lotSize:'1',theme:'X',shock:10};
 let r=P.assess([a],[p],order,now);assert.notEqual(r.status,'within-budget');assert.equal(r.newRisk,null);assert.equal(r.upperQty,null);assert.equal(r.complete,false);
 let s=P.assess([],[],{...order,account:'',lossBudget:'2.5'},now);assert.equal(s.status,'invalid');assert.equal(s.standaloneCap,null);
 assert.equal(BigInt(order.entry)-BigInt(order.stop),3n);assert.equal(M.decimalTicks('0.10000'),1000n);assert.equal(M.decimalTicks('1e-1'),1000n);assert.equal(M.decimalTicks('1.0000000000000000001'),null);assert.equal(M.qty('100.00000000000001'),null);
 assert.equal(M.display(9007199254740988n),'900719925474.0988');assert.equal(M.display(9007199254740987n),'900719925474.0987');
 assert.equal(M.assess(100,1,[{kind:'known',ticks:0n}]).kind,'unknown');
 const boundary={...a,equity:40};const q=mk('p2','a','1001','cash',100,100,99.7);
 r=P.assess([boundary],[p],{...order,entry:'100',stop:'99.7'},now);assert.equal(r.status,'within-budget');assert.equal(r.exceeds,false);assert.equal(r.upperQty,1);
 r=P.assess([boundary],[q],{...order,entry:'100',stop:'99.8999'},now);assert.equal(r.status,'exceeded');assert.equal(r.themeExceeds,true);
 const b={...a,id:'b',name:'架空B',equity:1000000},c={...b,id:'c',name:'架空C'},d={...b,id:'d',name:'架空D'};
 const good=mk('pa','a','1001','cash',100,100,96),bad=mk('pb','a','1002','cash','9007199254740993','9007199254740993','9007199254740990'),normal=mk('pc','b'),breach=mk('pd','c','2000','short',100000000000,200000000000,100000000000,100),legacy=mk('pe','d','3000','cash',100.12345,100.12345,95,100);
 const all=[good,bad,normal,breach,legacy],accounts=[a,b,c,d],before=JSON.stringify({accounts,all});
 const dashboard=D.calculate(accounts,all,10,10,now);
 assert.equal(dashboard.riskComplete,false);assert.equal(dashboard.byAccount[0].budgetStatus,'exceeded');assert.equal(dashboard.byAccount[0].riskComplete,false);
 assert.equal(dashboard.byAccount[1].riskComplete,true);assert.equal(dashboard.byAccount[1].budgetStatus,'reference');
 assert.equal(dashboard.byAccount[2].breached,1);assert.equal(dashboard.byAccount[2].riskComplete,false);assert.equal(dashboard.byAccount[3].riskComplete,false);
 const summary=G.summarizeRegistered(a,all,10,now);assert.equal(summary.budgetStatus,'exceeded');assert.equal(summary.riskComplete,false);
 r=P.assess(accounts,all,{...order,entry:'100',stop:'99.7'},now);assert.equal(r.status,'exceeded');assert.equal(r.upperQty,null);
 r=P.assess(accounts,all,order,now);assert.equal(V.summarize(r,null,'cash').kind,'exceeded');assert.equal(r.upperQty,null);assert.equal(JSON.stringify({accounts,all}),before);
 const basis=M.costBasis([{entry:1000,qty:1},{entry:1001,qty:2}]);assert.equal(M.meanForDisplay(basis),1000+2/3);assert.equal(M.atStop(basis,1000,'long'),-20000n);assert.equal(M.atStop(basis,1002,'short'),-40000n);
 const add=Risk.addComparison(1000,1,1001,2,1000,'buy',999);assert.equal(add.loss,2);assert.equal(add.total,3);assert.equal(add.avg,1000+2/3);
 const source='保有証券\n架空\n1000 現物 特定\n保有数量 100株\n取得単価 100.0000000000000001円\n現在値 90円';
 assert.ok(Batch.parseExplicitSource(source,'cash').issues.length);assert.equal(Batch.parseExplicitSource(source,'cash').rows.length,0);
 assert.equal(Price.parseQuotes('1000,100.0000000000000001',[p],'a').valid,false);
 assert.ok(I.validatePosition({code:'1000',kind:'cash',entry:'100.0000000000000001',current:100,qty:1}).length);
 assert.throws(()=>B.parseRaw('{"positions":[{"entry":100.0000000000000001}]}'),/丸め/);
 assert.equal(B.parseRaw('{"positions":[{"entry":100.12345}]}').positions[0].entry,100.12345);
 assert.equal(B.parseRaw('{"note":"\\"entry\\":100.0000000000000001","entry":100}').entry,100);
 console.log('PASS RC37 exact monetary range, raw lexical gate, four accounts/known exceed/quantity caps, prior aggregate arithmetic, restore raw preservation');
}

// RC37-R2 independent counterexamples. No real account or actual prices.
{
 const A=require('node:assert/strict'),Risk=require('./risk'),M=Risk.money,B=require('./backup-core'),Price=require('./price-update-core'),Batch=require('./batch-core'),I=require('./import-core'),H=require('./holding-reduction-core'),D=require('./dashboard-core'),P=require('./pretrade-core'),S=require('./pretrade-stress'),Adjust=require('./pretrade-adjust'),V=require('./pretrade-view-core');
 const raw='900719925474.0987';
 A.equal(M.decimalTicks(raw),9007199254740987n);A.equal(M.decimalTicks(Number(raw)),9007199254740988n);A.equal(M.storableMoney(raw),false);
 A.equal(M.storableMoney('123.4567'),true);A.equal(M.numberPreserves('1.00000e2'),true);A.equal(M.numberPreserves('100.12345'),true);A.equal(M.numberPreserves('100.0000000000000001'),false);
 A.throws(()=>B.parseRaw('{"entry":'+raw+'}'),/丸め/);
 A.throws(()=>B.parseRaw('{"entry":100.123456789000000000001}'),/丸め/);
 A.equal(B.parseRaw('{"entry":100.12345}').entry,100.12345);
 A.equal(Price.parseQuotes('5803,'+raw,[{id:'p',account:'a',code:'5803'}],'a').valid,false);
 A.equal(I.validatePosition({code:'5803',kind:'cash',entry:raw,current:'100',qty:1}).length>0,true);
 A.equal(Batch.parseExplicitSource('保有証券\n架空\n5803 現物 特定\n保有数量1株\n取得単価 '+raw+'円\n現在値 100円','cash').rows.length,0);
 const now=Date.parse('2026-12-25T03:00:00Z'),iso=new Date(now).toISOString();
 const a={id:'a',name:'架空',equity:800000000000.0001,limit:90.0001,themeLimit:90.0001},p={id:'p',account:'a',code:'5803',name:'架空',kind:'cash',entry:720000800001.0001,current:720000800001.0001,stop:1,qty:1,theme:'X',quoteObservedAt:iso,quoteSource:'manual-confirmation',updatedAt:iso};
 const h=H.assess({accounts:[a],positions:[p],reductions:[],accountId:'a',now,shock:10,holdingsConfirmed:true});
 A.equal(h.valid,true);A.equal(h.complete,true);A.equal(h.before.budget.status,'hypothetical-exceeded');A.equal(h.after.budget.status,'hypothetical-exceeded');A.equal(h.themes[0].before.status,'hypothetical-exceeded');
 A.equal(H.assess({accounts:[a],positions:[p],reductions:[{positionId:'p',qty:1}],accountId:'a',now,shock:10,holdingsConfirmed:true}).after.budget.status,'hypothetical-within-as-of');
 A.equal(Risk.position(a.equity,a.limit,p.entry,1,p.entry+1,1,'buy').qty,0);
 A.equal(Risk.position(1000000,2,1234.5678,1234.5678*.97,1400,100,'buy',{stopPercent:'3',plannedQty:'100'}).plannedLoss,3703.7034);
 A.equal(Risk.position(1000000,2,1000,950,1100,100,'buy',{budgetYen:'10000',plannedQty:'300'}).qty,200);
 A.equal(Risk.position(1000000,2,1000,1050,900,100,'sell',{budgetYen:'10000',plannedQty:'300'}).plannedExceeds,true);
 const proximity=D.stopProximity([a],[{...p,current:100,stop:'92.999999999999'}],'7',now).rows[0];
 A.equal(proximity.status,'outside');A.equal(proximity.precisionUnverified,true);
 const q={...p,id:'q',current:100,entry:100,stop:99.9};
 const b={...a,equity:40,limit:1,themeLimit:1},order={account:'a',direction:'cash',entry:'100',stop:'99.7',qty:1,lotSize:1,theme:'X',gapRate:0};
 const r=P.assess([b],[q],order,now),gap=S.gap(order,0);
 A.equal(r.status,'within-budget');A.equal(Adjust.gapCap(r,1,gap),1);
 A.equal(Adjust.scenarios(r,1,gap)[0].over,false);A.equal(Adjust.scenarios(r,1,gap)[0].gapOver,false);
 const more=S.gap(order,'0.0001');A.equal(Adjust.gapCap(r,1,more),0);A.equal(V.focus(r,null,more,'cash').issues.some(x=>x.title.includes('急落時の仮定損失で予算超過')),true);
 console.log('PASS RC37 R2 independently reproduced raw roundtrip, reduction/standalone cap false-within, exact derived percentage, gap cap/alerts and 12dp observation');
}


// RC40 compact two-slot representatives: same highest rank only, full list
// unchanged; unassigned or duplicated IDs never become a registered account.
{
 const rows=[{rank:0,accountId:'a',label:'A margin'},{rank:0,accountId:'a',label:'A stop'},{rank:0,accountId:'b',label:'B stop'},{rank:0,accountId:'c',label:'C stop'},{rank:1,accountId:'d',label:'D budget'},{rank:1,accountId:null,label:'global'}];
 const accounts=['a','b','c','d'].map(id=>({id})),before=JSON.stringify(rows),r=R.compactPriority(rows,accounts);
 assert.deepEqual(r.primary,[rows[0],rows[2]]);assert.deepEqual(r.urgent,{rank:0,count:4,accountCount:3,unassigned:0,hidden:2});assert.equal(JSON.stringify(rows),before);
 const only=R.compactPriority([rows[0],rows[1],rows[4]],accounts);assert.deepEqual(only.primary,[rows[0],rows[1]],'no lower rank substitution');
 const global={rank:0,accountId:null,label:'global fatal'};
 assert.deepEqual(R.compactPriority([global,rows[0],rows[2]],accounts).primary,[global,rows[0]]);
 const duplicate=R.compactPriority(rows,[...accounts,{id:'b'}]);assert.deepEqual(duplicate.primary,[rows[0],rows[3]]);assert.equal(duplicate.urgent.unassigned,1);assert.equal(duplicate.urgent.accountCount,2);
 const rank1=R.compactPriority([{...rows[0],rank:1},{...rows[1],rank:1},rows[4]],accounts);assert.equal(rank1.primary[1],rows[4]);assert.equal(rank1.urgent.rank,1);
 assert.deepEqual(R.compactPriority([{rank:2,accountId:'a'}],accounts),{primary:[{rank:2,accountId:'a'}],urgent:null});assert.deepEqual(R.compactPriority([],accounts),{primary:[],urgent:null});
 console.log('PASS RC40 compact equal-rank account diversity, severity order, hidden urgent counts, no invented account or mutation');
}
