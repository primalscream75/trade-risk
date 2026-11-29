'use strict';
/* Reconcile OCR candidate fragments without silently dropping contradictory evidence.
 * Groups by account, security and direction. Cannot infer distinct lots from images.
 */
const DraftCore=(()=>{
 const numeric=['qty','entry','current','marketValue','pnl'];
 function merge(rows){
  if(!Array.isArray(rows))throw Error('OCR候補データが不正です');
  const grouped=new Map();
  for(const source of rows){
   const d={...source,conflicts:[...(source.conflicts||[])],warnings:[...(source.warnings||[])]};
   const key=[d.account,String(d.code||'').toUpperCase(),d.kind].join('|');
   if(!grouped.has(key)){grouped.set(key,d);continue;}
   const current=grouped.get(key);
   const conflicts=new Set(current.conflicts);
   for(const field of numeric){
    const a=current[field],b=d[field],valid=x=>x!==undefined&&x!==null&&x!=='';
    if(!valid(b))continue;
    if(!valid(a)&&!conflicts.has(field)){current[field]=b;continue;}
    if(valid(a)&&String(a)!==String(b)){
      conflicts.add(field);current[field]='';
    }
   }
   current.conflicts=[...new Set([...conflicts,...d.conflicts])];
   current.warnings=[...new Set([...current.warnings,...d.warnings])];
   const sources=new Set([...(current.source||'').split(/, /),...(d.source||'').split(/, /)].filter(Boolean));
   current.source=[...sources].join(', ');
   if((current.lotKey||'')!==(d.lotKey||''))current.warnings.push('複数建日・明細IDが混在する可能性があるため、建玉明細を確認してください');
   if(current.conflicts.length)current.warnings=[...new Set([...current.warnings,'同銘柄のOCR画像で異なる数値を検出。画像で確認・修正するまで保存不可'])];
  }
  return [...grouped.values()];
 }
 function resolve(d,field){
  // Editing a *different* field never clears an OCR conflict.
  if(!Array.isArray(d.conflicts))return;
  const aliases={評価額:'marketValue',評価損益:'pnl'};
  const actual=aliases[field]||field;
  if(!numeric.includes(actual))return;
  d.conflicts=d.conflicts.filter(x=>(aliases[x]||x)!==actual);
 }
 return {merge,resolve};
})();
if(typeof module!=='undefined')module.exports=DraftCore;
