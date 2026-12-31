'use strict';
const A=require('node:assert/strict'),C=require('./local-settlement-import-core'),W=require('./settlement-workflow-core');
const cfg={account:'A',mode:'separate',confirm:true,sourceKind:'demo',asOf:'2026-12-31',from:'2026-12-01',to:'2026-12-02',count:'2',total:'9400',long:'買',short:'売',mapping:{id:0,date:1,security:2,side:3,gross:4,commission:5,financing:6,other:7,net:8}};
const data=C.inspect(C.SAMPLE),p=C.preview(data,cfg);
const r=W.build(p,'week');
A.equal(r.summary.netYen,'9400');
A.equal(r.summary.grossYen,'11000');
A.equal(r.summary.costsYen,'1600');
A.equal(r.summary.winRate,.5);
A.equal(r.summary.avgWinYen,17300);
A.equal(r.summary.avgLossYen,7900);
A.equal(r.summary.avgNetPerSettlementYen,4700);
A.equal(r.summary.profitFactor,17300/7900);
A.equal(r.observedDailyRealizedDrawdownYen,'7900');
A.equal(r.periods[0].key,'2026-11-30');
A.equal(r.sourceComplete,false);
A.equal(r.brokerVerified,false);
A.equal(r.unit,'settlement-row-not-round-trip-trade');
A.equal(W.build(p,'month').periods[0].key,'2026-12');
A.deepEqual(W.build(p,'range').periods.map(x=>x.netYen),['17300','-7900']); // full-import regression retained
const daily=W.build(p,'close');
A.equal(daily.summary.netYen,'-7900');A.equal(daily.summary.n,1);A.deepEqual(daily.periods.map(x=>x.netYen),['-7900']);
A.equal(daily.scope.outsidePeriodCount,1);A.equal(daily.scope.anchorDate,'2026-12-02');
A.equal(daily.from,'2026-12-02');A.equal(daily.inputRange.from,'2026-12-01');
A.equal(r.scope.inputStartsAfterRequested,true);A.equal(r.scope.requestedFrom,'2026-11-30');
A.equal(r.from,'2026-12-01');A.equal(r.scope.recordsIncluded,2);
const dailyWire=W.text(p,'close',Date.parse('2026-12-31T05:00:00Z'));A.ok(!dailyWire.includes('17300'));A.ok(!dailyWire.includes('9400'));A.ok(!dailyWire.includes('0001'));

const net=W.build(C.preview(data,{...cfg,account:'D',mode:'net',sourceKind:'anonymous'}),'month');
A.equal(net.summary.netYen,'9400');A.equal(net.summary.costsYen,null);A.equal(net.summary.grossYen,null);A.equal(net.account,'D');A.equal(net.sourceKind,'anonymous');
const wire=W.text(p,'week',Date.parse('2026-12-31T05:00:00Z'));
A.match(wire,/合成例（実績ではありません）/);A.match(wire,/週間レビュー/);A.ok(!wire.includes('"id"'));A.ok(!wire.includes('s1'));
A.equal(JSON.parse(wire.slice(wire.indexOf('{'))).summary.netYen,'9400');
for(const bad of [C.preview(data,{...cfg,total:'9000'}),C.preview(C.inspect(C.SAMPLE.replace('17300','17400')),{...cfg,total:'9500'}),{...p,countResidual:1},{...p,candidateNet:0n},{...p,candidates:[p.candidates[0],{...p.candidates[1],account:'B'}]},{...p,candidates:[p.candidates[0],{...p.candidates[1],id:'s1'}]},{...p,candidates:[p.candidates[0],{...p.candidates[1],id:undefined}]},{...p,candidates:[p.candidates[0],{...p.candidates[1],costs:0n}]}])A.throws(()=>W.build(bad,'week'));
A.throws(()=>W.build(p,'other'));
const demoRows=[];
for(let i=0;i<40;i++){const date=new Date(Date.UTC(2026,10,1+i)).toISOString().slice(0,10);demoRows.push({account:'C',id:'x'+i,date,security:String(i).padStart(4,'0'),side:'long',net:i===1?-20n:10n,gross:null,costs:null});}
const large={...p,account:'C',mode:'net',from:'2026-11-01',to:'2026-12-10',total:40,expectedCount:40,readNetCount:40,accepted:40,candidateNet:370n,candidates:demoRows};
const l=W.build(large,'close');A.equal(l.summary.netYen,'10');A.equal(l.scope.outsidePeriodCount,39);A.equal(l.summary.n,1);
const scopedWeek=W.build(large,'week'),scopedMonth=W.build(large,'month');
A.deepEqual([scopedWeek.from,scopedWeek.summary.n,scopedWeek.summary.netYen,scopedWeek.observedDailyRealizedDrawdownYen],['2026-12-07',4,'40','0']);
A.deepEqual([scopedMonth.from,scopedMonth.summary.n,scopedMonth.summary.netYen,scopedMonth.scope.outsidePeriodCount],['2026-12-01',10,'100',30]);
const unfiltered=W.build(large,'range');A.equal(unfiltered.summary.netYen,'370');A.equal(unfiltered.periods.length,31);A.equal(unfiltered.omittedPeriods,9);A.equal(unfiltered.securities.length,20);A.equal(unfiltered.omittedSecurities,20);A.equal(unfiltered.observedDailyRealizedDrawdownYen,'20');
const sameDay={...p,candidates:[p.candidates[0],{...p.candidates[1],date:p.candidates[0].date}]};
A.equal(W.build(sameDay,'range').observedDailyRealizedDrawdownYen,'0');
A.throws(()=>W.build(sameDay,'close'),/明細がありません.*0円とは判定できません/);
A.throws(()=>W.text(sameDay,'close',Date.parse('2026-12-31T05:00:00Z')),/明細がありません/);
A.throws(()=>W.build({...p,candidates:[{...p.candidates[0],account:'B'},p.candidates[1]]},'close')); // even excluded rows must reconcile
const year={...p,from:'2026-12-20',to:'2027-01-01',asOf:'2027-01-01',candidates:[{...p.candidates[0],date:'2026-12-31'},{...p.candidates[1],date:'2027-01-01'}]};
A.deepEqual([W.build(year,'week').from,W.build(year,'week').summary.netYen,W.build(year,'month').from,W.build(year,'month').summary.netYen],['2026-12-28','9400','2027-01-01','-7900']);
A.equal(W.build(year,'month').scope.inputStartsAfterRequested,false);

console.log('PASS settlement workflow: exact fee-aware stats, day/week/month, row vs trade, bounded export, all reconciliation and scope gates');
