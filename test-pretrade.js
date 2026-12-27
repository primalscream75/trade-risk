'use strict';
const assert=require('node:assert/strict'),P=require('./pretrade-core');
let n=0;function check(v,msg){assert.ok(v,msg);n++;}
const date=new Date().toISOString();
const accounts=[{id:'a',name:'本人',equity:10000000,limit:2,themeLimit:1,reconciledAt:date,marginUpdatedAt:date,margin:{principal:500000},reconciliationEvidence:{source:'manual-comparison',verifiedAt:date,count:1,principal:500000}},{id:'b',name:'妻',equity:20000000,limit:2,themeLimit:1,reconciledAt:date,marginUpdatedAt:date,margin:{principal:3900000},reconciliationEvidence:{source:'manual-comparison',verifiedAt:date,count:1,principal:3900000}}];
const positions=[{id:'p',account:'a',code:'1000',kind:'long',current:5100,stop:4900,entry:5000,qty:100,theme:'半導体',updatedAt:date,quoteObservedAt:date,quoteSource:'manual-confirmation'},{id:'q',account:'b',code:'2000',kind:'long',current:4000,stop:3800,entry:3900,qty:1000,theme:'半導体',updatedAt:date,quoteObservedAt:date,quoteSource:'manual-confirmation'}];
const order={account:'a',direction:'long',entry:5000,stop:4800,qty:500,theme:'半導体'};
let r=P.assess(accounts,positions,order);
check(r.status==='exceeded','combined theme budget exceeded');
check(r.newRisk===100000,'new risk 100k');
check(r.existingRisk===20000,'existing risk 20k');
check(r.total===120000,'total risk 120k');
check(r.budget===200000,'account budget 200k');
check(r.themeExceeds===true,'theme cap breached');
check(r.accountUpperQty===900,'account-only cap 900 shares');
check(r.themeUpperQty===400,'theme-only cap 400 shares');
check(r.upperQty===400,'combined cap must use tighter theme ceiling');
check(r.complete===true,'known data complete');
check(r.newShock===250000,'10% order price shock');
check(r.lotSize===100,'default round-lot size');
r=P.assess(accounts,positions,{...order,qty:100});
check(r.status==='within-budget','small order within budgets');
check(r.newRisk===20000,'small order 20k');
r=P.assess(accounts,positions,{...order,stop:5200});
check(r.status==='invalid','wrong stop direction rejected');
r=P.assess(accounts,positions,{...order,account:'b',qty:100});
check(r.existingRisk===200000,'wife position isolated'); 
check(r.exceeds===false,'wife account budget is distinct from husband'); 
r=P.assess(accounts,[{...positions[0],stop:0},positions[1]],order);
check(r.status==='unverified','missing existing stop is not approved');
check(r.reasons.some(x=>x.includes('撤退価格')),'missing stop warning');
r=P.assess(accounts,[{...positions[0],quoteObservedAt:null,quoteSource:null},positions[1]],order);
check(r.status!=='within-budget'&&r.reasons.some(x=>x.includes('価格更新')),'stale price cannot yield clean approval');
r=P.assess(accounts,[],order);
check(r.status==='unverified','no holdings does not imply safety');
r=P.assess(accounts,positions,{...order,account:'other'});
check(r.status==='unavailable','missing account');
r=P.assess(accounts,positions,{...order,direction:'short',stop:5200});
check(r.newRisk===100000,'short stop risk');
r=P.assess(accounts,positions,{...order,lotSize:200});check(r.status==='invalid','invalid board lot size flagged');
r=P.assess(accounts,positions,{...order,qty:200,lotSize:200});check(r.upperQty===400,'lot size applied to computed cap');
r=P.assess(accounts,positions,{...order,qty:100,lotSize:1});check(r.upperQty===400,'single-share size supported');
r=P.assess(accounts,positions,{...order,theme:''});check(r.status==='invalid','missing theme blocked');
r=P.assess(accounts,positions,{...order,shock:110});check(r.status==='invalid','unreasonable shock blocked');
r=P.assess(accounts,[{...positions[0],stop:0},positions[1]],order);check(r.upperQty!==null&&r.status==='unverified','missing existing stop must not be labelled safe');
r=P.assess(accounts,positions,{...order,shock:''});check(r.status==='invalid','blank shock is not zero percent');
r=P.assess(accounts,positions,{...order,qty:' '});check(r.status==='invalid','blank quantity is invalid');
const lotBase={...positions[0],name:'フジクラ [5803]',code:'5803'};
r=P.assess(accounts,[{...lotBase,id:'aggregate'},{...lotBase,id:'detail',lotKey:'2026-A'},positions[1]],{...order,qty:100});
check(r.status==='unverified'&&r.reasons.some(x=>x.includes('二重計上')),'existing aggregate plus detail invalidates safe verdict');
r=P.assess([{...accounts[0],margin:{principal:1000000},reconciliationEvidence:{...accounts[0].reconciliationEvidence,count:2,principal:1000000}},accounts[1]],[{...lotBase,id:'a1',lotKey:'2026-A'},{...lotBase,id:'a2',lotKey:'2026-B'},positions[1]],{...order,qty:100});
check(r.status==='within-budget','two independently reconciled lots supported');
r=P.assess(accounts,[{...lotBase,id:'a1',lotKey:'2026-A'},{...lotBase,id:'a2',lotKey:'2026-A'},positions[1]],{...order,qty:100});
check(r.status==='unverified'&&r.reasons.some(x=>x.includes('重複')),'duplicate detailed lot ID stops approval');
r=P.assess(accounts,[{...lotBase,id:'same',lotKey:'2026-A'},{...lotBase,id:'same',lotKey:'2026-B'},positions[1]],{...order,qty:100});
check(r.status==='unverified','duplicate stored internal IDs stop approval');
r=P.assess([{...accounts[0],reconciledAt:null},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified'&&r.reasons.some(x=>x.includes('全信用建玉')),'unreconciled credit positions must be unverified');
r=P.assess([{...accounts[0],reconciledAt:new Date(Date.now()-90000000).toISOString()},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified','reconciliation older than 24h is not reliable');
r=P.assess([{...accounts[0],reconciledAt:new Date(Date.parse(date)-1000).toISOString()},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified','reconciliation before latest position update is invalid');
r=P.assess([{...accounts[0],reconciliationEvidence:null},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified'&&r.reasons.some(x=>x.includes('明細件数')),'legacy checked timestamp without evidence is unverified');
r=P.assess([{...accounts[0],reconciliationEvidence:{...accounts[0].reconciliationEvidence,count:2}},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified','mismatched count blocked');
r=P.assess([{...accounts[0],margin:{principal:600000}},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified','registered margin principal mismatch blocked');
r=P.assess([{...accounts[0],marginUpdatedAt:null},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified'&&r.reasons.some(x=>x.includes('保証金画面')),'missing margin snapshot time blocks clean budget');
r=P.assess([{...accounts[0],marginUpdatedAt:new Date(Date.now()-90000000).toISOString()},accounts[1]],positions,{...order,qty:100});
check(r.status==='unverified','expired margin snapshot blocks budget');
console.log('PASS '+n+' pretrade risk checks');

const solo=P.assess([],[],{direction:'long',entry:5000,stop:4800,qty:500,lossBudget:50000,gapRate:5});
check(solo.status==='standalone'&&!solo.complete,'standalone never claims account verification');
check(solo.newRisk===100000&&solo.notional===2500000&&solo.stopRate===4,'standalone loss and notional');
check(solo.standaloneCap===200&&solo.standaloneGapCap===100,'standalone budget caps');
check(P.assess([],[],{direction:'short',entry:5000,stop:5200,qty:100}).newRisk===20000,'standalone short');
check(P.assess([],[],{direction:'long',entry:5000,stop:5200,qty:100}).status==='invalid','standalone invalid stop');
check(P.assess([],[],{direction:'long',entry:5000,stop:4800,qty:100,lossBudget:-1}).status==='invalid','standalone invalid budget');

{const unknown=P.assess(accounts,[{...positions[0],theme:'未分類'},positions[1]],{...order,qty:100});check(!unknown.complete&&unknown.reasons.some(x=>x.includes('テーマ未分類')),'unclassified holding cannot imply complete theme risk');}
{const huge=P.assess(accounts,positions,{...order,entry:1e308,stop:1,qty:100});check(huge.status==='invalid','overflow order rejected');}
{const bad=P.assess(accounts,positions,{...order,lotSize:0});check(bad.upperQty===null,'invalid lot never generates cap');}

// A cash holding cannot stand in for absent credit rows when margin data
// or preserved reconciliation evidence indicates an unaccounted credit position.
{
 const cash={...positions[0],kind:'cash'};
 const cashOrder={...order,direction:'cash',qty:100};
 const mismatch=P.assess(accounts,[cash,positions[1]],cashOrder);
 check(mismatch.status==='unverified'&&!mismatch.complete,'known credit principal missing rows must not report clean budget');
 check(mismatch.reasons.some(x=>x.includes('信用建玉が未登録')),'missing-credit reason is actionable');
 const {summarize}=require('./pretrade-view-core'),{scenarios}=require('./pretrade-adjust');
 check(!summarize(mismatch,null,'cash').canShowMax,'incomplete credit rows cannot enable quantity cap');
 check(scenarios(mismatch,100,null).length===0,'incomplete credit rows cannot show reduction scenario');
 const evidenceOnly=P.assess([{...accounts[0],margin:null},accounts[1]],[cash,positions[1]],cashOrder);
 check(evidenceOnly.status==='unverified','credit evidence alone still blocks clean verdict');
 const exceeded=P.assess(accounts,[cash,positions[1]],{...cashOrder,qty:1000});
 check(exceeded.status==='exceeded'&&!exceeded.complete,'known over-budget warning survives missing credit data');
 const cashOnly={...accounts[0],margin:{principal:0},reconciledAt:null,reconciliationEvidence:null};
 check(P.assess([cashOnly,accounts[1]],[cash,positions[1]],cashOrder).status==='within-budget','actual cash-only account remains usable; other account credit is isolated');
}
console.log('PASS '+n+' total pretrade risk checks including missing credit rows');
