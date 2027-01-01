'use strict';
const assert=require('node:assert/strict'), C=require('./episode-link-core'), I=require('./local-settlement-import-core'), P=require('./trade-plan-core');
const date='2027-01-04', at=(h,m)=>date+'T'+h+':'+m+':00.000Z';
function source(account,rows,sourceKind='demo'){
 const csv='ID,日,銘柄,方向,費用前,手数料,金利,その他,費用後\n'+rows.join('\n');
 return I.preview(I.inspect(csv),{account,confirm:true,sourceKind,mode:'separate',from:date,to:date,asOf:date,mapping:{id:0,date:1,security:2,side:3,gross:4,commission:5,financing:6,other:7,net:8},long:'買',short:'売',count:String(rows.length),total:String(rows.reduce((s,r)=>s+Number(r.split(',').at(-1)),0))});
}
const srcA=source('A',['s1,2027-01-04,0000,買,5000,100,0,0,4900','s2,2027-01-04,0000,買,-2000,100,0,0,-2100']);
const srcB=source('B',['s1,2027-01-04,0000,買,-4000,100,0,0,-4100']);
const t=Date.parse(at('00','00')), raw=P.demo(t), pp=P.preview(raw,[],t), rec=P.register(raw,[],pp.canonical,true,t).record;
const refs=[rec];
function event(account,fillId,type,quantity,price,time,settlementId){return {account,fillId,type,quantity,price,at:time,settlementId,security:'0000',direction:'long'};}
const a=[event('A','f1','open',100,'1000',at('00','01'),null),event('A','f2','open',100,'990',at('00','02'),null),event('A','f3','close',100,'1050',at('00','03'),'s1')];
const b=[event('B','f1','open',100,'1000',at('00','01'),null),event('B','f3','close',100,'960',at('00','04'),'s1')];
const episode=(account,events)=>({account,episodeId:'e-'+account,classification:'synthetic',basis:'explicit-synthetic-links-not-broker-verified',planId:rec.plan.planId,revision:1,security:'0000',direction:'long',events});
const r=C.analyze([srcA,srcB],[episode('A',a),episode('B',b)],refs);
assert.equal(r.completed,1);assert.equal(r.open,1);assert.equal(r.wins,0);assert.equal(r.losses,1);assert.equal(r.winRate,0);assert.equal(r.realizedLinkedNetYen,'800');assert.equal(r.completedNetYen,'-4100');assert.equal(r.details[0].remaining,100);assert.equal(r.details[0].realizedNetYen,'4900');assert.equal(r.settlementRowsUnlinked,1);
const a2=[...a,event('A','f4','close',100,'970',at('00','05'),'s2')];
const r2=C.analyze([srcA,srcB],[episode('A',a2),episode('B',b)],refs);
assert.equal(r2.completed,2);assert.equal(r2.open,0);assert.equal(r2.wins,1);assert.equal(r2.losses,1);assert.equal(r2.winRate,.5);assert.equal(r2.realizedLinkedNetYen,'-1300');assert.equal(r2.completedNetYen,'-1300');assert.equal(r2.settlementRowsUnlinked,0);
const bad=(ev,regex)=>assert.throws(()=>C.analyze([srcA],[episode('A',ev)],refs),regex);
bad([...a,{...a[2],fillId:'f4',at:at('00','05')}],/重複/);
bad([a[0],{...a[2],quantity:200}],/過剰/);
bad([a[0],{...a[2],account:'B'}],/不整合/);
bad([a[0],{...a[2],security:'0001'}],/不整合/);
bad([a[0],{...a[2],at:a[0].at}],/順序/);
bad([a[0],{...a[2],settlementId:'nope'}],/照合/);
bad([a[0],{...a[2],at:'2027-01-05T00:03:00.000Z'}],/照合/);
bad([a[0],{...a[2],price:'-1'}],/価格/);
bad([...a2,event('A','f5','open',100,'1000',at('00','06'),null)],/再エントリ/);
assert.throws(()=>C.analyze([srcA,srcA],[episode('A',a)],refs),/重複資料/);
assert.throws(()=>C.analyze([srcA],[episode('A',a)],[{...refs[0],executionStatus:'confirmed'}]),/参照不正/);
assert.throws(()=>C.analyze([srcA],[{...episode('A',a),revision:2}],refs),/参照/);
assert.throws(()=>C.analyze([source('A',['s1,2027-01-04,0000,買,5000,100,0,0,4900'],'anonymous')],[episode('A',a)],refs),/合成/);
assert.throws(()=>C.analyze([{...srcA,arithmeticMatches:false}],[episode('A',a)],refs),/照合/);
assert.equal(C.analyze([srcA],[episode('A',[a[0]])],refs).realizedLinkedNetYen,null);
bad([{...a[0],at:at('01','01')}],/期限切れ/);
console.log(JSON.stringify({partial:r,closed:r2},null,2));console.log('PASS: explicit synthetic episode links, partial/complete and 14 rejection cases');
