'use strict';
// Pure synthetic acceptance oracle for RC28. Never opens storage, browser,
// broker, or network; no backup file produced. Do not import into live records.
const assert=require('node:assert/strict'),P=require('./portfolio-core'),D=require('./dashboard-core'),O=require('./pretrade-core'),M=require('./pretrade-margin'),B=require('./backup-core'),V=require('./pretrade-view-core');
const now=Date.parse('2030-01-08T01:00:00Z'),T=new Date(now-60_000).toISOString();
const account=(id,principal=null)=>({id,name:'合成試験'+id,equity:1000000,limit:5,themeLimit:3,...(principal===null?{}:{margin:{principal,effective:principal/2,collateral:0,threshold:20},marginUpdatedAt:T,reconciledAt:T,reconciliationEvidence:{source:'manual-comparison',count:1,principal,verifiedAt:T}})});
const position=(id,account,code,kind,entry,current,stop,theme,lotKey='')=>({id,account,code,name:'合成明細'+id,kind,entry,current,stop,theme,lotKey,qty:100,updatedAt:T,quoteObservedAt:T,quoteSource:'manual-confirmation'});
const fixture={accounts:[account('A'),account('B',200000),account('C',200000),account('D',100000)],positions:[
 position('A1','A','1000','cash',1000,1100,1000,'テーマX、テーマY'),
 position('B1','B','1000','long',2000,2100,2000,'テーマX'),
 position('C1','C','2000','short',2000,1900,2000,'テーマY'),
 position('D1','D','3000','cash',1000,1000,900,'テーマZ'),
 position('D2','D','3000','long',1000,1000,950,'テーマZ','lot1')
]};
const {accounts,positions}=fixture;
const order=(account,extra={})=>({account,direction:'cash',entry:1000,stop:950,qty:100,lotSize:100,theme:'テーマX、テーマY',shock:10,gapRate:5,...extra});
const assess=(state,o)=>O.assess(state.accounts,state.positions,o,now);
const dashboard=(state)=>D.calculate(state.accounts,state.positions,10,0,now);
let passed=0;function test(name,fn){fn();passed++;console.log('PASS '+name);}
test('01 単体買7%・売8%と口座未検証',()=>{
 const long=assess(fixture,order('',{entry:5000,stop:4650,direction:'long'}));
 const short=assess(fixture,order('',{entry:5000,stop:5400,direction:'short'}));
 assert.equal(long.newRisk,35000);assert.equal(short.newRisk,40000);
 assert.equal(long.complete,false);assert.equal(short.complete,false);
});
test('02 四口座・同コード・テーマ重複を分離',()=>{
 const d=dashboard(fixture);assert.equal(d.totalRisk,45000);assert.equal(d.positionCount,5);
 assert.deepEqual(d.byAccount.map(x=>x.risk),[10000,10000,10000,15000]);
 assert.deepEqual(Object.fromEntries(d.themes.map(x=>[x.name,x.risk])),{'テーマX':20000,'テーマY':20000,'テーマZ':15000});
 const r=assess(fixture,order('A'));assert.equal(r.newRisk,5000);assert.equal(r.existingRisk,10000);assert.equal(r.total,15000);
 assert.equal(r.budget,50000);assert.equal(r.themeBudget,30000);assert.equal(r.complete,true);
 assert.deepEqual(r.themeBreakdown.map(x=>x.risk),[10000,10000]);assert.equal(r.themeRisk+r.newRisk,15000);
});
test('03 口座予算内・テーマ超過は価格情報不明でも警告保持',()=>{
 const o=order('A',{stop:700,theme:'テーマX'}),r=assess(fixture,o);
 assert.equal(r.total,40000);assert.equal(r.exceeds,false);assert.equal(r.themeExceeds,true);assert.equal(r.status,'exceeded');
 const modified={...fixture,positions:positions.map(p=>p.account==='A'?{...p,quoteObservedAt:null}:p)};
 const stale=assess(modified,o);assert.equal(stale.complete,false);assert.equal(stale.status,'exceeded');assert.equal(stale.themeExceeds,true);
});
test('04 買売・口座切替の数値',()=>{
 const b=assess(fixture,order('B',{direction:'long',entry:2000,stop:1950,theme:'テーマX'}));
 const c=assess(fixture,order('C',{direction:'short',entry:2000,stop:2050,theme:'テーマY'}));
 const d=assess(fixture,order('D',{theme:'テーマZ'}));
 assert.deepEqual([b.existingRisk,c.existingRisk,d.existingRisk],[10000,10000,15000]);
 assert.deepEqual([b.newRisk,c.newRisk,d.newRisk],[5000,5000,5000]);
 assert.equal(assess(fixture,order('C',{direction:'short',stop:950,theme:'テーマY'})).status,'invalid');
});
test('05 保有のみと新規追加後の信用ストレスを混同しない',()=>{
 const d=dashboard(fixture),b=d.byAccount.find(x=>x.id==='B'),c=d.byAccount.find(x=>x.id==='C');
 assert.deepEqual([b.margin.before,b.margin.after,c.margin.before,c.margin.after],[50,39.5,50,40.5]);
 const bnew=M.calculate(accounts[1],positions,order('B',{direction:'long',entry:2000,stop:1950,theme:'テーマX',collateralShock:0}),now);
 const cnew=M.calculate(accounts[2],positions,order('C',{direction:'short',entry:2000,stop:2050,theme:'テーマY',collateralShock:0}),now);
 assert.equal(bnew.valid,true);assert.equal(cnew.valid,true);assert.deepEqual([bnew.after,cnew.after],[14.75,15.25]);
});
test('06 信用明細の欠落・口座隔離',()=>{
 const missing={...fixture,positions:positions.filter(p=>p.account!=='B')};
 assert.equal(P.creditReconciliation(accounts[1],missing.positions,now).valid,false);
 assert.equal(assess(missing,order('B',{direction:'long',entry:2000,stop:1950,theme:'テーマX'})).complete,false);
 assert.equal(assess(missing,order('A')).total,15000);assert.equal(assess(missing,order('A')).complete,true);
 assert.equal(dashboard(missing).riskComplete,false);
});
test('07 明示不正信用資料、48h前/未来/欠落の価格時点',()=>{
 for(const principal of [-1,'不明',undefined]){const bad={...fixture,accounts:accounts.map(a=>a.id==='A'?{...a,margin:{principal}}:a)};assert.equal(assess(bad,order('A')).complete,false);}
 for(const time of [null,new Date(now-48*3600000).toISOString(),new Date(now+1000).toISOString()]){
  const bad={...fixture,positions:positions.map(p=>p.account==='A'?{...p,quoteObservedAt:time}:p)};assert.equal(assess(bad,order('A')).complete,false);
 }
});
test('08 復元は全証跡を再確認、金額とロットを保持',()=>{
 const clone=JSON.parse(JSON.stringify(B.make(fixture,null)));
 assert.deepEqual(B.check(clone),{accounts:4,positions:5});
 const restored=JSON.parse(B.prepare(clone,null)[B.PORTFOLIO_KEY]);
 assert.equal(restored.positions.length,5);assert.equal(restored.positions.find(p=>p.id==='D2').lotKey,'lot1');
 assert.ok(restored.positions.every(p=>p.quoteObservedAt===null&&p.quoteSource===null));
 assert.ok(restored.accounts.every(a=>a.reconciledAt===null&&a.marginUpdatedAt===null));
 assert.equal(assess(restored,order('A')).complete,false);assert.equal(dashboard(restored).riskComplete,false);
});
test('09 イベント・RRは既知予算超過を変えない',()=>{
 const o=order('A',{stop:700,theme:'テーマX'}),r=assess(fixture,o),before=JSON.stringify(r);
 const plan=V.rewardScenario(o,r,1600);
 assert.deepEqual(plan,{kind:'reference',loss:30000,reward:60000,ratio:2});
 assert.equal(V.eventReview({identity:V.eventIdentity('A','1000'),status:'scheduled',at:now},'A','1000',now).kind,'caution');
 assert.equal(JSON.stringify(r),before);assert.equal(r.status,'exceeded');
});
assert.equal(passed,9);
console.log('9 fixed synthetic acceptance oracles PASS; device timing, live SBI, human interpretation and release NOT assessed.');
