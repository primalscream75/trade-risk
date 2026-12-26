'use strict';
const A=require('node:assert/strict'),P=require('./pretrade-core'),G=require('./portfolio-core'),Q=require('./quality-core'),R=require('./readiness-core'),D=require('./dashboard-core'),H=require('./home-core'),J=require('./pretrade-adjust');
const now=Date.now(),stamp=new Date(now).toISOString();
const ac=id=>({id,name:id,equity:1e6,limit:5,themeLimit:5});
const a={...ac('a'),margin:{principal:500000,effective:500000,collateral:0,threshold:20},marginUpdatedAt:stamp};
const others=['b','c','d'].map(ac);
const holding=id=>({id:'p'+id,account:id,name:'検証銘柄'+id,kind:'cash',qty:100,entry:1000,current:1100,stop:950,theme:id==='a'?'テーマA':'テーマB',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation'});
const holdings=['a','b','c','d'].map(holding),accounts=[a,...others],order={account:'a',direction:'cash',entry:1000,stop:950,qty:100,theme:'テーマA'};
A.equal(G.creditCoverage(a,holdings).missing,true);
A.equal(P.assess(accounts,holdings,order,now).status,'unverified');
A.equal(J.scenarios(P.assess(accounts,holdings,order,now),100,{loss:10000}).length,0);
A.equal(G.summarize([holdings[0]],a.equity,10,a).riskComplete,false);
A.equal(G.summarize([holdings[0]],a.equity,10,a).coverageMissing,true);
A.equal(G.marginGate(a,holdings,now).valid,false);
A.ok(G.marginGate(a,holdings,now).reason.includes('信用建玉が未登録'));
const q=Q.audit({accounts,positions:holdings},now);
A.equal(q.errors,1);A.ok(q.issues.some(x=>x.scope==='a'&&x.severity==='error'&&x.msg.includes('信用建玉が未登録')));
A.ok(q.accountReports.find(x=>x.name==='a').coverageMissing);A.ok(q.accountReports.filter(x=>x.name!=='a').every(x=>!x.coverageMissing));
A.equal(q.readiness,'要確認・未判定');
const r=R.audit(accounts,holdings,now).accounts;
A.equal(r[0].status,'要確認');A.ok(r[0].messages.some(x=>x.includes('信用建玉が未登録')));
A.ok(r.slice(1).every(x=>x.status.includes('登録条件を満たす')));
const h=H.summarize({accounts,positions:holdings},now);A.equal(h.status,'入力データに問題あり');A.ok(h.accounts.find(x=>x.id==='a').needsReview);A.ok(!h.accounts.find(x=>x.id==='b').needsReview);
const d=D.calculate(accounts,holdings);A.equal(d.riskComplete,false);A.equal(d.coverageMissing,1);A.equal(d.totalRisk,60000);A.equal(d.byAccount[0].coverageMissing,true);A.ok(d.byAccount[0].margin&&!d.byAccount[0].margin.valid);A.ok(d.byAccount.slice(1).every(x=>!x.coverageMissing));A.ok(d.themes.every(t=>t.coverageMissing),'unknown missing credit themes taint all theme totals in current scope');
const isolated=D.calculate([others[0]],[holdings[1]]);A.equal(isolated.riskComplete,true);A.equal(isolated.coverageMissing,0);A.ok(isolated.themes.every(t=>!t.coverageMissing));
A.equal(P.assess(accounts,holdings,{...order,account:'b',theme:'テーマB'},now).status,'within-budget');
const over=P.assess(accounts,holdings,{...order,qty:1000},now);A.equal(over.status,'exceeded');A.equal(over.complete,false);
for(const account of [{...a,margin:null,reconciliationEvidence:{count:1}},{...a,margin:{principal:0},reconciliationEvidence:{principal:500000}},{...a,margin:{principal:'500000'}}]){A.equal(G.creditCoverage(account,holdings).missing,true);A.equal(D.calculate([account],[holdings[0]]).riskComplete,false);}
const zero={...a,margin:{...a.margin,principal:0},reconciliationEvidence:{count:0,principal:0}};
A.equal(G.creditCoverage(zero,holdings).missing,false);A.equal(D.calculate([zero],[holdings[0]]).riskComplete,true);A.equal(P.assess([zero],holdings,order,now).status,'within-budget');
A.equal(G.creditCoverage({...a,margin:{principal:true}},holdings).missing,false,'boolean is not positive credit evidence');
A.equal(G.creditCoverage(a,[{...holdings[0],kind:'short'}]).missing,false,'registered credit rows handled by existing verification gate');
console.log('PASS shared credit coverage, 4-account isolation, all themes, readiness/quality/home, known overbudget and zero-credit preservation');

// Same valid credit row: each screen must reject any impossible/future,
// expired, mismatched or not-yet-reconciled evidence, without mixing accounts.
const credit={...holdings[0],kind:'long',current:1100,entry:1000,qty:100};
const verified={...a,margin:{...a.margin,principal:100000},reconciledAt:stamp,reconciliationEvidence:{source:'manual-comparison',verifiedAt:stamp,count:1,principal:100000}};
const checkAll=(x,expected)=>{
 const positions=[credit,...holdings.slice(1)],as=[x,...others],gate=G.creditReconciliation(x,positions,now);
 A.equal(gate.valid,expected);
 A.equal(P.assess(as,positions,order,now).complete,expected);
 A.equal(G.marginGate(x,positions,now).valid,expected);
 A.equal(G.summarize([credit],x.equity,10,x,now).riskComplete,expected);
 A.equal(require('./pretrade-margin').calculate(x,positions,{...order,direction:'long',shock:10},now).valid,expected);
 const dash=D.calculate(as,positions,10,10,now);A.equal(dash.riskComplete,expected);A.equal(dash.byAccount[0].reconcileMissing,!expected);A.ok(dash.byAccount.slice(1).every(y=>!y.reconcileMissing));
 A.equal(R.audit(as,positions,now).accounts[0].status.includes('登録条件を満たす'),expected);
 A.equal(Q.audit({accounts:as,positions},now).warnings===0,expected);
 A.equal(P.assess(as,positions,{...order,account:'b',theme:'テーマB'},now).complete,true);
};
checkAll(verified,true);
const future=new Date(now+3600000).toISOString(),old=new Date(now-86400000).toISOString(),tNow=new Date(now+1).toISOString();
for(const t of [future,tNow,old]){
 checkAll({...verified,reconciledAt:t,reconciliationEvidence:{...verified.reconciliationEvidence,verifiedAt:t}},false);
 checkAll({...verified,marginUpdatedAt:t},false);
}
checkAll({...verified,reconciliationEvidence:{...verified.reconciliationEvidence,count:2}},false);
checkAll({...verified,reconciliationEvidence:{...verified.reconciliationEvidence,principal:120000}},false);
checkAll({...verified,margin:{...verified.margin,principal:130000}},false);
checkAll({...verified,reconciledAt:null,reconciliationEvidence:null},false);
console.log('PASS common reconciliation future/24h/count/principal/timestamp gates across all screens');

// Explicit malformed/unknown credit documents are not evidence of zero rows.
const badZeroDocs=[
 {...ac('a'),margin:{principal:-1}}, {...ac('a'),margin:{principal:'不明'}},
 {...ac('a'),margin:{principal:true}}, {...ac('a'),margin:{principal:null}},
 {...ac('a'),margin:{}}, {...ac('a'),margin:{principal:''}}, {...ac('a'),margin:{principal:[]}},
 {...ac('a'),margin:{principal:'0x0'}}, {...ac('a'),margin:{principal:Infinity}},
 {...ac('a'),reconciliationEvidence:{count:-1,principal:0}},
 {...ac('a'),reconciliationEvidence:{count:0,principal:'不明'}},
 {...ac('a'),reconciliationEvidence:{count:0}}, {...ac('a'),reconciliationEvidence:{principal:0}},
 {...ac('a'),reconciliationEvidence:{count:false,principal:0}}, {...ac('a'),reconciliationEvidence:[]}
];
for(const account of badZeroDocs){
 const as=[account,...others],gate=G.creditReconciliation(account,holdings,now),p=P.assess(as,holdings,order,now);
 A.equal(gate.valid,false);A.equal(gate.missing,false);A.ok(gate.reasons[0].includes('不明・不正'));
 A.equal(p.status,'unverified');A.equal(p.complete,false);A.equal(J.scenarios(p,100,{loss:10000}).length,0);
 A.equal(P.assess(as,holdings,{...order,direction:'short',stop:1050},now).status,'unverified');
 A.equal(G.summarize([holdings[0]],account.equity,10,account,now).riskComplete,false);
 A.equal(G.marginGate(account,holdings,now).valid,false);
 A.equal(D.calculate(as,holdings,10,10,now).riskComplete,false);
 A.equal(R.audit(as,holdings,now).accounts[0].status,'要確認');
 A.equal(Q.audit({accounts:as,positions:holdings},now).readiness,'要確認・未判定');
 A.ok(H.summarize({accounts:as,positions:holdings},now).accounts.find(x=>x.id==='a').needsReview);
 A.equal(P.assess(as,holdings,{...order,account:'b',theme:'テーマB'},now).status,'within-budget');
 const over=P.assess(as,holdings,{...order,qty:1000},now);A.equal(over.status,'exceeded');A.equal(over.complete,false);
}
for(const account of [ac('a'),{...ac('a'),margin:null,reconciliationEvidence:null},{...ac('a'),margin:{principal:0}},{...ac('a'),margin:{principal:'0'},reconciliationEvidence:{count:0,principal:0}}]){
 A.equal(G.creditReconciliation(account,holdings,now).valid,true);
 A.equal(P.assess([account,...others],holdings,order,now).status,'within-budget');
}
console.log('PASS malformed zero-credit documents fail closed across surfaces and preserve explicit zero/absent legacy, other account and known exceed');
// Exercise the exact invalidate helper used by the actual portfolio handlers.
const vm=require('node:vm'),fs=require('node:fs'),portfolioSrc=fs.readFileSync('portfolio.js','utf8');
const start=portfolioSrc.indexOf('const invalidateReconciliation='),end=portfolioSrc.indexOf(';let committed=',start);
A.ok(start>=0&&end>start);
const helper=portfolioSrc.slice(start,end);
for(const ev of [{count:1,principal:500000},{count:-1,principal:'不明'}]){
 const account={...ac('a'),margin:null,reconciledAt:stamp,reconciliationEvidence:ev},state={accounts:[account,...others],positions:holdings};
 vm.runInNewContext(helper+';invalidateReconciliation("a");',{state,Portfolio:G});
 A.equal(account.reconciledAt,null);A.deepEqual(account.reconciliationEvidence,ev);
 A.equal(P.assess(state.accounts,holdings,order,now).status,'unverified');A.equal(D.calculate(state.accounts,holdings,10,10,now).riskComplete,false);
 A.throws(()=>require('./backup-core').make({accounts:state.accounts,positions:holdings},null),/信用資料/);
}
const zeroDated={...ac('a'),margin:{principal:0,effective:50000,collateral:0,threshold:20},marginUpdatedAt:stamp,reconciledAt:stamp,reconciliationEvidence:{count:0,principal:0,verifiedAt:stamp,source:'manual-comparison'}};
A.equal(G.creditReconciliation(zeroDated,holdings,now).valid,true);
vm.runInNewContext(helper+';invalidateReconciliation("a");',{state:{accounts:[zeroDated,...others],positions:holdings},Portfolio:G});
A.equal(G.creditReconciliation(zeroDated,holdings,now).valid,false,'ordinary edit invalidates dated zero confirmation');
A.deepEqual(zeroDated.reconciliationEvidence,{count:0,principal:0,verifiedAt:stamp,source:'manual-comparison'});
A.equal(P.assess([zeroDated,...others],holdings,order,now).status,'unverified');
const restored=JSON.parse(require('./backup-core').prepare(require('./backup-core').make({accounts:[zeroDated,...others],positions:holdings},null))['trade-risk-portfolio-v1']);
A.equal(restored.accounts[0].reconciledAt,null);A.equal(restored.accounts[0].reconciliationEvidence.count,0);
A.equal(G.creditReconciliation(restored.accounts[0],holdings,now).valid,false,'restore does not turn prior explicit zero into unverified old legacy zero');
console.log('PASS real portfolio invalidation retains positive/invalid historical evidence and expires dated zero through restore');

// RC22 independent review: the previous margin or the last registered credit
// row can disappear even without a reconciliationEvidence object. Preserve
// the historical requirement before mutating either, and scope it by account.
const markerA={...ac('a'),margin:{principal:500000,effective:100000,collateral:0,threshold:20},reconciliationEvidence:null};
const markerOther={...ac('b')};
const markerState={accounts:[markerA,markerOther,...others.slice(1)],positions:holdings.map(p=>({...p}))};
vm.runInNewContext(helper+';invalidateReconciliation("a");',{state:markerState,Portfolio:G});
markerA.margin={principal:0,effective:100000,collateral:0,threshold:20};
A.equal(markerA.creditHistoryRequired,true);A.equal(Object.hasOwn(markerOther,'creditHistoryRequired'),false);
A.equal(P.assess(markerState.accounts,markerState.positions,order,now).status,'unverified');
A.equal(D.calculate(markerState.accounts,markerState.positions,10,10,now).riskComplete,false);
A.throws(()=>require('./backup-core').make(markerState,null),/信用資料/);
A.equal(P.assess(markerState.accounts,markerState.positions,{...order,account:'b',theme:'テーマB'},now).status,'within-budget');
const markerB={...ac('a')},markerState2={accounts:[markerB,...others],positions:[...holdings,{...holdings[0],id:'last-credit',kind:'long',name:'合成信用'}]};
vm.runInNewContext(helper+';invalidateReconciliation("a");state.positions=state.positions.filter(y=>y.id!=="last-credit");',{state:markerState2,Portfolio:G});
A.equal(markerB.creditHistoryRequired,true);A.equal(P.assess(markerState2.accounts,markerState2.positions,order,now).status,'unverified');
A.throws(()=>require('./backup-core').make(markerState2,null),/信用資料/);
const malformedMargin={...ac('a'),margin:{principal:'不明'}};
G.invalidateReconciliation(malformedMargin,holdings,now);malformedMargin.margin={principal:0};
A.equal(malformedMargin.creditHistoryRequired,true);A.equal(G.creditReconciliation(malformedMargin,holdings,now).valid,false);
const withCredit={...verified,creditHistoryRequired:true},creditPositions=[credit,...holdings.slice(1)];
A.equal(G.creditReconciliation(withCredit,creditPositions,now).valid,false,'historical marker cannot be overridden by old current-looking evidence');
const withCreditBackup=require('./backup-core').make({accounts:[withCredit,...others],positions:creditPositions},null);
const withCreditRestored=JSON.parse(require('./backup-core').prepare(withCreditBackup)['trade-risk-portfolio-v1']);
A.equal(withCreditRestored.accounts[0].creditHistoryRequired,true,'restored credit row retains marker');
A.equal(withCreditRestored.accounts[0].reconciliationEvidence,null);
const explicitZeroString={...ac('a'),margin:{principal:0,effective:100000,collateral:0,threshold:20},reconciledAt:old,marginUpdatedAt:old,reconciliationEvidence:{source:'manual-comparison',count:'0',principal:'0',verifiedAt:old}};
A.equal(G.creditReconciliation(explicitZeroString,holdings,now).zeroConfirmationStale,true);
const stringRestored=JSON.parse(require('./backup-core').prepare(require('./backup-core').make({accounts:[explicitZeroString,...others],positions:holdings},null))['trade-risk-portfolio-v1']);
A.equal(stringRestored.accounts[0].reconciliationEvidence.count,0);A.equal(stringRestored.accounts[0].reconciliationEvidence.principal,0);
A.equal(G.creditReconciliation(stringRestored.accounts[0],holdings,now).valid,false,'restore of accepted string zero remains stale, not old legacy zero');
console.log('PASS historic credit marker survives margin replacement, last row deletion, malformed evidence and restore; dated string zero canonicalized');
