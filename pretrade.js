'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const form=byId('pretradeForm'),out=byId('pretradeResult');
 if(!form||!out)return;
 const money=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ja-JP')+'円':'未判定';
 const row=(parent,k,v,warn=false)=>{const e=document.createElement('div');e.className='metric';const l=document.createElement('span'),b=document.createElement('b');l.textContent=k;b.textContent=v;if(warn)b.className='warn';e.append(l,b);parent.append(e);};
 function refreshAccounts(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  const box=form.elements.namedItem('account'),before=box.value;box.replaceChildren();
  for(const a of state.accounts){const o=document.createElement('option');o.value=a.id;o.textContent=a.name;box.append(o);}
  if(state.accounts.some(a=>a.id===before))box.value=before;
  refreshThemes(state,box.value);
  // The underlying broker snapshot may have changed: discard prior human confirmation.
  const rate=form.elements.namedItem('sbiDisplayedRate'),confirmed=form.elements.namedItem('sbiConfirmed');
  if(rate)rate.value='';
  if(confirmed)confirmed.checked=false;
  const basis=form.elements.namedItem('sbiRateBasis');if(basis)basis.value='unknown';
  calculate();
 }
 function calculate(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  out.replaceChildren();
  const data=Object.fromEntries(new FormData(form));
  const result=PretradeCore.assess(state.accounts,state.positions,{
   account:data.account,entry:data.entry,stop:data.stop,qty:data.qty,direction:data.direction,theme:data.theme,lotSize:data.lotSize,shock:data.shock
  });
  const status=document.createElement('h3');status.textContent=({
    invalid:'入力を確認',unavailable:'口座未登録',unverified:'未判定（確認が必要）',
    exceeded:'損失予算を超過', 'within-budget':'登録データ上は予算内'
  })[result.status]||'未判定';if(result.status!=='within-budget')status.className='warn';out.append(status);
  if(result.newRisk!==undefined)row(out,'今回の撤退時追加損失',money(result.newRisk));
  if(result.existingRisk!==undefined)row(out,'既存建玉の撤退リスク（計算可能分）',money(result.existingRisk));
  if(result.total!==undefined)row(out,'合算撤退リスク',result.complete?money(result.total):money(result.total)+'（不完全）',!result.complete||result.exceeds);
  if(result.budget!==undefined)row(out,'口座損失予算',money(result.budget),result.exceeds);
  if(result.upperQty!==undefined)row(out,'口座・テーマ双方の予算で算出した株数上限',result.complete&&result.upperQty!==null?result.upperQty.toLocaleString('ja-JP')+'株':'未判定');
  if(result.newShock!==undefined)row(out,'今回の注文だけが'+result.shock+'%逆行した場合の損失',money(result.newShock));
  if(result.themeBudget!==undefined&&result.themeBudget!==null)row(out,'同テーマの合算リスク／上限',money(result.newRisk===null?null:result.themeRisk+result.newRisk)+' ／ '+money(result.themeBudget),result.themeExceeds);
  for(const text of result.reasons||[]){const p=document.createElement('p');p.className='note warn';p.textContent='要確認：'+text;out.append(p);}
  const box=document.createElement('div');box.className='result';
  const title=document.createElement('h3');title.textContent='注文追加後の信用維持率ストレス（実際のSBI判定ではありません）';box.append(title);
  const account=state.accounts.find(a=>a.id===data.account);
  const crosscheck=SbiCompare.check(account,data.sbiDisplayedRate,form.elements.namedItem('sbiConfirmed')?.checked||false,{basis:data.sbiRateBasis});
  const margin=result.status==='invalid'
   ?{valid:false,reason:'注文条件の入力不正を解消してから試算してください'}
   :!crosscheck.matched
    ?{valid:false,reason:'SBI表示率との手動照合が未完了：'+crosscheck.reason}
    :PretradeMargin.calculate(account,state.positions,{direction:data.direction,entry:data.entry,qty:data.qty,shock:data.shock,collateralShock:data.collateralShock});
  if(result.status==='within-budget' && data.direction!=='cash'){
    status.className='warn';
    status.textContent=!margin.valid?'損失予算内／維持率は未判定':margin.warningLevel==='hypothetical-only'?'損失予算内／維持率は参考値':'損失予算内／維持率リスクを再確認';
  }
  if(crosscheck.observed!==undefined){
    row(box,'入力したSBI表示率',crosscheck.observed.toFixed(2)+'%');
    row(box,'アプリの登録保証金／建代金',crosscheck.computed.toFixed(2)+'%');
    row(box,'表示率の差',crosscheck.diff.toFixed(2)+'ポイント',!crosscheck.matched);
  }
  if(margin.valid){
    row(box,'現在の入力値からの維持率',margin.before.toFixed(2)+'%');
    row(box,'注文追加と逆行後の仮定維持率',margin.after.toFixed(2)+'%',margin.belowThreshold);
    row(box,'計算に用いた信用建代金',money(margin.modeledPrincipal));
    row(box,'仮定上の基準不足額',money(margin.modeledGap),margin.modeledGap>0);
    const line=document.createElement('p');line.className='note warn';
    line.textContent=margin.warningLevel==='below-maintenance'
     ?'注意：仮定値が登録された追証基準を下回っています。実際の追証の有無はSBI翌営業日基準で確認してください。'
     :margin.warningLevel==='new-order-recheck'
      ?'注意：仮定値が31%以下。SBIの信用建余力・新規建条件を必ず確認してください。追証基準を上回っても新規建て可能とは限りません。'
      :'注意：仮定値が31%超でもSBIの信用建余力・規制・受渡条件を確認してください。';
    box.append(line);
    const msg=document.createElement('p');msg.className='note';msg.textContent=margin.note;box.append(msg);
  }else{
    const msg=document.createElement('p');msg.className='note warn';msg.textContent='未判定：'+margin.reason;box.append(msg);
  }
  out.append(box);
  const p=document.createElement('p');p.className='note';p.textContent=result.warning||'データを登録してください';out.append(p);
 }
 function refreshThemes(state,accountId){
   const hints=byId('pretradeThemes');if(!hints)return;
   hints.replaceChildren();
   const themes=[...new Set(state.positions.filter(p=>p.account===accountId).map(p=>String(p.theme||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
   for(const theme of themes){const option=document.createElement('option');option.value=theme;hints.append(option);}
 }
 form.elements.namedItem('account')?.addEventListener('change',()=>{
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
 form.addEventListener('input',calculate);
 form.addEventListener('change',calculate);
 document.addEventListener('trade-risk-portfolio-change',refreshAccounts);
 refreshAccounts();
})();
