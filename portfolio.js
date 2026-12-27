'use strict';(()=>{const key='trade-risk-portfolio-v1', get=id=>document.getElementById(id), money=x=>Math.round(x).toLocaleString('ja-JP')+'円', percent=x=>x.toFixed(2)+'%', id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);let state={accounts:[],positions:[]};try{const s=JSON.parse(GuardedStorage.read(key)||'null');if(s&&Array.isArray(s.accounts)&&Array.isArray(s.positions))state=s;}catch(e){alert('口座データの読み込みに失敗しました');}const invalidateReconciliation=accountId=>{const a=state.accounts.find(x=>x.id===accountId);if(a){Portfolio.invalidateReconciliation(a,state.positions);}};let committed=JSON.parse(JSON.stringify(state)),saving=false;
 const initialStopCheck=StopHistoryIntegration.check(committed);if(!initialStopCheck.valid)GuardedStorage.blockPortfolio(initialStopCheck.reason+'。口座・建玉の判定と保存を停止し、未照合の元データを保全してください。');
const readyToSave=()=>GuardedStorage.accountDataAllowed()&&!saving&&!GuardedStorage.isBusy()&&!GuardedStorage.isBlocked(key);
const save=async()=>{
 if(!readyToSave()){state=JSON.parse(JSON.stringify(committed));return false;}
 const periodCheck=PeriodLossIntegration.onPortfolioChange(committed,state);
 if(!periodCheck.valid){state=JSON.parse(JSON.stringify(committed));render();alert(periodCheck.reason);return false;}
 const historyCheck=StopHistoryIntegration.onPortfolioChange(committed,state);
 if(!historyCheck.valid){state=JSON.parse(JSON.stringify(committed));render();alert(historyCheck.reason);return false;}
 saving=true;GuardedStorage.setBusy(true);
 const result=await GuardedStorage.write({[key]:JSON.stringify(state)});
 if(result.valid){committed=JSON.parse(JSON.stringify(state));document.dispatchEvent(new Event('trade-risk-portfolio-change'));const notice=get('stopHistorySaveNotice');if(notice)notice.textContent=historyCheck.added.some(e=>e.attention)?'撤退価格の緩和・解除・異常変更を履歴に記録しました。証券会社の逆指値注文を変更したものではありません。':'';}
 else{state=JSON.parse(JSON.stringify(committed));render();alert(result.reason);}
 saving=false;GuardedStorage.setBusy(false);return result.valid;
};const field=(form,k)=>form.elements.namedItem(k);const data=form=>Object.fromEntries(new FormData(form));const num=(d,ks)=>{ks.forEach(k=>d[k]=Number(d[k]));return d;};const el=(tag,txt)=>{let x=document.createElement(tag);x.textContent=txt;return x;};const line=(parent,k,v,w=false)=>{let x=el('div','');x.className='metric';x.append(el('span',k),el('b',v));if(w)x.lastChild.className='warn';parent.append(x);};const button=(parent,text,handler)=>{let b=el('button',text);b.type='button';b.onclick=handler;parent.append(b);};let editingAccount=null,editingPosition=null;const af=get('accountForm'),pf=get('positionForm'),mf=get('marginForm'),sel=get('stressAccount');function choices(s){let old=s.value;s.replaceChildren();for(const a of Portfolio.accountChoices(state.accounts)){let o=el('option',a.label);o.value=a.id;s.append(o);}if([...s.options].some(o=>o.value===old))s.value=old;}function render(){refreshBulkPrices();choices(field(pf,'account'));choices(sel);if(window.TradeRiskImport)window.TradeRiskImport.updateAccounts(state.accounts);let al=get('accountsList');al.replaceChildren();for(const a of state.accounts){let p=el('div','');p.className='result';line(p,a.name,money(a.equity));const validEvidence=Portfolio.creditReconciliation(a,state.positions).valid&&a.reconciliationEvidence?.source==='manual-comparison'&&a.reconciliationEvidence?.verifiedAt===a.reconciledAt&&Number.isFinite(Date.parse(a.reconciledAt))&&Date.now()-Date.parse(a.reconciledAt)<86400000&&Date.parse(a.reconciledAt)<=Date.now();
const recap=el('p',validEvidence?'SBI数値照合：'+new Date(a.reconciledAt).toLocaleString('ja-JP')+'（更新・再確認を推奨）':'SBI信用建玉：件数・建代金の数値照合が未完了');
recap.className='note';p.append(recap);
const details=el('details',''),summary=el('summary','SBI信用建玉の件数・建代金を照合');details.append(summary);
const instructions=el('p','SBIの同じ口座・同じ評価時点で信用建玉の明細件数と建代金合計を確認してください。SBIで確認した実数値を入力し、アプリの建玉と突合します。信用建玉がない場合も実画面で0件・0円を確認し、保証金資料の建代金を0円に更新して両方0を入力してください。空欄は0ではありません。');instructions.className='note';details.append(instructions);
const fieldInput=(title,name)=>{const l=el('label',title),input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.setAttribute('aria-label',a.name+'：'+title);input.dataset.sbiField=name;l.append(input);details.append(l);return input;};
const reportedCount=fieldInput('SBI信用建玉の明細件数','count'),reportedPrincipal=fieldInput('SBI信用建代金合計（円）','principal');
button(details,'件数・建代金を照合する',async()=>{if(!readyToSave())return;
 const result=SbiReconcile.compare(a,state.positions,reportedCount.value,reportedPrincipal.value);
 if(!result.valid){alert('照合を保留：'+result.reason);return;}
 if(confirm(a.name+'：登録データは入力したSBI表示の'+result.count+'件・建代金'+result.principal.toLocaleString('ja-JP')+'円と一致しました。画面が同じ口座・同じ基準時刻であり、SBIの全明細であることを自分で確認しましたか？')){
  a.reconciledAt=new Date().toISOString();
  a.reconciliationEvidence={count:result.count,principal:result.principal,verifiedAt:a.reconciledAt,source:'manual-comparison'};
  delete a.creditHistoryRequired;
  if(await save())render();
 }
});
const notice=el('p','注意：一致は入力値同士の照合であり、SBIの実画面・信用余力・追証判定を自動保証するものではありません');notice.className='note';details.append(notice);
p.append(details);button(p,'編集',()=>{editingAccount=a.id;for(const k of ['name','equity','limit','themeLimit'])field(af,k).value=a[k];af.querySelector('button').textContent='口座更新';af.scrollIntoView();});button(p,'削除',async()=>{if(!readyToSave())return;if(confirm('口座・関連建玉・期間損失記録・撤退価格履歴を削除しますか？')){state.accounts=state.accounts.filter(x=>x.id!==a.id);state.positions=state.positions.filter(x=>x.account!==a.id);if(await save())render();}});al.append(p);}let pl=get('positionsList');pl.replaceChildren();for(const p of state.positions){let x=el('div','');x.className='result';line(x,p.name+' / '+p.theme, p.qty+'株');line(x,'口座・種類', (state.accounts.find(a=>a.id===p.account)?.name||'')+' / '+({cash:'現物',long:'信用買い',short:'信用売り'}[p.kind]));line(x,'現在値',money(p.current));line(x,'現在値の価格時点',PriceUpdate.observedTime(p)===null?'未確認':new Date(PriceUpdate.observedTime(p)).toLocaleString('ja-JP'),!PriceUpdate.fresh(p));if(p.lotKey)line(x,'建日・明細ID',p.lotKey);button(x,'編集',()=>{editingPosition=p.id;for(const k of ['account','name','theme','kind','entry','current','qty','stop','lotKey'])field(pf,k).value=p[k]||'';field(pf,'quoteObservation').value='';pf.querySelector('button').textContent='建玉更新';pf.scrollIntoView();});button(x,'削除',async()=>{if(!readyToSave())return;if(confirm('建玉を削除しますか？')){invalidateReconciliation(p.account);state.positions=state.positions.filter(y=>y.id!==p.id);if(await save())render();}});pl.append(x);}loadMargin();summary();}function loadMargin(){let a=state.accounts.find(a=>a.id===sel.value);mf.reset();if(a?.margin)for(const k of ['effective','principal','collateral','threshold'])field(mf,k).value=a.margin[k];}let summaryTimer;
function summary(){
 const a=state.accounts.find(a=>a.id===sel.value),out=get('portfolioSummary'),st=get('stressSummary'),mo=get('marginSummary');
 [out,st,mo].forEach(x=>x.replaceChildren());clearTimeout(summaryTimer);
 if(!a||!Portfolio.validAccountId(a.id)||state.accounts.filter(x=>x.id===a.id).length!==1){out.textContent='口座を選択してください（未登録・不正・重複は未判定）';return;}
 const positions=state.positions.filter(p=>p.account===a.id),now=Date.now(),deadlines=[Portfolio.evidenceExpiry([a],positions,now),PriceUpdate.nextMarketDeadline(positions,now)].filter(x=>x!==null);
 if(deadlines.length)summaryTimer=setTimeout(summary,Math.max(1,Math.min(...deadlines)-Date.now()+1));
 const appendNote=(box,text,w=false)=>{const p=el('p',text);p.className=w?'note warn':'note';box.append(p);};
 const rawShock=get('shock').value,rawCollateral=get('collateralShock').value,shock=Number(rawShock),cs=Number(rawCollateral),shockValid=rawShock.trim()!==''&&Number.isFinite(shock)&&shock>=0&&shock<=99,collateralValid=rawCollateral.trim()!==''&&Number.isFinite(cs)&&cs>=0&&cs<=100;
 try{
  // Stop and budget arithmetic are independent of the optional stress settings.
  const p=Portfolio.summarize(positions,a.equity,shockValid?shock:0,a,now,state.positions);
  appendNote(out,'現在価格・実口座・予算判断は未確認。'+p.marketEvidence.market.label+'。以下は登録値の参考試算のみ。',true);
  line(out,'登録建玉時価',money(p.gross)+(p.riskComplete?'':'（未確認あり）'));
  line(out,'登録値から撤退までの損失（計算可能分）',money(p.risk)+(p.riskComplete?'':'（未確認あり）'),!p.riskComplete);
  const used=p.accountBudget===null?null:p.risk/p.accountBudget*100,over=p.accountBudget!==null&&p.budgetStatus==='exceeded';
  line(out,'口座リスク予算使用率',used===null?'予算未設定・不正':percent(used)+'（登録値'+(p.riskComplete?'':'・未判定あり')+'）',over||!p.riskComplete||used===null);
  line(out,'口座予算判定',over?'登録値では超過'+(!p.riskComplete?'／未判定':''):p.riskComplete&&p.accountBudget!==null?'登録値の試算範囲内（現在未確認）':'未判定',over||!p.riskComplete||used===null);
  line(out,'通常損失予算の登録値残り',p.riskComplete&&p.accountBudget!==null?money(Math.max(0,p.accountBudget-p.risk)):'未判定',!p.riskComplete||used===null);
  line(out,'撤退価格未設定・既突破',String(p.counts.missing+p.counts.breached)+'件',p.counts.missing+p.counts.breached>0);
  for(const reason of p.evidenceReasons)appendNote(out,reason,true);
  if(p.themeBudget===null)appendNote(out,'テーマ別損失予算が未設定・不正です。',true);
  for(const [theme,t] of p.themes){
   line(out,theme+' / 登録時価',money(t.gross));
   const themeOver=p.themeBudget!==null&&t.budgetStatus==='exceeded',ratio=p.themeBudget===null?null:t.risk/p.themeBudget*100;
   line(out,'撤退リスク / 登録値予算使用率',money(t.risk)+' / '+(ratio===null?'未判定':percent(ratio)+(p.riskComplete?'（登録値）':'（未判定あり）')),themeOver||!p.riskComplete||ratio===null);
   line(out,'テーマ予算判定',themeOver?'登録値では超過'+(!p.riskComplete?'／未判定':''):p.riskComplete&&p.themeBudget!==null?'登録値の参考範囲内（現在未確認）':'未判定',themeOver||!p.riskComplete||ratio===null);
  }
  if(shockValid){
   line(st,'登録値による全建玉の同時逆行損失',money(p.stress)+(p.riskComplete?'':'（未確認あり）'),true);
   line(st,'純資産比（登録値）',p.riskComplete?percent(p.stress/a.equity*100):'未判定',!p.riskComplete);
   line(st,'信用建玉の追加損失（登録値仮定）',money(p.creditStress));
  }else appendNote(st,'逆行率の未入力・不正を0%として扱いません。逆行試算未判定。',true);
  const ratio=Portfolio.recordedMarginRatio(a),warnMargin=()=>{if(ratio&&ratio.ratio<=ratio.threshold)appendNote(mo,'登録保証金/信用建代金の比率が基準以下 '+percent(ratio.ratio)+'（実維持率・現在は未判定）。SBIで確認。',true);};
  appendNote(mo,'登録値に基づく参考。実際の信用維持率・追証・余力はSBIで確認してください。');
  if(p.reconcileMissing||p.duplicate||p.invalid||p.overflow){appendNote(mo,'維持率試算を保留：'+(p.reconcileReasons[0]||'建玉の整合性未確認'),true);warnMargin();return;}
  if(!a.margin){appendNote(mo,'保証金情報を登録してください',true);return;}
  const m=a.margin;if(Number(m.principal)===0){appendNote(mo,'登録信用建玉代金が0円のため維持率対象外。実口座の信用なしを保証しません。');return;}
  if(Math.abs(p.principal-m.principal)>Math.max(1,m.principal*0.001)){appendNote(mo,'登録信用建玉代金と証券会社の建玉代金が一致しません。全建玉を登録・確認してください。',true);warnMargin();return;}
  const gate=Portfolio.marginGate(a,state.positions,now);if(!gate.valid){appendNote(mo,'維持率試算を保留：'+gate.reason,true);warnMargin();return;}
  if(!shockValid||!collateralValid){appendNote(mo,'逆行率または担保下落率が不正・未入力のため試算未判定。',true);warnMargin();return;}
  const x=Portfolio.margin(m,p.creditStress,cs);
  line(mo,'登録時点の維持率（参考）',percent(x.before));
  line(mo,'登録値の基準までの差',money(x.buffer),x.buffer<=0);
  line(mo,'逆行後の維持率（仮定）',percent(x.after),x.after<m.threshold);
  line(mo,'仮定基準不足額（概算）',money(x.shortfall),x.shortfall>0);
  line(mo,'担保評価減少額（別途仮定）',money(m.collateral*cs/100));
 }catch(e){appendNote(out,'口座・建玉の試算は未判定：'+e.message,true);appendNote(mo,'維持率試算は未判定。',true);}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)summary();});
af.onsubmit=async e=>{e.preventDefault();if(!readyToSave())return;let raw=data(af),prior=editingAccount?state.accounts.find(a=>a.id===editingAccount):null;
for(const k of ['equity','limit','themeLimit'])if(String(raw[k])!==String(prior?.[k])&&(!Portfolio.money.storableMoney(raw[k])||k!=='equity'&&Number(raw[k])>100)){alert('口座数値の精度・計算範囲を確認してください。旧登録は変更しません。');return;}
let d=num({...raw},['equity','limit','themeLimit']);if(prior)for(const k of ['equity','limit','themeLimit'])if(String(raw[k])===String(prior[k]))d[k]=prior[k];if(editingAccount){let a=state.accounts.find(a=>a.id===editingAccount);if(a)Object.assign(a,d,{updatedAt:new Date().toISOString()});}else state.accounts.push({...d,id:id(),updatedAt:new Date().toISOString()});if(await save()){editingAccount=null;af.reset();af.querySelector('button').textContent='口座追加';render();}};pf.onsubmit=async e=>{e.preventDefault();if(!readyToSave())return;let raw=data(pf),prior=editingPosition?state.positions.find(p=>p.id===editingPosition):null;
const changed=k=>String(raw[k])!==String(prior?.[k]??'');
if((changed('entry')&&!Portfolio.money.storableMoney(raw.entry))||(changed('current')&&!Portfolio.money.storableMoney(raw.current))||(changed('qty')&&!Portfolio.money.storableQty(raw.qty))||(['entry','qty'].some(changed)&&Portfolio.money.amount(raw.entry,raw.qty)===null)||(['current','qty'].some(changed)&&Portfolio.money.amount(raw.current,raw.qty)===null)||(changed('stop')&&raw.stop!==''&&!Portfolio.money.storableMoney(raw.stop,{allowZero:true}))){alert('建玉数値の精度・計算範囲を確認してください。旧登録は変更しません。');return;}
let d=num({...raw},['entry','current','qty','stop']);if(prior)for(const k of ['entry','current','qty','stop'])if(!changed(k))d[k]=prior[k];if(!state.accounts.some(a=>a.id===d.account)){alert('口座を登録してください');return;}const previous=editingPosition?state.positions.find(p=>p.id===editingPosition):null;if(previous&&previous.name!==d.name){d.code=String(d.name).normalize('NFKC').toUpperCase().match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||'';}else if(previous?.code)d.code=previous.code;const duplicate=LotCore.manualIssue(state.positions,d,editingPosition);if(duplicate){alert('登録を保留：'+duplicate);return;}const observation=d.quoteObservation;delete d.quoteObservation;const quote=PriceUpdate.manualEdit(previous,d,observation);if(!quote.valid){alert(quote.reason);return;}invalidateReconciliation(d.account);if(editingPosition){if(previous&&previous.account!==d.account)invalidateReconciliation(previous.account);if(previous)Object.assign(previous,d,quote.fields);}else state.positions.push({...d,id:id(),...quote.fields});if(await save()){editingPosition=null;pf.reset();pf.querySelector('button').textContent='建玉追加';render();}};mf.onsubmit=async e=>{e.preventDefault();if(!readyToSave())return;let a=state.accounts.find(a=>a.id===sel.value);if(!a)return;let raw=data(mf);if(!Portfolio.money.storableMoney(raw.effective,{signed:true,allowZero:true})||!Portfolio.money.storableMoney(raw.principal,{allowZero:true})||!Portfolio.money.storableMoney(raw.collateral,{allowZero:true})||!Portfolio.money.storableMoney(raw.threshold)||Number(raw.threshold)>100){alert('保証金数値の精度・計算範囲を確認してください。旧登録は変更しません。');return;}invalidateReconciliation(a.id);a.margin=num(raw,['effective','principal','collateral','threshold']);a.marginUpdatedAt=new Date().toISOString();a.updatedAt=a.marginUpdatedAt;if(await save())render();};sel.onchange=()=>{loadMargin();summary();};get('shock').oninput=summary;get('collateralShock').oninput=summary;
async function importPositions(payload){
 if(!readyToSave())return {valid:false,reason:'別タブ変更または保存中のため未保存'};
 if(!Array.isArray(payload)||!payload.length)return {valid:false,reason:'登録候補がありません'};
 const accepted=[];
 let rejected=0;
 for(const raw of payload){
  if(!raw||!Portfolio.validAccountId(raw.account)||state.accounts.filter(a=>a.id===raw.account).length!==1){rejected++;continue;}
  if(ImportCore.validatePosition(raw).length){rejected++;continue;}
  const code=raw.code.trim().toUpperCase(),kind=raw.kind;
  const entry=ImportCore.strictNumber(raw.entry),current=ImportCore.strictNumber(raw.current),qty=ImportCore.strictNumber(raw.qty);
  accepted.push({account:raw.account,code,kind,entry,current,qty,lotKey:String(raw.lotKey||'').trim().slice(0,80),
    name:(String(raw.name||code).trim()+' ['+code+']').slice(0,60),theme:ThemeCore.join(raw.theme||'未分類').slice(0,240),stop:0});
 }
 if(rejected)return {valid:false,reason:'口座・銘柄・数値が不正な候補があります。全候補を確認してください（保存なし）',inserted:0,updated:0,skipped:payload.length};
 const plan=LotCore.plan(state.positions,accepted),now=new Date().toISOString();
 let inserted=0,updated=0;
 for(const op of plan.operations){
   const d=op.item;
   if(op.type==='update'){
    const old=state.positions.find(x=>x.id===op.targetId);
    if(!old)continue;
    Object.assign(old,{...d,stop:old.stop||0,theme:old.theme||d.theme,updatedAt:now,quoteObservedAt:null,quoteSource:null,importedAt:now});updated++;
   }else{state.positions.push({...d,id:id(),updatedAt:now,quoteObservedAt:null,quoteSource:null,importedAt:now});inserted++;}
   invalidateReconciliation(d.account);
 }
 if(inserted||updated){if(!await save())return {valid:false,reason:'取り込みは保存できませんでした'};render();}
 const skipped=plan.issues.length+rejected;
 const notes=plan.issues.slice(0,3).map(x=>x.reason).join(' / ');
 alert('取り込み：新規'+inserted+'件、更新'+updated+'件、保留'+skipped+'件。'+
    (notes?' 保留理由：'+notes+'。':'')+' 旧データの損切り価格を維持。OCRの現在値は実際の価格時点が不明なため価格時点を未確認として保存しました。登録後に価格を確認してください。');
 return {valid:!!(inserted||updated),inserted,updated,skipped,reason:inserted||updated?'':'保存可能な登録候補がありません'};
}
document.addEventListener('trade-risk-import',event=>{const task=importPositions(event.detail?.positions||[]);event.detail?.resolve?.(task);});
const bulkAccount=get('bulkPriceAccount'),bulkRows=get('bulkPriceRows'),bulkTime=get('bulkPriceTime'),bulkInfo=get('bulkPriceInfo');
const bulkPaste=get('bulkPricePaste');let bulkContextRevision=0,bulkRequestSerial=0,bulkCopyPending=false,bulkSaving=false,bulkConfirming=false,bulkObservationEpoch=0,bulkObservationProof=null;
function bulkQuoteSignature(){return JSON.stringify([bulkAccount.value,bulkPaste.value,[...bulkRows.querySelectorAll('input')].map(x=>[x.dataset.priceId,x.value])]);}
function clearBulkTime(){bulkTime.value='';bulkObservationProof=null;}
function bulkDraftSignature(){return JSON.stringify([bulkPaste.value,bulkTime.value,[...bulkRows.querySelectorAll('input')].map(x=>[x.dataset.priceId,x.value])]);}
function discardBulkDraft(){++bulkContextRevision;for(const input of bulkRows.querySelectorAll('input'))input.value='';clearBulkTime();}
bulkPaste.addEventListener('input',()=>{discardBulkDraft();bulkInfo.textContent='貼り付け一覧が変更されたため未保存の候補を消去しました。一覧から入力するか、価格を新たに手入力してください。登録済み価格・時点は変わりません。';});
bulkRows.addEventListener('input',()=>{++bulkContextRevision;clearBulkTime();bulkInfo.textContent='候補価格が変更されました。この価格の実際の時点を入力し直してください。';});

function priceTimeJST(value){const t=Date.parse(value);return Number.isFinite(t)?new Date(t).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):null;}
function bulkTimeProven(){return !!bulkObservationProof&&bulkObservationProof.epoch===bulkObservationEpoch&&bulkObservationProof.quote===bulkQuoteSignature()&&bulkObservationProof.time===bulkTime.value;}
bulkTime.addEventListener('input',()=>{++bulkContextRevision;const jst=priceTimeJST(bulkTime.value);bulkObservationProof=jst?{epoch:bulkObservationEpoch,quote:bulkQuoteSignature(),time:bulkTime.value}:null;if(jst)bulkInfo.textContent='入力された価格時点（日本時間）：'+jst+'。価格提供元の実際の時点か確認し、保存してください。';});
function recheckBulkOnResume(notify){++bulkObservationEpoch;++bulkContextRevision;clearBulkTime();if(notify)bulkInfo.textContent='画面の再開で価格時点を未確認に戻しました。実際の時点を再入力してください。価格候補は保持しています。';}
window.addEventListener('pageshow',event=>recheckBulkOnResume(event.persisted));
document.addEventListener('visibilitychange',()=>{if(document.hidden)recheckBulkOnResume(true);});

function setBulkSaving(active){bulkSaving=active;for(const input of [bulkAccount,bulkPaste,bulkTime,get('bulkPriceFill'),get('bulkPriceSave'),...bulkRows.querySelectorAll('input')])input.disabled=active;get('bulkPriceRequest').disabled=active||bulkCopyPending;}

function refreshBulkPrices(){
 get('bulkPricePaste').value='';
 const old=bulkAccount.value;bulkAccount.replaceChildren(new Option('口座を選択',''));
 for(const a of Portfolio.accountChoices(state.accounts))bulkAccount.append(new Option(a.label,a.id));
 bulkAccount.value=[...bulkAccount.options].some(a=>a.value===old)?old:'';
 renderBulkRows();
}
function renderBulkRows(){
 ++bulkContextRevision;bulkRows.replaceChildren();clearBulkTime();
 for(const p of state.positions.filter(p=>p.account===bulkAccount.value)){
  const label=el('label',p.name+' / '+p.qty+'株（登録 '+money(p.current)+'）');
  const input=document.createElement('input');input.type='number';input.min='0.0001';input.step='any';input.inputMode='decimal';input.dataset.priceId=p.id;input.placeholder='新しい現在値';label.append(input);bulkRows.append(label);
 }
}
bulkAccount.onchange=()=>{get('bulkPricePaste').value='';bulkInfo.textContent='';renderBulkRows();};
get('bulkPriceRequest').onclick=async()=>{
 if(bulkSaving||bulkCopyPending){bulkInfo.textContent='価格取得依頼または保存を処理中です。完了後、現在の口座で再操作してください。';return;}
 const ticket=++bulkRequestSerial,account=bulkAccount.value,codes=PriceUpdate.symbols(state.positions,account);
 if(!codes.length){bulkInfo.textContent='口座を選択し、銘柄コードを登録してください。';return;}
 const revision=bulkContextRevision,signature=bulkDraftSignature();
 const same=()=>revision===bulkContextRevision&&account===bulkAccount.value&&signature===bulkDraftSignature()&&JSON.stringify(codes)===JSON.stringify(PriceUpdate.symbols(state.positions,account));
 const changed=()=>{bulkInfo.textContent='口座・入力が変更されました。旧口座の取得依頼を使用せず、現在の口座で再操作してください。入力は保持しました。';};
 const request='次の日本株について、このリスク管理アプリへの価格データ取込利用を取得元が明示許可する場合に限り、確認可能な価格を取得してください。TradingView由来のデータは本アプリへ流用しないでください。出典・利用許可の根拠・価格の時点（日本時間）・遅延の有無を明記し、許可/時点/価格/遅延が未確認の銘柄は除外してください。異なる価格時点は別々の一覧にし、各一覧は銘柄コード,価格 の形式で出力してください。\n'+codes.join('、');
 bulkCopyPending=true;get('bulkPriceRequest').disabled=true;
 try{
  await navigator.clipboard.writeText(request);
  if(ticket!==bulkRequestSerial||bulkSaving)return;
  if(!same()){changed();return;}
  bulkInfo.textContent='銘柄コードだけの取得依頼をコピーしました。取込利用が明示許可された取得元だけを使い、TradingView由来データは流用しないでください。';
 }catch(e){
  if(ticket!==bulkRequestSerial||bulkSaving)return;
  if(!same()){changed();return;}
  bulkPaste.value=request;discardBulkDraft();bulkInfo.textContent='コピーできませんでした。表示した取得依頼を手動でコピーしてください。未保存の候補を消去しました。';
 }finally{bulkCopyPending=false;get('bulkPriceRequest').disabled=bulkSaving;}
};
get('bulkPriceFill').onclick=()=>{if(bulkSaving)return;discardBulkDraft();const result=PriceUpdate.parseQuotes(get('bulkPricePaste').value,state.positions,bulkAccount.value);if(!result.valid){bulkInfo.textContent=result.reason+'。未保存の候補価格と時点を消去しました。登録済み価格・時点は変更していません。正しい一覧を入力するか価格を新たに手入力してください。';return;}const map=new Map(result.rows.map(x=>[x.id,x.price]));for(const input of bulkRows.querySelectorAll('input'))input.value=map.has(input.dataset.priceId)?String(map.get(input.dataset.priceId)):'';bulkInfo.textContent=result.coverage.total+'件中'+result.coverage.updated+'件を入力、未入力'+result.coverage.omitted+'件。未入力の登録価格・価格時点は更新されません。この一覧の実際の価格時点を再入力して保存してください。'+(result.unmatched.length?' 対象外：'+result.unmatched.join('、'):'');};
get('bulkPriceSave').onclick=async()=>{
 if(bulkSaving||bulkConfirming||!readyToSave())return;
 const account=bulkAccount.value,owners=state.accounts.filter(a=>a?.id===account);
 if(!Portfolio.validAccountId(account)||owners.length!==1){bulkInfo.textContent='更新先口座を確認してください。未保存入力は保持しました。';return;}
 const rows=[...bulkRows.querySelectorAll('input')].filter(x=>x.value!=='').map(x=>({id:x.dataset.priceId,price:x.value}));
 const rawTime=bulkTime.value,time=Date.parse(rawTime),observedAt=Number.isFinite(time)?new Date(time).toISOString():'';
 const revision=bulkContextRevision,signature=bulkDraftSignature(),snapshot=JSON.stringify(state),observationEpoch=bulkObservationEpoch,quoteSignature=bulkQuoteSignature();
 if(!bulkTimeProven()){bulkInfo.textContent='価格候補に対応する実際の価格時点を入力し直してください。未保存価格は保持しています。';return;}
 let plan=PriceUpdate.plan(state.positions,account,rows,observedAt);
 if(!plan.valid){bulkInfo.textContent=plan.reason;return;}
 const ownerName=String(owners[0].name||'口座');
 let approved=false;bulkConfirming=true;
 try{approved=confirm(ownerName+'：登録 '+plan.coverage.total+'件中'+plan.coverage.updated+'件を価格時点（日本時間）'+priceTimeJST(rawTime)+'として更新しますか？未更新'+plan.coverage.omitted+'件は以前の価格・価格時点のままです。SBI等で確認した実際の価格時点か確認してください。');}
 finally{bulkConfirming=false;}
 if(!approved)return;
 if(!readyToSave()||account!==bulkAccount.value||revision!==bulkContextRevision||signature!==bulkDraftSignature()||snapshot!==JSON.stringify(state)||!bulkTimeProven()){
  bulkInfo.textContent='確認中に口座・入力・価格時点・登録データが変わったため、保存しません。現在の入力を確認し再操作してください。';return;
 }
 // The observation may expire or become future while the confirmation
 // dialog is open. Recalculate against the current clock, not the old plan.
 const freshPlan=PriceUpdate.plan(state.positions,account,rows,observedAt);
 if(!freshPlan.valid){clearBulkTime();++bulkContextRevision;bulkInfo.textContent='確認中に価格時点が無効になりました：'+freshPlan.reason+'。時点を再確認してください。';return;}
 if(JSON.stringify(freshPlan.coverage)!==JSON.stringify(plan.coverage)||JSON.stringify(freshPlan.updates.map(({id,current,quoteObservedAt,quoteSource})=>({id,current,quoteObservedAt,quoteSource})))!==JSON.stringify(plan.updates.map(({id,current,quoteObservedAt,quoteSource})=>({id,current,quoteObservedAt,quoteSource})))){clearBulkTime();++bulkContextRevision;bulkInfo.textContent='更新内容が変わりました。入力を再確認してください。';return;}
 plan=freshPlan;
 const targets=plan.updates.map(u=>state.positions.filter(p=>p?.id===u.id&&p.account===account));
 if(targets.some(t=>t.length!==1)){bulkInfo.textContent='更新明細の所属・重複が未確認のため、保存しません。入力は保持しました。';return;}
 setBulkSaving(true);
 try{
  for(const [i,update] of plan.updates.entries())Object.assign(targets[i][0],update);
  invalidateReconciliation(account);
  if(await save()){render();bulkInfo.textContent=ownerName+'：'+plan.coverage.total+'件中'+plan.coverage.updated+'件を更新、未更新'+plan.coverage.omitted+'件（以前の登録価格・価格時点のまま）。SBI信用建玉は再照合してください。';}
  else {
   // A guarded rollback may have rendered new controls. Restore only the
   // exact same account/draft if authorization still permits this screen.
   if(bulkAccount.value===account&&(![...bulkRows.querySelectorAll('input')].some(f=>f.value!=='')||bulkQuoteSignature()===quoteSignature)){
    bulkPaste.value=JSON.parse(signature)[0];const map=new Map(rows.map(r=>[r.id,r.price]));for(const field of bulkRows.querySelectorAll('input'))field.value=map.get(field.dataset.priceId)||'';
    clearBulkTime();
    if(observationEpoch===bulkObservationEpoch&&bulkQuoteSignature()===quoteSignature&&PriceUpdate.plan(state.positions,account,rows,observedAt).valid){bulkTime.value=rawTime;bulkObservationProof={epoch:bulkObservationEpoch,quote:quoteSignature,time:rawTime};}
    ++bulkContextRevision;
   }
   bulkInfo.textContent='価格更新は保存できませんでした。未保存候補を確認し再操作してください。'+(!bulkTimeProven()?' 実際の価格時点を再入力してください。':'');
  }
 }finally{setBulkSaving(false);}
};
async function updatePeriod(accountId,action){if(!readyToSave())return {valid:false,reason:'保存または再読み込みを確認してください'};const r=PeriodLossIntegration.change(state,accountId,action);if(!r.valid)return r;state.periodLossBudget=r.ledger;return (await save())?{valid:true}:{valid:false,reason:'保存できませんでした。入力内容を確認してください'};}
window.TradeRiskPortfolio={updatePeriod,accounts:()=>GuardedStorage.accountDataAllowed()?committed.accounts.map(a=>({id:a.id,name:a.name})):[],snapshot:()=>GuardedStorage.accountDataAllowed()?JSON.parse(JSON.stringify(committed)):{accounts:[],positions:[]},importPositions};render();})();
