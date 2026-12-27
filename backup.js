'use strict';
(()=>{
 const $=id=>document.getElementById(id), status=$('backupStatus');
 function inform(s){status.textContent=s;}
 async function getData(){const result=await GuardedStorage.readConsistent();if(!result.valid)throw Error(result.reason);if(!result.coherent)throw Error('未照合データを通常バックアップにはできません。復旧用の元データ保全を利用してください。');const raw=result.snapshot[BackupCore.PORTFOLIO_KEY].raw,p=raw?JSON.parse(raw):{accounts:[],positions:[]};const settingsRaw=result.snapshot[BackupCore.SETTINGS_KEY].raw,settings=settingsRaw?JSON.parse(settingsRaw):null;return {data:BackupCore.make(p,settings),coherent:result.coherent};}
 $('backupExport').onclick=async()=>{
  if(GuardedStorage.isBusy())return;
  try{const result=await getData();const b=result.data,blob=new Blob([JSON.stringify(b,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='trade-risk-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);inform((result.coherent?'バックアップを生成しました。':'整合性未確認のバックアップを生成しました。')+'iPhoneの「ファイル」に保存されたか確認してください。');}
  catch(e){inform('バックアップできません：'+e.message);}
 };
 function exportRecovery(statusElement){if(!confirm('未照合の保存データを別形式で保全します。口座情報などの個人情報を含む可能性があり、通常バックアップとして復元できません。外部へ共有せず端末内で保管してください。続けますか？'))return;try{const b=GuardedStorage.recoveryRaw(),blob=new Blob([JSON.stringify(b,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='trade-risk-UNVERIFIED-recovery-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);statusElement.textContent='未照合の復旧用ファイルを生成しました。通常の復元には使用できません。';}catch(e){statusElement.textContent='元データを保全できません：'+e.message;}}
 $('storageRecoveryExport').onclick=()=>exportRecovery($('storageRecoveryStatus'));
 $('settingsRecoveryExport').onclick=()=>exportRecovery(status);
 $('backupDeleteAll').onclick=async()=>{
  if(GuardedStorage.isBusy())return;
  if(!confirm('この端末の口座・建玉と基本設定をすべて削除します。バックアップがない場合は復元できません。続行しますか？'))return;
  if(!confirm('最終確認：口座・建玉を含む全保存データを削除しますか？'))return;
  try{GuardedStorage.setBusy(true);const result=await GuardedStorage.write(BackupCore.prepare(BackupCore.make({accounts:[],positions:[]},null)));if(result.valid)location.reload();else{GuardedStorage.setBusy(false);inform('削除できません：'+result.reason);}}catch(e){GuardedStorage.setBusy(false);inform('削除できません：'+e.message);}
 };
 // A selected backup is a transient candidate, not a live reference to a
 // different file chosen while its contents or the storage lock are pending.
 const backupFile=$('backupFile');
 let fileGeneration=0,restoreOwner=null;
 const invalidateFile=()=>{fileGeneration++;};
 backupFile.addEventListener('change',invalidateFile);
 backupFile.addEventListener('input',invalidateFile);
 const staleMessage='選択したバックアップが変わったため復元を保留しました。復元するファイルを選び直してください。';
 const sameRestore=owner=>restoreOwner===owner&&GuardedStorage.isBusy()&&fileGeneration===owner.generation&&backupFile.files?.[0]===owner.file;
 const assertRestore=owner=>{if(!sameRestore(owner))throw Error(staleMessage);};
 const labelText=value=>String(value??'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'�');
 function exportTime(value){return typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)&&Number.isFinite(Date.parse(value))?labelText(value):'未記録・不明';}
 $('backupImport').onclick=async()=>{
  if(restoreOwner||GuardedStorage.isBusy())return;
  const f=backupFile.files?.[0];if(!f){inform('先にバックアップJSONを選んでください。');return;}
  if(f.size>8*1024*1024){inform('ファイルが大きすぎます（最大8MB）。');return;}
  const owner={file:f,generation:fileGeneration};restoreOwner=owner;
  let completed=false;
  try{
   GuardedStorage.setBusy(true);
   inform('バックアップを読み取っています…');
   const raw=await f.text();assertRestore(owner);
   const b=BackupCore.parseRaw(raw),n=BackupCore.check(b);
   assertRestore(owner);
   if(!confirm(`ファイル：${labelText(f.name)}\n作成日時（UTC）：${exportTime(b.exportedAt)}\nバックアップ：口座${n.accounts}件・建玉${n.positions}件を復元します。現在の口座・建玉情報は置き換わります。撤退価格履歴も対象ファイルの記録に置き換わります。復元した価格・保証金の時点とSBI照合は未確認になります。同じ口座IDで現在の信用確認が必要な事実は、安全のため引き継ぎます。先に現在のデータをバックアップすることを推奨します。続行しますか？`)){inform('復元をキャンセルしました。');return;}
   assertRestore(owner);
   const result=await GuardedStorage.writePrepared([BackupCore.PORTFOLIO_KEY,BackupCore.SETTINGS_KEY],current=>{
    // The builder is synchronous under the real storage lock. This is the
    // final candidate check before commitLocked writes either key/revision.
    assertRestore(owner);
    const rawCurrent=current[BackupCore.PORTFOLIO_KEY].raw;
    let currentPortfolio=null;
    if(rawCurrent!==null){try{currentPortfolio=JSON.parse(rawCurrent);if(!currentPortfolio)throw Error('empty');}catch{throw Error('現行口座データを読めません。復元を保留し元rawを保全してください');}}
    const changes=BackupCore.prepare(b,currentPortfolio);
    assertRestore(owner);
    return changes;
   });
   if(!result.valid){inform('復元できません：'+result.reason);return;}
   completed=true;inform('復元しました。画面を再読み込みします。');location.reload();
  }catch(e){inform('復元できません：'+e.message);}
  finally{if(!completed){restoreOwner=null;GuardedStorage.setBusy(false);}}
 };
})();
