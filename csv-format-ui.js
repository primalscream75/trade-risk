'use strict';
(()=>{
 const panel=document.querySelector('[data-csv-format]');if(!panel)return;
 const q=k=>panel.querySelector('[data-csvfmt="'+k+'"]'),status=t=>q('status').textContent=t;
 let token=0,output=null;
 function reset(message='CSVファイルを選択してください。'){token++;output=null;q('file').value='';q('preview').value='';q('confirm').checked=false;q('confirm').disabled=true;q('copy').disabled=true;q('download').disabled=true;status(message);}
 q('encoding').addEventListener('change',()=>reset('文字コードが変更されました。ファイルを選び直してください。'));
 q('clear').addEventListener('click',()=>reset('このフォームの内容を消去しました。'));
 q('file').addEventListener('change',async()=>{
  const file=q('file').files?.[0],encoding=q('encoding').value;reset();const own=token;
  if(!file)return;
  try{
   const n=Math.min(file.size,CSVFormat.LIMIT),bytes=new Uint8Array(await file.slice(0,n).arrayBuffer());
   if(own!==token)return;
   const report=CSVFormat.snapshot(bytes,encoding,file.size<=CSVFormat.LIMIT);
   output=JSON.stringify(report,null,2);q('preview').value=output;q('confirm').disabled=false;
   status('固定語彙の見出し候補 '+report.columnCount+' 列。明細・実SBI書式・文字コードの確定は未確認。');
  }catch{if(own===token)reset('先頭見出しを確認できません。文字コード・CSV形式・先頭行をご確認ください。');}
 });
 q('confirm').addEventListener('change',()=>{q('copy').disabled=q('download').disabled=!output||!q('confirm').checked;});
 const approved=()=>{if(!output||!q('confirm').checked||q('preview').value!==output)throw Error('今回の全出力JSONを再確認してください。');return output;};
 q('copy').addEventListener('click',async()=>{try{const s=approved();await navigator.clipboard.writeText(s);status('固定語彙JSONを端末内にコピーしました。自動送信していません。');}catch{status('コピーできませんでした。確認後にJSON保存を選べます。');}});
 q('download').addEventListener('click',()=>{try{const s=approved(),url=URL.createObjectURL(new Blob([s],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='trade-risk-csv-header-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('端末内JSON保存を要求しました。自動送信はありません。');}catch{status('今回の全出力JSONを再確認してください。');}});
 for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>reset());
 panel.addEventListener('toggle',()=>{if(!panel.open)reset();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 window.addEventListener('pageshow',e=>{if(e.persisted)reset();});
 reset();
})();
