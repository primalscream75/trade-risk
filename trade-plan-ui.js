'use strict';
(()=>{
 const panel=document.querySelector('[data-trade-plan]');if(!panel)return;
 const q=n=>panel.querySelector('[data-plan="'+n+'"]'),status=t=>q('status').textContent=t;
 const account=()=>document.querySelector('#pretradeForm [name="account"]')?.value||'';
 let records=[],current=null,previewRaw=null,readVersion=0;
 window.TradeRiskSyntheticPlanRecords=()=>JSON.parse(JSON.stringify(records.filter(r=>r.plan.classification==='synthetic')));
 const clearApproval=()=>{previewRaw=null;current=null;q('preview').value='';q('summary').textContent='';q('confirm').checked=false;q('confirm').disabled=true;q('register').disabled=true;};
 const clearApply=()=>{q('applyConfirm').checked=false;q('apply').disabled=true;};
 function resetInput(){readVersion++;q('raw').value='';q('file').value='';clearApproval();status('未登録の入力だけ消去しました。登録済みの計画は残ります。');}
 function refreshApply(){
  const r=records.find(x=>TradePlanCore.identity(x.plan)===q('record').value);
  q('target').replaceChildren(new Option('指定しない（未確認）',''));
  q('target').disabled=!r;q('recordInfo').textContent='';
  clearApply();
  if(!r){q('applyConfirm').disabled=true;return;}
  const p=r.plan,latest=records.filter(x=>x.plan.planId===p.planId).every(x=>x.plan.revision<=p.revision);
  for(const t of p.exit.targets)q('target').append(new Option(t+'円',t));
  const sel=document.querySelector('#pretradeForm [name="account"]'),label=sel?.selectedOptions[0]?.textContent||'口座なし';
  const state=Date.now()>=Date.parse(p.expiresAt)?'期限切れ':!latest?'旧改訂・適用不可':p.classification==='synthetic'&&account()?'合成例は口座なし限定':'未適用の候補';
  q('recordInfo').textContent=p.planId+' / 改訂'+p.revision+'｜'+p.security.code+' '+p.security.name+'｜'+state+'。対象口座：'+label+'。約定・決済は未確認。';
  q('applyConfirm').disabled=state!=='未適用の候補';
 }
 function refreshRecords(selected){
  q('record').replaceChildren(new Option('登録計画を選択',''));
  for(const r of records){const p=r.plan;q('record').append(new Option(p.planId+' / 改訂'+p.revision+' / '+p.security.code+' '+p.security.name,TradePlanCore.identity(p)));}
  q('record').value=selected||'';q('download').disabled=!records.length;refreshApply();
  q('count').textContent=records.length+'版をこのセッションに保持（再読込で消去）。';
  window.dispatchEvent(new Event('trade-risk-plan-records-changed'));
 }
 q('raw').addEventListener('input',()=>{readVersion++;clearApproval();status('入力内容が変わりました。プレビューを作成してください。');});
 q('file').addEventListener('change',async()=>{
  const version=++readVersion, file=q('file').files?.[0];clearApproval();q('raw').value='';
  if(!file)return;
  if(file.size>TradePlanCore.LIMIT*4){status('JSONファイルが大きすぎます。');return;}
  try{const raw=await file.text();if(version!==readVersion)return;if(raw.length>TradePlanCore.LIMIT)throw Error('JSONは32,768文字以内です。');q('raw').value=raw;status('端末内で読み込みました。内容は未確認です。');}
  catch(e){if(version===readVersion)status(e.message);}
 });
 q('demo').addEventListener('click',()=>{resetInput();q('raw').value=TradePlanCore.demo();status('架空の合成例です。実取引の情報ではありません。');});
 q('interop').addEventListener('click',()=>{resetInput();q('raw').value=TradePlanCore.interopDemo();status('相互試験用の固定架空計画です。予約ID interop-test-001・改訂1、期限は生成から1時間。同じセッションに別時点の固定例を登録した場合は再読込してから試してください。Museの実分析ではありません。');});
 q('clear').addEventListener('click',resetInput);
 q('makePreview').addEventListener('click',()=>{
  clearApproval();
  try{previewRaw=q('raw').value;current=TradePlanCore.preview(previewRaw,records);const p=current.plan;
   q('preview').value=JSON.stringify(p,null,2);
   q('summary').textContent=(TradePlanCore.isInteropPlan(p)?'相互試験の固定架空例':p.classification==='synthetic'?'合成例':'外部分析・真正性未確認')+'｜'+p.security.code+' '+p.security.name+'｜'+({long:'信用買い',short:'信用売り',cash:'現物買い'}[p.direction])+'｜建値候補 '+p.entry.price+'円 / 撤退候補 '+p.exit.stop+'円｜'+(current.status==='duplicate'?'同版登録済み':'未登録');
   q('confirm').disabled=false;status('有効期限・分析元は申告値です。価格・成立条件・イベント・信頼性は検証していません。');
  }catch(e){clearApproval();status(e.message);}
 });
 q('confirm').addEventListener('change',()=>{q('register').disabled=!q('confirm').checked||!current||previewRaw!==q('raw').value;});
 q('register').addEventListener('click',()=>{
  try{
   if(!current||q('raw').value!==previewRaw||q('preview').value!==JSON.stringify(current.plan,null,2))throw Error('内容が変わりました。再プレビューしてください。');
   const r=TradePlanCore.register(q('raw').value,records,current.canonical,q('confirm').checked);
   records=r.records;const expiredPrevious=r.status==='new'&&window.TradeRiskOnPlanRegistered?.(r.record)===true;refreshRecords(TradePlanCore.identity(r.record.plan));clearApproval();
   status(r.status==='duplicate'?'同じ版はすでに登録済み。重複登録していません。':expiredPrevious?'新版の候補を登録し、転記済みの旧版の一時欄だけ解除しました。新版は未転記です。保存済み予算・口座データは不変です。':'本人確認済みの候補をこのセッションに登録しました。注文条件・口座データは変更していません。');
  }catch(e){clearApproval();status(e.message);}
 });
 q('record').addEventListener('change',refreshApply);
 q('target').addEventListener('change',clearApply);
 document.querySelector('#pretradeForm [name="account"]')?.addEventListener('change',refreshApply);
 document.addEventListener('trade-risk-portfolio-change',refreshApply);
 q('applyConfirm').addEventListener('change',()=>{q('apply').disabled=q('applyConfirm').disabled||!q('applyConfirm').checked;});
 q('apply').addEventListener('click',()=>{
  try{
   const r=records.find(x=>TradePlanCore.identity(x.plan)===q('record').value);
   if(!q('applyConfirm').checked||q('applyConfirm').disabled||!r||records.some(x=>x.plan.planId===r.plan.planId&&x.plan.revision>r.plan.revision))throw Error('最新版と今回の本人確認が必要です。');
   const target=q('target').value||null;
   // Both boundary and form revalidate expiry, selected local account and target.
   TradePlanCore.toPretrade(r,account(),target);
   if(typeof window.TradeRiskApplyPlan!=='function')throw Error('注文前画面に連携できません。');
   window.TradeRiskApplyPlan(r,account(),target);
   clearApply();status('候補の価格・方向・テーマを注文前の一時試算欄に転記しました。株数・今回の許容損失はご自身で設定してください。');
  }catch(e){refreshApply();status(e.message);}
 });
 q('download').addEventListener('click',()=>{
  if(!records.length)return;
  const url=URL.createObjectURL(new Blob([TradePlanCore.snapshot(records)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='trade-risk-plan-session-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  status('独立JSONの端末内ダウンロードを要求しました。保存先と内容をご確認ください（この試作での再読込は未実装）。');
 });
 for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>{readVersion++;clearApproval();refreshApply();});
 panel.addEventListener('toggle',()=>{if(!panel.open){readVersion++;clearApproval();refreshApply();}});
 document.addEventListener('visibilitychange',()=>{readVersion++;clearApproval();refreshApply();});
 window.addEventListener('pageshow',e=>{if(e.persisted){clearApproval();refreshApply();}});
 refreshRecords('');
})();
