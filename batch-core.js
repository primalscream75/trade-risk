'use strict';
/* Account-scoped OCR batches: never merge the same symbol across accounts. */
const BatchCore=(()=>{
 const code=r=>String(r.code||'').trim().toUpperCase();
 function split(records, validAccounts){
  if(!Array.isArray(records))throw Error('画像データが不正です');
  const allowed=new Set(validAccounts);
  const groups=new Map(),errors=[];
  for(const record of records){
   if(!record||!allowed.has(record.account)){errors.push('登録先の口座が不明な画像があります');continue;}
   if(!groups.has(record.account))groups.set(record.account,[]);
   groups.get(record.account).push(record);
  }
  return {groups,errors};
 }
 // Within ONE source document, repeated unlabelled lots may be distinct
 // positions or duplicate OCR lines. Do not collapse them into one row.
 // This gate is separate from cross-image complementary observation merge.
 function isolateSourceRows(rows){
  if(!Array.isArray(rows))throw Error('認識行の形式が不正です');
  const groups=new Map(),accepted=[],blocked=[];
  for(const row of rows){
   const k=JSON.stringify([code(row),row.kind]),group=groups.get(k)||[];group.push(row);groups.set(k,group);
  }
  const lot=x=>typeof x==='string'&&x.trim()===x&&x.length<=80&&!/[\u0000-\u001f]/.test(x)?x.normalize('NFKC').trim():'';
  for(const group of groups.values()){
   const lots=group.map(x=>lot(x.lotKey));
   if(group.length>1&&(lots.some(x=>!x)||new Set(lots).size!==group.length))blocked.push({code:code(group[0]),kind:group[0].kind,rows:group.length,sourceRows:group.map(row=>({...row}))});
   else accepted.push(...group);
  }
  return {accepted,blocked,recognizedRows:rows.length,blockedRows:blocked.reduce((n,g)=>n+g.rows,0)};
 }
 function checkDrafts(drafts,validAccounts){
  const ids=new Set(validAccounts), errors=[];
  for(let i=0;i<drafts.length;i++){
   const d=drafts[i];
   if(!ids.has(d.account))errors.push(`${i+1}行目：登録先口座が不正です`);
   if(!/^([0-9]{4}|[0-9]{3}[A-Z])$/.test(code(d)))errors.push(`${i+1}行目：銘柄コードが不正です`);
  }
  return errors;
 }
 return {split,checkDrafts,isolateSourceRows};
})();
if(typeof module!=='undefined')module.exports=BatchCore;
