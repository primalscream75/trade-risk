'use strict';
const assert=require('node:assert/strict'),V=require('./pretrade-view-core');
let n=0;const ok=(c,label)=>{assert.ok(c,label);n++;};
const base={status:'within-budget',complete:true,newRisk:20000,existingRisk:10000,total:30000,budget:100000,upperQty:300,exceeds:false,themeExceeds:false};
let r=V.summarize(base,{valid:true,warningLevel:'hypothetical-only'},'long');
ok(r.kind==='budget-only','reference margin still only budget label');ok(r.canShowMax,'known data can show theoretical cap');
r=V.summarize(base,{valid:false,reason:'unknown'},'long');
ok(r.kind==='unverified','credit ratio unavailable even when loss budget passes');
r=V.summarize(base,{valid:true,warningLevel:'below-maintenance'},'long');
ok(r.kind==='caution','known margin downside requires caution');
r=V.summarize(base,{valid:false},'cash');ok(r.kind==='budget-only','cash exclusion not confused with credit margin');
r=V.summarize({...base,exceeds:true,status:'exceeded',complete:false},{valid:false},'long');
ok(r.kind==='exceeded','budget breach outranks unknown freshness');ok(!r.canShowMax,'never show cap amid breach and incomplete data');
r=V.summarize({...base,status:'unverified',complete:false},{valid:false},'long');
ok(r.kind==='unverified','missing data not presented as safety');
r=V.summarize({...base,status:'invalid'},null,'long');ok(r.kind==='invalid','invalid inputs first');
r=V.summarize({status:'unavailable'},null,'long');ok(r.kind==='unavailable','missing account');
const rows=V.metrics({...base,complete:false});
ok(rows.length===3,'only primary three financial metrics');
ok(rows[1].partial,'incomplete existing risk explicitly marked');
ok(!V.summarize({...base,status:'within-budget',complete:true},null,'long').headline.includes('注文可能'),'does not approve orders');
ok(V.gauge(125,100,true).width===100,'over budget gauge capped visually');
ok(V.gauge(125,100,false).kind==='danger','known excess stays danger with incomplete data');
ok(V.gauge(50,100,false).kind==='unknown','partial gauge not neutral');
ok(V.gauge(80,100,true).kind==='caution','near budget caution');
ok(V.gauge(null,100,true).percent===null,'unknown never shown as zero');
ok(V.focus({...base,themeRisk:90000,themeBudget:100000},{valid:false},{loss:40000},'long').top.kind==='danger','gap breach outranks unknown credit');
ok(V.focus({...base,themeRisk:0,themeBudget:100000},{valid:true,warningLevel:'new-order-recheck'},{loss:20000},'long').top.kind==='caution','31 percent warning is visible');
let c=V.comparison(40000,45000,100000,true);
ok(c.beforePercent===40&&c.percent===85&&c.increase===45,'before after percent');
ok(c.beforeWidth===40&&c.addedWidth===45&&c.remaining===15000,'stacked width and remaining');
c=V.comparison(90000,35000,100000,true);
ok(c.percent===125&&c.addedWidth===10&&c.over===25000,'excess preserved despite capped gauge');
ok(V.comparison(50000,20000,100000,false).remaining===null,'incomplete data cannot show remaining budget');
ok(V.comparison(null,20000,100000,true).percent===null,'missing baseline not zero');
ok(V.focus({...base,themeRisk:90000,themeBudget:100000},{valid:true,belowThreshold:true},{loss:40000},'long').top.title.includes('信用維持率'),'margin warning takes priority');
ok(V.focus({...base,themeRisk:90000,themeBudget:100000},{valid:false},{loss:20000},'long').top.title.includes('損失予算超過'),'known gauge breach survives inconsistent flags');
ok(V.focus({...base,themeRisk:null,themeBudget:100000},{valid:true},{loss:20000},'long').issues.some(x=>x.kind==='unknown'),'missing theme never treated as neutral');
console.log('PASS '+n+' concise pretrade triage tests');

// Manual event reminder is separate from numerical risk and tied to the
// current order context and JST day, not an authoritative calendar.
const eventNow=Date.parse('2026-12-26T14:59:00Z'),eventAt=eventNow-60000;
const e=(status,account='a',code='1000',at=eventAt)=>({status,identity:V.eventIdentity(account,code),at});
assert.equal(V.eventReview(null,'a','1000',eventNow).kind,'unknown');
assert.equal(V.eventReview(e('scheduled'),'a','1000',eventNow).kind,'caution');
assert.equal(V.eventReview(e('none-in-checked-scope'),'a','1000',eventNow).kind,'checked-scope');
assert.match(V.eventReview(e('none-in-checked-scope'),'a','1000',eventNow).detail,/保証しません/);
assert.equal(V.eventReview(e('none-in-checked-scope'),'b','1000',eventNow).kind,'unknown');
assert.equal(V.eventReview(e('scheduled'),'a','2000',eventNow).kind,'unknown');
assert.equal(V.eventReview(e('none-in-checked-scope'),'a','1000',eventNow+2*60000).kind,'unknown','JST day boundary');
assert.equal(V.eventReview(e('scheduled','a','1000',eventNow+1),'a','1000',eventNow).kind,'unknown');
assert.equal(V.eventReview(e('none-in-checked-scope','a',''),'a','',eventNow).kind,'unknown','no code cannot declare no events');
assert.equal(V.eventReview(e('scheduled','',''),'','',eventNow).kind,'caution','known stated event not hidden even without code');
assert.equal(V.eventReview(e('bad-status'),'a','1000',eventNow).kind,'unknown');
assert.equal(V.eventReview(e('scheduled','a','1000',1e20),'a','1000',1e20).kind,'unknown');
console.log('PASS manual event review context, JST date, unknown and independent caution');

// Optional target scenario is order-only: no budget state changes or success advice.
{
 const long={entry:'100',stop:'90',qty:'100',direction:'long'},short={...long,stop:'110',direction:'short'};
 const unverified={status:'unverified',newRisk:1000},over={status:'exceeded',newRisk:1000};
 assert.deepEqual(V.rewardScenario(long,unverified,120),{kind:'reference',loss:1000,reward:2000,ratio:2});
 assert.deepEqual(V.rewardScenario(short,over,80),{kind:'reference',loss:1000,reward:2000,ratio:2});
 assert.equal(V.rewardScenario({...long,direction:'cash'},over,105).ratio,.5);
 for(const t of [null,undefined,0,.001,-1,NaN,Infinity,true,'120',90,100])assert.equal(V.rewardScenario(long,over,t).kind,'unknown');
 for(const t of [105,100,0])assert.equal(V.rewardScenario(short,over,t).kind,'unknown');
 for(const o of [{...long,qty:0},{...long,qty:1.5},{...long,stop:110},{...long,entry:''},{...long,entry:true},{...long,qty:true},{...long,direction:'invalid'}])assert.equal(V.rewardScenario(o,over,120).kind,'unknown');
 for(const r of [null,{status:'invalid',newRisk:1000},{status:'unavailable',newRisk:1000},{status:'exceeded',newRisk:999},{status:'unverified',newRisk:null}])assert.equal(V.rewardScenario(long,r,120).kind,'unknown');
 assert.equal(V.rewardScenario(long,over,1e308).kind,'unknown');
 assert.deepEqual(over,{status:'exceeded',newRisk:1000});
 console.log('PASS optional order-only target risk/reward comparison');
}

{
 const now=Date.parse('2026-12-28T09:30:00+09:00');
 const accounts=['a','b','c','d'].map(id=>({id,name:id,equity:1000000,limit:5,themeLimit:3}));
 const p=(id,account,kind,entry,qty,lotKey)=>({id,account,kind,entry,qty,lotKey,code:'1000',theme:'合成',current:100,stop:kind==='short'?120:80,quoteObservedAt:new Date(now-86400000).toISOString(),quoteSource:'manual-confirmation'});
 let positions=[p('a1','a','long',100,100,'1'),p('a2','a','long',120,300,'2'),p('b1','b','long',1,100,'1'),p('c1','c','short',100,100,'1'),p('a3','a','cash',50,100,'3'),p('a4','a','short',200,100,'4')];
 const order={account:'a',securityCode:'１０００',direction:'long',entry:'110',qty:'100',stop:'90'},result={status:'exceeded',newRisk:2000};
 const before=JSON.stringify(positions);
 let r=V.additionReview(accounts,positions,order,result,now);
 assert.equal(r.kind,'registered-addition');assert.equal(r.qty,400);assert.equal(r.weightedEntry,115);assert.equal(r.adverse,true);assert.equal(r.otherType,1);assert.equal(r.otherDirection,1);assert.equal(r.addedRisk,2000);assert.equal(r.currentConfirmed,false);
 assert.equal(V.additionReview(accounts,positions,{...order,entry:115},result,now).adverse,false);
 assert.equal(V.additionReview(accounts,positions,{...order,account:'b',entry:2},result,now).adverse,false);
 assert.equal(V.additionReview(accounts,positions,{...order,account:'c',direction:'short',entry:101},result,now).adverse,true);
 assert.equal(V.additionReview(accounts,positions,{...order,account:'c',direction:'short',entry:99},result,now).adverse,false);
 assert.equal(V.additionReview(accounts,positions,{...order,account:'d'},result,now).kind,'no-registered-match');
 assert.equal(V.additionReview(accounts,positions,{...order,account:''},result,now).kind,'unknown');
 assert.equal(V.additionReview(accounts,positions,{...order,securityCode:''},result,now).kind,'unknown');
 assert.equal(V.additionReview(accounts,positions,{...order,entry:''},result,now).adverse,null);
 assert.equal(V.additionReview(accounts,positions,order,{...result,newRisk:9999},now).addedRisk,null);
 assert.equal(V.additionReview(accounts,positions,{...order,qty:true},result,now).addedRisk,null);
 for(const changed of [
  [...positions,{...positions[0],account:'b'}],
  positions.map(x=>x.id==='a1'?{...x,qty:0}:x),
  positions.map(x=>x.id==='a1'?{...x,entry:Infinity}:x),
  positions.map(x=>x.id==='a1'?{...x,lotKey:''}:x),
  positions.map(x=>x.id==='a1'?{...x,name:'矛盾 [2000]'}:x),
  [...positions,{id:'u',account:'a',kind:'cash',name:'銘柄不明'}],
  [...positions,p('orphan','missing','long',100,100,'1')]
 ]){const v=V.additionReview(accounts,changed,order,result,now);assert.notEqual(v.kind,'registered-addition');assert.equal(v.weightedEntry,null);assert.equal(v.currentConfirmed,false);}
 // Existing Risk.addComparison reused; cost-basis loss is not portfolio budget risk.
 assert.deepEqual(r.comparison,{total:500,avg:114,loss:12000,sameStopBefore:10000,addition:2000,priorKnown:true,priorLoss:14000,stopChange:-4000,totalChange:-2000,relaxed:false,priorStop:80,plannedStop:90,currentConfirmed:false});
 const loosen=V.additionReview(accounts,positions,{...order,stop:'70'},{status:'exceeded',newRisk:4000},now).comparison;
 assert.equal(loosen.stopChange,4000);assert.equal(loosen.totalChange,8000);assert.equal(loosen.relaxed,true);
 const sh=V.additionReview(accounts,positions,{...order,account:'c',direction:'short',entry:'110',stop:'130',qty:'100'},{status:'unverified',newRisk:2000},now).comparison;
 assert.equal(sh.sameStopBefore,3000);assert.equal(sh.addition,2000);assert.equal(sh.loss,5000);assert.equal(sh.priorLoss,2000);assert.equal(sh.stopChange,1000);assert.equal(sh.totalChange,3000);assert.equal(sh.relaxed,true);
 for(const stop of [81,0,null,'bad']){const m=V.additionReview(accounts,positions.map(x=>x.id==='a2'?{...x,stop}:x),order,result,now).comparison;assert.equal(m.priorKnown,false);assert.equal(m.priorStop,null);assert.equal(m.sameStopBefore,10000);assert.equal(m.addition,2000);assert.equal(Object.hasOwn(m,'stopChange'),false);}
 const profitOffset={status:'exceeded',newRisk:2000};
 const profitableExisting=V.additionReview(accounts,positions,{...order,entry:'150',stop:'130'},profitOffset,now).comparison;
 assert.equal(profitableExisting.sameStopBefore,-6000);assert.equal(profitableExisting.addition,2000);assert.equal(profitableExisting.loss,-4000);
 assert.deepEqual(profitOffset,{status:'exceeded',newRisk:2000},'cost-basis gain does not offset or change budget verdict');
 assert.equal(V.additionReview(accounts,positions,order,{...result,newRisk:123},now).comparison,null);
 const big=[{...positions[0],qty:Number.MAX_SAFE_INTEGER}];assert.equal(V.additionReview(accounts,big,order,result,now).comparison,null);
 assert.equal(JSON.stringify(positions),before);assert.deepEqual(result,{status:'exceeded',newRisk:2000});
 console.log('PASS RC36 registered exposure and cost-basis read-only comparison: four accounts/lots/direction, mixed or unknown prior stops, profit offset not budget, known breach unchanged');
}

// RC39 holding-event observation is read-only and scoped to registered
// holdings, not an assertion that actual accounts have been fully checked.
{
 const now=Date.parse('2026-12-27T04:30:00Z'),accounts=['a','b','c','d'].map(id=>({id,name:'架空'+id}));
 const p=(id,account,code,kind='cash',qty=100,lotKey='')=>({id,account,code,kind,qty,lotKey,name:'架空',entry:100,current:110,stop:90});
 const a1=p('a1','a','1000','cash',100,'lot1'),a2=p('a2','a','1000','cash',200,'lot2'),a3=p('a3','a','1000','long'),b=p('b','b','1000','short'),c=p('c','c','1001'),d=p('d','d','1002');
 const snapshot={accounts,positions:[a1,a2,a3,b,c,d]},before=JSON.stringify(snapshot),scope=id=>V.holdingEventScope(snapshot,id,now);
 const a=scope('a');assert.equal(a.complete,true);assert.equal(a.positionCount,3);assert.equal(a.codeCount,1);
 assert.equal(scope('b').complete,true);assert.notEqual(a.identity,scope('b').identity);assert.notEqual(a.identity,scope('c').identity);assert.notEqual(a.identity,scope('d').identity);
 const record={identity:a.identity,at:now,status:'none-in-checked-scope'},scheduled={...record,status:'scheduled'};
 assert.equal(V.holdingEventReview(record,a,now).kind,'checked-scope');assert.match(V.holdingEventReview(record,a,now).detail,/全件性・予定変更・持越し可否は未確認/);
 assert.equal(V.holdingEventReview(scheduled,a,now).kind,'caution');assert.equal(V.holdingEventReview(record,scope('b'),now).kind,'unknown');
 assert.equal(V.holdingEventReview(record,a,now-1).kind,'unknown');
 assert.equal(V.holdingEventReview(record,a,Date.parse('2026-12-27T15:00:00Z')).kind,'unknown');
 assert.equal(V.holdingEventScope({accounts,positions:[b,c,d]},'a',now).selectable,false);
 for(const altered of [
  {...snapshot,positions:[{...a1,code:''},a2,a3,b,c,d]},
  {...snapshot,positions:[{...a1,name:'架空 [1009]'},a2,a3,b,c,d]},
  {...snapshot,positions:[{...a1,id:''},a2,a3,b,c,d]},
  {...snapshot,positions:[{...a1,qty:'bad'},a2,a3,b,c,d]},
  {...snapshot,positions:[{...a1,lotKey:''},a2,a3,b,c,d]},
  {...snapshot,positions:[a1,a2,a3,{...b,id:a1.id},c,d]},
  {...snapshot,positions:[a1,a2,a3,b,c,{...d,account:'unknown'}]}
 ]){
  const x=V.holdingEventScope(altered,'a',now);assert.equal(x.complete,false);assert.equal(V.holdingEventReview(record,x,now).kind,'unknown');
  assert.equal(V.holdingEventReview({...record,identity:x.identity},x,now).kind,'unknown');
  assert.equal(V.holdingEventReview({...scheduled,identity:x.identity},x,now).kind,'caution','positive user observation can be cautioned even when scope is incomplete');
 }
 assert.equal(V.holdingEventScope({...snapshot,accounts:[...accounts,{...accounts[0]}]},'a',now).selectable,false);
 const reordered=V.holdingEventScope({...snapshot,positions:[d,c,b,a3,a2,a1]},'a',now);assert.equal(reordered.identity,a.identity);
 const qtyChanged=V.holdingEventScope({...snapshot,positions:[{...a1,qty:101},a2,a3,b,c,d]},'a',now);assert.equal(V.holdingEventReview(record,qtyChanged,now).kind,'unknown');
 const quoteOnly=V.holdingEventScope({...snapshot,positions:[{...a1,current:120},a2,a3,b,c,d]},'a',now);assert.equal(quoteOnly.identity,a.identity,'quote change alone does not change the registered event target set');
 assert.equal(JSON.stringify(snapshot),before);
 console.log('PASS RC39 holding session event scope 4 accounts/lot/long-short, unresolved identity, day/future/quantity change, positive caution and no data mutation');
}
