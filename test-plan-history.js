'use strict';
const A=require('node:assert/strict'),P=require('./trade-plan-core');
const at=Date.parse('2027-01-04T00:00:00.000Z'),date=n=>new Date(n).toISOString();
function reg(p,rs,t){const raw=typeof p==='string'?p:JSON.stringify(p),x=P.preview(raw,rs,t);return P.register(raw,rs,x.canonical,true,t).records;}
const plan=JSON.parse(P.demo(at));plan.planId='archive-fixture';
let first=reg(plan,[],at);
const newer=structuredClone(plan);newer.revision=2;newer.previousRevision=1;newer.entry.price='1010';newer.exit.stop='960';newer.analysisAt=date(at+60000);newer.dataAsOf=date(at);newer.expiresAt=date(at+7200000);
const both=reg(newer,first,at+120000),raw=P.snapshot(both,at+180000),now=at+3600001;
const p=P.previewArchive(raw,[],now);
A.equal(p.added.length,2);A.equal(p.duplicates,0);A.equal(p.states[0].expired,true);A.equal(p.states[0].historical,true);A.equal(p.states[1].historical,false);
A.deepEqual(p.records,both);A.equal(Object.isFrozen(p.records[0].plan),true);
A.throws(()=>P.restoreArchive(raw,[],p.token,false,now));
const restored=P.restoreArchive(raw,[],p.token,true,now);A.deepEqual(restored.records,both);
A.throws(()=>P.toPretrade(restored.records[0],'',null,now),/期限/);
A.equal(P.toPretrade(restored.records[1],'',null,now).entry,'1010');
const duplicate=P.previewArchive(raw,both,now);A.equal(duplicate.duplicates,2);A.equal(duplicate.added.length,0);
const merge=P.previewArchive(raw,first,now);A.equal(merge.added.length,1);A.equal(merge.duplicates,1);A.deepEqual(merge.records,both);
const expired=P.previewArchive(raw,[],at+7200001);A.ok(expired.states.every(x=>x.expired));
A.throws(()=>P.restoreArchive(raw,[],p.token,true,at+7200001),/再プレビュー/);
A.throws(()=>P.restoreArchive(raw,first,p.token,true,now),/再プレビュー/);
const mutate=(fn)=>{const f=JSON.parse(raw);fn(f);return JSON.stringify(f);};
for(const fn of [
 f=>f.records.push(f.records[1]),f=>f.records.shift(),f=>f.records.reverse(),f=>f.records[1].plan.previousRevision=0,
 f=>f.records[1].registeredAt=date(at),f=>f.records[0].registeredAt=date(at+3600001),
 f=>f.records[0].plan.direction='short',f=>f.records[0].fills=[],f=>f.records[0].settlements=[],f=>f.records[0].executionStatus='verified',
 f=>f.records[0].account='a',f=>f.records[0].approved=true,f=>f.exportedAt=date(now+1000),f=>f.records[0].plan.source.kind='muse-security',
 f=>f.records[0].plan.security.code='9999',f=>f.records[1].plan.rationale='',f=>f.extra=true,f=>f.records=[],
 f=>f.records=Array(101).fill(f.records[0]),f=>f.records[0].registeredAt='not-a-date'
])A.throws(()=>P.previewArchive(mutate(fn),[],now));
const conflict=mutate(f=>f.records[0].plan.rationale='changed');
A.throws(()=>P.previewArchive(conflict,both,now),/衝突/);
const conflictAt=mutate(f=>f.records[0].registeredAt=date(at+1));A.throws(()=>P.previewArchive(conflictAt,both,now),/衝突/);
A.throws(()=>P.previewArchive(raw.replace('"scope":','"scope":"duplicate","scope":'),[],now),/重複/);
A.throws(()=>P.previewArchive(' '.repeat(P.ARCHIVE_LIMIT+1),[],now));
A.throws(()=>P.previewArchive(P.interopDemo(at),[],now));
const reserved=reg(P.interopDemo(at),[],at);const interopRaw=P.snapshot(reserved,at+1000);
A.equal(P.previewArchive(interopRaw,[],now).states[0].historical,true);
const evil=JSON.parse(interopRaw);evil.records[0].plan.rationale='任意';A.throws(()=>P.previewArchive(JSON.stringify(evil),[],now),/予約ID/);
const clockAt=Date.parse('2027-01-04T14:59:59.000Z'),ongoing=reg(P.demo(clockAt),[],clockAt),dayRaw=P.snapshot(ongoing,clockAt),dayP=P.previewArchive(dayRaw,[],clockAt);
A.throws(()=>P.restoreArchive(dayRaw,[],dayP.token,true,clockAt+2000),/日付/);
// Legitimate unsigned altered data cannot be authenticated; explicit preview
// must bind the current contents and never claim approval/provenance.
const unknown=P.previewArchive(conflict,[],now);A.equal(unknown.records[0].executionStatus,'unverified');A.throws(()=>P.restoreArchive(conflict,[],p.token,true,now));
let max=[];
for(let i=0;i<100;i++){const x=JSON.parse(P.demo(at));x.planId='archive-limit-'+i;max=reg(x,max,at);}
A.equal(P.previewArchive(P.snapshot(max,at),[],now).records.length,100);
A.throws(()=>P.previewArchive(P.snapshot(max,at),[...first],now),/100件/);
console.log('PASS archive v0.1 roundtrip, chain, expiry/read-only, exact duplicate/collision atomic, malformed/duplicate key/limits, reserved ID, current approval and date gating');
