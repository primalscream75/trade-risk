'use strict';
const A=require('node:assert/strict'),M=require('./holding-reduction-core');
const now=Date.parse('2026-12-26T13:00:00+09:00'),stamp=new Date(now-60000).toISOString(),a={id:'a',equity:1000000,limit:5,themeLimit:3},b={id:'b',equity:900000,limit:5,themeLimit:3};
const p1={id:'p1',account:'a',code:'1000',name:'合成1',kind:'cash',entry:900,current:1000,stop:900,qty:500,theme:'AI、半導体',quoteObservedAt:stamp,quoteSource:'manual-confirmation',updatedAt:stamp};
const p2={...p1,id:'p2',code:'2000',name:'合成2',qty:200,stop:950,theme:'AI'};
const other={...p1,id:'other',account:'b',qty:100000};
const input={accounts:[a,b],positions:[p1,p2,other],accountId:'a',now,shock:10,holdingsConfirmed:true,reductions:[{positionId:'p1',qty:300}]};
const original=JSON.stringify(input),r=M.assess(input);
A.equal(r.valid,true);A.equal(r.complete,true);A.equal(r.before.gross,700000);A.equal(r.after.gross,400000);A.equal(r.before.registeredRisk,60000);A.equal(r.after.registeredRisk,30000);
A.equal(r.before.stress,70000);A.equal(r.after.stress,40000);A.equal(r.before.budget.status,'hypothetical-exceeded');A.equal(r.after.budget.status,'hypothetical-within-as-of');
A.equal(r.themes.find(x=>x.name==='AI').before.registeredRisk,60000);A.equal(r.themes.find(x=>x.name==='AI').after.registeredRisk,30000);
A.equal(r.themes.find(x=>x.name==='半導体').before.registeredRisk,50000);A.equal(r.themes.find(x=>x.name==='半導体').after.registeredRisk,20000);
A.equal(r.after.registeredRisk,30000,'overlapping themes never double-count toward account');A.equal(JSON.stringify(input),original,'no mutations');
const all=M.assess({...input,reductions:[{positionId:'p1',qty:500},{positionId:'p2',qty:200}]});A.equal(all.after.gross,0);A.equal(all.after.registeredRisk,0);A.equal(all.complete,true);A.match(all.notice,/仮定/);
const zero=M.assess({...input,reductions:[]});A.deepEqual(zero.before,zero.after);
for(const reductions of [[{positionId:'other',qty:1}],[{positionId:'p1',qty:501}],[{positionId:'p1',qty:1},{positionId:'p1',qty:2}],[{positionId:'p1',qty:'1'}],[{positionId:'p1',qty:-1}],[{positionId:'p1',qty:0.5}],[{positionId:'p1',qty:Infinity}]])A.equal(M.assess({...input,reductions}).valid,false);
A.equal(M.assess({...input,positions:[p1,{...p2,id:'p1'}]}).valid,false);
A.equal(M.assess({...input,accounts:[a,a]}).valid,false);
for(const changed of [{...p1,stop:null},{...p1,stop:'900'},{...p1,stop:1100},{...p1,quoteObservedAt:null},{...p1,quoteObservedAt:new Date(now+1000).toISOString()},{...p1,theme:''}]){
 const x=M.assess({...input,positions:[changed,p2,other],reductions:[{positionId:'p1',qty:500}]});
 A.equal(x.valid,true);A.equal(x.complete,false);A.equal(x.after.budget.status,'unverified');A.equal(x.after.registeredRisk,10000,'unknown removed row never makes whole account verified');
}
const partial=M.assess({...input,holdingsConfirmed:false});A.equal(partial.complete,false);A.equal(partial.before.budget.status,'registered-exceeded-unverified');A.equal(partial.after.budget.status,'unverified');
A.equal(M.assess({...input,positions:[p1,p2,other,{...p1,id:'orphan',account:'missing'}]}).complete,false);
A.equal(M.assess({...input,positions:[p1,p2,{...p1,id:'dup'}]}).complete,false);
A.equal(M.assess({...input,positions:[p1,p2,{...p1,id:'detail',lotKey:'2026-test'}]}).complete,false);
A.equal(M.assess({...input,positions:[p1,other],accounts:[{...a,margin:{principal:100000}},b]}).complete,false,'credit rows missing despite positive principal');
const short={...p1,id:'s1',kind:'short',qty:100,entry:1100,current:1000,stop:1100,theme:'AI'};
const creditA={...a,margin:{principal:110000,effective:100000,collateral:0,threshold:20},marginUpdatedAt:stamp,reconciledAt:stamp,reconciliationEvidence:{source:'manual-comparison',verifiedAt:stamp,count:1,principal:110000}};
const sr=M.assess({...input,accounts:[creditA,b],positions:[short,other],reductions:[{positionId:'s1',qty:60}]});A.equal(sr.complete,true);A.equal(sr.before.registeredRisk,10000);A.equal(sr.after.registeredRisk,4000);A.equal(sr.before.creditPrincipal,110000);A.equal(sr.after.creditPrincipal,44000);A.equal(sr.after.creditStress,4000);A.equal(sr.reductions[0].afterQty,40);A.equal(Object.hasOwn(sr.after,'marginRate'),false,'maintenance not inferred');
const badCredit=M.assess({...input,accounts:[{...creditA,reconciledAt:null},b],positions:[short,other],reductions:[{positionId:'s1',qty:100}]});A.equal(badCredit.complete,false);A.equal(badCredit.after.budget.status,'unverified');
A.equal(M.assess({...input,positions:[{...p1,current:Number.MAX_SAFE_INTEGER},p2,other]}).valid,false);
A.equal(M.assess({...input,accounts:[{...a,limit:101},b]}).before.budget.status,'invalid-limit');
console.log('PASS holding reduction synthetic: actual existing lots, account isolation, multi-theme, long/short, complete/incomplete, stale, duplicate, explicit full hypothetical, invalid input, credit gate, no mutation');

// Full-snapshot duplicated IDs must keep the before/after registration incomplete.
{
 const compared=M.assess({...input,positions:[p1,p2,{...other,id:p1.id}],reductions:[{positionId:p1.id,qty:p1.qty}]});
 A.equal(compared.valid,false);A.match(compared.reason,/重複/);A.equal(compared.before,undefined);A.equal(compared.after,undefined);
 for(const badId of ['a\u0000','a'.repeat(101)]){
  const invalid=M.assess({...input,accounts:[{...a,id:badId},b],accountId:badId,positions:[{...p1,account:badId},other],reductions:[]});
  A.equal(invalid.valid,false);A.equal(invalid.before,undefined);A.equal(invalid.after,undefined);
 }
 const legit=M.assess({...input,accounts:[{...a,id:'all'},b],accountId:'all',positions:[{...p1,account:'all'},other],reductions:[]});
 A.equal(legit.valid,true);A.deepEqual(legit.before,legit.after);
}
for(const id of ['p\u0000',' p ','p'.repeat(121)]){
 const bad=M.assess({...input,positions:[{...p1,id},p2,other],reductions:[]});
 A.equal(bad.valid,false);A.equal(bad.before,undefined);A.equal(bad.after,undefined);
}
