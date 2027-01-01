'use strict';
/* An explicitly selected holding and historical plan are only a side-by-side
   registered-value reference. No position linking, safety judgment or orders. */
const HoldingPlanCompare=(()=>{
 const P=typeof module==='object'&&module.exports?require('./trade-plan-core'):TradePlanCore;
 const V=typeof module==='object'&&module.exports?require('./portfolio-core'):Portfolio;
 const Q=typeof module==='object'&&module.exports?require('./price-update-core'):PriceUpdate;
 const H=typeof module==='object'&&module.exports?require('./stop-history-integration'):StopHistoryIntegration;
 const R=typeof module==='object'&&module.exports?require('./risk').money:Risk.money;
 const kinds=['cash','long','short'],codePattern=/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/;
 const fail=reason=>({valid:false,reason});
 function explicitCode(p){
  if(!p)return null;
  const direct=typeof p.code==='string'&&p.code!==''?p.code:null;
  if(p.code!==undefined&&p.code!==null&&p.code!==''&&(!direct||!codePattern.test(direct)))return null;
  const name=typeof p.name==='string'?p.name.normalize('NFKC').toUpperCase():'';
  const matches=[...name.matchAll(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/g)].map(x=>x[1]);
  if(matches.length>1||direct&&matches.length&&direct!==matches[0])return null;
  // Existing manual registration encodes the security as [1234]. A name
  // alone, numeric name or contradictory code is never a comparable code.
  return direct||matches[0]||null;
 }
 const lot=p=>typeof p?.lotKey==='string'?p.lotKey.trim().normalize('NFKC'):'';
 const labelKind=k=>({cash:'現物買い',long:'信用買い',short:'信用売り'}[k]||'未確認');
 function account(state,id){
  if(!state||!Array.isArray(state.accounts)||!Array.isArray(state.positions)||state.accounts.length>100||state.positions.length>10000)return null;
  return V.validAccountId(id)&&state.accounts.filter(x=>x.id===id).length===1?state.accounts.find(x=>x.id===id):null;
 }
 function positions(state,id,filter=''){
  const a=account(state,id);if(!a)return fail('対象の登録口座を選択してください。');
  if(typeof filter!=='string'||filter&&!/^[0-9A-Z]{1,4}$/.test(filter))return fail('半角銘柄コードで絞り込んでください。');
  const own=state.positions.filter(x=>x.account===id),counts=new Map();
  for(const p of state.positions)counts.set(p.id,(counts.get(p.id)||0)+1);
  const eligible=own.filter(p=>V.validPositionId(p.id)&&counts.get(p.id)===1&&kinds.includes(p.kind)&&explicitCode(p)&&explicitCode(p)!=='0000');
  const matched=eligible.filter(p=>!filter||explicitCode(p).startsWith(filter));
  return {valid:true,rows:matched.slice(0,100),total:matched.length,omitted:own.length-eligible.length,truncated:matched.length>100};
 }
 function selected(state,accountId,positionId){
  const a=account(state,accountId);if(!a)return fail('登録口座を選択してください。');
  if(!V.validPositionId(positionId)||state.positions.filter(x=>x.id===positionId).length!==1)return fail('登録明細IDが欠損・重複です。');
  const p=state.positions.find(x=>x.id===positionId);
  if(p.account!==accountId)return fail('別口座の明細は比較できません。');
  const code=explicitCode(p);if(!code||code==='0000'||!kinds.includes(p.kind))return fail('銘柄コード・区分が未確認、または架空0000です。');
  const group=state.positions.filter(x=>x.account===accountId&&explicitCode(x)===code&&x.kind===p.kind),lots=group.map(lot),idCounts=new Map();
  for(const x of state.positions)idCounts.set(x.id,(idCounts.get(x.id)||0)+1);
  if(group.length>1&&(lots.some(x=>!x)||new Set(lots).size!==lots.length||group.some(x=>!V.validPositionId(x.id)||idCounts.get(x.id)!==1)))return fail('同じ口座・銘柄・区分に集約/明細混在・重複があります。比較を保留します。');
  return {valid:true,a,p,code,group};
 }
 function plans(planRecords,selection){
  if(!selection?.valid||!Array.isArray(planRecords)||planRecords.length>100)return [];
  return planRecords.filter(r=>r?.plan?.classification==='external-unverified'&&r.plan.security?.code===selection.code&&r.plan.direction===selection.p.kind);
 }
 const price=v=>R.decimalTicks(v)===null?null:R.display(R.decimalTicks(v));
 const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString()===s?s:null;
 function compare(state,planRecords,accountId,positionId,planKey,now=Date.now()){
  if(!Number.isFinite(now))return fail('端末時刻を確認してください。');
  const sel=selected(state,accountId,positionId);if(!sel.valid)return sel;
  const matches=plans(planRecords,sel);
  if(typeof planKey!=='string'||!planKey||matches.filter(r=>P.identity(r.plan)===planKey).length!==1)return fail('同銘柄・同区分の元計画版を明示選択してください。実約定との対応は未確認です。');
  const record=matches.find(r=>P.identity(r.plan)===planKey),chain=planRecords.filter(r=>r.plan.planId===record.plan.planId);
  let validated;try{validated=P.previewArchive(P.snapshot(chain,now),[],now);}catch{ return fail('元計画の形式・改訂・元登録日時を確認できません。');}
  const same=validated.records.find(r=>P.identity(r.plan)===planKey);
  if(!same||JSON.stringify(same)!==JSON.stringify(record))return fail('元計画版が一致しません。');
  const p=sel.p,plan=same.plan,stateOf=validated.states.find(x=>x.id===planKey),qty=R.qty(p.qty),cur=price(p.current),entry=price(p.entry),stop=price(p.stop);
  const evidence=Q.marketEvidence(p,now),stopValue=stop===null?null:R.decimalTicks(stop),planned=R.decimalTicks(plan.exit.stop);
  const relation=stopValue===null?'unknown':stopValue===planned?'equal':(plan.direction==='short'?stopValue>planned:stopValue<planned)?'adverse':'favorable';
  const history=H.check(state);
  // Existing history integrity is not proof of a plan relationship.
  if(!history.valid)return fail('既存撤退履歴と登録明細の整合を確認してください。比較を保留します。');
  const out={accountLabel:V.accountChoices(state.accounts).find(a=>a.id===sel.a.id)?.label||'口座未確認',positionId:p.id,code:sel.code,positionName:String(p.name||''),kind:p.kind,kindLabel:labelKind(p.kind),lotKey:lot(p)||null,holdingCandidates:sel.group.length,planCandidates:matches.length,
   qty:qty===null?null:String(qty),planIdentity:planKey,planName:plan.security.name,planRevision:plan.revision,planRegisteredAt:same.registeredAt,analysisAt:plan.analysisAt,dataAsOf:plan.dataAsOf,expiresAt:plan.expiresAt,
   expired:stateOf.expired,oldRevision:chain.some(r=>r.plan.revision>plan.revision),source:plan.source.kind,
   plannedEntry:plan.entry.price,registeredEntry:entry,plannedStop:plan.exit.stop,registeredStop:stop,stopRelation:relation,registeredPrice:cur,priceTime:evidence.observed!==null?new Date(evidence.observed).toISOString():null,priceEvidence:evidence.kind,priceDetail:cur===null?'価格の登録値が未確認です。時点申告のみ。':evidence.detail,marketLabel:evidence.market.label,
   registeredEditAt:stamp(p.updatedAt),planTargets:[...plan.exit.targets],planEntryCondition:plan.entry.condition,planRationale:plan.rationale,planInvalidation:plan.invalidation,planHoldingPeriod:plan.holdingPeriod,planEvents:plan.events,acquisitionAt:null,actualHoldingPeriod:null,actualMatch:null,currentConfirmed:false,neverLive:true,historyStatus:history.legacy?'unrecorded':'registered-history-only'};
  const day=new Date(now+32400000).toISOString().slice(0,10);
  const fingerprint=JSON.stringify([sel.a,p,sel.group,chain,matches.map(r=>r.plan),out,day]); // local token, not authentication
  const deadlines=[Q.nextMarketDeadline([p],now),evidence.observed!==null?evidence.observed+86400000:null,evidence.observed!==null&&evidence.observed>now?evidence.observed:null,Date.parse(plan.expiresAt)>now?Date.parse(plan.expiresAt):null,Date.parse(day+'T00:00:00+09:00')+86400000].filter(x=>Number.isFinite(x)&&x>now);
  return {valid:true,out,fingerprint,nextCheck:deadlines.length?Math.min(...deadlines):null};
 }
 function remainsCurrent(previous,state,planRecords,ids,now=Date.now()){
  if(!previous?.valid)return false;const next=compare(state,planRecords,ids.account,ids.position,ids.plan,now);
  return next.valid&&next.fingerprint===previous.fingerprint;
 }
 return {explicitCode,labelKind,positions,selected,plans,compare,remainsCurrent};
})();
if(typeof module!=='undefined')module.exports=HoldingPlanCompare;
