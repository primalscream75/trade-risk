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
