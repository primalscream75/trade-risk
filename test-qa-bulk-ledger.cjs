'use strict';
// Synthetic, read-only RC39 bulk audit; no network, browser or real account.
const A=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const D=require('./dashboard-core'),P=require('./portfolio-core'),T=require('./pretrade-core'),L=require('./period-loss-core'),U=require('./price-update-core'),H=require('./holding-reduction-core');
const now=Date.parse('2026-12-28T10:30:00+09:00'),stamp=new Date(now-1000).toISOString(),old=new Date(now-86400000-1).toISOString();
const ids=['a','b','c','d'],day=L.dateJST(now);
function fixture(n){
 const accounts=ids.map(id=>({id,name:'合成'+id,equity:100000,limit:5,themeLimit:3}));
 const positions=Array.from({length:n},(_,i)=>{
  const a=i%4,j=Math.floor(i/4),kind=['cash','long','short'][j%3],sign=kind==='short'?-1:1;
  const entry=1000+10*j,current=entry+10*sign,stop=current-50*sign;
  return {id:'synthetic-'+i,account:ids[a],name:'合成'+j,code:String(1000+j),kind,entry,current,stop,qty:10+10*(j%3),theme:j%4===0?'AI':j%4===1?'半導体、AI':'半導体',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation'};
 });
 let ledger=L.empty();
 for(const a of accounts){
  const credit=positions.filter(p=>p.account===a.id&&p.kind!=='cash'),principal=credit.reduce((s,p)=>s+p.entry*p.qty,0);
  Object.assign(a,{margin:{principal,effective:principal*.4,collateral:10000,threshold:20},marginUpdatedAt:stamp,reconciledAt:stamp,reconciliationEvidence:{count:credit.length,principal,verifiedAt:stamp,source:'manual-comparison'}});
  let r=L.setLimits(ledger,ids,a.id,{day:10000,week:20000,themes:{'半導体':{day:5000,week:9000},'AI':{day:6000,week:10000}}});
  A.ok(r.valid,r.reason);ledger=r.state;
  const loss=a.id==='a'?15000:1000;
  r=L.upsert(ledger,ids,{accountId:a.id,dateJST:day,loss,scope:'through',basis:'gross-loss',observedAt:new Date(now).toISOString(),themesComplete:true,themeLosses:{'半導体':loss,'AI':loss}},now);
  A.ok(r.valid,r.reason);ledger=r.state;
 }
 return {accounts,positions,periodLossBudget:ledger};
}
function oracle(rows,shock){
 const acc={risk:0,gross:0,credit:0,stress:0,creditStress:0,unrealized:0,stopPnl:0,themes:{}};
 for(const p of rows){
  const gross=p.current*p.qty,sign=p.kind==='short'?-1:1,risk=(p.current-p.stop)*sign*p.qty,stress=gross*shock/100;
  acc.risk+=risk;acc.gross+=gross;acc.stress+=stress;acc.unrealized+=(p.current-p.entry)*sign*p.qty;acc.stopPnl+=(p.stop-p.entry)*sign*p.qty;
  if(p.kind!=='cash'){acc.credit+=gross;acc.creditStress+=stress;}
  for(const tag of p.theme.split('、')){let t=acc.themes[tag]??={gross:0,risk:0,count:0,stress:0};t.gross+=gross;t.risk+=risk;t.stress+=stress;t.count++;}
 }
 return acc;
}
function isClose(actual,expected,msg){A.ok(Math.abs(actual-expected)<1e-6,msg+': '+actual+' vs '+expected);}
function order(account){return {account,direction:'cash',entry:1000,stop:950,qty:100,theme:'半導体、AI',lotSize:100,shock:20};}
function verify(s,shock){
 const before=JSON.stringify(s),o=oracle(s.positions,shock),m=D.overview(s,{shock,collateralShock:20,threshold:'5'},now),r=m.result;
 A.equal(m.allRegisteredComplete,true);A.equal(m.marketEvidence.currentConfirmed,false);A.equal(r.positionCount,s.positions.length);
 for(const [k,v] of Object.entries({totalRisk:o.risk,totalGross:o.gross,totalCredit:o.credit,totalStress:o.stress,totalCreditStress:o.creditStress,totalUnrealized:o.unrealized,totalStopPnl:o.stopPnl}))isClose(r[k],v,k);
 for(const [tag,t] of Object.entries(o.themes)){const d=r.themes.find(x=>x.name===tag);for(const key of ['gross','risk','stress','count'])isClose(d[key],t[key],tag+' '+key);}
 A.equal(m.theme.name,'半導体');A.ok(r.themes.reduce((n,t)=>n+t.risk,0)>r.totalRisk,'overlap counted within themes, never account twice');
 for(const a of s.accounts){
  const own=s.positions.filter(p=>p.account===a.id),x=oracle(own,shock),d=r.byAccount.find(z=>z.id===a.id),p=T.assess(s.accounts,s.positions,order(a.id),now),sum=P.summarize(own,a.equity,shock,a,now,s.positions);
  A.equal(d.riskComplete,true);A.equal(sum.riskComplete,true);A.equal(p.complete,true);A.equal(p.currentAssessment,'unverified');A.equal(p.existingRisk,x.risk);A.equal(p.total,x.risk+5000);A.equal(p.status,'exceeded');
  A.equal(d.budgetStatus,'exceeded');A.equal(sum.risk,x.risk);A.equal(sum.gross,x.gross);isClose(sum.creditStress,x.creditStress,'portfolio  credit stress');
  A.equal(d.margin.valid,true);isClose(d.margin.after,(a.margin.effective-x.creditStress-a.margin.collateral*.2)/a.margin.principal*100,'credit margin stress');
  for(const v of p.themeBreakdown){A.equal(v.risk??v.existingRisk,x.themes[v.name].risk);}
  const per=L.assess({ledger:s.periodLossBudget,accountIds:ids,accountId:a.id,now,openRisk:{...p,accountId:a.id},positionsAfterRealizedConfirmed:true,orderThemes:['半導体','AI']});
  A.equal(per.account.day.realizedLoss,a.id==='a'?15000:1000);A.equal(per.account.day.futureRisk,x.risk+5000);
  A.equal(per.account.day.combinedLoss,per.account.day.realizedLoss+x.risk+5000);A.equal(per.account.day.combinedStatus,'hypothetical-exceeded');
  for(const t of per.themes)A.equal(t.day.futureRisk,x.themes[t.theme].risk+5000);
  A.ok(m.issues.some(z=>z.kind==='budget-breach'&&z.accountId===a.id));
 }
 const expectedNear=s.positions.filter(p=>50*100<=p.current*5).length;
 A.equal(m.proximity.counts.near,expectedNear);A.equal(m.proximity.counts.reached,0);
 A.equal(JSON.stringify(s),before);return m;
}
function bulkActions(s){
 const before=JSON.stringify(s),own=s.positions.filter(p=>p.account==='a'),other=s.positions.filter(p=>p.account!=='a');
 // Same codes in every account: parse half the selected account's quotes.
 const chosen=own.filter((p,i)=>i%2===0),text=chosen.map(p=>p.code+','+(p.current+10)).join('\n');
 const parsed=U.parseQuotes(text,s.positions,'a');A.equal(parsed.valid,true);
 A.deepEqual(parsed.coverage,{total:own.length,updated:chosen.length,omitted:own.length-chosen.length});
 const plan=U.plan(s.positions,'a',parsed.rows,new Date(now).toISOString(),now);A.equal(plan.valid,true);
 A.deepEqual(plan.updates.map(p=>p.id),chosen.map(p=>p.id));A.ok(plan.updates.every(p=>p.quoteObservedAt===new Date(now).toISOString()));
 A.equal(U.plan(s.positions,'a',[...parsed.rows,{id:other[0].id,price:1}],new Date(now).toISOString(),now).valid,false);
 // A read-only 50% reduction of both long/short selected-account positions.
 const reductions=own.map(p=>({positionId:p.id,qty:p.qty/2})),r=H.assess({accounts:s.accounts,positions:s.positions,accountId:'a',now,shock:20,holdingsConfirmed:true,reductions});
 const expected=oracle(own,20);A.equal(r.valid,true);A.equal(r.complete,true);A.equal(r.currentAssessment,'unverified');
 A.equal(r.before.registeredRisk,expected.risk);A.equal(r.after.registeredRisk,expected.risk/2);A.equal(r.after.gross,expected.gross/2);isClose(r.after.stress,expected.stress/2,'half reduction stress');
 A.equal(H.assess({accounts:s.accounts,positions:s.positions,accountId:'a',now,shock:20,holdingsConfirmed:true,reductions:[{positionId:other[0].id,qty:1}]}).valid,false);
 A.equal(JSON.stringify(s),before);
}
function abnormal(s){
 const broken=structuredClone(s),a=broken.positions.find(p=>p.account==='a'&&p.kind==='long'),b=broken.positions.find(p=>p.account==='b'&&p.kind==='short'),c=broken.positions.find(p=>p.account==='c'),d=broken.positions.find(p=>p.account==='d');
 a.quoteObservedAt=old;a.current=a.stop-1; // stale registered long stop breach
 b.current=b.stop+1; // short rises through stop
 c.stop=null;
 broken.positions.push({...d,account:'orphan',id:'unknown-account'});
 broken.positions.push({...d,id:d.id}); // duplicate D only
 const before=JSON.stringify(broken),m=D.overview(broken,{shock:20,collateralShock:20,threshold:'5'},now);
 A.equal(m.allRegisteredComplete,false);A.equal(m.result.unmatched,1);
 A.ok(m.issues.some(x=>x.kind==='stop-breach'&&x.accountId==='a'&&x.rank===0));A.ok(m.issues.some(x=>x.kind==='stop-breach'&&x.accountId==='b'&&x.rank===0));
 A.ok(m.result.byAccount.find(x=>x.id==='d').duplicate);
 for(const acct of ids){
  const r=m.result.byAccount.find(x=>x.id===acct),p=T.assess(broken.accounts,broken.positions,order(acct),now);
  A.equal(r.riskComplete,false);A.equal(p.complete,false);A.equal(p.currentAssessment,'unverified');
  A.equal(p.status,'exceeded');A.equal(r.budgetStatus,'exceeded','known registration breach survives incomplete coverage');
 }
 A.ok(m.issues.some(x=>x.kind==='period-breach'&&x.accountId==='a'));
 A.equal(JSON.stringify(broken),before);
}
for(const n of [40,200,500]){
 const s=fixture(n);verify(s,10);const m=verify(s,20);abnormal(s);bulkActions(s);
 const times=[];for(let i=0;i<5;i++){const begin=performance.now();D.overview(s,{shock:20,threshold:'5'},now);times.push(performance.now()-begin);}
 times.sort((a,b)=>a-b);
 console.log(JSON.stringify({rows:n,accounts:4,knownGross:m.result.totalGross,knownRisk:m.result.totalRisk,stress20:m.result.totalStress,medianOverviewMs:+times[2].toFixed(2),maxOverviewMs:+times[4].toFixed(2)}));
}
console.log('PASS bulk four accounts, credit buy/sell, themes, market time, stop proximity, two stress levels, period loss, partial price update, half reduction, anomalies and immutable snapshots');
