'use strict';
// RC57+ independent SYNTHETIC proof. No persistence, network, order or
// position mutation. Real plan and broker history require separate acceptance.
const EpisodeLink=(()=>{
 const S=typeof module==='object'&&module.exports?require('./settlement-workflow-core'):SettlementWorkflow;
 const P=typeof module==='object'&&module.exports?require('./trade-plan-core'):TradePlanCore;
 const ID=/^[-A-Za-z0-9_]{1,80}$/;
 const accounts=['A','B','C','D'];
 const MAX_QTY=1000000000, MAX_PRICE=1000000000000n;
 const fail=m=>{throw Error(m)};
 const keys=(o,ns)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===ns.slice().sort().join('|');
 const id=v=>typeof v==='string'&&ID.test(v);
 function time(s){if(typeof s!=='string'||!/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===s?n:NaN;}
 const jstDay=n=>new Date(n+9*3600000).toISOString().slice(0,10);
 function price(v){
  if(typeof v!=='string'||! /^(?:0|[1-9]\d{0,9})(?:\.\d{1,3})?$/.test(v))fail('価格の形式不正');
  const [a,b='']=v.split('.'),x=BigInt(a)*1000n+BigInt(b.padEnd(3,'0')||'0');
  if(x<=0n||x>MAX_PRICE)fail('価格の範囲不正');return x;
 }
 function analyze(sourceReports,episodes,planRefs){
  if(!Array.isArray(planRefs)||!planRefs.length||planRefs.length>250)fail('合成の登録済計画参照なし');
  const planMap=new Map();let verified=[];
  for(const x of planRefs){
   if(!keys(x,['plan','registeredAt','executionStatus','fills','settlements'])||x.executionStatus!=='unverified'||x.fills!==null||x.settlements!==null||x.plan?.classification!=='synthetic'||!Number.isFinite(time(x.registeredAt)))fail('RC57合成登録計画の参照不正');
   // Re-run RC57's own source and revision checks at the recorded
   // registration instant. The result ledger never refreshes expiry.
   const t=time(x.registeredAt),raw=JSON.stringify(x.plan),p=P.preview(raw,verified,t);
   if(p.status!=='new'||p.canonical!==raw||!['long','short'].includes(p.plan.direction))fail('計画参照・版・方向不正');
   const validated=P.register(raw,verified,p.canonical,true,t);
   verified=validated.records;
   planMap.set(P.identity(p.plan),{plan:p.plan,registeredAt:t,expiresAt:time(p.plan.expiresAt)});
  }
  if(!Array.isArray(sourceReports)||!sourceReports.length||sourceReports.length>4||!Array.isArray(episodes)||!episodes.length||episodes.length>250)fail('合成資料・取引単位の件数不正');
  let sourceRows=new Map(), accountSeen=new Set();
  for(const r of sourceReports){
   if(r.sourceKind!=='demo')fail('この試作は合成データ専用');
   // This does not certify source completeness or broker authenticity.
   S.build(r,'range');
   if(accountSeen.has(r.account))fail('同口座の重複資料は照合し直す');
   accountSeen.add(r.account);
   for(const x of r.candidates){const k=r.account+':'+x.id;if(sourceRows.has(k))fail('重複決済ID');sourceRows.set(k,x);}
  }
  const fillSeen=new Set(),settleSeen=new Set(),episodeSeen=new Set(),details=[];
  let completed=0,open=0,realized=0n,completedNet=0n,wins=0,losses=0,flat=0;
  for(const e of episodes){
   if(!keys(e,['episodeId','account','planId','revision','classification','security','direction','events','basis'])||e.classification!=='synthetic'||e.basis!=='explicit-synthetic-links-not-broker-verified'||!id(e.episodeId)||episodeSeen.has(e.episodeId)||!accounts.includes(e.account)||!accountSeen.has(e.account)||!(typeof e.planId==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(e.planId))||!Number.isSafeInteger(e.revision)||e.revision<1||typeof e.security!=='string'||! /^(?:[0-9A-Z]{4})$/.test(e.security)||!['long','short'].includes(e.direction)||!Array.isArray(e.events)||e.events.length<1||e.events.length>500)fail('口座・計画・取引単位の形式不正');
   const plan=planMap.get(e.planId+'#'+e.revision);
   if(!plan||plan.plan.security.code!==e.security||plan.plan.direction!==e.direction)fail('計画参照・銘柄・方向不一致');
   episodeSeen.add(e.episodeId);
   let qty=0,opened=0,closed=0,net=0n,last=-Infinity,finalClosed=false,supersededOpen=false;
   for(const x of e.events){
    if(!keys(x,['fillId','account','security','direction','type','quantity','price','at','settlementId'])||!id(x.fillId)||x.account!==e.account||x.security!==e.security||x.direction!==e.direction||!['open','close'].includes(x.type)||!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>MAX_QTY)fail('約定の口座・銘柄・方向・数量不整合');
    const ts=time(x.at);if(!Number.isFinite(ts)||ts<=last)fail('約定順序不明');
    // Once closed, re-entry must get a different episode ID.
    if(finalClosed)fail('再エントリは別取引単位');
    last=ts;price(x.price);
    const fk=e.account+':'+x.fillId;if(fillSeen.has(fk))fail('同一口座に重複約定ID');fillSeen.add(fk);
    if(x.type==='open'){
     if(x.settlementId!==null)fail('新規約定に決済IDは不要');
     if(ts<plan.registeredAt||ts>=plan.expiresAt)fail('計画登録前または期限切れの新規約定');
     // Old-version execution can be recorded, but must not be rated as
     // adherence to the latest plan at the historical execution instant.
     if([...planMap.values()].some(v=>v.plan.planId===plan.plan.planId&&v.plan.revision>plan.plan.revision&&v.registeredAt<=ts))supersededOpen=true;
     qty+=x.quantity;opened+=x.quantity;if(qty>MAX_QTY||opened>MAX_QTY)fail('数量範囲不正');
    }else{
     if(x.quantity>qty||!id(x.settlementId))fail('過剰決済・決済ID不明');
     const sk=e.account+':'+x.settlementId,row=sourceRows.get(sk);
     if(!row||settleSeen.has(sk)||row.security!==e.security||row.side!==e.direction||row.date!==jstDay(ts))fail('決済明細の明示照合不一致・重複・未確認');
     settleSeen.add(sk);net+=row.net;qty-=x.quantity;closed+=x.quantity;finalClosed=qty===0;
    }
   }
   if(!opened)fail('新規約定不明');
   realized+=net;
   if(qty===0){completed++;completedNet+=net;if(net>0n)wins++;else if(net<0n)losses++;else flat++;}
   else open++;
   details.push({episodeId:e.episodeId,planId:e.planId,revision:e.revision,account:e.account,security:e.security,direction:e.direction,opened,closed,remaining:qty,realizedNetYen:closed?String(net):null,completed:qty===0,revisionAtOpen:supersededOpen?'superseded-at-one-or-more-opens':'latest-known-at-opens',planAdherence:'unverified',quantityBasis:'synthetic-fixture-not-on-settlement-row',brokerVerified:false});
  }
  return {classification:'synthetic-only',unit:'explicit-trade-episode',sourceComplete:false,brokerVerified:false,completed,open,wins,losses,flat,winRate:completed?wins/completed:null,realizedLinkedNetYen:settleSeen.size?String(realized):null,completedNetYen:completed?String(completedNet):null,settlementRowsLinked:settleSeen.size,settlementRowsUnlinked:sourceRows.size-settleSeen.size,details,limitations:['合成明示リンクのみ。決済明細の費用後実績を再計算しない。','部分決済の実現損益と未完了取引を区別。未完了の勝敗は未計上。','数量は合成約定の提示値。元の決済CSVには数量・時刻が必須でないため実データ紐付け済みとはしない。']};
 }
 return {analyze};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=EpisodeLink;
