'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('./trade-plan-core'),E=require('./execution-ledger-core'),C=require('./execution-plan-compare-core');
const now=Date.parse('2026-12-01T12:00:00Z'),s=E.SAMPLE,c={account:'A',sourceKind:'synthetic',confirm:true,from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40',mapping:Object.fromEntries(E.F.map((k,i)=>[k,i]))},ledger=(text=s,x={})=>E.preview(E.inspect(text),{...c,...x},now);
const raw=fs.readFileSync(require('node:path').join(__dirname,'fixtures/rc69/fabricated-plan-history.json'),'utf8'),records=P.previewArchive(raw,[],now).records,ids={account:'A',order:'ord1',plan:P.identity(records[0].plan)},r=C.compare(ledger(),records,ids,true,now);
A.ok(r.valid);A.equal(r.out.quantity,'300');A.equal(r.out.fillCount,2);A.equal(r.out.grossYen,'300262.500');A.equal(r.out.feeYen,'30.000');A.equal(r.out.averagePrice,'1000.8750');A.equal(r.out.differencePrice,'0.8750');A.equal(r.out.relation,'adverse');A.equal(r.out.expired,true);A.equal(r.out.actualMatch,null);A.equal(r.out.actualOrderQty,null);A.equal(r.out.compliance,null);A.equal(r.out.realizedNetPnl,null);A.equal(r.out.mayApply,false);A.equal(C.orders(ledger(),now).length,1);
for(const v of [{...ids,account:'B'},{...ids,order:'ord2'},{...ids,order:'missing'},{...ids,plan:''},{...ids,plan:'missing#1'}])A.equal(C.compare(ledger(),records,v,true,now).valid,false);
A.equal(C.compare(ledger(s,{fee:'41'}),records,ids,true,now).valid,false);A.equal(C.compare(ledger(),records,ids,false,now).valid,false);
function newPlan(dir='long',code='0001',at=Date.parse('2026-12-01T00:00:00Z'),price='1000',expiry=at+3600000){const p=JSON.parse(P.demo(at));p.classification='external-unverified';p.planId='fake-test';p.security={code,name:'架空'};p.direction=dir;p.entry.price=price;p.exit.stop=dir==='short'?'1050':'950';p.exit.targets=[dir==='short'?'900':'1100'];p.expiresAt=new Date(expiry).toISOString();const raw=JSON.stringify(p),v=P.preview(raw,[],at);return P.register(raw,[],v.canonical,true,at).records;}
for(const p of [newPlan('cash'),newPlan('short'),newPlan('long','0002'),newPlan('long','0001',Date.parse('2026-12-01T00:01:30Z')),newPlan('long','0001',Date.parse('2026-12-01T00:00:00Z'),'1000',Date.parse('2026-12-01T00:02:00Z'))])A.equal(C.compare(ledger(),p,{...ids,plan:P.identity(p[0].plan)},true,now).valid,false);
const short=ledger(s.replaceAll('margin-long','margin-short').replaceAll('open,buy','open,sell').replaceAll('close,sell','close,buy'));const a=newPlan('short');let v=C.compare(short,a,{...ids,plan:P.identity(a[0].plan)},true,now);A.ok(v.valid);A.equal(v.out.relation,'favorable');A.equal(v.out.averagePrice,'1000.8750');
const ca=ledger(s.split('\n').slice(0,-1).join('\n').replaceAll('margin-long','cash'),{count:'2',qty:'300',amount:'300262.5',fee:'30'});const b=newPlan('cash');A.ok(C.compare(ca,b,{...ids,plan:P.identity(b[0].plan)},true,now).valid);
const p=newPlan();function revised(at){const plan=JSON.parse(JSON.stringify(p[0].plan));plan.revision=2;plan.previousRevision=1;plan.analysisAt=new Date(at-1000).toISOString();plan.dataAsOf=new Date(at-2000).toISOString();plan.expiresAt=new Date(at+3600000).toISOString();const raw=JSON.stringify(plan),v=P.preview(raw,p,at);return P.register(raw,p,v.canonical,true,at).records;}
const pi={...ids,plan:P.identity(p[0].plan)};
A.equal(C.compare(ledger(),revised(Date.parse('2026-12-01T00:01:30Z')),pi,true,now).valid,false);A.equal(C.compare(ledger(),revised(Date.parse('2026-12-01T00:02:00Z')),pi,true,now).valid,false);A.ok(C.compare(ledger(),revised(Date.parse('2026-12-01T00:03:00Z')),pi,true,now).out.oldRevision);
const fractional=s.split('\n').slice(0,3).join('\n').replace(',100,1000.125,10',',1,1000,10').replace(',200,1001.250,20',',2,1001,20');const f=ledger(fractional,{count:'2',qty:'3',amount:'3002',fee:'30'});v=C.compare(f,p,pi,true,now);A.ok(v.valid);A.equal(v.out.averagePrice,'1000.6667');A.equal(v.out.roundedAverage,true);A.equal(v.out.exactDifferenceNumeratorTicks,'20000');A.equal(v.out.exactDifferenceDenominator,'3');
A.ok(C.remainsCurrent(r,ledger(),records,ids,true,now+1000));A.equal(C.remainsCurrent(r,ledger(),records,ids,true,now+86400000),false);A.equal(C.remainsCurrent(r,ledger(),records,ids,false,now),false);
const corrupt=JSON.parse(JSON.stringify(ledger()));corrupt.rows[1].grossYen='1.000';A.equal(C.compare(corrupt,records,ids,true,now).valid,false);
console.log('PASS execution-plan compare: exact weighted reference, timing, later revisions, direction, provided fills, zero writes');
{
 const h='order,fill,time,code,product,action,side,qty,price,fee';
 const rows=Array.from({length:5000},(_,i)=>'scope-'+i+',single-'+i+',2026-12-01T09:01:00+09:00,0001,margin-long,open,buy,1,1000,0');
 const all=ledger([h,...rows].join('\n'),{count:'5000',qty:'5000',amount:'5000000',fee:'0'});
 const groups=C.orders(all,now);A.equal(groups.length,5000);A.deepEqual(groups[4999],C.order(all,'A','scope-4999',now));A.equal(groups[4999].quantity,'1');
 const existing=C.orders(ledger(),now);A.deepEqual(existing[0],C.order(ledger(),'A','ord1',now));A.equal(existing[0].fillCount,2);A.equal(existing[0].quantity,'300');
 console.log('PASS 5000 singleton groups and exact multi-fill group parity');
}

{
 const rows=Array.from({length:101},(_,i)=>({orderId:'target-order-extra-'+i,code:'0002'}));rows.push({orderId:'target-order',code:'0001'});
 const a=C.searchOrders(rows,'target-order');A.equal(a.total,102);A.equal(a.items.length,100);A.equal(a.items[0].orderId,'target-order');A.equal(rows[0].orderId,'target-order-extra-0');
 A.deepEqual(C.searchOrders(rows,'0001').items,[rows[101]]);A.deepEqual(C.searchOrders(rows,'nothing'),{total:0,items:[]});
 console.log('PASS exact ID is reachable beyond 100 partial matches, code and no-match filtering');
}
