'use strict';
// Deliberately unconnected pure proof prototype. The caller must provide a
// successful, price-only committed transition; this function cannot prove it.
const ObservationHistory=(()=>{
 const M=(typeof module!=='undefined'?require('./risk'):Risk).money;
 const P=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const fixed=(x)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=120;
 const code=x=>typeof x==='string'&&/^(?:\d{4}|\d{3}[A-Z])$/.test(x)&&x!=='0000';
 const identity=p=>{
  if(!p||!fixed(p.id)||!fixed(p.account)||!code(p.code)||!fixed(p.lotKey)||!['long','short','cash'].includes(p.kind)||!M.storableQty(p.qty)||!M.storableMoney(p.entry))return null;
  return JSON.stringify([p.account,p.id,p.code,p.kind,p.lotKey,M.qty(p.qty).toString(),M.decimalTicks(p.entry).toString()]);
 };
 function select(rows,account,id){
  if(!Array.isArray(rows)||!fixed(account)||!fixed(id))return null;
  const matches=rows.filter(p=>p?.id===id);
  if(matches.length!==1||matches[0].account!==account)return null;
  const p=matches[0],fp=identity(p);
  if(!fp)return null;
  // A cluster containing an aggregate or ambiguous lot must never be
  // treated as a single traceable registered lot.
  const peers=rows.filter(x=>x&&x!==p&&x.account===p.account&&x.kind===p.kind&&x.code===p.code);
  if(peers.some(x=>!fixed(x.lotKey)||x.lotKey===p.lotKey))return null;
  return {p,fp};
 }
 const stop=(s,reason)=>({interval:s?.interval||0,active:null,reason});
 function advance(s,event,account,id){
  if(!event||event.kind!=='confirmed-price-only-commit'||event.success!==true)return stop(s,'価格専用の保存成功を確認できないため区間中断');
  const {before,after,rows,at,now}=event;
  if(!Array.isArray(before)||!Array.isArray(after)||!Number.isFinite(now)||!Array.isArray(rows)||!rows.length||rows.some(x=>!x||!fixed(x.id))||before.some(x=>!x||typeof x!=='object')||after.some(x=>!x||typeof x!=='object'))return stop(s,'前後明細または時点未確認');
  const b=select(before,account,id),a=select(after,account,id);
  if(!b||!a||b.fp!==a.fp)return stop(s,'明細不明・数量・建値・所属・方向等の変更で区間中断');
  if(!rows.some(x=>x?.id===id))return stop(s,'対象の価格観測が欠落');
  const plan=P.plan(before,account,rows,at,now);
  if(!plan.valid)return stop(s,'価格時点・数量・価格の観測不整合');
  const expected=clone(before);
  for(const update of plan.updates){const p=expected.find(x=>x?.id===update.id);if(!p)return stop(s,'更新対象未確認');Object.assign(p,update);}
  if(!equal(expected,after))return stop(s,'価格以外の更新または保存前後の不整合');
  const t=P.observedTime(a.p),oldTime=P.observedTime(b.p),price=M.decimalTicks(a.p.current),beforePrice=M.decimalTicks(b.p.current);
  if(t===null||price===null||oldTime!==null&&(oldTime>t||oldTime===t&&beforePrice!==price))return stop(s,'逆順・同時点異値・価格時点不整合');
  const basis=M.costBasis([{entry:a.p.entry,qty:a.p.qty}]),gain=M.atStop(basis,a.p.current,a.p.kind);
  if(gain===null)return stop(s,'含み損益の精度・範囲未確認');
  let prior=s?.active;
  // Even when the lot fingerprint is unchanged, a missed intermediate edit,
  // reload or restore is not evidence of continuity.
  if(prior&&(!equal(prior.lastPosition,b.p)||prior.fp!==b.fp))return stop(s,'直前登録明細との連続性が不明');
  if(prior&&t<prior.lastAt)return stop(s,'観測順序不整合');
  if(prior&&t===prior.lastAt){
   if(price.toString()!==prior.price)return stop(s,'同時点異値');
   return {...s,active:{...prior,lastPosition:clone(a.p)}}; // timestamp + price idempotent
  }
  if(prior&&prior.count>=10000)return stop(s,'観測件数上限で区間中断');
  const interval=prior?s.interval:(s?.interval||0)+1;
  const max=prior?(gain>BigInt(prior.max)?gain:BigInt(prior.max)):gain;
  const min=prior?(gain<BigInt(prior.min)?gain:BigInt(prior.min)):gain;
  if(M.display(max-gain)===null)return stop(s,'利益縮小の表示範囲超過');
  return {interval,reason:'',active:{fp:a.fp,count:prior?prior.count+1:1,startAt:prior?prior.startAt:t,lastAt:t,price:price.toString(),lastPosition:clone(a.p),gain:gain.toString(),max:max.toString(),min:min.toString()}};
 }
 function summary(s){
  const a=s?.active;if(!a)return {interval:s?.interval||0,count:0,comparison:false,reason:s?.reason||'未観測',startAt:null,lastAt:null,latest:null,max:null,min:null,shrink:null};
  const c=a.count>=2;
  return {interval:s.interval,count:a.count,comparison:c,reason:'',startAt:new Date(a.startAt).toISOString(),lastAt:new Date(a.lastAt).toISOString(),latest:M.display(BigInt(a.gain)),max:c?M.display(BigInt(a.max)):null,min:c?M.display(BigInt(a.min)):null,shrink:c?M.display(BigInt(a.max)-BigInt(a.gain)):null};
 }
 // Synthetic fixture builder only; no portfolio queries/storage/network.
 const demoPosition=kind=>({id:'example-lot-1',account:'fictional-A',code:'0001',kind,lotKey:'fictional-lot',entry:1000,qty:100,current:1000,quoteSource:null,quoteObservedAt:null,updatedAt:'2027-01-01T00:00:00.000Z'});
 function demoEvent(p,price,t){
  const before=[clone(p)],rows=[{id:p.id,price}],at=new Date(t).toISOString(),now=t+1000;
  const plan=P.plan(before,p.account,rows,at,now);
  return {kind:'confirmed-price-only-commit',success:plan.valid,before,after:plan.valid?[{...p,...plan.updates[0]}]:before,rows,at,now};
 }
 return {advance,summary,demoPosition,demoEvent};
})();
if(typeof module!=='undefined')module.exports=ObservationHistory;
