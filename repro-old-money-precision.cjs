'use strict';
// Reproduction only. An expected OLD defect, not acceptance of this behavior.
const assert=require('node:assert/strict');const Core=require('./pretrade-core');
const now=Date.parse('2026-12-25T03:00:00Z'),iso=new Date(now).toISOString();
const accounts=[{id:'a',name:'架空A',equity:250,limit:1,themeLimit:1}];
const p=[{id:'p1',account:'a',code:'1000',name:'架空',kind:'cash',entry:100,current:100,qty:1,stop:99.9,theme:'X',quoteObservedAt:iso,quoteSource:'manual-confirmation',updatedAt:iso}];
const order={account:'a',direction:'cash',entry:'9007199254740993',stop:'9007199254740990',qty:'1',lotSize:'1',theme:'X',shock:10};
const r=Core.assess(accounts,p,order,now);assert.equal(BigInt(order.entry)-BigInt(order.stop),3n);assert.equal(r.newRisk,2);assert.equal(r.status,'within-budget');assert.equal(r.complete,true);console.log('KNOWN DEFECT reproduced: exact 3 yen vs rounded 2 yen; registration budget status must become unverified.');
