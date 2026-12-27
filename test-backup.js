'use strict';
const assert=require('node:assert/strict'),B=require('./backup-core');
const p={accounts:[{id:'a',name:'サンプル',equity:1000000}],positions:[{id:'p',account:'a',kind:'long',code:'5803',entry:3000,current:2900,qty:100}]};
let doc=B.make(p,{assets:'1000000',risk:'0.5'}),result=B.check(JSON.parse(JSON.stringify(doc)));
assert.deepEqual(result,{accounts:1,positions:1});
assert.throws(()=>B.check({...doc,version:2}));
assert.throws(()=>B.check({...doc,portfolio:{...p,positions:[{...p.positions[0],account:'unknown'}]}}));
assert.throws(()=>B.check({...doc,portfolio:{...p,positions:[{...p.positions[0],qty:-2}]}}));
assert.throws(()=>B.check({...doc,portfolio:{...p,accounts:[p.accounts[0],p.accounts[0]]}}));
console.log('BackupCore: 5 assertions PASS');

// RC37-R3 all JSON number lexemes, including dynamic period theme keys.
// Quoted strings, exact canonical old decimals and exponent notation remain.
{
 const B=require('./backup-core'),assert=require('node:assert/strict');
 for(const raw of [
  '{"loss":100.000000000000001}',
  '{"themeLosses":{"架空X":100.000000000000001}}',
  '{"limits":{"a":{"day":100.000000000000001}}}',
  '{"reconciliationEvidence":{"count":1.00000000000000001}}',
  '{"history":{"old":{"price":1.00000000000000001}}}',
  '{"schemaVersion":1.00000000000000001}',
  '{"array":[1.00000000000000001]}'
 ])assert.throws(()=>B.parseRaw(raw),/丸め/);
 const raw='{"loss":1e2,"note":"100.000000000000001","themeLosses":{"架空X":100.12345},"small":1e-7}';
 assert.deepEqual(B.parseRaw(raw),JSON.parse(raw));
 console.log('PASS raw numeric token equivalence without field whitelist');
}
{
 const B=require('./backup-core'),P=require('./period-loss-core'),A=require('node:assert/strict');
 const account={id:'a',name:'架空',equity:1000},now=Date.parse('2026-12-26T03:00:00Z'),date='2026-12-25';
 let ledger=P.setLimits(P.empty(),['a'],'a',{day:100,week:100,themes:{'架空X':{day:100,week:100}}}).state;
 const put=P.upsert(ledger,['a'],{accountId:'a',dateJST:date,loss:100,scope:'closed',basis:'gross-loss',observedAt:new Date(now).toISOString(),themesComplete:true,themeLosses:{'架空X':100}},now);A.equal(put.valid,true);
 const raw=JSON.stringify(B.make({accounts:[account],positions:[],periodLossBudget:put.state},null));
 A.ok(B.check(B.parseRaw(raw)));
 const replaced=raw.replace('"loss":100','"loss":100.000000000000001').replace('"themeLosses":{"架空X":100}','"themeLosses":{"架空X":100.000000000000001}');
 A.notEqual(replaced,raw);A.throws(()=>B.parseRaw(replaced),/丸め/);
 A.equal(JSON.parse(replaced).portfolio.periodLossBudget.snapshots[P.key('a',date)].loss,100,'old JSON conversion reproduces disguised integer');
 console.log('PASS RC37 R3 valid portable period ledger rejects disguised integer and dynamic tag amounts before restore');
}
