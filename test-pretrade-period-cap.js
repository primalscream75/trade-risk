'use strict';
const A=require('node:assert/strict'),P=require('./pretrade-core'),L=require('./period-loss-core'),I=require('./period-loss-integration'),G=require('./pretrade-stress'),Adj=require('./pretrade-adjust'),C=require('./pretrade-period-cap');
const now=Date.parse('2027-01-06T01:00:00.000Z'),stamp=new Date(now).toISOString(),ids=['a','b'];
const accounts=ids.map(id=>({id,name:'架空'+id,equity:1000000,limit:2,themeLimit:2}));
const positions=ids.map(id=>({id:'p-'+id,account:id,code:'0001',name:'架空1',kind:'cash',entry:1000,current:1000,qty:100,stop:980,theme:'AI',updatedAt:stamp,quoteObservedAt:stamp,quoteSource:'manual-confirmation'}));
let ledger=L.empty();
for(const id of ids){const v=L.setLimits(ledger,ids,id,{day:10000,week:15000,themes:{AI:{day:13000,week:20000}}});A.equal(v.valid,true);ledger=v.state;}
function put(l,id,date,observedAt,loss,scope='closed'){let v=L.upsert(l,ids,{accountId:id,dateJST:date,observedAt,loss,scope,basis:'gross-loss',themesComplete:true,themeLosses:{AI:loss}},now);A.equal(v.valid,true);return v.state;}
ledger=put(ledger,'a','2027-01-04','2027-01-05T01:00:00.000Z',400);
ledger=put(ledger,'a','2027-01-05','2027-01-06T00:00:00.000Z',400);
ledger=put(ledger,'a','2027-01-06',stamp,3000,'through');
ledger=put(ledger,'b','2027-01-06',stamp,9999,'through');
const order={account:'a',entry:'1000',stop:'990',qty:'100',direction:'cash',theme:'AI',lotSize:'100',shock:'10',gapRate:'1'};
function calculate(o=order,led=ledger,approved=true,time=now,ps=positions){
 const r=P.assess(accounts,ps,o,time),gap=G.gap(o,o.gapRate),model=L.assess({ledger:led,accountIds:ids,accountId:o.account,now:time,requiredObservedAt:I.requiredObservedAt({accounts,positions:ps},o.account),openRisk:{...r,accountId:o.account},positionsAfterRealizedConfirmed:approved});
 return {r,gap,model,cap:C.assess(r,{model,positionsAfterRealizedConfirmed:approved},gap,Adj.gapCap(r,o.qty,gap),o.account)};
}
const first=calculate(),c=first.cap;A.equal(first.r.complete,true);A.equal(c.allBudgetGatesKnown,true);
A.equal(c.traditionalNormal,1800);A.equal(c.traditionalGap,900);
A.deepEqual(c.rows[0],{label:'口座・本日',kind:'as-of',realizedRemaining:7000,addedRemaining:'5000',normal:500,gap:200});
A.equal(c.rows[1].addedRemaining,'9200');A.equal(c.rows[1].normal,900);A.equal(c.referenceNormal,500);A.equal(c.referenceGap,200);
const q=calculate({...order,qty:'700'}).cap;A.equal(q.referenceNormal,500);A.equal(q.referenceGap,200);A.deepEqual(q.rows,c.rows);
const no=calculate(order,ledger,false).cap;A.equal(no.allBudgetGatesKnown,false);A.equal(no.rows[0].normal,null);A.equal(no.rows[0].realizedRemaining,7000);
const missing=structuredClone(ledger);delete missing.snapshots[L.key('a','2027-01-04')];const miss=calculate(order,missing).cap;
A.equal(miss.rows[0].normal,500);A.equal(miss.rows[1].normal,null);A.equal(miss.allBudgetGatesKnown,false);
const over=put(ledger,'a','2027-01-06',stamp,11000,'incomplete');const ov=calculate(order,over).cap;A.equal(ov.rows[0].kind,'known-exceeded');A.equal(ov.rows[0].normal,null);
const verifiedOver=put(ledger,'a','2027-01-06',stamp,11000,'through');const vo=calculate(order,verifiedOver).cap;A.equal(vo.rows[0].kind,'confirmed-exceeded');A.equal(vo.rows[0].normal,0);A.equal(vo.referenceNormal,0);
const changed=positions.map(p=>p.account==='a'?{...p,updatedAt:new Date(now+1000).toISOString()}:p);
const late=calculate(order,ledger,true,now+2000,changed).cap;A.equal(late.rows[0].normal,null);A.equal(late.allBudgetGatesKnown,false);
const wrong=C.assess(first.r,{model:first.model,positionsAfterRealizedConfirmed:true},first.gap,900,'b');A.equal(wrong.knownCount,0);A.equal(wrong.allBudgetGatesKnown,false);
const unconfigured=structuredClone(ledger);unconfigured.limits.a.week=null;A.equal(calculate(order,unconfigured).cap.rows[1].kind,'unconfigured');A.equal(calculate(order,unconfigured).cap.allBudgetGatesKnown,false);
console.log('PASS period exact conditional cap: independent constraints/min, quantity invariance, gap decimal/lot, no confirmation/missing/known overrun/stale/wrong account/unconfigured');
module.exports={accounts,positions,periodLossBudget:ledger,now:stamp};
