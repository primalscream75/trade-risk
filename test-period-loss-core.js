'use strict';
const A=require('node:assert/strict'),M=require('./period-loss-core');
const now=Date.parse('2026-12-26T14:30:00+09:00'),iso=t=>new Date(t).toISOString(),today=M.dateJST(now),ids=['a','b','c','d'];
A.equal(today,'2026-12-26');
A.deepEqual(M.weekDates(now),['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26']);
A.deepEqual(M.weekDates(Date.parse('2027-01-01T00:00:00+09:00')),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01']);
A.deepEqual(M.weekDates(Date.parse('2026-12-28T00:00:00+09:00')),['2026-12-28']);
A.equal(M.dateJST(Date.parse('2026-12-25T14:59:59.999Z')),'2026-12-25');
A.equal(M.dateJST(Date.parse('2026-12-25T15:00:00.000Z')),'2026-12-26');
const aLimit={day:20000,week:50000,themes:{'半導体':{day:12000,week:20000},'AI':{day:15000,week:40000}}};
let state=M.setLimits(M.empty(),ids,'a',aLimit).state;
A.ok(state);A.equal(M.setLimits(state,ids,'a',{...aLimit,day:0}).valid,false,'explicit invalid limit is not silently defaulted');
A.equal(M.setLimits(state,ids,'missing',aLimit).valid,false);
const snap=(date,loss,opts={})=>({accountId:'a',dateJST:date,loss,scope:date===today?'through':'closed',basis:'gross-loss',observedAt:date===today?iso(now-60000):new Date(date+'T20:00:00+09:00').toISOString(),themesComplete:true,themeLosses:{},...opts});
const put=(s,x)=>{const r=M.upsert(s,ids,x,now);A.ok(r.valid,r.reason);return r.state;};
for(const d of M.weekDates(now).slice(0,-1))state=put(state,snap(d,d==='2026-12-21'?15000:0,{scope:d==='2026-12-21'?'closed':'none',themeLosses:d==='2026-12-21'?{'半導体':5000,'AI':5000}:{}}));
state=put(state,snap(today,8000,{themeLosses:{'半導体':5000,'AI':5000}}));
const openRisk={accountId:'a',complete:true,existingRisk:9000,newRisk:4000,themeBreakdown:[{name:'半導体',risk:4000},{name:'AI',risk:4500}],gapLoss:999999};
const makeInput=(ledger=state,extra={})=>({ledger,accountIds:ids,accountId:'a',now,openRisk,positionsAfterRealizedConfirmed:true,orderThemes:['半導体','AI'],...extra});
const assess=(ledger=state,extra={})=>M.assess(makeInput(ledger,extra));
let r=assess();
A.equal(r.account.day.realizedLoss,8000);A.equal(r.account.day.realizedRemaining,12000);A.equal(r.account.day.futureRisk,13000);A.equal(r.account.day.combinedLoss,21000);
A.equal(r.account.day.realizedStatus,'within-as-of');A.equal(r.account.day.combinedStatus,'hypothetical-exceeded');
A.equal(r.account.week.realizedLoss,23000);A.equal(r.account.week.combinedLoss,36000);A.equal(r.account.week.combinedStatus,'hypothetical-within-as-of');
A.equal(r.themes.find(x=>x.theme==='半導体').day.realizedLoss,5000);A.equal(r.themes.find(x=>x.theme==='AI').day.realizedLoss,5000);A.equal(r.account.day.realizedLoss,8000,'tag overlap never sums into account');
A.equal(r.themes.find(x=>x.theme==='半導体').day.futureRisk,8000);A.equal(r.themes.find(x=>x.theme==='AI').day.futureRisk,8500);
A.equal(r.themes.find(x=>x.theme==='半導体').day.combinedStatus,'hypothetical-exceeded');
A.equal(state.snapshots[M.key('a',today)].loss,8000,'assess pure');A.equal(openRisk.gapLoss,999999,'gap scenario not mixed into futureRisk');
// Correction replaces a date, not appends/increments.
const corrected=put(state,snap(today,6000,{observedAt:iso(now-1000),themeLosses:{'半導体':5500,'AI':5500}}));
A.equal(Object.keys(corrected.snapshots).length,6);
A.equal(assess(corrected).account.day.realizedLoss,6000);
A.equal(assess(corrected).account.week.realizedLoss,21000);
A.equal(M.upsert(corrected,ids,snap(today,7000,{observedAt:iso(now-60000)}),now).valid,false,'stale correction blocked');
A.equal(state.snapshots[M.key('a',today)].loss,8000,'original ledger immutable');
// Missing dates vs explicit zero, prior through-only vs end-of-day confirmation.
const missing={...state,snapshots:{...state.snapshots}};delete missing.snapshots[M.key('a','2026-12-24')];r=assess(missing);
A.equal(r.account.week.realizedLoss,null);A.equal(r.account.week.knownLoss,23000);A.ok(r.account.week.missingDates.includes('2026-12-24'));A.equal(r.account.week.realizedRemaining,null);
const emptyToday={...state,snapshots:{...state.snapshots}};delete emptyToday.snapshots[M.key('a',today)];r=assess(emptyToday);A.equal(r.account.day.knownLoss,null);A.equal(r.account.day.realizedLoss,null);A.equal(r.account.day.combinedLoss,null);
const zero=put(state,snap(today,0,{scope:'none',themeLosses:{},themesComplete:false}));A.equal(assess(zero).account.day.realizedLoss,0);A.equal(assess(zero).themes[0].day.realizedLoss,0);
// Period over despite incomplete ledger, known loss only never hidden.
const over=put(missing,snap(today,60000,{scope:'incomplete',themesComplete:false}));r=assess(over);A.equal(r.account.day.realizedLoss,null);A.equal(r.account.day.realizedStatus,'exceeded');A.equal(r.account.week.realizedStatus,'exceeded');A.equal(r.account.day.combinedStatus,'hypothetical-exceeded-partial');
r=assess(state,{requiredObservedAt:iso(now-1000)});A.equal(r.account.day.realizedLoss,null);A.equal(r.account.day.knownLoss,8000);A.equal(r.account.day.combinedLoss,null);
r=assess(put(state,snap(today,null,{scope:'incomplete',basis:'unknown',themesComplete:false})));A.equal(r.account.day.knownLoss,null);A.equal(r.account.day.realizedStatus,'unverified');
A.equal(M.upsert(state,ids,snap(today,-1),now).valid,false);A.equal(M.upsert(state,ids,snap(today,Infinity),now).valid,false);A.equal(M.upsert(state,ids,snap(today,'0'),now).valid,false);
A.equal(M.upsert(state,ids,snap('2026-02-30',0),now).valid,false);A.equal(M.upsert(state,ids,snap('2026-12-27',0,{observedAt:iso(now+DAY())}),now).valid,false);
A.equal(M.upsert(state,ids,snap(today,0,{observedAt:iso(now+1)}),now).valid,false);
A.equal(M.upsert(state,ids,snap(today,10,{themeLosses:{'半導体':11}}),now).valid,false);
A.equal(M.upsert(state,ids,snap(today,10,{scope:'none'}),now).valid,false);
const part=put(state,snap(today,8000,{themesComplete:false,themeLosses:{'AI':5000}}));r=assess(part);A.equal(r.account.day.realizedLoss,8000);A.equal(r.themes.find(t=>t.theme==='半導体').day.realizedLoss,null);A.equal(r.themes.find(t=>t.theme==='AI').day.knownLoss,5000);A.equal(r.themes.find(t=>t.theme==='AI').day.realizedLoss,null);
// Future risk gate: realized unchanged when holdings/reconciliation incomplete.
for(const extra of [{positionsAfterRealizedConfirmed:false},{openRisk:{...openRisk,complete:false}},{openRisk:{...openRisk,accountId:'b'}},{openRisk:{...openRisk,newRisk:Infinity}}]){
 r=assess(state,extra);A.equal(r.account.day.realizedLoss,8000);A.equal(r.account.day.futureRisk,null);A.equal(r.account.day.combinedLoss,null);
}
const b=put(state,snap(today,99999,{accountId:'b'}));A.equal(assess(b).account.day.realizedLoss,8000);
r=assess(b,{accountId:'b',openRisk:{...openRisk,accountId:'b'}});A.equal(r.account.day.realizedLoss,99999);A.equal(r.account.day.realizedStatus,'unconfigured');
A.equal(M.assess({...makeInput(),accountId:'no'}).valid,false);
r=assess(null);A.equal(r.ledgerRecognized,false);A.equal(r.account.day.realizedLoss,null);
const dup={...state,snapshots:{...state.snapshots,alias:snap(today,8000)}};A.equal(assess(dup).account.day.realizedLoss,null);A.equal(M.upsert(dup,ids,snap(today,7000),now).valid,false);
const malformed={...state,snapshots:{...state.snapshots,[M.key('a',today)]:snap(today,60000,{themeLosses:{'AI':99999}})}};A.equal(assess(malformed).account.day.realizedStatus,'exceeded');A.equal(assess(malformed).themes.find(x=>x.theme==='AI').day.realizedLoss,null);
const huge=put(put(state,snap('2026-12-21',Number.MAX_SAFE_INTEGER,{themeLosses:{}})),snap(today,100,{themeLosses:{}}));r=assess(huge);A.equal(r.account.week.overflow,true);A.equal(r.account.week.realizedStatus,'exceeded');
A.equal(assess(state,{now:Date.parse('2026-12-28T00:00:00+09:00')}).account.week.realizedLoss,null);
console.log('PASS period loss: JST day/week, gross/forecast separation, limits, replacement, missing/explicit zero, stale/invalid, themes, scope, overrun and overflow');
function DAY(){return 86400000;}

// Existing PretradeCore shape, no second risk formula in period budget.
// In local isolated model prove against RC6 code path supplied by env.
const RC6=require(require('node:path').join(process.env.RC6_CORE_ROOT||__dirname,'pretrade-core.js'));
const baseStamp=iso(now-60*1000),account={id:'a',name:'合成口座',equity:1000000,limit:5,themeLimit:3};
const holdings=[{id:'p1',account:'a',code:'1000',name:'検証1000',kind:'cash',qty:100,entry:1000,current:1100,stop:1010,theme:'半導体、AI',quoteObservedAt:baseStamp,quoteSource:'manual-confirmation',updatedAt:baseStamp}];
const order={account:'a',direction:'cash',entry:1000,stop:960,qty:100,theme:'半導体、AI'};
const real=RC6.assess([account],holdings,order,now);
A.equal(real.complete,true);A.equal(real.newRisk,4000);A.equal(real.existingRisk,9000);
r=assess(state,{openRisk:{...real,accountId:'a'},orderThemes:['半導体','AI']});
A.equal(r.account.day.combinedLoss,21000);
A.equal(r.themes.find(x=>x.theme==='半導体').day.futureRisk,13000);
A.equal(r.themes.find(x=>x.theme==='AI').day.futureRisk,13000);
r=assess(state,{openRisk:{...real,accountId:'a'},orderThemes:[]});
A.equal(r.themes[0].day.futureRisk,null,'unknown order themes cannot omit planned risk');
r=assess(state,{openRisk:{...real,accountId:'a',themeBreakdown:[{name:'半導体',risk:9500}]},orderThemes:['半導体']});
A.equal(r.themes.find(x=>x.theme==='半導体').day.futureRisk,null,'invalid theme open risk cannot exceed account');
const pastPartial=put(state,snap('2026-12-23',2000,{scope:'through'}));r=assess(pastPartial);
A.equal(r.account.week.realizedLoss,null);A.equal(r.account.week.knownLoss,25000);A.ok(r.account.week.missingDates.includes('2026-12-23'));
A.equal(M.upsert(state,ids,snap(today,8000,{observedAt:'2026-12-25T14:00:00.000Z'}),now).valid,false,'confirmation predating JST date rejected');
A.equal(M.upsert(state,ids,snap(today,0,{observedAt:'2026-02-30T12:00:00.000Z'}),now).valid,false,'invalid calendar timestamp rejected');
console.log('PASS exact RC6 existing-risk interface, prior incomplete day, theme coverage integrity');
