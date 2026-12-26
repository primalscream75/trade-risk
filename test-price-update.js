'use strict';
const A=require('node:assert/strict'),P=require('./price-update-core');
const now=Date.parse('2026-11-29T10:00:00Z'),t='2026-11-29T09:00:00Z';
const positions=[{id:'a',account:'one',current:100,updatedAt:'2026-11-29T08:00:00.000Z',quoteObservedAt:'2026-11-29T08:00:00.000Z',quoteSource:'manual-confirmation'},{id:'b',account:'two',current:200}];
const run=(rows,time=t)=>P.plan(positions,'one',rows,time,now);
A.deepEqual(run([{id:'a',price:'123.5'}]).updates,[{id:'a',current:123.5,updatedAt:'2026-11-29T10:00:00.000Z',quoteObservedAt:'2026-11-29T09:00:00.000Z',quoteSource:'manual-confirmation'}]);
for(const rows of [[],[{id:'b',price:100}],[{id:'a',price:0}],[{id:'a',price:''}],[{id:'a',price:Infinity}],[{id:'a',price:100},{id:'a',price:200}]])A.equal(run(rows).valid,false);
for(const time of ['', '2026-11-28T09:00:00Z','2026-11-29T11:00:00Z','2026-11-29T07:00:00Z'])A.equal(run([{id:'a',price:100}],time).valid,false);
A.equal(positions[0].current,100);
console.log('PASS bulk price update checks');

const q=P.parseQuotes('code,price\n5803,123.5\n7011,456',[{id:'a',account:'one',code:'5803'},{id:'b',account:'two',code:'7011'},{id:'c',account:'one',name:'銘柄 [5803]'}],'one');
A.deepEqual(q.rows,[{id:'a',price:123.5},{id:'c',price:123.5}]);A.deepEqual(q.unmatched,['7011']);
A.equal(P.parseQuotes('5803,1\n5803,2',positions,'one').valid,false);
A.equal(P.parseQuotes('5803,0',positions,'one').valid,false);

A.deepEqual(P.symbols([{account:'a',code:'5803'},{account:'a',name:'銘柄 [5803]'},{account:'a',code:'285A'},{account:'b',code:'7011'},{account:'a',name:'不明'}],'a'),['285A','5803']);

A.equal(P.plan(positions,'one',[{id:'a',price:true}],t,now).valid,false);
A.equal(P.plan(positions,'one',[{id:'a',price:null}],t,now).valid,false);
