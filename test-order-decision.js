'use strict';
const A=require('node:assert/strict'),Core=require('./pretrade-core'),Cap=require('./pretrade-period-cap'),L=require('./period-loss-core'),I=require('./period-loss-integration'),G=require('./pretrade-stress'),Adj=require('./pretrade-adjust');
const {accounts,positions,periodLossBudget,now}=require('./test-pretrade-period-cap'),time=Date.parse(now);
const base={account:'a',entry:'1000',stop:'990',qty:'700',direction:'cash',theme:'AI',lotSize:'100',shock:'10',gapRate:'1',lossBudget:'3000'};
function run(overrides={},confirmed=true,ledger=periodLossBudget,ps=positions,at=time){
 const o={...base,...overrides},r=Core.assess(accounts,ps,o,at),g=G.gap(o,o.gapRate),model=L.assess({ledger,accountIds:accounts.map(x=>x.id),accountId:o.account,now:at,requiredObservedAt:I.requiredObservedAt({accounts,positions:ps},o.account),openRisk:{...r,accountId:o.account},positionsAfterRealizedConfirmed:confirmed});
 const pc=Cap.assess(r,{model,positionsAfterRealizedConfirmed:confirmed},g,Adj.gapCap(r,o.qty,g),o.account),solo=Core.assess([],[],{...o,account:''},at);
 return Cap.orderDecision(pc,solo,o.lossBudget,o.qty);
}
let d=run();A.equal(d.allKnown,true);A.equal(d.individualNormal,300);A.equal(d.individualGap,100);A.equal(d.referenceNormal,300);A.equal(d.referenceGap,100);A.equal(d.applyNormal,300);A.equal(d.applyGap,100);
const day=run({lossBudget:'20000'});A.equal(day.referenceNormal,500);A.equal(day.referenceGap,200);
const smaller=run({qty:'100'});A.equal(smaller.referenceNormal,d.referenceNormal);A.equal(smaller.referenceGap,d.referenceGap);A.equal(smaller.applyNormal,null);A.equal(smaller.applyGap,null);
const unknown=run({},false);A.equal(unknown.allKnown,false);A.equal(unknown.referenceNormal,300);A.equal(unknown.applyNormal,null);
const empty=run({lossBudget:''});A.equal(empty.individualKind,'unconfigured');A.equal(empty.referenceNormal,500);A.equal(empty.allKnown,false);A.equal(empty.applyNormal,null);
for(const amount of ['0','-100','1e3','NaN','100.000001']){const x=run({lossBudget:amount});A.equal(x.individualKind,'invalid',amount);A.equal(x.allKnown,false);A.equal(x.applyNormal,null);}
const noGap=run({gapRate:'99.99'});A.equal(noGap.allKnown,false);A.equal(noGap.individualNormal,300);A.equal(noGap.individualGap,null);A.equal(noGap.applyNormal,null);
const zero=run({lossBudget:'99.00'});A.equal(zero.referenceNormal,0);A.equal(zero.referenceGap,0);A.equal(zero.applyNormal,null);A.equal(zero.zero,true);
const short=run({direction:'short',stop:'1010',lossBudget:'3000'});A.equal(short.individualNormal,300);A.equal(short.individualGap,100);A.equal(short.referenceNormal,300);
const long=run({direction:'long',stop:'990',lossBudget:'2999.99'});A.equal(long.referenceNormal,200);A.equal(long.referenceGap,100);
const other=run({account:'b'});A.equal(other.allKnown,false);A.equal(other.applyNormal,null);
const stale=run({},true,periodLossBudget,positions,time+86400000);A.equal(stale.allKnown,false);A.equal(stale.applyNormal,null);
console.log('PASS individual order cap independent min, bottlenecks, no stale/unknown/unset/invalid/zero apply, qty invariance, long/short/decimal/lot/account/date');
