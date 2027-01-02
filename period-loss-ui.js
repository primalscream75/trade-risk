'use strict';
const PeriodLossUI=(()=>{
 const $=id=>document.getElementById(id),panel=$('periodPanel'),summary=$('periodSummary'),snapshot=$('periodSnapshotForm'),limits=$('periodLimitForm'),confirm=$('periodHoldingsConfirm'),status=$('periodStatus'),alertBox=$('periodAlert');
 let view=null,key=null,confirmKey=null,saving=false;
 const yen=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ja-JP')+'円':'未確認';
 const exactYen=(value,exact)=>typeof exact==='string'&&(exact.includes('.')||value===null)?exact.replace(/^(\d+)/,digits=>digits.replace(/\B(?=(\d{3})+(?!\d))/g,','))+'円':yen(value);
 const field=(f,k)=>f.elements.namedItem(k);
 const val=x=>x.trim()===''?null:Risk.money.numberPreserves(x)&&Number.isSafeInteger(Number(x))?Number(x):NaN;
 function rows(raw,cols){
  const result=[];
  for(const l of raw.trim().split(/\r?\n/).filter(l=>l.trim())){
   const a=l.split(':').map(s=>s.trim());if(a.length!==cols||!a[0]||result.some(r=>r[0]===a[0]))throw Error('テーマの書式または重複を確認してください');
   result.push(a);
  }return result;
 }
 function attention(kind,issues,active=true){
  alertBox.replaceChildren();alertBox.hidden=!active||kind==='none';delete alertBox.dataset.kind;
  const title=kind==='danger'?'期間損失予算：超過あり':kind==='unknown'?'期間損失予算：未確認あり':'期間損失予算：登録時点の参考';
  if(!alertBox.hidden){alertBox.dataset.kind=kind;const h=document.createElement('h3');h.textContent=title;alertBox.append(h);for(const issue of issues){const p=document.createElement('p');p.className=kind==='danger'?'warn':'note';p.textContent=issue;alertBox.append(p);}}
  return {active,kind,title,issues};
 }
 function makeProof(state,accountId,today,ledger,now){const days=PeriodLossCore.weekDates(now);return JSON.stringify([accountId,today,PeriodLossIntegration.requiredObservedAt(state,accountId),state.accounts.find(a=>a.id===accountId),state.positions.filter(p=>p.account===accountId),ledger.limits[accountId],...days.map(d=>ledger.snapshots[PeriodLossCore.key(accountId,d)])]);}
 function render(){
  if(!view)return attention('none',[],false);const {state,accountId,result}=view;
  summary.replaceChildren();if(!accountId)return attention('none',[],false);
  const check=PeriodLossIntegration.check(state);
  if(!check.valid){summary.textContent=check.reason+'。期間予算は未確認です。';return attention('unknown',[check.reason]);}
  const now=Date.now(),today=PeriodLossCore.dateJST(now),record=check.ledger.snapshots[PeriodLossCore.key(accountId,today)];
  const proof=makeProof(state,accountId,today,check.ledger,now);
  if(confirmKey!==proof)confirm.checked=false;
  const requiredObservedAt=PeriodLossIntegration.requiredObservedAt(state,accountId);
  const currentEnough=requiredObservedAt===null||(Number.isFinite(Date.parse(requiredObservedAt))&&Date.parse(requiredObservedAt)<=now&&Date.parse(record?.observedAt)>=Date.parse(requiredObservedAt));
  const approved=confirm.checked&&!!record&&record.scope!=='incomplete'&&currentEnough;
  const model=PeriodLossCore.assess({requiredObservedAt,ledger:check.ledger,accountIds:state.accounts.map(a=>a.id),accountId,now,openRisk:{...result,accountId},positionsAfterRealizedConfirmed:approved});
  const withModel=x=>({...x,model,positionsAfterRealizedConfirmed:approved});
  if(!model.valid){summary.textContent='期間予算未確認：'+model.reason;return attention('unknown',[model.reason]);}
  const line=(parent,label,text,warning)=>{const d=document.createElement('div');d.className='metric';const l=document.createElement('span'),b=document.createElement('b');l.textContent=label;b.textContent=text;if(warning)b.className='warn';d.append(l,b);parent.append(d);};
  function show(parent,m,label){
   const realized=m.realizedLoss===null?'未確認'+(m.knownLoss!==null?'（既知 '+yen(m.knownLoss)+'）':''):yen(m.realizedLoss);
   line(parent,label+' 確定損失',realized+(m.limit===null?' / 上限未設定':' / '+yen(m.limit))+(m.realizedExceeded?' 超過':''),m.realizedExceeded||m.realizedStatus==='unverified');
   if(m.limit!==null){
    line(parent,label+' 今後の撤退想定',exactYen(m.futureRisk,m.futureExact),false);
    line(parent,label+' 合成参考',m.combinedExact!==null?exactYen(m.combinedLoss,m.combinedExact)+(m.combinedExceeded?' 仮定超過':''):(m.combinedExceeded?'既知の範囲でも仮定超過':'未確認'),m.combinedExceeded);
   }
   if(m.missingDates.length){const p=document.createElement('p');p.className='note';p.textContent='未確認日：'+m.missingDates.map(d=>d.slice(5)).join('、');parent.append(p);}
  }
  if(!Object.keys(check.ledger.limits).includes(accountId)&&!Object.values(check.ledger.snapshots).some(s=>s.accountId===accountId)){summary.textContent='未設定。必要な場合だけ設定してください。';return withModel(attention('none',[],false));}
  show(summary,model.account.day,'本日');show(summary,model.account.week,'今週');
  if(record){const p=document.createElement('p');p.className='note';p.textContent='本日の確認時点：'+new Date(record.observedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});summary.append(p);}
  if(model.themes.length){const details=document.createElement('details'),head=document.createElement('summary');head.textContent='テーマ別内訳';details.append(head);for(const t of model.themes){const h=document.createElement('h4');h.textContent=t.theme;details.append(h);show(details,t.day,'本日');show(details,t.week,'今週');}summary.append(details);}
  const danger=[],unknown=[];let configured=false;
  for(const [label,s] of [['口座・本日',model.account.day],['口座・今週',model.account.week],...model.themes.flatMap(t=>[[t.theme+'・本日',t.day],[t.theme+'・今週',t.week]])]){
   if(s.realizedStatus==='unconfigured')continue;configured=true;
   if(s.realizedExceeded)danger.push(label+' 確定損失 '+(s.knownLoss===null?'既知分':yen(s.knownLoss))+' が上限 '+yen(s.limit)+' を超過');
   if(s.combinedExceeded)danger.push(label+' 合成参考が上限を仮定超過');
   if(s.realizedStatus==='unverified'||s.realizedStatus==='invalid-limit'||s.combinedStatus==='unverified')unknown.push(label+' 期間予算の確認不足');
  }
  return withModel(attention(danger.length?'danger':unknown.length?'unknown':'none',[...danger,...unknown],configured));

 }
 function loadSnapshot(){
  for(const n of ['observed','scope','loss','themes'])field(snapshot,n).value='';field(snapshot,'themesComplete').checked=false;
  if(!view)return;const c=PeriodLossIntegration.check(view.state);const s=c.valid?c.ledger.snapshots[PeriodLossCore.key(key,field(snapshot,'date').value)]:null;if(!s)return;
  field(snapshot,'observed').value=new Date(Date.parse(s.observedAt)+9*3600000).toISOString().slice(0,23);field(snapshot,'scope').value=s.scope;field(snapshot,'loss').value=s.loss??'';field(snapshot,'themes').value=Object.entries(s.themeLosses).map(([t,n])=>t+':'+n).join('\n');field(snapshot,'themesComplete').checked=s.themesComplete;
 }
 field(snapshot,'date').addEventListener('change',loadSnapshot);
 function update(state,accountId,result){
  panel.hidden=!state.accounts.some(a=>a.id===accountId);const inline=$('pretradePeriodConfirmInline');if(inline)inline.hidden=panel.hidden;
  if(panel.hidden){view=null;key=null;confirmKey=null;confirm.checked=false;return attention('none',[],false);}
  view={state,accountId,result};
  if(key!==accountId){
   key=accountId;confirmKey=null;confirm.checked=false;snapshot.reset();limits.reset();status.textContent='';
   field(snapshot,'date').value=PeriodLossCore.dateJST(Date.now());loadSnapshot();
   const c=PeriodLossIntegration.check(state),l=c.valid?c.ledger.limits[accountId]:null;
   if(l){field(limits,'day').value=l.day??'';field(limits,'week').value=l.week??'';field(limits,'themes').value=Object.entries(l.themes).map(([t,v])=>[t,v.day??'',v.week??''].join(':')).join('\n');}
  }
  return render();
 }
 async function submit(action){if(saving||!view)return;saving=true;const selected=key;try{const r=await TradeRiskPortfolio.updatePeriod(selected,action);if(selected===key)status.textContent=r.valid?'保存しました。':'未保存：'+r.reason;}catch(e){status.textContent='未保存：'+e.message;}finally{saving=false;}}
 confirm.addEventListener('change',()=>{if(!view)return;const now=Date.now(),today=PeriodLossCore.dateJST(now),c=PeriodLossIntegration.check(view.state),s=c.valid?c.ledger.snapshots[PeriodLossCore.key(key,today)]:null;confirmKey=confirm.checked&&c.valid&&s?makeProof(view.state,key,today,c.ledger,now):null;document.dispatchEvent(new Event('trade-risk-period-change'));});
 document.addEventListener('trade-risk-portfolio-change',()=>{confirmKey=null;confirm.checked=false;});
 function revokeConfirmation(){const had=confirmKey!==null||confirm.checked;confirmKey=null;confirm.checked=false;if(had)document.dispatchEvent(new Event('trade-risk-period-change'));}
 for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{if(tab.dataset.tab!=='pretrade')revokeConfirmation();});
 document.addEventListener('visibilitychange',revokeConfirmation);
 window.addEventListener('pageshow',e=>{if(e.persisted)revokeConfirmation();});
 limits.onsubmit=e=>{e.preventDefault();try{const themes=Object.fromEntries(rows(field(limits,'themes').value,3).map(([t,d,w])=>[t,{day:val(d),week:val(w)}]));submit({kind:'limits',value:{day:val(field(limits,'day').value),week:val(field(limits,'week').value),themes}});}catch(err){status.textContent=err.message;}};
 snapshot.onsubmit=e=>{e.preventDefault();try{
  const raw=field(snapshot,'observed').value,time=Date.parse(raw+'+09:00');
  const loss=val(field(snapshot,'loss').value),scope=field(snapshot,'scope').value;
  if(scope==='closed'&&(!Number.isFinite(time)||PeriodLossCore.dateJST(time)<=field(snapshot,'date').value)){status.textContent='終日確認には対象日の日付が変わった後の確認日時が必要です。当日途中を選んでください。';return;}
  const themeLosses=Object.fromEntries(rows(field(snapshot,'themes').value,2).map(([t,n])=>[t,val(n)]));
  submit({kind:'snapshot',value:{accountId:key,dateJST:field(snapshot,'date').value,loss,scope,basis:loss===null?'unknown':'gross-loss',observedAt:Number.isFinite(time)?new Date(time).toISOString():'',themesComplete:field(snapshot,'themesComplete').checked,themeLosses}});
 }catch(err){status.textContent=err.message;}};
 return {update};
})();

