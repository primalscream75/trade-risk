'use strict';
const CandidateLogUI=(()=>{
 function init(host,currentPlans){
  const panel=host.querySelector('[data-candidate-log]');if(!panel)return;
  const q=n=>panel.querySelector('[data-candidate="'+n+'"]'),status=t=>q('status').textContent=t,historyStatus=t=>q('historyStatus').textContent=t,summaryStatus=t=>q('summaryStatus').textContent=t;
  const labels={'adopt-candidate':'採用候補（A未確定・発注未確認）','skip-candidate':'見送り（B未確定）',hold:'保留'};
  let records=[],draft=null,restoreDraft=null,readVersion=0,summaryText=null,timer;
  const invalidateDraft=()=>{draft=null;q('preview').value='';q('previewInfo').textContent='';q('confirm').checked=false;q('confirm').disabled=true;q('record').disabled=true;};
  const invalidateRestore=(keepFile=false)=>{readVersion++;restoreDraft=null;if(!keepFile)q('historyFile').value='';q('historyPreview').value='';q('historyConfirm').checked=false;q('historyConfirm').disabled=true;q('restore').disabled=true;};
  const invalidateSummary=()=>{summaryText=null;q('summaryPreview').value='';q('summaryConfirm').checked=false;q('summaryConfirm').disabled=true;q('summaryCopy').disabled=true;q('summaryDownload').disabled=true;};
  function invalidate(){invalidateDraft();invalidateRestore();invalidateSummary();}
  function currentChoices(){
   const ps=currentPlans(),now=Date.now();return ps.filter(r=>now<Date.parse(r.plan.expiresAt)&&!ps.some(s=>s.plan.planId===r.plan.planId&&s.plan.revision>r.plan.revision)&&!records.some(x=>CandidateLog.identity(x)===TradePlanCore.identity(r.plan)));
  }
  function refresh(){
   clearTimeout(timer);
   const old=q('plan').value,history=q('historyRecord').value;
   const ps=currentChoices();q('plan').replaceChildren(new Option('登録済み・有効な最新版を選択',''));
   for(const r of ps){const p=r.plan;q('plan').append(new Option((p.classification==='synthetic'?'架空':'外部未確認')+'｜'+p.security.code+' '+p.security.name+' / 改訂'+p.revision+' / '+p.planId,TradePlanCore.identity(p)));}
   q('plan').value=ps.some(x=>TradePlanCore.identity(x.plan)===old)?old:'';
   if(ps.length){const next=Math.min(...ps.map(x=>Date.parse(x.plan.expiresAt)));timer=setTimeout(()=>{invalidate();refresh();status('計画の期限を再確認しました。');},Math.min(2147483647,Math.max(1,next-Date.now()+1)));}
   q('historyRecord').replaceChildren(new Option('記録を選択',''));
   for(const r of records){const p=CandidateLog.planOf(r);q('historyRecord').append(new Option(p.security.code+' '+p.security.name+' / 改訂'+p.revision+'｜'+labels[r.basis.choice]+'｜'+r.basis.decisionAt,r.decisionId));}
   q('historyRecord').value=records.some(r=>r.decisionId===history)?history:'';
   const s=CandidateLog.summarize(records,'synthetic'),x=CandidateLog.summarize(records,'external-unverified');
   const counts=a=>'採用候補 '+a.adoptCandidate+'／見送り '+a.skipCandidate+'／保留 '+a.hold+'／後日追記 '+a.followupCount;
   q('counts').textContent='このセッションの当初意思（実績ではない）\n合成 '+counts(s)+'\n外部未確認 '+counts(x)+'\n実A/B/C/D、損益・勝率・機会損失は未確認。';
   q('save').disabled=!records.length;q('summaryMake').disabled=!s.initialCount;
   updateView();
  }
  function updateView(){
   const follow=q('mode').value==='follow',r=records.find(x=>x.decisionId===q('historyRecord').value);
   q('planPanel').hidden=follow;q('recordDetail').value=r?JSON.stringify(r,null,2):'';
   q('followNote').hidden=!follow;
  }
  const selection=()=>q('mode').value==='follow'?q('historyRecord').value:q('plan').value;
  const fields=()=>({choice:q('choice').value,reason:q('reason').value,note:q('note').value});
  const selectedMode=()=>q('mode').value==='follow'?'follow':'initial';
  function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  for(const n of ['mode','plan','historyRecord','choice','reason','note'])q(n).addEventListener(n==='note'?'input':'change',()=>{invalidate();updateView();status('選択内容が変わりました。確認前に再プレビューします。');});
  q('makePreview').addEventListener('click',()=>{
   invalidate();
   try{const mode=selectedMode(),selected=selection(),input=fields(),now=Date.now(),p=mode==='follow'?CandidateLog.followPreview(records,selected,input,now):CandidateLog.initialPreview(currentPlans(),records,selected,input,now);
    draft={mode,selected,input,p};
    const source=mode==='follow'?CandidateLog.planOf(records.find(x=>x.decisionId===selected)):currentPlans().find(x=>TradePlanCore.identity(x.plan)===selected).plan;
    q('previewInfo').textContent=(mode==='follow'?'後日の訂正':'現在の当初意思')+'｜'+source.security.code+' '+source.security.name+' 改訂'+source.revision+'｜'+labels[input.choice]+'｜実績未確認';
    q('preview').value=JSON.stringify(p.view,null,2);q('confirm').disabled=false;status('内容を確認してください。記録時刻はこの端末の確定操作時刻です。過去の意思・実績・注文を証明しません。');
   }catch(e){status(e.message);}
  });
  q('confirm').addEventListener('change',()=>{q('record').disabled=!draft||!q('confirm').checked||q('preview').value!==JSON.stringify(draft.p.view,null,2);});
  q('record').addEventListener('click',()=>{
   try{
    if(!draft||!q('confirm').checked||q('preview').value!==JSON.stringify(draft.p.view,null,2)||draft.mode!==selectedMode()||draft.selected!==selection()||JSON.stringify(draft.input)!==JSON.stringify(fields()))throw Error('内容が変化しました。再プレビューしてください。');
    records=draft.mode==='follow'?CandidateLog.confirmFollow(records,draft.selected,draft.input,draft.p,true):CandidateLog.confirmInitial(currentPlans(),records,draft.selected,draft.input,draft.p,true);
    const mode=draft.mode;invalidate();q('choice').value='';q('reason').value='';q('note').value='';q('plan').value='';refresh();status(mode==='follow'?'後日の訂正を追記しました。当初の意思は不変です。端末へ履歴を保存してください。':'当初意思を現在時点で記録しました。実発注・実績は未確認。端末へ履歴を保存してください。');
   }catch(e){invalidateDraft();refresh();status(e.message);}
  });
  q('save').addEventListener('click',()=>{
   try{download(CandidateLog.snapshot(records),'trade-risk-candidate-log-'+Date.now()+'.json');historyStatus('端末内の履歴JSON保存を要求しました。元計画・任意メモを含むため外部共有しないでください。');}catch(e){historyStatus(e.message);}
  });
  q('historyFile').addEventListener('change',async()=>{
   const file=q('historyFile').files?.[0];invalidateDraft();invalidateSummary();invalidateRestore(true);const version=readVersion;if(!file)return;
   if(file.size>CandidateLog.MAX_BYTES){historyStatus('候補判断履歴は1MiB以内です。');return;}
   historyStatus('端末内で読み込み中。');
   try{const bytes=await file.arrayBuffer();if(version!==readVersion)return;let raw;try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw Error('UTF-8 JSONのみ対応します。');}
    const now=Date.now(),p=CandidateLog.previewRestore(raw,records,now,currentPlans());if(version!==readVersion)return;restoreDraft={raw,p,at:now};q('historyPreview').value=p.preview;q('historyConfirm').disabled=false;
    historyStatus('追加 '+p.added+'件／完全一致 '+p.duplicates+'件。過去時点・意思・承認は署名なしの申告値。全内容を確認してください。');
   }catch(e){if(version===readVersion){invalidateRestore();historyStatus(e.message||'履歴を読み込めません。');}}
  });
  q('historyConfirm').addEventListener('change',()=>{q('restore').disabled=!restoreDraft||!q('historyConfirm').checked||q('historyPreview').value!==restoreDraft.p.preview;});
  q('restore').addEventListener('click',()=>{
   try{if(!restoreDraft||!q('historyConfirm').checked||q('historyPreview').value!==restoreDraft.p.preview||Date.now()<restoreDraft.at||Date.now()-restoreDraft.at>300000)throw Error('今回の全内容・5分以内の承認を確認してください。');
    const r=CandidateLog.restore(restoreDraft.raw,records,restoreDraft.p.token,true,Date.now(),currentPlans());records=r.records;invalidate();refresh();historyStatus('全件検証後に追加 '+r.added+'件、完全一致 '+r.duplicates+'件。計画登録・注文・実績・以前の承認は復元していません。');
   }catch(e){invalidateRestore();historyStatus(e.message);}
  });
  q('summaryMake').addEventListener('click',()=>{invalidateSummary();try{summaryText=JSON.stringify(CandidateLog.anonymousSynthetic(records),null,2);q('summaryPreview').value=summaryText;q('summaryConfirm').disabled=false;summaryStatus('合成の当初意思件数だけ。任意ID・時刻・原文・価格・メモ・外部未確認候補は含みません。実践結果A/B/C/Dとは異なります。');}catch(e){summaryStatus(e.message);}});
  q('summaryConfirm').addEventListener('change',()=>{q('summaryCopy').disabled=q('summaryDownload').disabled=!summaryText||!q('summaryConfirm').checked;});
  const approvedSummary=()=>{if(!summaryText||!q('summaryConfirm').checked||q('summaryPreview').value!==summaryText||summaryText!==JSON.stringify(CandidateLog.anonymousSynthetic(records),null,2))throw Error('合成出力を再確認してください。');return summaryText;};
  q('summaryCopy').addEventListener('click',async()=>{try{const s=approvedSummary();await navigator.clipboard.writeText(s);summaryStatus('合成件数のみ端末クリップボードへコピー。外部送信なし。');}catch(e){summaryStatus(e.message+'（JSON保存も可能）');}});
  q('summaryDownload').addEventListener('click',()=>{try{download(approvedSummary(),'trade-risk-candidate-synthetic-summary.json');summaryStatus('合成件数のJSON保存を要求。外部送信なし。');}catch(e){summaryStatus(e.message);}});
  window.addEventListener('trade-risk-plan-records-changed',()=>{invalidate();refresh();});
  document.addEventListener('trade-risk-portfolio-change',()=>{invalidate();refresh();});
  for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{invalidate();refresh();});
  panel.querySelector('[data-candidate-history]').addEventListener('toggle',e=>{if(!e.target.open)invalidateRestore();});
  panel.querySelector('[data-candidate-summary]').addEventListener('toggle',e=>{if(!e.target.open)invalidateSummary();});
  panel.addEventListener('toggle',()=>{if(!panel.open)invalidate();else refresh();});host.addEventListener('toggle',()=>{if(!host.open)invalidate();});
  document.addEventListener('visibilitychange',()=>{invalidate();refresh();});window.addEventListener('pageshow',e=>{if(e.persisted){invalidate();refresh();}});
  invalidate();refresh();
 }
 return {init};
})();
