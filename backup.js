'use strict';
(()=>{
 const $=id=>document.getElementById(id), status=$('backupStatus');
 function inform(s){status.textContent=s;}
 function getData(){const raw=localStorage.getItem(BackupCore.PORTFOLIO_KEY);let p=raw?JSON.parse(raw):{accounts:[],positions:[]};const settingsRaw=localStorage.getItem(BackupCore.SETTINGS_KEY);let settings=settingsRaw?JSON.parse(settingsRaw):null;return BackupCore.make(p,settings);}
 $('backupExport').onclick=()=>{
  try{const b=getData(),blob=new Blob([JSON.stringify(b,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='trade-risk-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);inform('バックアップを生成しました。iPhoneの「ファイル」に保存されたか確認してください。');}
  catch(e){inform('バックアップできません：'+e.message);}
 };
 $('backupDeleteAll').onclick=async()=>{
  if(GuardedStorage.isBusy())return;
  if(!confirm('この端末の口座・建玉と基本設定をすべて削除します。バックアップがない場合は復元できません。続行しますか？'))return;
  if(!confirm('最終確認：口座・建玉を含む全保存データを削除しますか？'))return;
  try{GuardedStorage.setBusy(true);const result=await GuardedStorage.write(BackupCore.prepare(BackupCore.make({accounts:[],positions:[]},null)));if(result.valid)location.reload();else{GuardedStorage.setBusy(false);inform('削除できません：'+result.reason);}}catch(e){GuardedStorage.setBusy(false);inform('削除できません：'+e.message);}
 };
 $('backupImport').onclick=async()=>{
  if(GuardedStorage.isBusy())return;
  const f=$('backupFile').files?.[0];if(!f){inform('先にバックアップJSONを選んでください。');return;}
  if(f.size>8*1024*1024){inform('ファイルが大きすぎます（最大8MB）。');return;}
  try{let raw=await f.text(),b=JSON.parse(raw),n=BackupCore.check(b);
   if(!confirm(`バックアップ：口座${n.accounts}件・建玉${n.positions}件を復元します。現在の口座・建玉情報は置き換わります。復元した価格・保証金の時点とSBI照合は未確認になります。先に現在のデータをバックアップすることを推奨します。続行しますか？`))return;
   if(GuardedStorage.isBusy())return;GuardedStorage.setBusy(true);const result=await GuardedStorage.write(BackupCore.prepare(b));if(!result.valid){GuardedStorage.setBusy(false);inform('復元できません：'+result.reason);return;}
   inform('復元しました。画面を再読み込みします。');location.reload();
  }catch(e){GuardedStorage.setBusy(false);inform('復元できません：'+e.message);}
 };
})();
