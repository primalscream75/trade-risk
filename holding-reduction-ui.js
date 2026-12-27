'use strict';
(()=>{
 const $=id=>document.getElementById(id),form=$('holdingReductionForm'),rows=$('holdingReductionRows'),result=$('holdingReductionResult'),account=$('stressAccount'),shock=$('shock');
 if(!form||!rows||!result||!account||!shock)return;
 let active='',snapshot=null,expiryTimer,compared=false;
 const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
 const money=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ja-JP')+'円':'未確認';
 const kind={cash:'現物買い',long:'信用買い',short:'信用売り'};
 const label={unconfigured:'上限未設定','invalid-limit':'上限不正／未確認','hypothetical-exceeded':'仮定超過','hypothetical-within-as-of':'登録値で仮定予算内','registered-exceeded-unverified':'登録値超過・未確認',unverified:'未確認'};
 function clearResult(){clearTimeout(expiryTimer);compared=false;result.replaceChildren(el('p','減らす株数を入力して比較してください。','note'));}
 function refresh(){
  snapshot=TradeRiskPortfolio.snapshot();active=account.value;rows.replaceChildren();form.reset();clearResult();
  const a=snapshot.accounts.find(a=>a.id===active),positions=snapshot.positions.filter(p=>p.account===active);
  form.hidden=!a||!positions.length;
  if(form.hidden){result.replaceChildren(el('p','口座・建玉登録が必要です。安全判定は行いません。','note'));return;}
  if(positions.length>1000){form.hidden=true;result.replaceChildren(el('p','建玉数が試算上限を超えています。','warn'));return;}
  for(const p of positions){
   const row=el('div',undefined,'holding-reduction-row');
   row.append(el('b',String(p.name||p.code||'銘柄未確認')+' ／ '+(kind[p.kind]||'区分未確認')));
   row.append(el('p','保有 '+p.qty+'株'+(p.lotKey?' ／ 明細 '+p.lotKey:''),'note'));
   const l=el('label','減らす株数'),field=document.createElement('input');
   field.type='number';field.min='0';field.max=String(p.qty);field.step='1';field.inputMode='numeric';field.placeholder='0（変えない）';field.dataset.reductionId=String(p.id);
   field.setAttribute('aria-label',String(p.name||p.code||'明細')+(p.lotKey?' '+p.lotKey:'')+'：減らす株数');
   l.append(field);row.append(l);rows.append(row);
  }
 }
 function table(beforeTitle='縮小前（登録値）',afterTitle='縮小後（仮定）'){
  const t=el('table',undefined,'holding-reduction-table'),head=el('thead'),body=el('tbody'),tr=el('tr');
  for(const title of ['比較項目',beforeTitle,afterTitle]){const th=el('th',title);th.scope='col';tr.append(th);}
  head.append(tr);t.append(head,body);result.append(t);
  return (name,b,a,warnB=false,warnA=false)=>{const row=el('tr'),l=el('th',name);l.scope='row';row.append(l,el('td',b,warnB?'warn':undefined),el('td',a,warnA?'warn':undefined));body.append(row);};
 }
 const budget=x=>money(x.registeredRisk)+(x.limit===null?'':' / '+money(x.limit))+' '+(label[x.status]||'未確認');
 const warning=x=>x.status!=='hypothetical-within-as-of'&&x.status!=='unconfigured';
 function compare(event){
  event?.preventDefault();if(!snapshot||active!==account.value||!GuardedStorage.accountDataAllowed())return;clearTimeout(expiryTimer);compared=false;
  if(shock.value.trim()===''||!Number.isFinite(Number(shock.value))||Number(shock.value)<0||Number(shock.value)>99){result.replaceChildren(el('p','逆行率未入力または不正。縮小試算は未判定です。','warn'));return;}
  if(!form.checkValidity()){form.reportValidity();return;}
  const ids=[...rows.querySelectorAll('[data-reduction-id]')],reductions=ids.filter(x=>x.value!=='').map(x=>({positionId:x.dataset.reductionId,qty:Number(x.value)}));
  // Use the current committed snapshot again. Never evaluate inputs against a changed holding list.
  const latest=TradeRiskPortfolio.snapshot();if(JSON.stringify(latest)!==JSON.stringify(snapshot)){refresh();result.replaceChildren(el('p','口座データが更新されました。改めて数量を指定してください。','warn'));return;}
  const model=HoldingReduction.assess({accounts:snapshot.accounts,positions:snapshot.positions,accountId:active,now:Date.now(),shock:Number(shock.value),holdingsConfirmed:form.elements.namedItem('allHoldings').checked,reductions});
  result.replaceChildren();
  if(!model.valid){result.append(el('p','試算できません：'+model.reason,'warn'));return;}
  result.append(el('h3','登録値による縮小前後の比較'));result.append(el('p','現在価格・実口座・予算判断は未確認。縮小は登録値を固定した仮定です。','note warn'));
  if(!model.complete){result.append(el('p','縮小前の未確認事項が残っています。全て減らす仮定でも安全判定にはなりません。','warn'));const list=el('ul');for(const reason of model.reasons)list.append(el('li',reason));result.append(list);}
  const row=table(),b=model.before,a=model.after;
  row('建玉時価',money(b.gross),money(a.gross));
  row('撤退リスク（登録値）',money(b.registeredRisk),money(a.registeredRisk),!model.complete,!model.complete);
  row('口座の旧損失予算',budget(b.budget),budget(a.budget),warning(b.budget),warning(a.budget));
  row('同時'+shock.value+'%逆行の仮定',money(b.stress),money(a.stress));
  if(b.creditPrincipal>0){row('信用建代金（登録値）',money(b.creditPrincipal),money(a.creditPrincipal));row('信用建玉の逆行損失',money(b.creditStress),money(a.creditStress));}
  if(model.themes.length){result.append(el('h4','テーマ別の旧損失予算'));const themeRow=table();for(const t of model.themes)themeRow(t.name,budget(t.before),budget(t.after),warning(t.before),warning(t.after));}
  if(model.reductions.length){const changed=el('ul');for(const r of model.reductions){const p=snapshot.positions.find(x=>x.account===active&&x.id===r.positionId);changed.append(el('li',String(p?.name||r.positionId)+'：'+r.beforeQty+' → '+r.afterQty+'株（仮定）'));}result.append(changed);}else result.append(el('p','縮小数量0株の比較です。','note'));
  result.append(el('p',model.notice,'note'));
  compared=true;const now=Date.now(),own=snapshot.positions.filter(p=>p.account===active),limits=[Portfolio.evidenceExpiry(snapshot.accounts.filter(a=>a.id===active),own,now),PriceUpdate.nextMarketDeadline(own,now)].filter(x=>x!==null);
  if(limits.length)expiryTimer=setTimeout(()=>{if(compared){form.elements.namedItem('allHoldings').checked=false;compare();}},Math.max(1,Math.min(...limits)-Date.now()+1));
 }
 form.addEventListener('submit',compare);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&compared){form.elements.namedItem('allHoldings').checked=false;compare();}});

 form.addEventListener('input',clearResult);form.addEventListener('change',clearResult);
 $('holdingReductionReset').addEventListener('click',()=>{form.reset();clearResult();});
 account.addEventListener('change',refresh);shock.addEventListener('input',clearResult);
 document.addEventListener('trade-risk-portfolio-change',refresh);
 refresh();
})();
