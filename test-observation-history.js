'use strict';
const A=require('node:assert/strict'),C=require('./observation-history-core');
const t=Date.parse('2027-01-01T01:00:00Z'),clone=x=>JSON.parse(JSON.stringify(x));
function setup(kind='long'){let p=C.demoPosition(kind),s=null;return {get p(){return p},get s(){return s},point(price,i){const e=C.demoEvent(p,price,t+i*60000);s=C.advance(s,e,p.account,p.id);p=e.after[0];return C.summary(s);},event(e){s=C.advance(s,e,p.account,p.id);return C.summary(s);}};}
for(const kind of ['long','cash','short']){
 const d=setup(kind),short=kind==='short',prices=short?[990,930,970]:[1010,1070,1030];
 let r=d.point(prices[0],0);A.equal(r.count,1);A.equal(r.latest,'1000');A.equal(r.max,null);A.equal(r.min,null);A.equal(r.shrink,null);
 d.point(prices[1],1);r=d.point(prices[2],2);A.equal(r.count,3);A.equal(r.max,'7000');A.equal(r.min,'1000');A.equal(r.latest,'3000');A.equal(r.shrink,'4000');
 r=d.point(prices[2],2);A.equal(r.count,3);A.equal(r.shrink,'4000');
 r=d.event({kind:'non-price-commit'});A.equal(r.count,0);A.equal(r.max,null);A.equal(r.interval,1);
 r=d.point(short?1020:980,3);A.equal(r.interval,2);A.equal(r.count,1);A.equal(r.latest,'-2000');A.equal(r.max,null);
 r=d.point(short?1040:960,4);A.equal(r.min,'-4000');A.equal(r.max,'-2000');A.equal(r.shrink,'2000');
}
const negative=[
 ['failure',e=>e.success=false],['no evidence',e=>e.kind='generic-commit'],
 ['nonprice',e=>e.after[0].stop=800],['qty',e=>e.after[0].qty=50],['entry',e=>e.after[0].entry=990],
 ['direction',e=>e.after[0].kind='short'],['code',e=>e.after[0].code='0002'],['lot',e=>e.after[0].lotKey='different'],
 ['account',e=>e.after[0].account='fictional-B'],['id',e=>e.after[0].id='different'],['delete',e=>e.after=[]],
 ['unknown lot',e=>e.before[0].lotKey=''],['mixed aggregate',e=>e.before.push({...e.before[0],id:'another',lotKey:''})],
 ['duplicate id',e=>e.before.push(clone(e.before[0]))],['duplicate lot',e=>e.before.push({...e.before[0],id:'another'})],
 ['missing update',e=>e.rows=[]],['null row',e=>e.rows=[null]],['null position',e=>e.before=[null]],['csv no time',e=>e.after[0].quoteObservedAt=null],
 ['future',e=>e.now=t-1],['invalid price',e=>e.rows[0].price='0'],['precision',e=>e.rows[0].price='1020.00001'],
 ['unverified previous',e=>e.before[0].quoteObservedAt=null],['missed prior',e=>e.before[0].updatedAt='2027-01-01T02:00:00.000Z'],
 ['wrong output quote',e=>e.after[0].quoteObservedAt='2027-01-01T02:00:00.000Z']
];
for(const [name,mutate] of negative){const d=setup();d.point(1010,0);const e=C.demoEvent(d.p,1020,t+60000);mutate(e);const r=d.event(e);A.equal(r.count,0,name);A.equal(r.shrink,null,name);A.ok(r.reason);}
for(const [price,offset] of [[1020,0],[1020,-1]]){const d=setup();d.point(1010,0);const e=C.demoEvent(d.p,price,t+offset*60000);A.equal(d.event(e).count,0);}
let p={...C.demoPosition('long'),entry:1000.0001,qty:3},e=C.demoEvent(p,1000.0004,t),s=C.advance(null,e,p.account,p.id);
A.equal(C.summary(s).latest,'0.0009');p=e.after[0];e=C.demoEvent(p,999.9999,t+60000);s=C.advance(s,e,p.account,p.id);A.equal(C.summary(s).min,'-0.0006');A.equal(C.summary(s).shrink,'0.0015');
// Same ID after an explicit interruption is a new interval; old observations are never reused.
const d=setup();d.point(1100,0);d.event({kind:'restore'});A.equal(d.point(900,1).interval,2);A.equal(C.summary(d.s).max,null);
console.log('PASS observation point exact arithmetic, buy/sell, idempotent and '+negative.length+' interruption boundaries; synthetic only');
