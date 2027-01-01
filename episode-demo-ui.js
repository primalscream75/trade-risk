'use strict';
(()=>{
 const panel=document.querySelector('[data-episode-demo]');if(!panel)return;
 const q=n=>panel.querySelector('[data-episode="'+n+'"]'),status=t=>q('status').textContent=t;
 let draft=null,approved=null;
 const refs=()=>window.TradeRiskSyntheticPlanRecords?.()||[];
 const selected=()=>document.querySelector('[data-plan="record"]')?.value||'';
 const invalidate=(message='確認を取り消しました。今回の選択で再プレビューしてください。')=>{
  draft=null;approved=null;q('preview').value='';q('result').textContent='';q('linkConfirm').checked=false;q('linkConfirm').disabled=true;q('link').disabled=true;q('exportConfirm').checked=false;q('exportConfirm').disabled=true;q('copy').disabled=true;q('download').disabled=true;status(message);
 };
 const same=()=>draft&&draft.key===selected()&&draft.mode===q('mode').value&&JSON.stringify(draft.data)===JSON.stringify(EpisodeDemo.build(refs(),draft.key,draft.mode,draft.now))&&Date.now()+5000<Date.parse(draft.expiresAt);
 const validate=()=>{if(!same()||q('preview').value!==JSON.stringify(draft.data,null,2))throw Error('計画・設定・期限が変わりました。再プレビューしてください。');};
 window.addEventListener('trade-risk-plan-records-changed',()=>invalidate());
 document.querySelector('[data-plan="record"]')?.addEventListener('change',()=>invalidate());
 q('mode').addEventListener('change',()=>invalidate());
 for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>invalidate());
 panel.addEventListener('toggle',()=>{if(!panel.open)invalidate();});
 document.querySelector('[data-trade-plan]')?.addEventListener('toggle',e=>{if(!e.target.open)invalidate();});
 document.addEventListener('visibilitychange',()=>invalidate());
 window.addEventListener('pageshow',e=>{if(e.persisted)invalidate();});
 q('previewButton').addEventListener('click',()=>{
  invalidate();
  try{
   const key=selected(),mode=q('mode').value,now=Date.now(),data=EpisodeDemo.build(refs(),key,mode,now);
   draft={key,mode,now,data,expiresAt:refs().find(x=>TradePlanCore.identity(x.plan)===key).plan.expiresAt};
   q('preview').value=JSON.stringify(data,null,2);
   q('linkConfirm').disabled=false;status((data.conformance==='reserved-fixture-v1'?'相互試験の予約ID interop-test-001・改訂1を戻す合成結果です。':'通常の匿名合成結果です。')+'架空のA/B口座・約定ID・決済ID・CSV内訳を確認してください。数量はCSVに含まれず、合成約定の提示値にすぎません。');
  }catch(e){status(e.message);}
 });
 q('linkConfirm').addEventListener('change',()=>{q('link').disabled=!draft||!q('linkConfirm').checked;});
 const yen=n=>n===null?'未確認':Number(n).toLocaleString('ja-JP')+'円';
 q('link').addEventListener('click',()=>{
  try{
   validate();if(!q('linkConfirm').checked)throw Error('明示確認が必要です。');
   const {result:r}=draft.data;approved=draft.data;
   q('result').textContent=(draft.data.conformance==='reserved-fixture-v1'?'相互試験 interop-test-001 / 改訂1（合成のみ）\n':'')+r.details.map(x=>'架空'+x.account+'口座：'+(x.completed?'完了':'未完了')+'／残'+x.remaining+'株／部分を含む費用後実現 '+yen(x.realizedNetYen)).join('\n')+'\n完了 '+r.completed+'件、未完了 '+r.open+'件／完了取引損益 '+yen(r.completedNetYen)+'／全リンク済み決済損益 '+yen(r.realizedLinkedNetYen)+'／未リンク明細 '+r.settlementRowsUnlinked+'件。完了取引の勝率 '+(r.winRate===null?'未確認':(r.winRate*100).toFixed(1)+'%（'+r.wins+'勝 / 完了'+r.completed+'件）')+'。';
   q('linkConfirm').checked=false;q('link').disabled=true;q('exportConfirm').disabled=false;status('合成結果のみ。取引成績・実際の残高・計画遵守・現在の口座は更新していません。');
  }catch(e){invalidate(e.message);}
 });
 q('exportConfirm').addEventListener('change',()=>{q('copy').disabled=q('download').disabled=!approved||!q('exportConfirm').checked;});
 const exportText=()=>{validate();if(!approved||!q('exportConfirm').checked)throw Error('結果の本人確認が必要です。');return q('preview').value;};
 q('copy').addEventListener('click',async()=>{try{const s=exportText();await navigator.clipboard.writeText(s);status('架空結果を端末クリップボードへコピーしました。外部への送信はしていません。');}catch(e){status(e.message+'（JSON保存も選べます）');}});
 q('download').addEventListener('click',()=>{try{const s=exportText(),url=URL.createObjectURL(new Blob([s],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='trade-risk-episode-synthetic-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('合成結果の端末内JSON保存を要求しました。外部送信はありません。');}catch(e){status(e.message);}});
 invalidate('登録済み合成計画を選択し、今回の架空シナリオをプレビューします。');
})();
