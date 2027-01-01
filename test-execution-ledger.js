'use strict';
const A=require('node:assert/strict'),E=require('./execution-ledger-core'),now=Date.parse('2026-12-01T12:00:00Z');
const c={account:'A',sourceKind:'synthetic',confirm:true,from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40',mapping:Object.fromEntries(E.F.map((k,i)=>[k,i]))},p=(s=E.SAMPLE,x={},t=now)=>E.preview(E.inspect(s),{...c,...x},t);
const r=p();A.equal(r.arithmeticMatches,true);A.equal(r.orderCount,2);A.equal(r.rows.length,3);A.equal(r.grossYen,'405262.500');A.equal(r.declaredFeeYen,'40.000');A.equal(r.qty,'400');A.equal(r.rows[0].priceYen,'1000.125');A.equal(r.rows[0].time,'2026-12-01T00:01:00.000Z');A.equal(r.rows[0].code,'0001');A.equal(r.planLink,null);A.equal(r.realizedNetPnl,null);for(const k of ['brokerVerified','sourceComplete','feeComplete','mayApply'])A.equal(r[k],false);
A.ok(p(E.SAMPLE,{account:'B'}).rows.every(x=>x.account==='B'));A.equal(r.rows[0].account,'A');
const s=E.SAMPLE;
for(const x of [{count:'2'},{qty:'399'},{amount:'405262.499'},{fee:'41'}]){const v=p(s,x);A.equal(v.arithmeticMatches,false);A.deepEqual(v.rows,[]);A.equal(v.grossYen,null);}
for(const v of [s.replace('fill2','fill1'),s.replace('fill2',''),s.replace('2026-12-01T09:02:00+09:00','2026-12-01T09:02:00'),s.replace('2026-12-01T09:02:00+09:00','2026-12-02T09:02:00+09:00'),s.replace('2026-12-01T09:02:00+09:00','2026-12-01T23:02:00+09:00'),s.replace('0001,margin-long,open,buy,200','0002,margin-long,open,buy,200'),s.replace('margin-long,open,buy,200','margin-long,open,sell,200'),s.replace('margin-long,close,sell','cash,close,sell'),s.replace('margin-long,close,sell','margin-long,現引,sell'),s.replace(',1001.250,20',',1001.250,'),s.replace(',1001.250,20',',1001.250,-20'),s.replace(',200,1001.250',',200.5,1001.250'),s.replace(',1001.250,20',',1001.2505,20'),s.replace('0001,margin-long,open,buy,100','0000,margin-long,open,buy,100')]){const x=p(v);A.equal(x.arithmeticMatches,false);A.deepEqual(x.rows,[]);A.ok(x.errors.length);}
A.throws(()=>p(s,{fee:''}));A.throws(()=>p(s,{sourceKind:'real'}));A.throws(()=>p(s,{confirm:false}));A.throws(()=>p(s,{account:''}));A.throws(()=>p(s,{mapping:{...c.mapping,fee:8}}));A.throws(()=>p(s,{to:'2026-12-02'}));
const short=s.replaceAll('margin-long','margin-short').replaceAll('open,buy','open,sell').replaceAll('close,sell','close,buy');A.equal(p(short).arithmeticMatches,true);A.equal(p(s.replace('2026-12-01T09:02:00+09:00','2026-12-01T09:01:00+09:00')).arithmeticMatches,true);
const jst=s.replace('2026-12-01T09:01:00+09:00','2026-11-30T15:01:00Z');A.equal(p(jst).arithmeticMatches,true);
const alpha=s.replaceAll('0001','001A');A.equal(p(alpha).rows[0].code,'001A');A.equal(p(s.replaceAll('0001','ABCD')).arithmeticMatches,false);A.equal(p(s.replaceAll('0001','01A2')).arithmeticMatches,false);
A.equal(E.decode(new Uint8Array(Buffer.concat([Buffer.from([239,187,191]),Buffer.from(s)])),'utf-8'),s);A.throws(()=>E.decode(new Uint8Array([239,187,191,65]),'shift_jis'));
A.equal(E.decode(new Uint8Array([0x96,0xbc]),'shift_jis'),'名');A.throws(()=>E.decode(new Uint8Array([0x96]),'shift_jis'));
A.throws(()=>E.inspect('id,id\na,b'));A.throws(()=>E.inspect('id,a\nx'));
console.log('PASS execution ledger: same-order separate fills, exact quantity/amount/fee, source hold, account isolation, JST/UTC, unsupported scope, all-or-none');
{
 const data=E.inspect(E.SAMPLE),{report,profile}=E.previewWithProfile(data,c,'utf-8',now);
 A.ok(report.arithmeticMatches);A.deepEqual(Object.keys(profile).sort(),['encoding','header','mapping']);A.deepEqual(profile.mapping,c.mapping);A.ok(E.matchingProfile(data,profile,'utf-8'));
 A.equal(E.matchingProfile(data,profile,'shift_jis'),false);A.equal(E.matchingProfile(E.inspect(E.SAMPLE.replace('約定ID','別約定ID')),profile,'utf-8'),false);
 const swapped=E.SAMPLE.replace('注文ID,約定ID','約定ID,注文ID');A.equal(E.matchingProfile(E.inspect(swapped),profile,'utf-8'),false);
 A.equal(E.matchingProfile(data,{...profile,mapping:{...profile.mapping,fee:8}},'utf-8'),false);
 const b=E.previewWithProfile(data,{...c,account:'B'},'utf-8',now);A.equal(b.report.account,'B');A.deepEqual(b.profile,profile);
 A.equal(E.previewWithProfile(data,{...c,qty:'399'},'utf-8',now).profile,null);
 A.equal(E.previewWithProfile(E.inspect(E.SAMPLE.replace('fill2','fill1')),c,'utf-8',now).profile,null);
 A.throws(()=>E.previewWithProfile(data,{...c,confirm:false},'utf-8',now));A.throws(()=>E.previewWithProfile(data,c,'other',now));
 console.log('PASS confirmed exact-header/encoding-only profile, independent accounts, invalid/duplicate rejects');
}
