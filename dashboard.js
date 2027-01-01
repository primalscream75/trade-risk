'use strict';
(()=>{
 const get=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('ja-JP')+'円',pct=n=>Number.isFinite(n)?n.toFixed(2)+'%':'未判定';
 const el=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e;};
 const metric=(parent,label,value,bad=false)=>{let d=el('div','','metric');d.append(el('span',label),el('b',value,bad?'warn':''));parent.append(d);};
 const note=(parent,text)=>parent.append(el('p',text,'note'));
 const when=stamp=>stamp&&Number.isFinite(Date.parse(stamp))?new Date(stamp).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'更新時刻の記録なし';
 // 'all' is a historical persisted UI filter, not a reserved account ID.
 const ACCOUNT_ALL_ALIAS='@actual-account:all:'+'.'.repeat(110);
 let expiryTimer;
 const holdingEvents=new Map();
 function refreshStopProximity(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  const scope=get('dashboardScope').value;
  render();
 }
 function renderStopProximity(selected,positions){
  const box=get('dashboardStopProximity');box.replaceChildren();
  const result=RiskDashboard.stopProximity(selected,positions,get('dashboardStopDistance').value);
  const c=result.counts;
  if(!c.registered){note(box,'対象口座の登録建玉がありません。保有なし・安全とは判定できません。');return;}
  metric(box,'登録明細 / 到達・突破相当（登録値）',c.registered+'件 / '+c.reached+'件',c.reached>0);
  metric(box,'接近（指定幅内・登録値）',result.configured?c.near+'件':'距離未設定・不正のため未判定',result.configured&&c.near>0);
  metric(box,'価格・撤退条件未確認',c.unknown+'件',c.unknown>0);
  const precision=result.rows.filter(r=>r.precisionUnverified&&r.status!=='unknown').length;if(precision)note(box,'価格の金額精度が未確認の登録明細 '+precision+'件。方向・距離だけの登録値参考で、予算計算・現在性は未確認です。',true);
  if(result.configured)note(box,'指定幅外（登録時点） '+c.outside+'件。安全・現在の状況を意味しません。');
  for(const row of result.rows.filter(r=>['reached','near','unknown'].includes(r.status))){
   const item=el('div','','result');const label=row.status==='reached'?'到達・突破相当（登録値）':row.status==='near'?'接近（登録値）':'未判定：'+row.reason;
   item.append(el('h4',row.account+' / '+row.name+' / '+({cash:'現物',long:'信用買い',short:'信用売り'}[row.kind]||'区分不明')+(row.lotKey?' / '+row.lotKey:'')));
   note(item,label+(row.status==='unknown'&&row.registeredReached?'。時点未確認の登録値では到達・突破相当':'')+(row.precisionUnverified?'。金額精度未確認・方向/距離だけの参考':''));
   note(item,'登録価格 '+(row.current===null?'不明':String(row.current)+'円')+' ／ 撤退価格 '+(row.stop===null?'未設定・不正':String(row.stop)+'円'));
   if(row.status==='near')note(item,'不利方向に残り '+pct(row.distance));
   note(item,'価格時点：'+(row.observed===null?'未確認':new Date(row.observed).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST'));
   box.append(item);
  }
  note(box,'登録済み明細のみの参考表示です。未登録・照合不足の保有や価格変動は反映しません。');
 }
 function renderTodaySummary(box,model,now,budgetOpen){
  const pane=el('div','','today-summary');pane.dataset.todaySummary='yes';
  const v=TodaySummary.project(model,now),num=x=>Number.isSafeInteger(x)?x.toLocaleString('ja-JP')+'円':'未判定';
  const date=t=>t===null?'時点不明':new Date(t).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const route=(tab,detail,where,label)=>{
   const b=el('button',label);b.type='button';b.dataset.todayAction=tab;
   b.addEventListener('click',()=>{
    const dest=document.querySelector('[data-tab="'+tab+'"]');if(!dest||dest.disabled||dest.hidden)return;
    dest.click();const section=get(tab);if(!section||section.hidden)return;
    const panel=detail?document.querySelector(detail):null;if(panel)panel.open=true;
    const target=where?document.querySelector(where):panel;if(target&&target.getClientRects().length)target.scrollIntoView({block:'start'});
   });return b;
  };
  const net=el('div','','today-net');net.append(el('span','今日の純実現損益（JST）'),el('b','未連携・未確定','warn'));pane.append(net);
  const budget=el('details'),headline=el('summary','日週の確定損失予算残り（保有分は別）');budget.dataset.todayBudget='yes';budget.open=budgetOpen;budget.append(headline);
  note(budget,'本日：'+PeriodLossCore.dateJST(now)+' / 今週：'+(PeriodLossCore.weekDates(now)[0]||'未確認')+'〜'+PeriodLossCore.dateJST(now)+'（JST、確認時点）');
  const status=(x)=>x.kind==='unconfigured'?'未設定':x.kind==='unknown'?'未判定':x.kind==='exceeded'?(x.remaining===null?'既知分超過／残り未判定':num(x.remaining)+'（超過）'):num(x.remaining)+'（確認時点）';
  const table=el('table','','today-budget-table'),header=el('tr');for(const name of ['登録口座','本日','今週'])header.append(el('th',name));const head=el('thead');head.append(header);table.append(head);
  const body=el('tbody');for(const a of v.accounts){const tr=el('tr');tr.append(el('th',a.name),el('td',status(a.day),a.day.kind==='as-of'?'':'warn'),el('td',status(a.week),a.week.kind==='as-of'?'':'warn'));body.append(tr);}table.append(body);
  if(v.accounts.length)budget.append(table);else note(budget,'登録口座なし。損失なしとは判定できません。');
  note(budget,'確定損失の確認時点のみ。利益と相殺した純損益や保有中の想定損失との合算、今の残り許容額ではありません。');
  const statusLine=el('p','本日 '+v.day.remainingKnown+'/'+v.registeredAccounts+'・今週 '+v.week.remainingKnown+'/'+v.registeredAccounts+' 登録口座の残額（確認時点）'+(v.day.exceeded||v.week.exceeded?'（既知分超過 本日'+v.day.exceeded+'・今週'+v.week.exceeded+'口座）':'')+'。未登録口座は対象外。全件性未確認。','note'+(v.day.exceeded||v.week.exceeded?' warn':''));
  pane.append(statusLine,budget);
  const t=el('div','','today-times');
  const timeLine=(label,x,unit)=>{
   const row=el('div');const name=el('span',label+' ');name.append(el('small',x.recordedCount===null?'件数未確認':x.recordedCount+'/'+x.registeredCount+unit+'の記録'+(x.registeredCount>x.recordedCount?'・不明'+(x.registeredCount-x.recordedCount):'')));row.append(name,el('b',x.oldest===null?'時点不明':date(x.oldest)));
   t.append(row);
  };
  timeLine('価格観測 最古',v.price,'件');timeLine('建玉編集 最古',v.holding,'口座');timeLine('保証金入力 最古',v.margin,'口座');
  pane.append(t);note(pane,'建玉・保証金は口座別最終記録の最古。実保有・現在価格・保証金・全件性未確認（JST）。');
  const actions=el('div','','today-actions');
  actions.append(route('tradeReview','[data-local-settlement]',null,'決済CSV確認'),route('pretrade',null,'#pretradeForm','日週予算・口座選択'),route('portfolio','#bulkPricePanel',null,'保有・価格確認'));
  pane.append(actions);box.append(pane);
 }
 function renderOverview(model,box,compact=false,now=Date.now()){
  const warningsOpen=box.querySelector('details[data-warning-list]')?.open===true,accountsOpen=box.querySelector('details[data-account-list]')?.open===true,budgetOpen=box.querySelector('details[data-today-budget]')?.open===true;box.replaceChildren();const r=model.result;
  box.dataset.kind=model.issues.some(i=>i.rank<=1)?'danger':model.issues.length?'unknown':'neutral';
  if(compact){
   get('openingRiskTitle').textContent='全口座の優先確認｜'+model.issues.length+'項目';
   box.append(el('h3',r.byAccount.length+'口座 / '+r.positionCount+'件'));
   const grid=el('div','','opening-risk-grid');
   for(const [label,n] of [['撤退参考',r.totalRisk],[r.shock+'%逆行参考',r.totalStress]]){const card=el('div');card.append(el('span',label),el('b',fmt(n),!model.allRegisteredComplete?'warn':''));grid.append(card);}box.append(grid);
   const priority=RiskDashboard.compactPriority(model.issues,r.byAccount);
   for(const i of priority.primary)box.append(el('p',i.account+'：'+i.shortLabel,'compact-risk-issue '+(i.rank<=1?'warn':'note')));
   if(priority.urgent){const u=priority.urgent;box.append(el('p','最優先 '+u.count+'件・'+u.accountCount+'口座'+(u.unassigned?'、全体/不明 '+u.unassigned+'件':'')+'（残り'+u.hidden+'件は詳細）','compact-status warn'));}
   if(!model.allRegisteredComplete)box.append(el('p','登録範囲・価格等に未確認あり。','compact-status warn'));
   box.append(el('p','現在価格・実口座・予算判断は未確認。','compact-status warn'));
   if(model.issues.length){
    const all=el('details'),head=el('summary','全 '+model.issues.length+'項目の詳細');all.dataset.warningList='yes';all.open=warningsOpen;all.append(head);
    for(const i of model.issues)all.append(el('p',i.account+'：'+i.label,i.rank<=1?'warn':'note'));
    box.append(all);
   }
   return;
  }
  box.append(el('h3',model.issues.length?'まず確認：'+model.issues.length+'項目':'登録値による参考（実口座未確認）'));
  // Today starts here: place the highest ranked existing issue above figures.
  const firstIssue=model.issues[0];if(firstIssue)box.append(el('p',firstIssue.account+'：'+firstIssue.label,firstIssue.rank<=1?'warn':'note'));
  renderTodaySummary(box,model,now,budgetOpen);
  metric(box,'全口座（登録） / 建玉',r.byAccount.length+'口座 / '+r.positionCount+'件');
  metric(box,'撤退損失の参考合計',fmt(r.totalRisk)+(model.allRegisteredComplete?'（登録値）':'（未確認あり）'),!model.allRegisteredComplete);
  metric(box,r.shock+'%同時逆行の参考損失',fmt(r.totalStress)+(model.allRegisteredComplete?'（登録値）':'（未確認あり）'),true);
  metric(box,'撤退突破・接近・価格等未確認',model.proximity.rows.filter(p=>p.registeredReached).length+' / '+(model.proximity.configured?model.proximity.counts.near+'':'幅未設定')+' / '+model.proximity.counts.unknown+'件',model.proximity.counts.unknown>0||model.proximity.rows.some(p=>p.registeredReached));
  for(const issue of model.issues.slice(1,compact?3:8))box.append(el('p',issue.account+'：'+issue.label,issue.rank<=1?'warn':'note'));
  if(model.issues.length>(compact?3:8)){
   const more=el('details'),head=el('summary','残り '+(model.issues.length-(compact?3:8))+'項目をすべて見る');more.dataset.warningList='yes';more.open=warningsOpen;more.append(head);
   for(const issue of model.issues.slice(compact?3:8))more.append(el('p',issue.account+'：'+issue.label,issue.rank<=1?'warn':'note'));
   box.append(more);
  }
  if(!compact){
   metric(box,'信用建玉時価（登録値）',fmt(r.totalCredit)+(model.allRegisteredComplete?'':'（未確認あり）'));
   if(model.credit)metric(box,'信用時価が最大の登録口座',model.credit.name+' / '+fmt(model.credit.credit));
   if(model.theme)metric(box,'時価が最大の登録テーマ',model.theme.name+' / '+fmt(model.theme.gross));
   const accounts=el('details'),summary=el('summary','口座別：撤退・信用・通常損失予算の残り');accounts.dataset.accountList='yes';accounts.open=accountsOpen;accounts.append(summary);
   for(const a of r.byAccount){
    accounts.append(el('h4',a.name));
    metric(accounts,'撤退/信用時価（登録値）',fmt(a.risk)+' / '+fmt(a.credit)+(a.riskComplete?'':'（未確認あり）'));
    metric(accounts,'通常損失予算の残り',a.budgetRemaining===null?'未判定':fmt(a.budgetRemaining),a.budgetRemaining===null);
   }
   note(accounts,'日週の確定損失予算は上部の別欄に表示します。');box.append(accounts);
  }
  box.append(el('p','現在価格・予算判定は未確認です。登録価格 '+model.marketEvidence.count+'件、同一予定ザラ場・5分未満 '+model.marketEvidence.recent+'件（最新・遅延なしは未確認）。','note warn'));
  note(box,model.market.label+'。'+model.market.note);
  note(box,'入力時点の参考。登録外の保有、実際の注文・価格・追証を確認していません。');
 }
 function navigateHolding(tab,panelId,picker,accountId,hasDraft=()=>false){
  document.querySelector('[data-tab="'+tab+'"]')?.click();const panel=get(panelId);
  if(panel){panel.open=true;panel.querySelector('.holding-navigation-notice')?.remove();}
  if(picker&&picker.value!==accountId&&[...picker.options].some(o=>o.value===accountId)){
   if(hasDraft()){const target=[...picker.options].find(o=>o.value===accountId)?.textContent||'選択先口座',n=el('p','別口座の未保存入力があります。'+target+'への切替はしていません。','note warn holding-navigation-notice');n.tabIndex=-1;panel?.querySelector('summary')?.after(n);n.focus();}
   else {picker.value=accountId;picker.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  panel?.scrollIntoView({block:'start'});
 }
 function eventScope(state,id){return PretradeView.holdingEventScope(state,id,Date.now());}
 function pruneHoldingEvents(state){let changed=false;for(const [id,record] of holdingEvents){const m=PretradeView.holdingEventReview(record,eventScope(state,id),Date.now());if(m.kind==='unknown'){holdingEvents.delete(id);changed=true;}}return changed;}
 function clearHoldingEvents(){if(holdingEvents.size){holdingEvents.clear();return true;}return false;}
 function renderHoldingEvent(card,state,account,scope,model){
  if(!scope.selectable){note(card,'決算・重要イベント：登録建玉が未確認です。');return;}
  const label=el('label','決算・重要イベント（登録'+scope.codeCount+'銘柄の確認範囲）'),select=el('select');
  select.setAttribute('aria-label',account.name+'：保有中の決算・重要イベント');
  select.dataset.holdingEvent='true';
  for(const [value,title] of [['unknown','未確認'],['scheduled','重要イベントあり（本人申告）'],['none-in-checked-scope','確認範囲で予定なし（本人申告）']]){
   const option=el('option',title);option.value=value;if(value==='none-in-checked-scope'&&!scope.complete)option.disabled=true;select.append(option);
  }
  select.value=model.status;
  select.onchange=()=>{
   if(!select.isConnected)return;
   const next=window.TradeRiskPortfolio?.snapshot?.(),fresh=eventScope(next,account.id),choice=select.value;
   if(fresh.identity!==scope.identity||!fresh.selectable){holdingEvents.delete(account.id);render();return;}
   if(choice==='scheduled'||choice==='none-in-checked-scope'&&fresh.complete)holdingEvents.set(account.id,{status:choice,identity:fresh.identity,at:Date.now()});
   else holdingEvents.delete(account.id);
   render();
  };
  label.append(select);card.append(label);
  if(!scope.complete)note(card,'明細の特定が未確認です。予定なしは選べません。');
  const detail=el('p',model.detail,model.kind==='caution'?'note warn':'note');card.append(detail);
 }
 function renderHoldingReview(state,overview,scope){
  const panel=get('holdingReviewContents'),openIds=new Set([...panel.querySelectorAll('details[data-holding-review]')].filter(x=>x.open).map(x=>x.dataset.holdingReview));panel.replaceChildren();
  const m=RiskDashboard.holdingReview(state,overview,scope);
  note(panel,m.market.label+'。持越しは翌営業日の価格ギャップ、決算・重要イベント、実際の逆指値・信用条件を本人確認してください。イベントは未確認が初期状態（本人確認のみ、外部取得なし）。');
  note(panel,'登録値の確認・試算のみです。過大/集中/撤退/期間損失を確認しても、発注・売却・持越しの可否を判定しません。');
  for(const i of m.globalWarnings)panel.append(el('p','全口座：'+i.label,'note warn'));
  if(m.historyStatus!=='registered')note(panel,m.historyStatus==='invalid'?'撤退変更履歴は確認できません：'+m.historyReason:'以前の撤退条件の変更履歴は未確認です。');
  for(const a of m.accounts){
   const es=eventScope(state,a.id),eventModel=PretradeView.holdingEventReview(holdingEvents.get(a.id),es,Date.now());
   const eventBadge=eventModel.kind==='caution'?'・予定あり（本人）':eventModel.kind==='checked-scope'?'・予定なし（本人の確認範囲）':'';
   const card=el('details'),head=el('summary',a.name+'：'+(a.canNavigate?a.positionCount+'建玉・'+a.warnings.length+'登録警告・撤退不利変更記録 '+a.attention.length+'件'+eventBadge:'未判定（口座特定不可）'));card.dataset.holdingReview=String(a.id??'');card.open=scope!==null||openIds.has(card.dataset.holdingReview);card.append(head);
   if(!a.canNavigate){card.append(el('p','口座IDが欠落・不正・重複のため、登録建玉数・撤退損失・警告数・履歴数は未判定です。口座・建玉の整合性を確認してください。','warn'));panel.append(card);continue;}
   if(a.canNavigate){
    const actions=el('div','','home-actions');
    const button=(text,fn)=>{const x=el('button',text);x.type='button';x.onclick=fn;actions.append(x);};
    button('価格時点を更新',()=>navigateHolding('portfolio','bulkPricePanel',get('bulkPriceAccount'),a.id,()=>!!get('bulkPricePaste').value||!!get('bulkPriceTime').value||[...get('bulkPriceRows').querySelectorAll('input')].some(x=>x.value!=='')));
    button('保有縮小を試算',()=>navigateHolding('stress','holdingReductionPanel',get('stressAccount'),a.id,()=>[...get('holdingReductionRows').querySelectorAll('input')].some(x=>x.value!=='')||get('holdingReductionForm').elements.namedItem('allHoldings').checked));
    button('撤退条件の履歴',()=>navigateHolding('portfolio','stopHistoryPanel',get('stopHistoryPanel').querySelector('[name="historyAccount"]'),a.id));
    card.append(actions);
   }
   metric(card,'撤退突破 / 接近 / 条件・時点未確認',a.reached+' / '+(a.nearConfigured?a.near:'幅未設定')+' / '+a.unknownStops+'件',a.reached>0||a.unknownStops>0);
   metric(card,'登録値の撤退損失（部分あり得る）',fmt(a.registeredRisk));
   for(const issue of a.warnings.slice(0,3))card.append(el('p',issue.label,issue.rank<=1?'warn':'note'));
   if(a.warnings.length>3){const more=el('details');more.append(el('summary','ほか '+(a.warnings.length-3)+'項目'));for(const issue of a.warnings.slice(3))more.append(el('p',issue.label,issue.rank<=1?'warn':'note'));card.append(more);}
   for(const s of a.periodSlots)metric(card,s.label+' 確定損失の予算残り',s.remaining===null?(s.status==='unconfigured'?'未設定':'未確認'):fmt(s.remaining),s.status==='exceeded'||s.status==='unverified');
   renderHoldingEvent(card,state,a,es,eventModel);
   note(card,'追加建玉を検討する場合は、理由・撤退条件・追加損失を別途確認。平均単価の低下だけでは利益の根拠になりません。');
   panel.append(card);
  }
  if(!m.accounts.length)note(panel,'対象口座・建玉は未登録です。');
 }
 function render(){const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;const choice=get('dashboardScope'),old=choice.value;choice.replaceChildren();const all=el('option','4口座など全口座合算');all.value='all';choice.append(all);for(const a of Portfolio.accountChoices(state.accounts)){const x=el('option',a.label);x.value=a.id==='all'?ACCOUNT_ALL_ALIAS:a.id;choice.append(x);}choice.value=[...choice.options].some(o=>o.value===old)?old:'all';const allScope=choice.value==='all',scopeId=allScope?null:choice.value===ACCOUNT_ALL_ALIAS?'all':choice.value,selected=allScope?state.accounts:state.accounts.filter(a=>a.id===scopeId);
 pruneHoldingEvents(state);clearTimeout(expiryTimer);const currentTime=Date.now(),eventDeadline=holdingEvents.size?(Math.floor((currentTime+32400000)/86400000)+1)*86400000-32400000:null,deadlines=[Portfolio.evidenceExpiry(state.accounts,state.positions,currentTime),PriceUpdate.nextMarketDeadline(state.positions,currentTime),eventDeadline].filter(t=>t!==null);
 if(deadlines.length)expiryTimer=setTimeout(render,Math.max(1,Math.min(...deadlines)-Date.now()+1));
 renderStopProximity(selected,state.positions);
 const shockRaw=get('dashboardShock').value,collRaw=get('dashboardCollateralShock').value;
 const summary=get('dashboardTotals'),accountList=get('dashboardAccounts'),themes=get('dashboardThemes'),alerts=get('dashboardAlerts'),audit=get('dashboardAudit');[summary,accountList,themes,alerts,audit].forEach(x=>x.replaceChildren());
 const overviewBoxes=[get('openingRiskOverview'),get('dashboardPriority')];
 const now=Date.now(),modelSettings={shock:Number(shockRaw),collateralShock:Number(collRaw),threshold:get('dashboardStopDistance').value};
 // Invalid stress settings must not hide the known non-stress warnings. Use
 // an explicit separate 10% hypothetical opening view, not a silent input default.
 const validStress=shockRaw.trim()!==''&&collRaw.trim()!==''&&Number.isFinite(modelSettings.shock)&&modelSettings.shock>=0&&modelSettings.shock<=99&&Number.isFinite(modelSettings.collateralShock)&&modelSettings.collateralShock>=0&&modelSettings.collateralShock<=100;
 const settings=validStress?modelSettings:{shock:10,collateralShock:10,threshold:modelSettings.threshold};
 let overview;
 try{overview=RiskDashboard.overview(state,settings,now);renderOverview(overview,overviewBoxes[0],true,now);renderOverview(overview,overviewBoxes[1],false,now);renderHoldingReview(state,overview,scopeId);if(!validStress)for(const box of overviewBoxes)note(box,'入力中の逆行率/担保下落率は不正です。上は別の仮定10%/10%の参考で、入力した試算ではありません。');}
 catch(e){get('holdingReviewContents').replaceChildren(el('p','保有見直しは未確認です。','note warn'));get('openingRiskTitle').textContent='全口座の優先確認｜未判定';for(const box of overviewBoxes){box.replaceChildren();box.dataset.kind='unknown';note(box,'登録データの全口座リスクを確認できません。口座・建玉を確認してください。');}}
 if(!validStress){note(alerts,'逆行率・代用担保下落率を入力してください。未入力は0%とみなしません。');return;}
 let result;try{result=RiskDashboard.calculate(selected,allScope?state.positions:state.positions.filter(p=>selected.some(a=>a.id===p.account)),Number(shockRaw),Number(collRaw),Date.now(),state.positions);}
 catch(e){note(alerts,'試算条件が不正です：逆行率0〜99%、担保下落率0〜100%の範囲で入力してください。');return;}
 if(!selected.length){note(summary,'口座・建玉から口座を登録してください。');return;}
 const scopeComplete=result.riskComplete&&(!allScope||state.accounts.length===4);
 if(allScope&&state.accounts.length!==4)note(summary,'登録 '+state.accounts.length+' / 4口座。全口座の網羅性が未確認のため全体の金額・比率は確定しません。');
 metric(summary,'登録口座数 / 建玉数',selected.length+'口座 / '+result.positionCount+'件');metric(summary,'登録純資産合計',fmt(result.totalEquity));metric(summary,'建玉時価合計（売りも絶対額）',fmt(result.totalGross));metric(summary,'信用建玉時価合計',fmt(result.totalCredit));
 metric(summary,'撤退リスク合計',scopeComplete?fmt(result.totalRisk):fmt(result.totalRisk)+'（登録値からの参考・未確認あり）',!scopeComplete);metric(summary,'撤退リスク / 純資産',scopeComplete&&result.hasAssets?pct(result.totalRisk/result.totalEquity*100):'未判定',!scopeComplete);
 metric(summary,'建値からの価格差損益（概算）',fmt(result.totalUnrealized)+(scopeComplete?'（登録値）':'（未確認あり）'),!scopeComplete);metric(summary,'撤退した場合の建値からの損益',scopeComplete?fmt(result.totalStopPnl):'未判定（設定済のみ '+fmt(result.totalStopPnl)+'）',!scopeComplete);metric(summary,'同時逆行の追加損失試算',fmt(result.totalStress)+(scopeComplete?'（登録値）':'（未確認あり）'),true);metric(summary,'同時逆行 / 純資産',scopeComplete&&result.hasAssets?pct(result.totalStress/result.totalEquity*100):'未判定',!scopeComplete);
 if(!scopeComplete)note(alerts,`撤退リスクは確定できません：撤退価格未設定 ${result.missing}件、撤退価格突破・方向不整合 ${result.breached}件、入力不正 ${result.invalid}件、価格時点未確認 ${result.stale}件、口座未紐付け ${result.unmatched}件、信用建玉が未登録の矛盾 ${result.coverageMissing}口座、信用照合未確認 ${result.reconcileMissing}口座、建玉0件 ${result.emptyAccounts}口座、ID/集約・明細重複等 ${result.duplicateAccounts}口座、未分類テーマ ${result.unclassified}件。`);
 const diagnostics=RiskReadiness.audit(selected,selected.length===state.accounts.length?state.positions:state.positions.filter(p=>selected.some(a=>a.id===p.account)),Date.now(),state);for(const d of diagnostics.accounts){let c=el('div','','result');c.append(el('h3',d.name+'：'+d.status));for(const msg of d.messages)note(c,msg);note(c,d.marketNotice);if(diagnostics.globalNotice)note(c,diagnostics.globalNotice);audit.append(c);}if(state.accounts.length<4)note(audit,'4口座の運用を想定する場合、現在の登録数は'+state.accounts.length+'口座です。登録口座数だけではデータの網羅性は保証されません。');
 if(result.budgetUnknown)note(alerts,'損失予算が未確認・不正：'+result.budgetUnknown+'口座。超過なしとは判断しません。');
 if(result.marginUnknown)note(alerts,`信用維持率の試算ができない口座：${result.marginUnknown}件。建代金・保証金情報を確認してください。`);
 if(!result.positionCount)note(alerts,'建玉未登録：損失額0円は安全を意味しません。');note(alerts,'価格差損益・撤退時損益には信用金利・手数料・逆日歩・税金・スリッページは含みません。');note(alerts,'画像OCRによる数値は未確認のことがあります。表示は登録データの静的試算であり、現在のSBI口座残高や追証判定を保証しません。');
 note(alerts,'全建玉が同じ割合だけ不利に変動する仮定（買いは下落・売りは上昇）。売買・手数料・担保掛目の変化・約定不能・市場連動性は反映しません。代用株式が建玉にも含まれると影響を重複して見る可能性があります。');
 for(const a of result.byAccount){let c=el('div','','result');c.append(el('h3',a.name));metric(c,'純資産 / 建玉時価',fmt(a.equity)+' / '+fmt(a.gross));metric(c,'信用時価 / 建玉件数',fmt(a.credit)+' / '+a.positionCount+'件');metric(c,'建値からの価格差損益（概算）',fmt(a.unrealized));metric(c,'撤退価格での建値からの損益',!a.riskComplete?'未判定':fmt(a.stopPnl),!!(!a.riskComplete));metric(c,'撤退リスク',!a.riskComplete?fmt(a.risk)+'（未判定あり）':fmt(a.risk),!!(!a.riskComplete));metric(c,'口座損失予算',a.accountBudget===null?'未設定・不正':fmt(a.accountBudget));metric(c,'口座リスク予算超過',a.budgetStatus==='exceeded'?(a.riskComplete?'登録値で超過':'登録値では超過／未判定'):a.budgetStatus==='reference'?'登録値の試算範囲内（実口座未確認）':'未判定',a.budgetStatus!=='reference');metric(c,'登録値の通常損失予算残り',a.budgetRemaining===null?'未判定':fmt(a.budgetRemaining),a.budgetRemaining===null);metric(c,'同時逆行の追加損失',fmt(a.stress));if(a.margin?.valid){metric(c,'登録時点の維持率（参考）',pct(a.margin.before));metric(c,'逆行＋担保下落後（概算）',pct(a.margin.after),a.margin.after<a.margin.threshold);metric(c,'登録値による基準との差',fmt(a.margin.buffer),a.margin.buffer<=0);metric(c,'登録値による基準不足額（概算）',fmt(a.margin.currentShortfall),a.margin.currentShortfall>0);metric(c,'試算後の基準不足金',fmt(a.margin.shortfall),a.margin.shortfall>0);note(c,'試算の内訳：信用建玉逆行 '+fmt(a.margin.creditLoss)+' ／ 代用担保下落 '+fmt(a.margin.collateralLoss)+'。利益回復は見込まず、実際の追証確定額ではありません。');}else if(a.margin){note(c,'維持率は未判定：'+a.margin.reason);if(a.recordedMargin&&a.recordedMargin.ratio<=a.recordedMargin.threshold)c.append(el('p','登録保証金/信用建代金の比率が基準以下 '+pct(a.recordedMargin.ratio)+'。時点・照合等未確認。SBIで確認','warn'));}if(!a.positionCount)note(c,'建玉は未登録です。口座リスク0円を安全判定に使用しないでください。');for(const reason of a.evidenceReasons)note(c,reason);if(!a.lastPositionChange)note(c,'建玉の更新日時不明：最新の保有状況とは判断できません。');else if(!Number.isFinite(Date.parse(a.lastPositionChange))||Date.now()-Date.parse(a.lastPositionChange)>86400000)note(c,'注意：建玉情報が24時間以上前、または時刻が不正です。');note(c,'価格の現在性は未確認：登録価格 '+a.marketEvidence.count+'件、同一予定ザラ場・5分未満 '+a.marketEvidence.recent+'件。');note(c,'最終建玉更新：'+when(a.lastPositionChange));note(c,'信用建玉照合：'+when(a.reconciledAt));note(c,'保証金入力：'+when(a.marginUpdatedAt));accountList.append(c);}
 note(themes,'複数テーマの建玉は各テーマに全額計上。テーマ別割合の合計は100%を超えることがあります。口座全体では重複計上しません。');
 for(const t of result.themes){let c=el('div','','result');c.append(el('h3',t.name));metric(c,'建玉時価 / 件数',fmt(t.gross)+' / '+t.count+'件');metric(c,'登録建玉時価に占める割合',scopeComplete&&result.totalGross?pct(t.gross/result.totalGross*100):'未判定',!scopeComplete);metric(c,'撤退リスク',!scopeComplete||!t.riskComplete?fmt(t.risk)+'（未判定あり）':fmt(t.risk),!scopeComplete||!t.riskComplete);metric(c,'同時逆行試算',fmt(t.stress));for(const a of result.byAccount){const trow=a.themeRisks.find(x=>x.theme===t.name);if(!trow)continue;metric(c,a.name+' / テーマ予算',trow.budget===null?'未設定・不正':fmt(trow.budget));metric(c,a.name+' / テーマ上限判定',trow.status==='exceeded'?(a.riskComplete?'登録値で超過':'登録値では超過／未判定'):trow.status==='reference'?'登録値の試算範囲内（実口座未確認）':'未判定',trow.status!=='reference');}themes.append(c);}
 }
 get('openingRiskDetail').addEventListener('click',()=>document.querySelector('[data-tab="dashboard"]').click());
 get('dashboardScope').addEventListener('change',render);for(const id of ['dashboardShock','dashboardCollateralShock','dashboardStopDistance'])get(id).addEventListener('input',render);
 document.querySelector('[data-tab="dashboard"]').addEventListener('click',refreshStopProximity);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearHoldingEvents();else refreshStopProximity();});
 window.addEventListener('pageshow',event=>{if(event.persisted){clearHoldingEvents();render();}});
 document.addEventListener('trade-risk-portfolio-change',render);document.addEventListener('trade-risk-period-change',render);
 // Re-evaluate the opening/session context and ledger date, without changing inputs.
 let clockKey='';setInterval(()=>{if(!document.hidden){const k=PeriodLossCore.dateJST(Date.now())+'|'+PriceUpdate.marketContext().kind;const state=window.TradeRiskPortfolio?.snapshot?.();const pruned=holdingEvents.size>0&&state&&pruneHoldingEvents(state);if(k!==clockKey||pruned){clockKey=k;render();}}},60000);window.TradeRiskDashboard={render};render();
})();

