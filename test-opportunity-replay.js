'use strict';
const A=require('node:assert/strict'),S=require('./opportunity-replay-core');
const demo=S.cloneDemo(),before=JSON.stringify(demo),r=S.run(demo);
A.equal(r.valid,true);A.equal(JSON.stringify(demo),before,'source not mutated');A.equal(r.noFitting,true);A.equal(r.source,'synthetic-only');
function get(phase,rule,id){return r[phase].find(x=>x.rule===rule).records.find(x=>x.id===id);}
const s=get('test','stop','te2');A.equal(s.reason,'stop');A.equal(s.exitQuote,880);A.equal(s.entryExec,1002n);A.equal(s.exitExec,878n);A.equal(s.gross,-24800n);A.equal(s.commission,200n);A.equal(s.financing,41n);A.equal(s.slippage,800n);A.equal(s.net,-25041n);A.ok(s.exitAt>s.triggerAt,'later quote, not threshold');
A.equal(get('test','baseline','te2').net,8959n,'stop may worsen outcome');
const t=get('test','take','te1');A.equal(t.reason,'take');A.equal(t.exitQuote,1080);A.equal(t.net,14959n);A.equal(get('test','baseline','te1').net,-7041n);
const sh=get('test','stop','te3');A.equal(sh.side,'short');A.equal(sh.entryExec,998n);A.equal(sh.exitExec,1092n);A.equal(sh.net,-37880n);
const sht=get('test','take','te4');A.equal(sht.exitQuote,920);A.equal(sht.exitExec,922n);A.equal(sht.financing,80n);A.equal(sht.net,30120n);A.equal(get('test','baseline','te4').financing,160n,'over 24h ceil to two days');
A.equal(get('test','market','te5').decision,'skip');A.ok(get('test','market','te5').hypotheticalBaseline>0n,'positive missed opportunity retained');
A.ok(get('test','market','te6').hypotheticalBaseline<0n,'negative avoided separately');
A.equal(get('test','baseline','te7').reason,'baseline-skip');
A.equal(get('test','size','te9').reason,'lot');
A.equal(get('test','baseline','te10').reason,'capital');A.equal(get('test','baseline','te10').hypotheticalBaseline,null,'no missed profit if full qty infeasible');
const exp={train:[111016,1417,129096,51717,127937,62918],test:[-84465,-98465,-26385,-21324,-59543,13378]};
for(const phase of ['train','test'])for(let i=0;i<r[phase].length;i++){
 const u=r[phase][i];A.equal(u.net,BigInt(exp[phase][i]));A.equal(u.endingEquity,1000000n+u.net);
 A.equal(u.opportunities,phase==='train'?8:10);A.equal(u.records.length,u.opportunities);A.equal(u.executed+u.skipped,u.opportunities);
 A.equal(u.records.reduce((a,v)=>a+v.net,0n),u.net);A.equal(u.meanPerOpportunity,Number(u.net)/u.opportunities);
 A.equal(u.curve[0].equity,1000000n);A.equal(u.curve.at(-1).equity,u.endingEquity);
 let peak=0n,dd=0n,rate=0,t0=-Infinity;
 for(const p of u.curve){A.ok(p.at>t0,'strictly chronological');t0=p.at;if(p.equity>peak)peak=p.equity;const d=peak-p.equity;if(d>dd)dd=d;rate=Math.max(rate,Number(d)/Number(peak));}
 A.equal(u.maxDD,dd);A.equal(u.maxDDRate,rate);
 for(const v of u.records.filter(v=>v.decision==='execute'))A.equal(v.net,v.gross-v.commission-v.financing,'slippage included in prices, no double count');
}
function bad(f,why){const d=S.cloneDemo();f(d);A.equal(S.run(d).valid,false,why);}
bad(d=>d.source='live','non synthetic');
bad(d=>d.opportunities[0].quotes[1].at=d.opportunities[0].quotes[0].at,'same time');
bad(d=>d.opportunities[0].quotes[0].executable='false','ambiguous flag');
bad(d=>d.opportunities[0].quotes.at(-1).executable=false,'missing executable planned exit');
bad(d=>d.opportunities[0].quotes.pop(),'missing exit');
bad(d=>d.opportunities[0].commission=undefined,'missing explicit fee');
bad(d=>d.opportunities[0].financingBpsPerDay=-1,'negative financing');
bad(d=>d.opportunities[0].slip=1000,'impossible fill');
bad(d=>d.opportunities[0].qty=101,'invalid lot');
bad(d=>d.opportunities[1].id=d.opportunities[0].id,'duplicate ID');
bad(d=>d.opportunities[1].entryAt=d.opportunities[0].plannedExitAt,'overlap or same timestamp');
bad(d=>d.opportunities[0].signalAt=d.opportunities[0].entryAt,'not known before order');
bad(d=>d.opportunities[8].signalAt='2026-11-30T23:59:59Z','period boundary');
bad(d=>d.opportunities[7].plannedExitAt='2026-12-02T05:00:00Z','cross split');
bad(d=>d.opportunities[0].entryAt='2026-02-30T00:00:00Z','invalid calendar');
bad(d=>d.opportunities[0].market='future-winner','non-predeclared market');
const future=S.cloneDemo();future.opportunities.find(o=>o.id==='te2').quotes.at(-1).price=5000;
const perturbed=S.run(future);A.equal(perturbed.valid,true);
const stop=perturbed.test.find(x=>x.rule==='stop').records.find(x=>x.id==='te2');
A.equal(stop.qty,s.qty);A.equal(stop.net,s.net);A.equal(stop.exitAt,s.exitAt);A.equal(stop.entryExec,s.entryExec);
const gap=S.cloneDemo();const q=gap.opportunities.find(o=>o.id==='te2');q.quotes[1].executable=false;
const g=S.run(gap).test.find(x=>x.rule==='stop').records.find(x=>x.id==='te2');A.equal(g.exitQuote,920,'wait through more non-executable quotes');
const cap=S.cloneDemo();cap.capital=1;const cr=S.run(cap);for(const p of [...cr.train,...cr.test]){A.equal(p.executed,0);A.equal(p.net,0n);A.equal(p.unpricedSkipped,p.opportunities);}
const zeroCost=S.cloneDemo();for(const o of zeroCost.opportunities){o.commission=0;o.financingBpsPerDay=0;o.slip=0;}
const z=S.run(zeroCost);A.equal(z.valid,true);A.equal(z.test.find(x=>x.rule==='take').records[0].net,16000n);
console.log('PASS fixed synthetic six-rule replay: later observed fills, adverse gaps, long/short, exact costs, capacity, nonoverlap, period isolation, all opportunities, drawdown, no mutation/future re-use');
