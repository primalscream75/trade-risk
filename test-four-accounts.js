'use strict';
const assert=require('node:assert/strict');
const B=require('./batch-core'),D=require('./draft-core'),L=require('./lot-core'),P=require('./portfolio-core'),Q=require('./quality-core');
let n=0;const test=(x,msg)=>{assert.ok(x,msg);n++};
const ids=['husband','wife','child1','child2'];
const images=[
 {account:ids[0],view:'cash',name:'h1',rows:[{code:'5803',kind:'cash',qty:100,entry:5000,current:4900}]},
 {account:ids[1],view:'cash',name:'w1',rows:[{code:'5803',kind:'cash',qty:200,entry:4000,current:4900}]},
 {account:ids[1],view:'cash',name:'w2',rows:[{code:'5803',kind:'cash',qty:200,entry:4000,current:4900}]},
 {account:ids[2],view:'cash',name:'c1',rows:[{code:'7011',kind:'cash',qty:100,entry:1000,current:1200}]},
 {account:ids[3],view:'cash',name:'c2',rows:[{code:'7013',kind:'cash',qty:100,entry:2000,current:2100}]}
];
const split=B.split(images,ids);
test(split.errors.length===0&&split.groups.size===4,'all account groups found');
let pos=[];for(const [id,records] of split.groups){const draft=records.flatMap(image=>image.rows.map(x=>({...x,account:id,source:image.name})));pos.push(...D.merge(draft));}
test(pos.length===4,'duplicate wife screenshot does not duplicate holding');
test(pos.find(x=>x.account===ids[0]).qty===100,'husband isolated');
test(pos.find(x=>x.account===ids[1]).qty===200,'wife isolated');
const accepted=pos.map(x=>({...x,name:x.code,lotKey:''}));
const plan=L.plan([],accepted);
test(plan.operations.length===4&&plan.issues.length===0,'all accounts can be planned');
const stored=plan.operations.map((op,i)=>({...op.item,id:'p'+i,theme:'test',stop:op.item.current*0.9,updatedAt:new Date().toISOString()}));
test(stored.reduce((n,p)=>n+p.current*p.qty,0)===490000+980000+120000+210000,'no double-counted market values');
const a=ids.map(id=>({id,name:id,equity:10000000}));
const audit=Q.audit({accounts:a,positions:stored});
test(audit.errors===0,'audit accepts four linked accounts');
test(audit.accountReports.every(x=>x.positions===1),'each account has one holding');
const summary=ids.map(id=>P.summarize(stored.filter(p=>p.account===id),1e7,10));
test(summary.every(x=>x.gross>0),'each account risk can be calculated');
const changed=images.map(x=>({...x}));changed[2]={...changed[2],rows:[{...changed[2].rows[0],qty:250}]};
const wifeConflict=D.merge(changed.filter(x=>x.account===ids[1]).flatMap(x=>x.rows.map(row=>({...row,account:x.account,source:x.name}))));
test(wifeConflict[0].conflicts.includes('qty'),'contradictory duplicate requires manual resolution');
const invalid=B.split([...images,{account:'unknown',name:'m'}],ids);
test(invalid.errors.length===1,'invalid account rejected');
console.log('PASS '+n+' four-account end-to-end fixture assertions');
