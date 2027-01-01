'use strict';
// An explicitly selected synthetic opening order and plan version: arithmetic
// reference only. No price/quantity is an actual execution or compliance result.
const ExecutionPlanCompare=(()=>{
 const P=typeof module==='object'&&module.exports?require('./trade-plan-core'):TradePlanCore;
 const R=typeof module==='object'&&module.exports?require('./risk').money:Risk.money;
 const fail=reason=>({valid:false,reason});
 const types={cash:'cash',long:'margin-long',short:'margin-short'};
 const sign={cash:'buy',long:'buy',short:'sell'};
 const pattern=/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/;
 const day=t=>new Date(t+32400000).toISOString().slice(0,10);
 const good=ledger=>ledger?.arithmeticMatches===true&&['A','B','C','D'].includes(ledger.account)&&Array.isArray(ledger.rows)&&ledger.rows.length>0&&ledger.rows.length===ledger.readCount&&ledger.rows.length<=5000&&ledger.brokerVerified===false&&ledger.sourceComplete===false&&ledger.feeComplete===false&&ledger.mayApply===false&&ledger.realizedNetPnl===null&&ledger.planLink===null;
 const decimal=(s,zero=false)=>{if(typeof s!=='string'||!/^(?:0|[1-9]\d{0,17})\.\d{3}$/.test(s))throw Error('約定の円精度不正');const [a,b]=s.split('.'),v=BigInt(a)*1000n+BigInt(b);if(!zero&&v===0n)throw Error('約定単価不正');return v;};
 const str=(n,scale=10000n)=>{const abs=n<0n?-n:n;return (n<0n?'-':'')+String(abs/scale)+'.'+String(abs%scale).padStart(scale===10000n?4:3,'0');};
 const round=(n,d)=>{const abs=n<0n?-n:n,q=abs/d,r=abs%d;return (n<0n?-1n:1n)*(q+(r*2n>=d?1n:0n));};
 function order(ledger,accountId,orderId,now=Date.now()){
  if(!good(ledger)||ledger.account!==accountId||!Number.isFinite(now))return fail('一致した架空口座台帳を明示選択してください。');
  if(typeof orderId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(orderId))return fail('単一注文IDを明示選択してください。');
  const rows=ledger.rows.filter(r=>r.orderId===orderId);return summarize(accountId,orderId,rows,now);
 }
 function summarize(accountId,orderId,rows,now){
  if(!rows.length)return fail('選択注文がありません。');
  const first=rows[0], fills=new Set();let quantity=0n,amount=0n,fee=0n,minTime=Infinity,maxTime=-Infinity;
  try{
   if(!pattern.test(first.code)||first.code==='0000'||first.action!=='open'||!Object.values(types).includes(first.product)||first.side!==(first.product==='margin-short'?'sell':'buy'))throw Error('新規注文・銘柄・売買方向を確認してください。返済は比較対象外です。');
   for(const r of rows){
    if(r.account!==accountId||r.code!==first.code||r.product!==first.product||r.action!==first.action||r.side!==first.side||! /^[A-Za-z0-9_-]{1,80}$/.test(r.executionId)||fills.has(r.executionId))throw Error('同注文の約定ID・口座・銘柄・区分の不整合');
    fills.add(r.executionId);const t=Date.parse(r.time);if(!Number.isFinite(t)||new Date(t).toISOString()!==r.time||t>now)throw Error('約定日時未確認・未来');
    if(typeof r.qty!=='string'||!/^[1-9]\d{0,8}$/.test(r.qty))throw Error('数量不正');const q=BigInt(r.qty),p=decimal(r.priceYen),v=decimal(r.grossYen),f=decimal(r.declaredFeeYen,true);
    if(q*p!==v)throw Error('数量・約定代金不整合');
    quantity+=q;amount+=v;fee+=f;minTime=Math.min(t,minTime);maxTime=Math.max(t,maxTime);
   }
  }catch(e){return fail(e.message);}
  return {valid:true,account:accountId,orderId,code:first.code,product:first.product,side:first.side,fillCount:rows.length,quantity:quantity.toString(),amountMilli:amount.toString(),feeMilli:fee.toString(),minTime,maxTime,rows};
 }
 function orders(ledger,now=Date.now()){
  if(!good(ledger))return [];
  if(!Number.isFinite(now))return [];
  const groups=new Map();
  for(const r of ledger.rows){
   if(typeof r.orderId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(r.orderId))continue;
   if(!groups.has(r.orderId))groups.set(r.orderId,[]);
   groups.get(r.orderId).push(r);
  }
  // Search and display never change these full-group inputs.
  return [...groups].map(([id,rows])=>summarize(ledger.account,id,rows,now)).filter(o=>o.valid);
 }
 function searchOrders(orders,query=''){
  if(!Array.isArray(orders)||typeof query!=='string')return {total:0,items:[]};
  const filter=query.trim();
  const matches=filter?orders.filter(o=>o.orderId.includes(filter)||o.code.includes(filter.toUpperCase())):orders.slice();
  if(filter){const exact=matches.findIndex(o=>o.orderId===filter);if(exact>0)matches.unshift(...matches.splice(exact,1));}
  return {total:matches.length,items:matches.slice(0,100)};
 }
 function candidates(records,o){
  if(!o?.valid||!Array.isArray(records)||records.length>100)return [];
  return records.filter(r=>r?.plan?.classification==='external-unverified'&&r.plan.security?.code===o.code&&types[r.plan.direction]===o.product&&sign[r.plan.direction]===o.side);
 }
 function compare(ledger,records,ids,confirmed,now=Date.now()){
  if(confirmed!==true)return fail('選択した元計画も架空資料であることを確認してください。');
  const o=order(ledger,ids?.account,ids?.order,now);if(!o.valid)return o;
  const matches=candidates(records,o);if(typeof ids.plan!=='string'||!ids.plan||matches.filter(r=>P.identity(r.plan)===ids.plan).length!==1)return fail('同銘柄・同区分の計画版を本人選択してください。');
  const record=matches.find(r=>P.identity(r.plan)===ids.plan),chain=records.filter(r=>r.plan.planId===record.plan.planId);let checked;
  try{checked=P.previewArchive(P.snapshot(chain,now),[],now);}catch{return fail('元計画の形式・登録時点・改訂連鎖を確認できません。');}
  const actual=checked.records.find(r=>P.identity(r.plan)===ids.plan);
  if(!actual||JSON.stringify(actual)!==JSON.stringify(record))return fail('元計画版が一致しません。');
  const p=actual.plan,registered=Date.parse(actual.registeredAt),expiry=Date.parse(p.expiresAt);
  if(registered>o.minTime||expiry<=o.maxTime)return fail('全約定の時点が元計画の登録以降・期限前に収まりません。');
  const later=checked.records.filter(r=>r.plan.revision>p.revision);
  if(later.some(r=>Date.parse(r.registeredAt)<=o.maxTime))return fail('後続改訂の登録が約定完了より前・同時です。元版の当時性が未判定のため比較を保留します。');
  const pt=R.decimalTicks(p.entry.price);if(pt===null)return fail('計画価格未確認');
  const q=BigInt(o.quantity),amount=BigInt(o.amountMilli),num=amount*10n,delta=num-pt*q;
  const relation=delta===0n?'equal':((o.side==='buy')===(delta>0n))?'adverse':'favorable';
  const out={account:o.account,orderId:o.orderId,code:o.code,product:o.product,side:o.side,fillCount:o.fillCount,quantity:o.quantity,planIdentity:ids.plan,planRevision:p.revision,planPrice:str(pt),averagePrice:str(round(num,q)),differencePrice:str(round(delta,q)),exactDifferenceNumeratorTicks:delta.toString(),exactDifferenceDenominator:q.toString(),roundedAverage:num%q!==0n,roundedDifference:delta%q!==0n,relation,grossYen:str(amount,1000n),feeYen:str(BigInt(o.feeMilli),1000n),minTime:new Date(o.minTime).toISOString(),maxTime:new Date(o.maxTime).toISOString(),registeredAt:actual.registeredAt,expiresAt:p.expiresAt,expired:now>=expiry,oldRevision:later.length>0,atRegistrationTie:registered===o.minTime,sourceComplete:false,actualMatch:null,actualOrderQty:null,compliance:null,realizedNetPnl:null,mayApply:false};
  const dayKey=day(now),deadlines=[expiry,Date.parse(dayKey+'T00:00:00+09:00')+86400000].filter(x=>x>now);
  return {valid:true,out,fingerprint:JSON.stringify([ledger,chain,matches,ids,out,dayKey]),nextCheck:Math.min(...deadlines)};
 }
 function remainsCurrent(previous,ledger,records,ids,confirmed,now=Date.now()){if(!previous?.valid)return false;const next=compare(ledger,records,ids,confirmed,now);return next.valid&&next.fingerprint===previous.fingerprint;}
 return {order,orders,searchOrders,candidates,compare,remainsCurrent};
})();
if(typeof module==='object'&&module.exports)module.exports=ExecutionPlanCompare;
