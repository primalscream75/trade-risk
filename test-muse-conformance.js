'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('./trade-plan-core'),E=require('./episode-demo-core'),V=require('./tools/muse-conformance/verify');
const d=__dirname+'/tools/muse-conformance/fixtures/',read=p=>fs.readFileSync(d+p,'utf8');
const t=Date.parse('2027-01-04T00:00:00.000Z'),raw=read('plan-fixed.json'),p=V.plan(raw,t);
A.equal(P.identity(p.plan),'interop-test-001#1');
A.throws(()=>V.plan(raw,t+3600000),/期限/);
for(const name of ['invalid-reserved-text','invalid-direction','invalid-revision','invalid-currency','invalid-time-order','invalid-duplicate-key'])A.throws(()=>V.plan(read(name+'.json'),t));
const r=P.register(raw,[],p.canonical,true,t);
A.equal(P.register(raw,r.records,p.canonical,true,t).status,'duplicate');
A.throws(()=>P.preview(P.interopDemo(t+1000),r.records,t+1000),/衝突/);
for(const mode of ['partial','complete']){
 const x=read('result-expected-'+mode+'.json'),result=V.result(raw,x);
 A.equal(result.planId,'interop-test-001');A.equal(result.revision,1);
 A.deepEqual([result.completed,result.open,result.realizedLinkedNetYen,result.completedNetYen],mode==='partial'?[1,1,'800','-4100']:[2,0,'-1300','-1300']);
 A.equal(result.bilateralVerified,false);
 const bad=JSON.parse(x);bad.result.details[0].planId='other';A.throws(()=>V.result(raw,JSON.stringify(bad)),/mismatch/);
 const badTime=JSON.parse(x);badTime.generatedAt=new Date(t+3600000).toISOString();A.throws(()=>V.result(raw,JSON.stringify(badTime)),/期限/);
 A.throws(()=>V.result(raw,x.replace('"revision": 1','"revision": 1, "revision": 1')),/重複/);
}
A.throws(()=>V.result(raw,read('invalid-result-id.json')),/mismatch/);
const ordinary=JSON.parse(P.demo(t));ordinary.planId='arbitrary-private-id';ordinary.rationale='FAKE-PRIVATE-TEXT';
const pp=P.preview(JSON.stringify(ordinary),[],t),rr=P.register(JSON.stringify(ordinary),[],pp.canonical,true,t),out=E.build(rr.records,P.identity(pp.plan),'partial',t);
A.equal(out.plan.planId,'demo-plan');A.ok(!JSON.stringify(out).includes('PRIVATE'));A.ok(!JSON.stringify(out).includes('arbitrary-private-id'));A.throws(()=>V.plan(JSON.stringify(ordinary),t),/reserved/);A.throws(()=>V.result(raw,JSON.stringify(out)),/reserved/);
console.log('PASS fixed plan/result conformance, reserved ID only, same version conflict, expiry, invalid plans and results, generic alias preserved');
