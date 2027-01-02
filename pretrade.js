'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const form=byId('pretradeForm'),out=byId('pretradeResult');
 if(!form||!out)return;
 const money=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ja-JP')+'円':'未判定';
 let inputStarted=null;
 let lastMeasured=null;
 let comparisonOpen=false,expiryTimer;
 let activePlan=null;
 let currentDecision=null;
 // Navigation only: expose the existing controls, without changing values,
 // confirming holdings, or bypassing a calculation gate.
 const moveTo=(details,target)=>{const panel=byId(details);if(panel&&target&&!panel.closest('[hidden]')){panel.open=true;target.scrollIntoView({block:'center'});}};
 const backToDecision=()=>{const target=byId('pretradeFocus')?.querySelector('[data-order-decision]')||byId('pretradeFocus');target?.scrollIntoView({block:'start'});};
 byId('pretradeGapReturn')?.addEventListener('click',backToDecision);
 byId('pretradePeriodReturn')?.addEventListener('click',backToDecision);
 const goPeriodConfirm=()=>{const target=byId('periodHoldingsConfirm')?.closest('label');if(target&&!target.closest('[hidden]'))target.scrollIntoView({block:'center'});};
 byId('periodReviewBack')?.addEventListener('click',goPeriodConfirm);
 byId('periodReviewDetails')?.addEventListener('click',()=>moveTo('periodDetails',byId('periodDetails')));
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target?.closest('[data-trade-plan]')&&e.target.matches('input[type="text"]'))e.preventDefault();});
 const planStatus=document.querySelector('[data-plan-applied]');
 function setPlanStatus(text){if(planStatus){planStatus.hidden=!text;planStatus.textContent=text||'';}}
 function detachPlan(message){activePlan=null;setPlanStatus(message);}
 function clearLinkedDraft(){
  if(!activePlan)return;
  const d=activePlan,f=name=>String(form.elements.namedItem(name)?.value??'');
  if(f('account')!==d.account||f('securityCode')!==d.securityCode||f('direction')!==d.direction||f('entry')!==d.entry||f('stop')!==d.stop||f('theme')!==d.theme)return;
  for(const name of ['securityCode','entry','stop','theme','qty','lossBudget'])form.elements.namedItem(name).value='';
  clearTarget();clearEventReview();discardBrokerConfirmation();comparisonOpen=false;
 }
 function checkPlanLink(){
  if(!activePlan)return;
  const d=activePlan,f=name=>String(form.elements.namedItem(name)?.value??'');
  if(Date.now()>=Date.parse(d.expiresAt)){
   clearLinkedDraft();
   detachPlan('計画の有効期限が切れました。一時試算は解除されました。');return;
  }
  if(f('account')!==d.account||f('securityCode')!==d.securityCode||f('direction')!==d.direction||f('entry')!==d.entry||f('stop')!==d.stop||f('theme')!==d.theme||f('plannedTarget')!==(d.target||''))detachPlan('登録計画の条件または口座が変わりました。以降は本人の手動試算で、計画どおりの実績ではありません。');
 }
 // Only called after an explicit session-plan approval; never persists any
 // field or changes a saved account, risk budget, broker confirmation or order.
 window.TradeRiskApplyPlan=(record,expectedAccount,target)=>{
  const account=form.elements.namedItem('account').value;
  if(account!==expectedAccount)throw Error('口座選択が変わりました。再確認してください。');
  const d=TradePlanCore.toPretrade(record,account,target,Date.now());
  clearTarget();clearEventReview();discardBrokerConfirmation();comparisonOpen=false;
  for(const name of ['qty','lossBudget'])form.elements.namedItem(name).value='';
  for(const [name,value] of Object.entries({securityCode:d.securityCode,direction:d.direction,entry:d.entry,stop:d.stop,theme:d.theme}))form.elements.namedItem(name).value=value;
  for(const id of ['pretradeThemePicker','pretradeQtyPicker'])byId(id).value='';
  if(d.target!==null){targetField.value=d.target;targetRecord={price:Number(d.target),identity:targetIdentity(Object.fromEntries(new FormData(form)))};}
  activePlan=d;setPlanStatus((d.classification==='synthetic'?'合成例：':'外部候補・未確認：')+d.identity+'　基準 '+d.dataAsOf+' ／ 分析 '+d.analysisAt+' ／ 期限 '+d.expiresAt+'（UTC）。期限内でも価格の鮮度・真正性・成立条件・約定・決済は未確認。株数と許容損失を本人が入力してください。');
  inputStarted=stamp();calculate();
  const quantity=byId('pretradeQtyPicker');if(quantity){quantity.focus({preventScroll:true});quantity.scrollIntoView({block:'center'});}
 };
 // A newly confirmed revision never applies itself. If an older revision
 // is still linked, discard that one temporary draft, preserving the chosen
 // account and all persisted settings. Otherwise leave manual drafts alone.
 window.TradeRiskOnPlanRegistered=record=>{
  if(!activePlan||record?.plan?.planId!==activePlan.planId||record.plan.revision<=activePlan.revision)return false;
  clearLinkedDraft();detachPlan('同じ計画の新版が登録されたため、旧版の一時試算を解除しました。最新版は未転記です。条件と口座を再確認してください。');calculate();return true;
 };


 let targetRecord=null;
 const targetField=form.elements.namedItem('plannedTarget');
 function targetIdentity(data){return JSON.stringify([PretradeView.eventIdentity(data.account,data.securityCode),data.direction,String(data.entry||''),PeriodLossCore.dateJST(Date.now())]);}
 function clearTarget(){targetRecord=null;if(targetField)targetField.value='';}
 function renderTarget(data,result,editing=false){
  if(targetRecord&&targetRecord.identity!==targetIdentity(data))clearTarget();
  if(targetField&&!editing)targetField.value=targetRecord?String(targetRecord.price):'';
  const model=PretradeView.rewardScenario(data,result,targetRecord?.price),box=byId('pretradeRewardResult');
  box.replaceChildren();
  if(model.kind==='reference'){
   row(box,'撤退時の想定損失',money(model.loss));
   row(box,'利確時の想定利益',money(model.reward));
   row(box,'損失 : 利益（費用前）','1 : '+model.ratio.toPrecision(4));
  }else box.textContent=model.detail;
 }
 targetField?.addEventListener('input',()=>{
  const price=Number(targetField.value),data=Object.fromEntries(new FormData(form));
  targetRecord=targetField.value!==''&&targetField.validity.valid&&Number.isFinite(price)&&price>0?{price,identity:targetIdentity(data)}:null;
  calculate(true);
 });
 window.addEventListener('pageshow',()=>calculate());
 let eventRecord=null;
 const eventField=form.elements.namedItem('eventStatus');
 function clearEventReview(){eventRecord=null;if(eventField)eventField.value='unknown';}
 function renderAdditionReview(state,data,result,now){
  const box=byId('pretradeAdditionReview');if(!box)return;
  const identity=JSON.stringify([data.account,data.securityCode,data.direction]),wasOpen=box.dataset.identity===identity&&box.querySelector('details')?.open;
  box.dataset.identity=identity;box.replaceChildren();box.hidden=!data.account||!String(data.securityCode||'').trim();if(box.hidden)return;
  const a=PretradeView.additionReview(state.accounts,state.positions,data,result,now);
  const note=(txt,cls='note',target=box)=>{const p=document.createElement('p');p.className=cls;p.textContent=txt;target.append(p);};
  if(a.kind==='unknown'){note('同銘柄への追加か照合できません。登録コード・建玉を確認。','note warn');return;}
  if(a.kind==='no-registered-match'){note('同銘柄の登録一致なし（実保有は未確認）。');return;}
  if(a.kind==='registered-addition'){
   const label=a.adverse===true?'不利な建値で追加する可能性（ナンピン要確認）':a.adverse===false?'同銘柄への追加の可能性':'同銘柄追加：予定建値未確認';
   note(label,'note warn');
   note('同区分の登録 '+a.qty.toLocaleString('ja-JP')+'株・加重建値 約'+a.weightedEntry.toLocaleString('ja-JP',{maximumFractionDigits:4})+'円','note warn');
   if(a.addedRisk!==null)note('追加分の撤退損失 '+Math.round(a.addedRisk).toLocaleString('ja-JP')+'円（注文前と同じ）。');
  }else note('同銘柄の登録あり。明細・区分・登録建値を確認。','note warn');
  note('現在価格・実保有・追加理由は未確認。');
  const details=document.createElement('details'),summary=document.createElement('summary'),other=(a.otherType||0)>0||(a.otherDirection||0)>0;
  summary.textContent=other?'別区分・逆方向あり（非合算）':'追加判断の注意';details.append(summary);details.open=!!wasOpen;
  if(other)note('同銘柄の別区分・逆方向の登録もあります（合算・相殺しません）。','note',details);
  note('平均建値が変わるだけでは判断できません。登録建値と予定発注条件の参考比較です。','note',details);
  if(a.kind==='registered-addition'){
   const c=a.comparison;
   note('同じ予定撤退価格での仮定比較（登録建値からの損益）','note warn',details);
   if(c){
    const price=c.plannedStop.toLocaleString('ja-JP',{maximumFractionDigits:4})+'円';
    note('予定撤退価格 '+price+' を既存株にも適用した仮定。既存撤退条件を変更する操作ではありません。','note',details);
    note('既存株の撤退時損益 '+money(-c.sameStopBefore)+' ／ 追加株の撤退時損益 '+money(-c.addition),'note',details);
    note('予定追加後 '+c.total.toLocaleString('ja-JP')+'株の撤退時損益 '+money(-c.loss),'note',details);
    if(c.priorKnown){
     note('旧登録撤退価格 '+c.priorStop.toLocaleString('ja-JP',{maximumFractionDigits:4})+'円（同区分の全登録明細で一致）／ 旧条件の撤退時損益 '+money(-c.priorLoss),'note',details);
     const change=x=>(x>0?'+':'')+money(x);
     note('新しい撤退条件と仮定したときの損失増減 '+change(c.stopChange)+(c.relaxed?'（不利変更の仮定）':'')+' ／ 追加株も含む損失増減 '+change(c.totalChange),c.relaxed?'note warn':'note',details);
    }else note('旧撤退条件は混在・未設定・不正の可能性。変更による損失増減は未判定。','note warn',details);
    note('現在価格からの撤退リスク・口座/テーマ/期間予算・確定損とは別の建値基準試算。予算に加減せず、注文・決済・推奨ではありません。','note',details);
   }else note('仮定比較は未判定：予定建値・株数・撤退条件を確認してください。','note warn',details);
  }

  box.append(details);
  const b=document.createElement('button');b.type='button';b.textContent='ナンピン比較へ（入力は引き継がない）';b.onclick=()=>document.querySelector('[data-tab="add"]')?.click();box.append(b);
 }
 function renderEventReview(data){
  const notice=PretradeView.eventReview(eventRecord,data.account,data.securityCode);
  if(notice.kind==='unknown')clearEventReview();
  else if(eventField&&eventField.value!==eventRecord.status)eventField.value=eventRecord.status;
  const summary=byId('pretradeEventSummary'),detail=byId('pretradeEventNotice');
  summary.textContent=notice.summary;summary.className=notice.kind==='caution'||notice.kind==='unknown'?'warn':'';
  detail.textContent=notice.detail;detail.className=notice.kind==='caution'||notice.kind==='unknown'?'note warn':'note';
 }
 eventField?.addEventListener('change',()=>{
  const status=eventField.value;
  eventRecord=status==='unknown'?null:{status,identity:PretradeView.eventIdentity(form.elements.namedItem('account').value,form.elements.namedItem('securityCode').value),at:Date.now()};
  calculate();
 });
 const measured=byId('pretradeTimer');
 const stamp=()=>typeof performance!=='undefined'?performance.now():Date.now();
 function discardBrokerConfirmation(){
  const rate=form.elements.namedItem('sbiDisplayedRate'),confirmed=form.elements.namedItem('sbiConfirmed'),basis=form.elements.namedItem('sbiRateBasis');
  if(rate)rate.value='';
  if(confirmed)confirmed.checked=false;
  if(basis)basis.value='unknown';
 }
 function newOrder(){
  detachPlan('');
  clearEventReview();clearTarget();comparisonOpen=false;
  form.elements.namedItem('lossBudget').value='';
  for(const field of PretradeQuick.FOR_NEW_TRADE){
   const input=form.elements.namedItem(field);if(input)input.value='';
  }
  for(const id of ['pretradeThemePicker','pretradeQtyPicker']){const p=byId(id);if(p)p.value='';}
  discardBrokerConfirmation();
  inputStarted=null;
  if(measured)measured.textContent=lastMeasured===null?'次の注文条件を入力してください':'直前の基本入力時間（初回計算まで）：'+lastMeasured+'秒。次の注文を入力してください';
  calculate();
  form.elements.namedItem('entry')?.focus();
 }

 const row=(parent,k,v,warn=false)=>{const e=document.createElement('div');e.className='metric';const l=document.createElement('span'),b=document.createElement('b');l.textContent=k;b.textContent=v;if(warn)b.className='warn';e.append(l,b);parent.append(e);};
 function refreshAccounts(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  const box=form.elements.namedItem('account'),before=box.value;box.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='口座なし（簡易計算）';box.append(placeholder);
  for(const a of Portfolio.accountChoices(state.accounts)){const o=document.createElement('option');o.value=a.id;o.textContent=a.label;box.append(o);}
  box.value=[...box.options].some(a=>a.value===before)?before:'';
  refreshThemes(state,box.value);
  // The underlying broker snapshot may have changed: discard prior human confirmation.
  const rate=form.elements.namedItem('sbiDisplayedRate'),confirmed=form.elements.namedItem('sbiConfirmed');
  if(rate)rate.value='';
  if(confirmed)confirmed.checked=false;
  const basis=form.elements.namedItem('sbiRateBasis');if(basis)basis.value='unknown';
  calculate();
 }
 function calculate(targetEditing=false){
  currentDecision=null;
  checkPlanLink();
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  out.replaceChildren();
  const data=Object.fromEntries(new FormData(form));
  clearTimeout(expiryTimer);const selectedPositions=state.positions.filter(p=>p.account===data.account),now=Date.now(),deadlines=[Portfolio.evidenceExpiry(state.accounts.filter(a=>a.id===data.account),selectedPositions,now),PriceUpdate.nextMarketDeadline(selectedPositions,now),activePlan?Date.parse(activePlan.expiresAt):null].filter(t=>t!==null);
  if(deadlines.length)expiryTimer=setTimeout(calculate,Math.min(2147483647,Math.max(1,Math.min(...deadlines)-Date.now()+1)));
  renderEventReview(data);
  byId('standaloneBudgetPanel').hidden=false;
  form.querySelector('.pretrade-verify').hidden=!data.account;
  syncPickers(data);
  refreshCandidates(state,data);
  const result=PretradeCore.assess(state.accounts,state.positions,{
   account:data.account,entry:data.entry,stop:data.stop,qty:data.qty,direction:data.direction,theme:data.theme,lotSize:data.lotSize,shock:data.shock,gapRate:data.gapRate,lossBudget:data.lossBudget
  });
  renderTarget(data,result,targetEditing===true);
  renderAdditionReview(state,data,result,now);
  const marketBox=byId('pretradeMarketStatus');marketBox.hidden=!data.account;
  if(data.account){const market=result.marketEvidence??PriceUpdate.summarizeMarketEvidence(selectedPositions,now);
   marketBox.textContent='現在価格・予算判定は未確認。'+market.market.label+'。登録価格 '+market.count+'件、同一予定ザラ場・5分未満 '+market.recent+'件（最新・遅延なしは未確認）。金額・上限・比較は登録値固定の参考です。';}
  else marketBox.textContent='';

  const period=PeriodLossUI.update(state,data.account,result);
  const account=state.accounts.find(a=>a.id===data.account);
  const crosscheck=SbiCompare.check(account,data.sbiDisplayedRate,form.elements.namedItem('sbiConfirmed')?.checked||false,{basis:data.sbiRateBasis});
  const margin=!result.complete
   ?{valid:false,reason:'建玉・口座データに未確認事項があるため、信用維持率を試算しません'}
   :result.status==='invalid'
    ?{valid:false,reason:'注文条件を修正してください'}
   :!crosscheck.matched
    ?{valid:false,reason:'SBI表示率の手動照合が未完了：'+crosscheck.reason}
    :PretradeMargin.calculate(account,state.positions,{direction:data.direction,entry:data.entry,qty:data.qty,shock:data.shock,collateralShock:data.collateralShock});
  const verdict=PretradeView.summarize(result,margin,data.direction);
  const gap=PretradeStress.gap(data,data.gapRate);
  const ready=Number.isFinite(result.newRisk)&&result.status!=='invalid';
  if(ready&&inputStarted!==null){lastMeasured=PretradeQuick.elapsedSeconds(inputStarted,stamp());inputStarted=null;if(measured)measured.textContent='基本入力の初回計算：'+lastMeasured+'秒（SBI照合別）';}
  const focus=byId('pretradeFocus');
  if(focus){
   const periodCapOpen=focus.querySelector('[data-period-cap] details')?.open===true;
   focus.replaceChildren();
   delete focus.dataset.kind;
   const valid=Number.isFinite(result.newRisk)&&result.status!=='invalid';
   if(valid&&result.standalone){
    const over=result.lossBudget!==null&&(result.standaloneExceeds===true||result.standaloneGapExceeds===true);
    focus.dataset.kind=over?'danger':result.gapLoss===null?'unknown':'neutral';
    const h=document.createElement('h3');h.textContent='注文単体の参考試算';focus.append(h);
    if(over){const p=document.createElement('p');p.className='attention';p.textContent=result.standaloneExceeds===true?'通常撤退でも許容損失額を超過':'急落仮定では許容損失額を超過';focus.append(p);}
    row(focus,'予定建代金',money(result.notional));
    row(focus,'今回の撤退損失',money(result.newRisk));
    row(focus,'建値からの撤退幅',result.stopRate.toFixed(2)+'%');
    row(focus,'急落時の仮定損失（今回）',money(result.gapLoss),result.gapLoss===null);
    row(focus,result.shock+'%逆行時の損失',money(result.newShock));
    if(result.lossBudget!==null){
     row(focus,'今回の許容損失額',money(result.lossBudget));
     row(focus,'通常撤退での予算判定',result.standaloneExceeds===null?'未判定':result.standaloneExceeds?'超過':'入力予算内',result.standaloneExceeds===true);
     row(focus,'急落仮定での予算判定',result.standaloneGapExceeds===null?'未判定':result.standaloneGapExceeds?'超過':'入力予算内',result.standaloneGapExceeds===true);
     for(const [label,cap] of [['通常撤退の上限株数',result.standaloneCap],['急落仮定の上限株数',result.standaloneGapCap]]){
      row(focus,label,Number.isSafeInteger(cap)?cap.toLocaleString('ja-JP')+'株':'未判定',cap!==null&&cap<Number(data.qty));
      if(Number.isSafeInteger(cap)&&cap>0&&cap<Number(data.qty)){const b=document.createElement('button');b.type='button';b.textContent=label+' '+cap.toLocaleString('ja-JP')+'株で再計算';b.onclick=()=>{form.elements.namedItem('qty').value=String(cap);calculate();};focus.append(b);}
     }
    }
    const note=document.createElement('p');note.className='note';note.textContent=result.warning;focus.append(note);
   }else if(valid){
    const model=PretradeView.focus(result,margin,gap,data.direction);
    focus.dataset.kind=model.top.kind;
    const h=document.createElement('h3');h.textContent='まずここを確認';focus.append(h);
    const p=document.createElement('p');p.className='attention';p.textContent=(period.active?'従来の建玉予算：':'')+model.top.title;focus.append(p);
    const next=document.createElement('p');next.className='note';next.textContent='次に：'+model.top.next;focus.append(next);
    const losses=document.createElement('div');losses.className='risk-loss-grid';
    for(const [label,value] of [['今回の撤退損失',result.newRisk],['急落時の仮定損失（今回）',gap?.loss]]){
     const cell=document.createElement('div'),l=document.createElement('span'),n=document.createElement('strong');
     l.textContent=label;n.textContent=money(value);cell.append(l,n);losses.append(cell);
    }focus.append(losses);
    for(const [label,g] of [['口座の損失予算使用率',model.account],['テーマの損失予算使用率（'+result.limitingTheme+'）',model.theme]]){
     const group=document.createElement('div');group.className='risk-gauge';group.dataset.kind=g.kind;
     row(group,label,g.percent===null||g.beforePercent===null?'未判定':g.beforePercent.toFixed(1)+'% → '+g.percent.toFixed(1)+'%'+(g.partial?'（不完全）':''),g.kind==='danger');
     if(g.percent!==null&&g.beforePercent!==null){
      const track=document.createElement('div');track.className='risk-track';track.setAttribute('aria-hidden','true');
      const prior=document.createElement('div');prior.className='risk-existing';prior.style.width=g.beforeWidth+'%';
      const fill=document.createElement('div');fill.className='risk-added';fill.style.width=g.addedWidth+'%';track.append(prior,fill);group.append(track);
      const delta=document.createElement('p');delta.className='note';delta.textContent='今回の増加：+'+g.increase.toFixed(1)+'ポイント';group.append(delta);
      const amount=document.createElement('p');amount.className='note';amount.textContent=money(g.used)+' / '+money(g.budget)+' ｜ '+(g.over>0?(g.partial?'確認済み分だけで超過 ':'超過 ')+money(g.over):g.remaining===null?'残り予算は未判定':'登録値の残り '+money(g.remaining));group.append(amount);
     }focus.append(group);
    }
    if(result.themeBreakdown?.length>1){const d=document.createElement('details');const h=document.createElement('summary');h.textContent='全選択テーマのリスク（'+result.themeBreakdown.length+'件）';d.append(h);d.open=result.themeExceeds;for(const t of result.themeBreakdown){const used=t.risk+result.newRisk;row(d,t.name,money(used)+' / '+money(result.themeBudget),used>result.themeBudget);}focus.append(d);}
    if(data.direction!=='cash')row(focus,'信用維持率（参考）',margin.valid?margin.after.toFixed(2)+'%':'未判定',!margin.valid||margin.warningLevel!=='hypothetical-only');
    for(const issue of model.issues.slice(1)){const item=document.createElement('p');item.className='note';item.dataset.kind=issue.kind;item.textContent='追加確認：'+issue.title+' ／ '+issue.next;focus.append(item);}
    const cap=PretradeAdjust.gapCap(result,data.qty,gap);
    const pv=PretradePeriodCap.assess(result,period,gap,cap,data.account),decision=document.createElement('div');decision.dataset.periodCap='yes';decision.className='period-cap-box';
    const solo=PretradeCore.assess([],[],{...data,account:''},now);
    const combined=PretradePeriodCap.orderDecision(pv,solo,data.lossBudget,data.qty);
    // The signature is ephemeral, local only. Confirm current holding state,
    // form, date and all budget gates again immediately before changing qty.
    const signature=JSON.stringify([data,state.accounts,state.positions,pv,combined,PeriodLossCore.dateJST(now)]);
    currentDecision={signature,combined};
    const decisionTop=document.createElement('div');decisionTop.dataset.orderDecision='yes';decisionTop.className='period-cap-box';
    const h4=document.createElement('h4');h4.textContent='今回の注文・全設定予算の参考比較';decisionTop.append(h4);
    const message=document.createElement('p');message.className='note warn';message.textContent=combined.allKnown?'確認した登録条件での参考上限。実保有・現在価格・費用・信用余力・注文可否は未確認。':'総合上限は未判定。未設定・不明を無制限にしません。確認可能な参考最小値は安全上限ではありません。';decisionTop.append(message);
    const shares=x=>x===null?'未判定':x.toLocaleString('ja-JP')+'株';
    const exceeded=['通常','急落'].filter((_,i)=>{const value=i===0?combined.referenceNormal:combined.referenceGap;return value!==null&&value<Number(data.qty);});
    if(exceeded.length||period.kind==='danger'){const warning=document.createElement('p');warning.className='note warn';warning.textContent='確認済み範囲に超過あり。'+(exceeded.length?'予定株数が'+exceeded.join('・')+'の参考値を超過。':'期間予算の超過を確認。')+(!combined.allKnown?' 総合は未判定。':'');decisionTop.append(warning);}
    const applyButtons=[];
    for(const [label,field,apply] of [['通常','referenceNormal','applyNormal'],['急落','referenceGap','applyGap']]){
     row(decisionTop,(combined.allKnown?'全設定予算の参考上限：':'確認可能な参考最小：')+label,shares(combined[field]),combined[field]!==null&&combined[field]<Number(data.qty));
     const q=combined[apply];if(q===null)continue;
     const b=document.createElement('button');b.type='button';b.dataset.orderDecisionApply=apply;b.textContent=label+'参考 '+shares(q)+'で再試算（発注なし）';
     b.addEventListener('click',()=>{if(!b.isConnected)return;calculate();const fresh=currentDecision;if(!fresh||fresh.signature!==signature||!fresh.combined.allKnown||fresh.combined[apply]!==q){const warning=document.createElement('p');warning.className='note warn';warning.textContent='条件・時点が変化しました。参考上限を確認し直してください。株数は変更していません。';byId('pretradeFocus')?.prepend(warning);return;}form.elements.namedItem('qty').value=String(q);discardBrokerConfirmation();calculate();});applyButtons.push(b);
    }
    for(const b of applyButtons)decisionTop.append(b);
    const jump=document.createElement('div');jump.className='pair';
    const gapButton=document.createElement('button');gapButton.type='button';gapButton.dataset.pretradeGapJump='yes';gapButton.textContent='急落仮定 '+(gap?data.gapRate+'%':'未判定')+' を確認・変更';gapButton.addEventListener('click',()=>moveTo('pretradeAdvanced',form.elements.namedItem('gapRate')));jump.append(gapButton);
    const check=document.createElement('button');check.type='button';check.dataset.pretradePeriodJump='yes';check.textContent='期間保有の本人照合へ';check.addEventListener('click',goPeriodConfirm);jump.append(check);decisionTop.append(jump);
    row(decisionTop,'今回の個別許容額',combined.individualKind==='unconfigured'?'未設定':combined.individualKind==='invalid'?'入力または仮定条件未確認':combined.budget.toLocaleString('ja-JP',{maximumFractionDigits:4})+'円',combined.individualKind!=='registered-input');
    row(decisionTop,'個別許容額の通常／急落',shares(combined.individualNormal)+'／'+shares(combined.individualGap),combined.individualNormalExceeded===true||combined.individualGapExceeded===true);
    if(combined.individualNormalExceeded||combined.individualGapExceeded){const msg=document.createElement('p');msg.className='note warn';msg.textContent='今回の入力数量は個別の許容損失額を'+(combined.individualNormalExceeded?'通常撤退で':'急落仮定で')+'超過。';decisionTop.append(msg);}
    const skip=document.createElement('p');skip.className=combined.zero?'note warn':'note';skip.textContent=(combined.zero?'参考上限0株の制約あり。':'')+'見送る仮定：今回追加する撤退損失 '+money(result.newRisk)+'、急落仮定損失 '+money(gap?.loss)+' が発生しない比較。既存建玉・確定損失・価格変動は残り、実績・推奨ではありません。';decisionTop.append(skip);
    const reduction=document.createElement('button');reduction.type='button';reduction.textContent='既存建玉の縮小比較へ（対象口座を確認）';reduction.addEventListener('click',()=>{document.querySelector('[data-tab="stress"]')?.click();const panel=byId('holdingReductionPanel');if(panel)panel.open=true;byId('stressAccount')?.focus({preventScroll:true});byId('stressAccount')?.scrollIntoView({block:'center'});});decisionTop.append(reduction);
    losses.insertAdjacentElement('afterend',decisionTop);
    const heading=document.createElement('h4');heading.textContent='日次・週次予算を含む追加上限（登録条件の参考）';decision.append(heading);
    const periodNotice=document.createElement('p');periodNotice.className='note warn';periodNotice.textContent=pv.allBudgetGatesKnown?'従来・期間のみの数値上限（個別許容額を除く、確認時点）。実保有・現在価格・費用・信用余力・注文可否は未確認。':'総合上限は未判定。未設定・確認不足は無制限ではありません。参考最小は確認できた登録入力のみで、安全上限ではありません。';decision.append(periodNotice);
    const share=q=>q===null?'未判定':q.toLocaleString('ja-JP')+'株';
    if(pv.knownCount>0){
     row(decision,'確認済み予算の参考最小：通常',share(pv.referenceNormal),pv.referenceNormal!==null&&pv.referenceNormal<Number(data.qty));
     row(decision,'確認済み予算の参考最小：急落',share(pv.referenceGap),pv.referenceGap!==null&&pv.referenceGap<Number(data.qty));
     if(pv.referenceNormal===0||pv.referenceGap===0){const p=document.createElement('p');p.className='note warn';p.textContent='この仮定では追加余地0株。見送る場合との比較用で、売買を推奨する表示ではありません。';decision.append(p);}
    }
    const detail=document.createElement('details'),title=document.createElement('summary');title.textContent='口座・テーマ・日週予算の内訳';detail.open=periodCapOpen;detail.append(title);
    for(const item of PretradeAdjust.constraintCaps(result,gap))row(detail,'従来 '+item.label+'：通常／急落',share(item.normal)+'／'+share(item.gap),item.normal!==null&&item.normal<Number(data.qty));
    for(const item of pv.rows){const part=document.createElement('div');part.className='period-cap-row';const name=document.createElement('b');name.textContent=item.label;part.append(name);
     const stateName=item.kind==='unconfigured'?'未設定':item.kind==='known-exceeded'?'既知分超過／合算未判定':item.kind==='unknown'?'確認不足・未判定':item.kind==='confirmed-exceeded'?'確定損失超過（確認時点）':'登録確認時点での参考';
     const text=document.createElement('p');text.className=item.kind==='as-of'?'note':'note warn';text.textContent=stateName+'｜確定損失のみ残額 '+money(item.realizedRemaining)+'｜既存撤退想定を除いた追加余地 '+(item.addedRemaining===null?'未判定':String(item.addedRemaining).replace(/^(\d+)/,x=>x.replace(/\B(?=(\d{3})+(?!\d))/g,','))+'円')+'｜通常 '+share(item.normal)+'／急落 '+share(item.gap);part.append(text);detail.append(part);
    }
    if(!pv.rows.length){const p=document.createElement('p');p.className='note warn';p.textContent='口座・期間予算の根拠未確認。';detail.append(p);}
    const help=document.createElement('p');help.className='note';help.textContent='個別許容額は今回の追加分のみ（既存分を引きません）。口座と選択テーマ、日次と週次は個別制約。確定損失確認後の保有明細である本人確認がある場合だけ、各制約から確定損失と既存通常撤退分を各1回差し引きます。急落は新規注文のみの仮定。既存の『合成参考』は現在入力株数の予算比較、この上限は新規株数を変えた理論値。費用・約定・現在性・実口座は未確認。';detail.append(help);decision.append(detail);

    if(!pv.allBudgetGatesKnown){const check=document.createElement('button');check.type='button';check.textContent='日週損失・保有明細の照合へ';check.addEventListener('click',()=>{const panel=byId('periodDetails');if(panel){panel.open=true;panel.scrollIntoView({block:'start'});}});decision.append(check);}
    decisionTop.insertAdjacentElement('afterend',decision);
    {const caution=document.createElement('p');caution.className='note warn';caution.textContent='以下の上限株数・比較案は従来予算のみで計算し、今回の個別・期間予算を考慮していません。';focus.append(caution);}
    row(focus,'登録値での通常撤退予算上限株数'+(period.active?'（従来予算のみ）':''),result.complete&&Number.isFinite(result.upperQty)?result.upperQty.toLocaleString('ja-JP')+'株':'未判定',result.complete&&Number.isFinite(result.upperQty)&&result.upperQty<Number(data.qty));
    if(result.complete&&result.upperQty===0){const p=document.createElement('p');p.className='note warn';p.textContent='登録値の仮定では通常撤退の追加余地0株（損失予算のみ）';focus.append(p);}
    else if(result.complete&&Number.isSafeInteger(result.upperQty)&&result.upperQty>0&&result.upperQty<Number(data.qty)&&(cap===null||cap!==result.upperQty)){
     const b=document.createElement('button');b.type='button';b.textContent=(period.active?'登録値・従来予算のみの上限 ':'登録値・通常予算の上限 ')+result.upperQty.toLocaleString('ja-JP')+'株で再計算';b.addEventListener('click',()=>{form.elements.namedItem('qty').value=String(result.upperQty);discardBrokerConfirmation();calculate();});focus.append(b);
    }
    row(focus,'登録値での急落仮定予算上限株数'+(period.active?'（従来予算のみ）':''),cap===null?'未判定':cap.toLocaleString('ja-JP')+'株',cap!==null&&cap<Number(data.qty));
    if(cap!==null&&cap<Number(data.qty)){
     const note=document.createElement('p');note.className='note warn';note.textContent=cap===0?'登録値の急落仮定では追加余地0株（損失予算のみ）':'登録値固定の急落仮定による株数です。発注推奨・余力ではありません。';focus.append(note);
     if(cap>0){const b=document.createElement('button');b.type='button';b.textContent='登録値固定で'+cap.toLocaleString('ja-JP')+'株を再計算'+(period.active?'（従来予算のみ）':'');b.addEventListener('click',()=>{form.elements.namedItem('qty').value=String(cap);discardBrokerConfirmation();calculate();});focus.append(b);}
    }
    const alternatives=PretradeAdjust.scenarios(result,data.qty,gap);
    if(alternatives.length>1){
     const panel=document.createElement('details');panel.className='risk-scenarios';panel.open=comparisonOpen||model.issues.some(issue=>issue.kind==='danger');
     const heading=document.createElement('summary');heading.textContent='登録値固定の株数別比較（'+alternatives.length+'案）';panel.append(heading);panel.addEventListener('toggle',()=>{if(panel.isConnected)comparisonOpen=panel.open;});
     const table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody'),hr=document.createElement('tr');
     for(const label of ['株数','撤退損失','口座 / テーマ','急落損失']){const th=document.createElement('th');th.scope='col';th.textContent=label;hr.append(th);}head.append(hr);table.append(head,body);
     for(const s of alternatives){
      const tr=document.createElement('tr');if(s.current)tr.dataset.current='true';
      const values=[s.qty.toLocaleString('ja-JP')+'株',money(s.loss),s.account.toFixed(1)+'% / '+s.theme.toFixed(1)+'%',money(s.gapLoss)];
      values.forEach((value,i)=>{const td=document.createElement('td');
       if(i===0&&!s.current){const button=document.createElement('button');button.type='button';button.textContent=value;button.setAttribute('aria-label','登録値固定で'+value+'を再計算');button.addEventListener('click',()=>{form.elements.namedItem('qty').value=String(s.qty);discardBrokerConfirmation();calculate();});td.append(button);}else td.textContent=value+(i===0?'（入力数量）':'');
       if((i===2&&s.over)||(i===3&&s.gapOver))td.className='warn';tr.append(td);});body.append(tr);
     }panel.append(table);
     const disclaimer=document.createElement('p');disclaimer.className='note';disclaimer.textContent='株数をタップして登録値固定で再試算。現在の価格・予算・信用余力・維持率は別確認、発注可否ではありません。赤字は登録値の予算超過（丸め前の値で判定）。';panel.append(disclaimer);focus.append(panel);
    }
    const note=document.createElement('p');note.className='note';note.textContent='灰色は既存、色付きは追加注文。100%は損失予算上限。急落は今回の注文のみ追加逆行、既存建玉は通常撤退損失で計算。発注可否ではありません。';focus.append(note);

   }
  }
  if(focus&&period.active&&period.kind!=='none'){const box=document.createElement('div');const h=document.createElement('p');h.className='attention';h.textContent=period.title;box.append(h);for(const issue of period.issues){const p=document.createElement('p');p.className='note warn';p.textContent=issue;box.append(p);}focus.prepend(box);if(period.kind==='danger')focus.dataset.kind='danger';else if(focus.dataset.kind!=='danger')focus.dataset.kind='unknown';}
  for(const b of form.querySelectorAll('[data-stop-percent]')){const stop=PretradeQuick.stopFromPercent(data.entry,b.dataset.stopPercent,data.direction);b.setAttribute('aria-pressed',String(stop!==null&&Number(data.stop)===stop));}
  for(const b of form.querySelectorAll('[data-direction-pick]'))b.setAttribute('aria-pressed',String(b.dataset.directionPick===data.direction));
  for(const b of form.querySelectorAll('[data-qty-pick]'))b.setAttribute('aria-pressed',String(b.dataset.qtyPick===data.qty));
  for(const b of form.querySelectorAll('[data-theme-pick]'))b.setAttribute('aria-pressed',String(ThemeCore.list(data.theme).includes(b.dataset.themePick)));
  const mini=byId('pretradeMiniStatus');
  if(mini){
   mini.hidden=ready;
   mini.textContent='注文前：'+(period.active?'従来予算：':'')+verdict.headline+' ／ 今回の撤退損失 '+money(result.newRisk);
   mini.className=verdict.kind==='budget-only'?'note':'note warn';
  }
  const headline=document.createElement('h3');headline.textContent=(period.active?'従来予算：':'')+verdict.headline;
  if(verdict.kind!=='budget-only')headline.className='warn';
  out.append(headline);
  headline.hidden=ready;
  const explanation=document.createElement('p');explanation.className='note';
  const firstIssue=Array.isArray(result.reasons)&&result.reasons.length?result.reasons[0]:null;
  explanation.textContent=verdict.detail+(firstIssue&&['unverified','exceeded','invalid'].includes(verdict.kind)?' ／ 要確認：'+firstIssue:'');
  if(result.standalone&&ready)explanation.textContent=result.warning;
  if(ready&&firstIssue)explanation.textContent='要確認：'+firstIssue;
  explanation.hidden=ready&&!firstIssue;
  out.append(explanation);
  if(result.stale>0&&!String(firstIssue||'').includes('価格時点')){const priceNotice=document.createElement('p');priceNotice.className='note warn';priceNotice.textContent='価格時点未確認 '+result.stale+'件（古い・不明な登録価格）';out.append(priceNotice);}
  if(result.reasons?.length>1){
   const count=document.createElement('p');count.className='note warn';
   count.textContent='確認事項：'+result.reasons.length+'件（内訳を開いてすべて確認）';
   out.append(count);
  }
  const actions=document.createElement('div');actions.className='risk-next-actions';
  const addAction=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);actions.append(b);};
  if(['unverified','exceeded','caution'].includes(verdict.kind)){
   addAction('建玉・口座データを確認',()=>document.querySelector('[data-tab="portfolio"]')?.click());
  }
  if(verdict.kind==='invalid')addAction('注文条件を修正',()=>form.elements.namedItem('entry')?.focus());
  if(actions.childElementCount)out.append(actions);
  const proposal=PretradeAdjust.reduce(result,data.qty);
  if(proposal.available&&!ready){
   const card=document.createElement('div');card.className='risk-adjust';
   const title=document.createElement('strong');title.textContent=proposal.allStop
     ?'登録値固定の追加余地：0株'
     :'登録値固定で株数を減らした場合の参考試算';card.append(title);
   const message=document.createElement('p');message.className='note';
   message.textContent=proposal.allStop
    ?'登録値の仮定では最小売買単位の追加余地もありません。実際の余力・既存建玉・予算条件は未確認です。'
    :'現在の'+Number(data.qty).toLocaleString('ja-JP')+'株から'+proposal.qty.toLocaleString('ja-JP')+'株に減らすと、登録値の固定仮定では口座・テーマの損失予算内に収まる理論値です（'+proposal.removeQty.toLocaleString('ja-JP')+'株削減）。';
   card.append(message);
   if(!proposal.allStop){
    const apply=document.createElement('button');apply.type='button';apply.textContent='登録値固定で予定株数を'+proposal.qty.toLocaleString('ja-JP')+'株に変更し再計算';
    apply.addEventListener('click',()=>{
     const input=form.querySelector('input[name="qty"]');
     if(!input)return;
     input.value=String(proposal.qty);
     discardBrokerConfirmation();
     calculate();
    });
    card.append(apply);
   }
   const warning=document.createElement('p');warning.className='note warn';warning.textContent=proposal.disclaimer;card.append(warning);out.append(card);
  }
  const primary=document.createElement('div');primary.className='risk-primary';
  if(!ready)for(const metric of PretradeView.metrics(result))row(primary,metric.label,money(metric.value)+(metric.partial?'（不完全）':''),metric.partial||result.exceeds);
  if(!ready&&verdict.canShowMax&&Number.isFinite(result.upperQty))row(primary,'登録値固定での損失予算上限株数',result.upperQty.toLocaleString('ja-JP')+'株');
  if(primary.childElementCount)out.append(primary);
  out.hidden=ready&&!Array.from(out.children).some(x=>!x.hidden);
  const details=byId('pretradeDetailsContent');
  if(!details)return;
  details.replaceChildren();
  if(result.standalone){for(const issue of result.reasons){const p=document.createElement('p');p.className='note warn';p.textContent=issue;details.append(p);}const p=document.createElement('p');p.textContent=result.warning;details.append(p);return;}
  if(result.newShock!==undefined)row(details,'今回の注文だけが'+result.shock+'%逆行した場合',money(result.newShock));
  if(result.themeBudget!==undefined&&result.themeBudget!==null)row(details,'同テーマ合算リスク／上限',money(result.newRisk===null?null:result.themeRisk+result.newRisk)+' ／ '+money(result.themeBudget),result.themeExceeds);
  for(const issue of result.reasons||[]){const p=document.createElement('p');p.className='note warn';p.textContent='要確認：'+issue;details.append(p);}
  const title=document.createElement('h3');title.textContent='信用維持率の参考試算';details.append(title);
  if(crosscheck.observed!==undefined){
   row(details,'SBI手入力の表示率',crosscheck.observed.toFixed(2)+'%');
   row(details,'アプリの計算率',crosscheck.computed.toFixed(2)+'%');
   row(details,'差分',crosscheck.diff.toFixed(2)+'ポイント',!crosscheck.matched);
  }
  if(margin.valid){
    row(details,'登録時点の維持率（参考）',margin.before.toFixed(2)+'%');
    row(details,'注文追加と逆行後の仮定維持率',margin.after.toFixed(2)+'%',margin.belowThreshold);
    row(details,'計算に用いた信用建代金',money(margin.modeledPrincipal));
    row(details,'仮定上の基準不足額',money(margin.modeledGap),margin.modeledGap>0);
    const caution=document.createElement('p');caution.className='note warn';
    caution.textContent=margin.warningLevel==='below-maintenance'
     ?'仮定値が登録した追証基準以下です。SBIで至急確認してください。'
     :margin.warningLevel==='new-order-recheck'
      ?'仮定値が31%以下。SBIの新規建条件を別途確認してください。'
      :'仮定値が31%超でもSBIの新規建余力・規制を確認してください。';
    details.append(caution);
    const note=document.createElement('p');note.className='note';note.textContent=margin.note;details.append(note);
  }else{
    const msg=document.createElement('p');msg.className='note warn';msg.textContent='信用維持率は未判定：'+margin.reason;details.append(msg);
  }
  const gapTitle=document.createElement('h3');gapTitle.textContent='逆指値を飛び越えた場合（参考）';details.append(gapTitle);
  if(gap){row(details,'仮定約定価格',gap.fill.toLocaleString('ja-JP',{maximumFractionDigits:4})+'円');row(details,'仮定撤退損失',money(gap.loss),true);row(details,'通常の撤退損失からの増加',money(gap.extra),gap.extra>0);}
  else {const p=document.createElement('p');p.textContent='注文条件・追加逆行率を確認してください';details.append(p);}
  if(margin.valid){
   const h=document.createElement('h3');h.textContent='信用建玉の同時逆行シナリオ';details.append(h);
   row(details,'既存信用買い時価',money(margin.existingLongExposure));
   row(details,'既存信用売り時価',money(margin.existingShortExposure));
   const note=document.createElement('p');note.className='note';note.textContent='買いは下落、売りは上昇。全建玉が同時に不利になる独立ストレス仮定。担保下落率は入力値で固定。市場全体の一方向の変動予測ではありません。';details.append(note);
   for(const x of PretradeStress.ladder(margin))row(details,x.rate+'%逆行時の参考維持率',x.ratio.toFixed(2)+'%',x.below);
  }
  const caveat=document.createElement('p');caveat.className='note';caveat.textContent=result.warning||'データを確認してください';details.append(caveat);
 }
 function refreshCandidates(state,data){
  const box=byId('pretradeThemeCandidates');if(!box)return;
  const candidates=PretradeQuick.themeCandidates(data.securityCode,state.positions,data.account);
  const key=JSON.stringify([candidates,data.theme]);if(box.dataset.renderKey===key)return;box.dataset.renderKey=key;box.replaceChildren();
  for(const theme of candidates){
   const b=document.createElement('button');b.type='button';b.dataset.themePick=theme;b.textContent=theme;b.setAttribute('aria-pressed',String(ThemeCore.list(data.theme).includes(theme)));box.append(b);
  }
 }
 function refreshThemes(state,accountId){
   const hints=byId('pretradeThemes');if(!hints)return;
   hints.replaceChildren();
   const standard=["半導体","AI・生成AI","データセンター","光通信","電線","防衛","宇宙","造船","重工","ロボット・FA","自動車","EV・電池","電力・原子力","再生可能エネルギー","資源・エネルギー","商社","銀行","保険","証券・金融","建設・インフラ","不動産・REIT","通信","IT・SaaS","サイバーセキュリティ","ゲーム・IP","医薬・バイオ","医療機器","食品","小売・外食","インバウンド","運輸・物流","化学・素材","鉄鋼・非鉄","IPO・新興","高配当","その他"];
   const registered=state.positions.filter(p=>p.account===accountId).flatMap(p=>ThemeCore.list(p.theme));
   const themes=[...new Set([...standard,...registered])].filter(x=>x!=='__custom__');
   const picker=byId('pretradeThemePicker');if(!picker)return;
   picker.replaceChildren(new Option('テーマを選択',''));
   for(const theme of themes){hints.append(new Option(theme,theme));picker.append(new Option(theme,theme));}
   picker.append(new Option('＋ 新しいテーマ','__custom__'));const add=byId('pretradeAddTheme');add.replaceChildren(new Option('関連テーマを追加',''));for(const theme of themes)add.append(new Option(theme,theme));

 }
 function refreshQuantities(){
  const picker=byId('pretradeQtyPicker');if(!picker)return;
  const lot=Number(form.elements.namedItem('lotSize').value)||100;
  picker.replaceChildren(new Option('株数を選択',''));
  for(let i=1;i<=100;i++){const q=i*lot;picker.append(new Option(q.toLocaleString('ja-JP')+'株',String(q)));}
  picker.append(new Option('任意の株数を入力','__custom__'));
 }
 function syncPickers(data){
  for(const [field,id,customId] of [['theme','pretradeThemePicker','pretradeCustomTheme'],['qty','pretradeQtyPicker','pretradeCustomQty']]){
   const picker=byId(id),custom=byId(customId);if(!picker||!custom)continue;
   const value=String(data[field]||'');
   if(field==='theme'){const tags=ThemeCore.list(value);const summary=byId('pretradeSelectedThemes');summary.replaceChildren();for(const tag of tags){const b=document.createElement('button');b.type='button';b.textContent=tag+' ×';b.setAttribute('aria-label',tag+'を解除');b.onclick=()=>{form.elements.namedItem('theme').value=tags.filter(x=>x!==tag).join('、');discardBrokerConfirmation();calculate();};summary.append(b);}if(tags.length>1&&picker.value!=='__custom__'){picker.value='';custom.hidden=true;continue;}}
   if(value&&!(field==='theme'&&picker.value==='__custom__'&&!custom.hidden)){picker.value=[...picker.options].some(o=>o.value===value&&value!=='__custom__')?value:'__custom__';}
   else if(picker.value!=='__custom__'||custom.hidden)picker.value='';
   custom.hidden=picker.value!=='__custom__';
  }
 }
 for(const [field,id,customId] of [['theme','pretradeThemePicker','pretradeCustomTheme'],['qty','pretradeQtyPicker','pretradeCustomQty']]){
  const picker=byId(id),custom=byId(customId);
  picker?.addEventListener('change',()=>{
   const input=form.elements.namedItem(field),isCustom=picker.value==='__custom__';
   input.value=isCustom?'':picker.value;custom.hidden=!isCustom;discardBrokerConfirmation();
   if(inputStarted===null)inputStarted=stamp();
   calculate();if(isCustom)input.focus();
  });
 }
 byId('pretradeAddTheme').addEventListener('change',()=>{const picker=byId('pretradeAddTheme'),field=form.elements.namedItem('theme');if(picker.value)field.value=ThemeCore.list([field.value,picker.value].filter(Boolean).join('、')).join('、');byId('pretradeThemePicker').value='';picker.value='';discardBrokerConfirmation();calculate();});
 form.elements.namedItem('lotSize')?.addEventListener('change',()=>{refreshQuantities();discardBrokerConfirmation();calculate();});
 refreshQuantities();
 form.elements.namedItem('account')?.addEventListener('change',()=>{
   // Never carry a proposed order into a different brokerage account.
   clearEventReview();clearTarget();
   for(const name of PretradeQuick.FOR_NEW_TRADE){
    const field=form.elements.namedItem(name);if(field)field.value='';
   }
   form.elements.namedItem('lossBudget').value='';
   const q=byId('pretradeQtyPicker');if(q)q.value='';
   inputStarted=null;lastMeasured=null;comparisonOpen=false;if(measured)measured.textContent='';
   const rate=form.elements.namedItem('sbiDisplayedRate'),confirmed=form.elements.namedItem('sbiConfirmed');
   if(rate)rate.value='';
   if(confirmed)confirmed.checked=false;
   const state=window.TradeRiskPortfolio?.snapshot?.();if(state)refreshThemes(state,form.elements.namedItem('account').value);
   const basis=form.elements.namedItem('sbiRateBasis');if(basis)basis.value='unknown';
   calculate();
 });
 form.elements.namedItem('sbiRateBasis')?.addEventListener('change',()=>{
   const confirmed=form.elements.namedItem('sbiConfirmed');
   if(confirmed)confirmed.checked=false;
   calculate();
 });
 for(const button of document.querySelectorAll('[data-stop-percent]')){
  button.addEventListener('click',()=>{
   const value=PretradeQuick.stopFromPercent(form.elements.namedItem('entry')?.value,button.dataset.stopPercent,form.elements.namedItem('direction')?.value);
   if(value===null){if(measured)measured.textContent='建値を入力してから撤退幅を選択してください';return;}
   form.elements.namedItem('stop').value=String(value);discardBrokerConfirmation();
   if(inputStarted===null)inputStarted=stamp();
   calculate();
  });
 }
 form.addEventListener('click',e=>{
  if(e.target?.closest('[data-trade-plan]'))return;
  const b=e.target.closest('button');if(!b)return;
  const picks=[['qtyPick','qty'],['themePick','theme'],['directionPick','direction']];
  for(const [key,name] of picks){if(b.dataset[key]!==undefined){
   const field=form.elements.namedItem(name);
   if(name==='direction'&&field.value!==b.dataset[key]){form.elements.namedItem('stop').value='';clearEventReview();clearTarget();}
   if(name==='theme'){const tags=ThemeCore.list(field.value),tag=b.dataset[key];field.value=(tags.includes(tag)?tags.filter(t=>t!==tag):[...tags,tag]).join('、');}else field.value=b.dataset[key];discardBrokerConfirmation();if(inputStarted===null)inputStarted=stamp();calculate();return;
  }}
 });
 form.elements.namedItem('direction')?.addEventListener('change',()=>{clearEventReview();clearTarget();form.elements.namedItem('stop').value='';discardBrokerConfirmation();calculate();});
 byId('pretradeNewOrder')?.addEventListener('click',newOrder);
 form.addEventListener('input',ev=>{
  if(ev.target?.closest('[data-trade-plan]')||ev.target?.id==='periodHoldingsConfirm')return;
  if(['eventStatus','plannedTarget'].includes(ev.target?.name)||['pretradeThemePicker','pretradeQtyPicker','pretradeAddTheme'].includes(ev.target?.id))return;
  if(ev.target?.name==='entry')clearTarget();
  if(ev.target?.name==='securityCode'){clearEventReview();clearTarget();for(const name of ['entry','qty','stop','theme','lossBudget'])form.elements.namedItem(name).value='';byId('pretradeThemePicker').value='';discardBrokerConfirmation();comparisonOpen=false;inputStarted=stamp();}
  if(ev.target?.name==='sbiDisplayedRate')form.elements.namedItem('sbiConfirmed').checked=false;
  if(['entry','qty','stop','theme','shock','collateralShock','gapRate'].includes(ev.target?.name))discardBrokerConfirmation();
  if(PretradeQuick.FOR_NEW_TRADE.includes(ev.target?.name)&&inputStarted===null)inputStarted=stamp();
  calculate();
 });
 // Text/number fields already re-calculate on input. A second change event
 // fires on blur (pointerdown) and may remove the button being tapped before
 // the browser dispatches click — especially on touch/mobile browsers.
 form.addEventListener('change',event=>{
  if(event.target?.closest('[data-trade-plan]')||event.target?.id==='periodHoldingsConfirm')return;
  if(['text','number'].includes(event.target?.type))return;
  calculate();
 });
 let lastPeriodDate=PeriodLossCore.dateJST(Date.now());
 function refreshPeriodDate(){const date=PeriodLossCore.dateJST(Date.now());if(date!==lastPeriodDate){lastPeriodDate=date;clearTarget();calculate();}}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshPeriodDate();calculate();}});
 setInterval(()=>{if(!document.hidden)refreshPeriodDate();},60000);
 document.addEventListener('trade-risk-period-change',calculate);
 document.addEventListener('trade-risk-portfolio-change',refreshAccounts);
 refreshAccounts();
})();

