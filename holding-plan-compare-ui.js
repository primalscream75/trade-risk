'use strict';
const HoldingPlanCompareUI=(()=>{
 function init(currentPlans){
  const panel=document.querySelector('[data-holding-plan-compare]');if(!panel)return;
  const q=n=>panel.querySelector('[data-holding-plan="'+n+'"]'),state=()=>TradeRiskPortfolio.snapshot(),status=t=>q('status').textContent=t;
  let oldModel=null,timer,ids=null;
  const clear=(msg='選択した口座・明細・計画版の登録値を比較できます。')=>{clearTimeout(timer);oldModel=null;ids=null;q('result').replaceChildren();status(msg);};
  const picker=(input,options,prev)=>{input.replaceChildren(new Option('選択してください',''));for(const o of options)input.append(new Option(o.label,o.value));input.value=options.some(x=>x.value===prev)?prev:'';};
  function refresh(reset=''){
   const st=state(),a=reset==='all'?'':q('account').value,p=reset==='all'||reset==='position'?'':q('position').value,plan=reset?'':q('plan').value;
   picker(q('account'),Portfolio.accountChoices(st.accounts).map(x=>({label:x.label,value:x.id})),a);
   const ac=q('account').value,m=HoldingPlanCompare.positions(st,ac,q('filter').value);
   picker(q('position'),m.valid?m.rows.map(x=>({value:x.id,label:HoldingPlanCompare.explicitCode(x)+' '+String(x.name||'')+'／'+HoldingPlanCompare.labelKind(x.kind)+'／'+(x.lotKey||'集約・明細IDなし')})):[],p);
   q('positionInfo').textContent=m.valid?'一致する登録明細 '+m.total+'件'+(m.truncated?'（先頭100件、銘柄コードで絞ってください）':'')+'｜コード・区分等未確認の除外 '+m.omitted+'件。登録なしは実保有なしを意味しません。':m.reason;
   const selected=HoldingPlanCompare.selected(st,ac,q('position').value),matches=HoldingPlanCompare.plans(currentPlans(),selected);
   picker(q('plan'),matches.map(r=>({value:TradePlanCore.identity(r.plan),label:r.plan.security.code+' '+r.plan.security.name+' / 改訂'+r.plan.revision+' / '+r.plan.planId+(Date.now()>=Date.parse(r.plan.expiresAt)?'（期限切れ・参照）':'')})),plan);
   q('planInfo').textContent=selected.valid?'同じコード・区分の未確認計画 '+matches.length+'版。複数でも自動対応させません。架空0000は登録口座との比較対象外。':(q('position').value?selected.reason:'先に登録明細を選んでください。');
   q('compare').disabled=!q('account').value||!selected.valid||!q('plan').value;
   q('planEntry').hidden=matches.length>0;
  }
  function render(model){
   const o=model.out,container=q('result');
   const el=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;};
   const row=(k,v,warn=false)=>{const d=el('div','','metric');d.append(el('span',k),el('b',v,warn?'warn':undefined));container.append(d);};
   const yen=x=>x===null?'未確認':String(x).replace(/^(\d+)/,z=>z.replace(/\B(?=(\d{3})+(?!\d))/g,','))+'円';
   const dt=x=>x===null?'未確認':new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST';
   container.append(el('h3','登録値の参照比較'));
   const relation=({adverse:'不利方向',favorable:'有利方向',equal:'同値',unknown:'差は未判定'}[o.stopRelation]||'未判定');
   const delta=el('p','撤退：元計画'+(o.expired?'（期限切れ・参照）':o.oldRevision?'（旧版・参照）':'')+' '+yen(o.plannedStop)+' → 登録 '+yen(o.registeredStop)+' ／ '+relation+'（数値参照のみ）。変更履歴や実際の逆指値は未確認。',o.stopRelation==='adverse'||o.stopRelation==='unknown'?'warn':'note');
   delta.dataset.holdingPlanDelta='yes';container.append(delta);
   container.append(el('p','この比較は本人が選択した候補と登録明細の並列表示のみ。実約定・取得日・計画遵守・証券会社の撤退注文は未確認。安全判定・現在到達判定・予測・注文変更なし。','warn'));
   row('口座・登録明細',o.accountLabel+'｜'+o.code+' '+o.positionName+'／'+o.kindLabel);
   row('登録上の建日・明細ID',o.lotKey||'集約・明細IDなし（内訳未確認）');
   row('登録株数',o.qty===null?'未確認':Number(o.qty).toLocaleString('ja-JP')+'株');
   row('選んだ元計画版',o.planIdentity+(o.expired?'（期限切れ）':'（期限内・真偽未確認）')+(o.oldRevision?'（旧版・歴史参照）':''),o.expired||o.oldRevision);
   const pair=(title,rows)=>{
    const table=document.createElement('table');table.className='holding-reduction-table hold-compare-table';const head=document.createElement('thead'),hr=document.createElement('tr');for(const l of ['項目','元計画候補','現在の登録値']){const th=el('th',l);th.scope='col';hr.append(th);}head.append(hr);table.append(head);const body=document.createElement('tbody');for(const r of rows){const tr=document.createElement('tr');for(const c of r)tr.append(el('td',c));body.append(tr);}table.append(body);container.append(el('h4',title),table);
   };
   pair('建値・撤退・利確（注文ではない）',[
    ['建値',yen(o.plannedEntry),yen(o.registeredEntry)],
    ['撤退価格',yen(o.plannedStop),yen(o.registeredStop)],
    ['利確候補',o.planTargets.length?o.planTargets.map(yen).join(' / '):'未設定・未確認','登録値なし・実決済未確認']
   ]);

   row('登録価格（実現在値未確認）',yen(o.registeredPrice),o.registeredPrice===null||o.priceEvidence!=='recent-session');
   row('価格観測時点（登録申告）',dt(o.priceTime),o.priceEvidence!=='recent-session'||o.registeredPrice===null);
   container.append(el('p',o.marketLabel+'｜'+(o.registeredPrice===null?'価格の登録値は未確認。':'' )+o.priceDetail+' 現在価格・到達判定は行いません。',o.priceEvidence==='recent-session'&&o.registeredPrice!==null?'note':'warn'));
   row('元計画の有効期限',dt(o.expiresAt)+'（予定候補の期限）',o.expired);
   row('元計画の予定保有期間（申告文）',o.planHoldingPeriod||'未設定・未確認');
   row('実取得日・保有期間','未確認（明細IDから推定しない）',true);
   const details=document.createElement('details');details.className='pretrade-details';details.append(el('summary','元計画の根拠・分析時点・条件を確認'));
   const note=(name,value)=>{details.append(el('b',name),el('p',String(value),'note'));};
   note('元の投資根拠',o.planRationale);note('成立条件',o.planEntryCondition);note('否定条件',o.planInvalidation);note('決算・重要予定（元申告）',o.planEvents===null?'未確認':o.planEvents.length?o.planEvents.join(' / '):'申告なし・実予定未確認');
   note('分析元・元登録日時（申告）',o.source+'｜'+dt(o.planRegisteredAt));note('分析時刻 / データ基準時刻',dt(o.analysisAt)+' / '+dt(o.dataAsOf));note('登録明細の編集時刻（価格時刻と別）',dt(o.registeredEditAt));
   container.append(details);
   const history=document.createElement('button');history.type='button';history.textContent='既存の登録撤退履歴へ（対象口座を確認）';history.addEventListener('click',()=>{const h=document.getElementById('stopHistoryPanel');if(h){h.open=true;h.scrollIntoView({block:'start'});}});container.append(el('p',o.historyStatus==='unrecorded'?'既存撤退履歴は記録開始前。過去変更の真偽は未確認です。':'既存撤退履歴はアプリ登録の記録のみ。元計画との対応は証明しません。','note'),history);
   container.append(el('p','同じ口座・銘柄・区分の登録明細 '+o.holdingCandidates+'件／計画候補 '+o.planCandidates+'版。合算・自動紐付けなし。','note'));
  }
  function checkCurrent(){
   if(!oldModel||!ids)return;
   if(!HoldingPlanCompare.remainsCurrent(oldModel,state(),currentPlans(),ids,Date.now())){clear('登録内容・元計画・価格鮮度・日付が変わりました。再比較してください。');refresh();return;}
   if(oldModel.nextCheck!==null){const delay=oldModel.nextCheck-Date.now();if(delay<=0){clear('価格観測の注意目安・計画期限または日付が変わりました。再比較してください。');refresh();return;}timer=setTimeout(checkCurrent,Math.min(2147483647,delay+1));}
  }
  q('account').addEventListener('change',()=>{clear();refresh('position');});
  q('filter').addEventListener('input',()=>{clear();refresh('position');});
  q('position').addEventListener('change',()=>{clear();refresh('plan');});
  q('plan').addEventListener('change',()=>{clear();refresh();});
  q('planEntry').addEventListener('click',()=>{document.querySelector('[data-tab="pretrade"]')?.click();const host=document.querySelector('[data-trade-plan]');if(host){host.open=true;host.scrollIntoView({block:'start'});}});
  // Read-only compare is an explicit click, not approval to apply or save.
  q('compare').addEventListener('click',()=>{
   clear();const selection={account:q('account').value,position:q('position').value,plan:q('plan').value};
   if(typeof GuardedStorage!=='undefined'&&GuardedStorage.isBusy()){status('保存処理中です。完了した登録明細で再比較してください。');return;}
   const m=HoldingPlanCompare.compare(state(),currentPlans(),selection.account,selection.position,selection.plan,Date.now());
   if(!m.valid){status(m.reason);return;}
   oldModel=m;ids=selection;render(m);status('本人選択の登録値固定・参照のみ。');checkCurrent();
  });
  const resetOnUpdate=()=>{clear('登録明細または計画が変化しました。選び直して再比較してください。');refresh();};
  document.addEventListener('trade-risk-portfolio-change',resetOnUpdate);window.addEventListener('trade-risk-plan-records-changed',resetOnUpdate);
  window.addEventListener('storage',()=>clear('別タブで登録データが変化しました。再確認してください。'));
  for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{clear();refresh();});
  panel.addEventListener('toggle',()=>{if(!panel.open)clear();else refresh();});
  document.addEventListener('visibilitychange',()=>{clear();if(!document.hidden)refresh();});window.addEventListener('pageshow',e=>{if(e.persisted){clear();refresh();}});
  refresh();clear();
 }
 return {init};
})();
