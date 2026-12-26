'use strict';
(()=>{
 const get=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('ja-JP')+'円',pct=n=>Number.isFinite(n)?n.toFixed(2)+'%':'未判定';
 const el=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e;};
 const metric=(parent,label,value,bad=false)=>{let d=el('div','','metric');d.append(el('span',label),el('b',value,bad?'warn':''));parent.append(d);};
 const note=(parent,text)=>parent.append(el('p',text,'note'));
 const when=stamp=>stamp&&Number.isFinite(Date.parse(stamp))?new Date(stamp).toLocaleString('ja-JP'):'更新時刻の記録なし';
 let expiryTimer;
 function refreshStopProximity(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  const scope=get('dashboardScope').value;
  renderStopProximity(scope==='all'?state.accounts:state.accounts.filter(a=>a.id===scope),state.positions);
 }
 function renderStopProximity(selected,positions){
  clearTimeout(expiryTimer);
  const box=get('dashboardStopProximity');box.replaceChildren();
  const result=RiskDashboard.stopProximity(selected,positions,get('dashboardStopDistance').value);
  const expires=result.rows.filter(r=>r.fresh&&r.observed!==null).map(r=>r.observed+86400000);
  if(expires.length)expiryTimer=setTimeout(refreshStopProximity,Math.max(1,Math.min(...expires)-Date.now()+1));
  const c=result.counts;
  if(!c.registered){note(box,'対象口座の登録建玉がありません。保有なし・安全とは判定できません。');return;}
  metric(box,'登録明細 / 到達・突破相当（登録値）',c.registered+'件 / '+c.reached+'件',c.reached>0);
  metric(box,'接近（指定幅内・登録値）',result.configured?c.near+'件':'距離未設定・不正のため未判定',result.configured&&c.near>0);
  metric(box,'価格・撤退条件未確認',c.unknown+'件',c.unknown>0);
  if(result.configured)note(box,'指定幅外（登録時点） '+c.outside+'件。安全・現在の状況を意味しません。');
  for(const row of result.rows.filter(r=>['reached','near','unknown'].includes(r.status))){
   const item=el('div','','result');const label=row.status==='reached'?'到達・突破相当（登録値）':row.status==='near'?'接近（登録値）':'未判定：'+row.reason;
   item.append(el('h4',row.account+' / '+row.name+' / '+({cash:'現物',long:'信用買い',short:'信用売り'}[row.kind]||'区分不明')+(row.lotKey?' / '+row.lotKey:'')));
   note(item,label+(row.status==='unknown'&&row.registeredReached?'。時点未確認の登録値では到達・突破相当':''));
   note(item,'登録価格 '+(row.current===null?'不明':String(row.current)+'円')+' ／ 撤退価格 '+(row.stop===null?'未設定・不正':String(row.stop)+'円'));
   if(row.status==='near')note(item,'不利方向に残り '+pct(row.distance));
   note(item,'価格時点：'+(row.observed===null?'未確認':new Date(row.observed).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST'));
   box.append(item);
  }
  note(box,'登録済み明細のみの参考表示です。未登録・照合不足の保有や価格変動は反映しません。');
 }
 function render(){const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;const choice=get('dashboardScope'),old=choice.value;choice.replaceChildren();const all=el('option','4口座など全口座合算');all.value='all';choice.append(all);for(const a of state.accounts){const x=el('option',a.name);x.value=a.id;choice.append(x);}choice.value=[...choice.options].some(o=>o.value===old)?old:'all';const selected=choice.value==='all'?state.accounts:state.accounts.filter(a=>a.id===choice.value);
 renderStopProximity(selected,state.positions);
 const shockRaw=get('dashboardShock').value,collRaw=get('dashboardCollateralShock').value;
 const summary=get('dashboardTotals'),accountList=get('dashboardAccounts'),themes=get('dashboardThemes'),alerts=get('dashboardAlerts'),audit=get('dashboardAudit');[summary,accountList,themes,alerts,audit].forEach(x=>x.replaceChildren());
 if(shockRaw.trim()===''||collRaw.trim()===''){note(alerts,'逆行率・代用担保下落率を入力してください。未入力は0%とみなしません。');return;}
 let result;try{result=RiskDashboard.calculate(selected,choice.value==='all'?state.positions:state.positions.filter(p=>selected.some(a=>a.id===p.account)),Number(shockRaw),Number(collRaw));}
 catch(e){note(alerts,'試算条件が不正です：逆行率0〜99%、担保下落率0〜100%の範囲で入力してください。');return;}
 if(!selected.length){note(summary,'口座・建玉から口座を登録してください。');return;}
 metric(summary,'登録口座数 / 建玉数',selected.length+'口座 / '+result.positionCount+'件');metric(summary,'登録純資産合計',fmt(result.totalEquity));metric(summary,'建玉時価合計（売りも絶対額）',fmt(result.totalGross));metric(summary,'信用建玉時価合計',fmt(result.totalCredit));
 metric(summary,'撤退リスク合計',result.riskComplete?fmt(result.totalRisk):fmt(result.totalRisk)+'（登録値からの参考・未確認あり）',!result.riskComplete);metric(summary,'撤退リスク / 純資産',result.riskComplete&&result.hasAssets?pct(result.totalRisk/result.totalEquity*100):'未判定',!result.riskComplete);
 metric(summary,'建値からの価格差損益（概算）',fmt(result.totalUnrealized));metric(summary,'撤退した場合の建値からの損益',result.riskComplete?fmt(result.totalStopPnl):'未判定（設定済のみ '+fmt(result.totalStopPnl)+'）',!result.riskComplete);metric(summary,'同時逆行の追加損失試算',fmt(result.totalStress),true);metric(summary,'同時逆行 / 純資産',result.hasAssets?pct(result.totalStress/result.totalEquity*100):'未判定');
 if(!result.riskComplete)note(alerts,`撤退リスクは確定できません：撤退価格未設定 ${result.missing}件、撤退価格突破・方向不整合 ${result.breached}件、入力不正 ${result.invalid}件、価格時点未確認 ${result.stale}件、口座未紐付け ${result.unmatched}件、信用建玉が未登録の矛盾 ${result.coverageMissing}口座、信用照合未確認 ${result.reconcileMissing}口座。`);
 const diagnostics=RiskReadiness.audit(selected,selected.length===state.accounts.length?state.positions:state.positions.filter(p=>selected.some(a=>a.id===p.account)));for(const d of diagnostics.accounts){let c=el('div','','result');c.append(el('h3',d.name+'：'+d.status));for(const msg of d.messages)note(c,msg);audit.append(c);}if(state.accounts.length<4)note(audit,'4口座の運用を想定する場合、現在の登録数は'+state.accounts.length+'口座です。登録口座数だけではデータの網羅性は保証されません。');
 if(result.marginUnknown)note(alerts,`信用維持率の試算ができない口座：${result.marginUnknown}件。建代金・保証金情報を確認してください。`);
 if(!result.positionCount)note(alerts,'建玉未登録：損失額0円は安全を意味しません。');note(alerts,'価格差損益・撤退時損益には信用金利・手数料・逆日歩・税金・スリッページは含みません。');note(alerts,'画像OCRによる数値は未確認のことがあります。表示は登録データの静的試算であり、現在のSBI口座残高や追証判定を保証しません。');
 note(alerts,'全建玉が同じ割合だけ不利に変動する仮定（買いは下落・売りは上昇）。売買・手数料・担保掛目の変化・約定不能・市場連動性は反映しません。代用株式が建玉にも含まれると影響を重複して見る可能性があります。');
 for(const a of result.byAccount){let c=el('div','','result');c.append(el('h3',a.name));metric(c,'純資産 / 建玉時価',fmt(a.equity)+' / '+fmt(a.gross));metric(c,'信用時価 / 建玉件数',fmt(a.credit)+' / '+a.positionCount+'件');metric(c,'建値からの価格差損益（概算）',fmt(a.unrealized));metric(c,'撤退価格での建値からの損益',a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)?'未判定':fmt(a.stopPnl),!!(a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)));metric(c,'撤退リスク',a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)?fmt(a.risk)+'（未判定あり）':fmt(a.risk),!!(a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)));metric(c,'口座損失予算',a.equity>0&&a.limit>0?fmt(a.equity*a.limit/100):'未設定');metric(c,'口座リスク予算超過',(!(a.equity>0&&a.limit>0&&a.limit<=100)?'未設定':a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)?(a.risk>a.equity*a.limit/100?'登録値では超過／未判定':'未判定'):(a.risk>a.equity*a.limit/100?'超過':'超過なし')),!!(a.missing+a.breached+a.invalid+a.stale+Number(a.reconcileMissing)||a.risk>a.equity*a.limit/100));metric(c,'同時逆行の追加損失',fmt(a.stress));if(a.margin?.valid){metric(c,'現在維持率（登録値）',pct(a.margin.before));metric(c,'逆行＋担保下落後（概算）',pct(a.margin.after),a.margin.after<a.margin.threshold);metric(c,'追証基準までの余裕（現在）',fmt(a.margin.buffer),a.margin.buffer<=0);metric(c,'現状の基準不足額（概算）',fmt(a.margin.currentShortfall),a.margin.currentShortfall>0);metric(c,'試算後の基準不足金',fmt(a.margin.shortfall),a.margin.shortfall>0);note(c,'試算の内訳：信用建玉逆行 '+fmt(a.margin.creditLoss)+' ／ 代用担保下落 '+fmt(a.margin.collateralLoss)+'。利益回復は見込まず、実際の追証確定額ではありません。');}else if(a.margin)note(c,'維持率は未判定：'+a.margin.reason);if(!a.positionCount)note(c,'建玉は未登録です。口座リスク0円を安全判定に使用しないでください。');if(!a.lastPositionChange)note(c,'建玉の更新日時不明：最新の保有状況とは判断できません。');else if(!Number.isFinite(Date.parse(a.lastPositionChange))||Date.now()-Date.parse(a.lastPositionChange)>86400000)note(c,'注意：建玉情報が24時間以上前、または時刻が不正です。');note(c,'最終建玉更新：'+when(a.lastPositionChange));note(c,'信用建玉照合：'+when(a.reconciledAt));note(c,'保証金入力：'+when(a.marginUpdatedAt));accountList.append(c);}
 note(themes,'複数テーマの建玉は各テーマに全額計上。テーマ別割合の合計は100%を超えることがあります。口座全体では重複計上しません。');
 for(const t of result.themes){let c=el('div','','result');c.append(el('h3',t.name));metric(c,'建玉時価 / 件数',fmt(t.gross)+' / '+t.count+'件');metric(c,'全建玉に占める割合',result.totalGross?pct(t.gross/result.totalGross*100):'未判定');metric(c,'撤退リスク',t.missing+t.breached+t.stale+Number(t.reconcileMissing)?fmt(t.risk)+'（未判定あり）':fmt(t.risk),!!(t.missing+t.breached+t.stale+Number(t.reconcileMissing)));metric(c,'同時逆行試算',fmt(t.stress));const containing=selected.filter(a=>a.equity>0);if(containing.length===1){const a=containing[0];if(a.themeLimit>0&&a.themeLimit<=100){const budget=a.equity*a.themeLimit/100;metric(c,'テーマ撤退リスク上限',fmt(budget));metric(c,'テーマ上限判定',t.missing+t.breached+t.stale+Number(t.reconcileMissing)?(t.risk>budget?'登録値では超過／未判定':'未判定'):(t.risk>budget?'超過':'超過なし'),!!(t.missing+t.breached+t.stale+Number(t.reconcileMissing)||t.risk>budget));}}themes.append(c);}
 }
 get('dashboardScope').addEventListener('change',render);for(const id of ['dashboardShock','dashboardCollateralShock','dashboardStopDistance'])get(id).addEventListener('input',render);
 document.querySelector('[data-tab="dashboard"]').addEventListener('click',refreshStopProximity);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshStopProximity();});
 document.addEventListener('trade-risk-portfolio-change',render);window.TradeRiskDashboard={render};render();
})();
