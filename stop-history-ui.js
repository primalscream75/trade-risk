'use strict';
(()=>{
 const panel=document.getElementById('stopHistoryPanel'),out=document.getElementById('stopHistoryRows'),more=document.getElementById('stopHistoryMore');
 if(!panel||!out||!more)return;
 const picker=panel.querySelector('[name=historyAccount]');
 const types={loosened:'緩和（不利方向の変更）',tightened:'強化',set:'設定', 'stop-removed':'撤退価格の解除（注意）',invalidated:'異常値に変更','corrected-unverified':'異常値の訂正（方向不明）',registered:'登録開始','record-removed':'登録明細の削除（実決済ではない）','identity-ended':'旧登録終了','identity-started':'新登録開始'};
 const kind={cash:'現物買い',long:'信用買い',short:'信用売り'};
 const value=s=>s.status==='set'?s.value.toLocaleString('ja-JP')+'円':s.status==='unset'?'未設定':s.status==='absent'?'登録外':'不明';
 let count=50;
 const el=(t,text,cls)=>{const x=document.createElement(t);x.textContent=text;if(cls)x.className=cls;return x;};
 function render(){
  const snapshot=TradeRiskPortfolio.snapshot();out.replaceChildren();more.hidden=true;
  const checked=StopHistoryIntegration.check(snapshot);
  if(!checked.valid){out.append(el('p',checked.reason+'。通常の保存・バックアップは保留です。設定の「未照合の元データを保全」から保全してください。','warn'));return;}
  if(!snapshot.accounts.some(a=>a.id===picker.value)){out.append(el('p','対象口座を選択してください。','note'));return;}
  if(checked.legacy){out.append(el('p','履歴記録はまだ開始されていません。以前の変更は確認できません。','note'));return;}
  const model=StopHistory.list(checked.history,snapshot,picker.value);
  if(!model.valid){out.append(el('p',model.reason,'warn'));return;}
  const newest=model.events.slice().reverse(),attention=newest.filter(e=>e.attention).length;
  out.append(el('p','登録履歴 '+newest.length+'件'+(attention?' ／ 注意 '+attention+'件':''),attention?'warn':'note'));
  for(const event of newest.slice(0,count)){
   const card=el('div','','result'),i=event.identity;
   card.append(el('b',i.security.replace(/^code:/,'銘柄コード ').replace(/^name:/,'')+' ／ '+kind[i.kind]+(i.lotKey?' ／ 明細 '+i.lotKey:'')));
   card.append(el('p',new Date(event.at).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}),'note'));
   card.append(el('p',(types[event.type]||'不明')+'：'+value(event.before)+' → '+value(event.after),event.attention?'warn':undefined));
   out.append(card);
  }
  if(!newest.length)out.append(el('p','この口座の記録はありません。過去に変更がなかったことは保証しません。','note'));
  more.hidden=newest.length<=count;
 }
 function refresh(){
  const prev=picker.value,state=TradeRiskPortfolio.snapshot();picker.replaceChildren(new Option('口座を選択',''));
  for(const a of Portfolio.accountChoices(state.accounts))picker.append(new Option(a.label,a.id));
  if([...picker.options].some(a=>a.value===prev))picker.value=prev;
  count=50;render();
 }
 picker.addEventListener('change',()=>{count=50;render();});more.addEventListener('click',()=>{count+=50;render();});
 document.addEventListener('trade-risk-portfolio-change',refresh);
 refresh();
})();
