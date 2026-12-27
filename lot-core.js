'use strict';
/* Lot-safe import planning. Pure code: no account data leaves the device. */
const LotCore=(()=>{
 const code=p=>String(p.code||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||'').trim().toUpperCase();
 const lot=p=>String(p.lotKey||'').trim().normalize('NFKC');
 const key=p=>[p.account,code(p),p.kind].join('|');
 function plan(existing,incoming){
  if(!Array.isArray(existing)||!Array.isArray(incoming))throw Error('建玉形式が不正です');
  const operations=[],issues=[],counts=new Map();
  // Check the entire incoming batch first. An aggregate and its detail rows
  // cannot coexist, regardless of row ordering or existing portfolio state.
  const grouping=new Map();
  for(const item of incoming){
   if(!item.account||!code(item)||!['long','short','cash'].includes(item.kind))continue;
   const id=key(item),g=grouping.get(id)||{aggregate:false,details:false};
   if(lot(item))g.details=true;else g.aggregate=true;
   grouping.set(id,g);
   const identity=id+'|'+(lot(item)||'(aggregate)');counts.set(identity,(counts.get(identity)||0)+1);
  }
  for(const item of incoming){
   const id=key(item),lotKey=lot(item);
   if(!item.account||!code(item)||!['long','short','cash'].includes(item.kind)){
    issues.push({item,reason:'口座・銘柄コード・区分を確認'});continue;
   }
   const group=grouping.get(id);
   if(group.aggregate&&group.details){
    issues.push({item,reason:'同じ取り込み内に集約建玉と明細建玉が混在しています。二重計上回避のため全件保留'});
    continue;
   }
   const candidateKey=id+'|'+(lotKey||'(aggregate)');
   if(counts.get(candidateKey)>1){issues.push({item,reason:'同じ取り込み内で重複した建玉。全候補保留'});continue;}
   const matches=existing.filter(x=>key(x)===id);
   if(lotKey){
    const exact=matches.filter(x=>lot(x)===lotKey);
    if(exact.length===1)operations.push({type:'update',item,targetId:exact[0].id});
    else if(exact.length>1)issues.push({item,reason:'同じ明細IDが既存データに複数あります'});
    else if(matches.some(x=>!lot(x)))issues.push({item,reason:'同銘柄の集約建玉が既存にあります。二重計上回避のため保留'});
    else operations.push({type:'insert',item});
   }else if(matches.length===0)operations.push({type:'insert',item});
   else if(matches.length===1&&!lot(matches[0]))operations.push({type:'update',item,targetId:matches[0].id});
   else issues.push({item,reason:'同銘柄に複数明細があります。建日・明細IDを指定してください'});
  }
  return {operations,issues};
 }
 function manualIssue(existing,item,editingId=null){
  if(!Array.isArray(existing))return '既存建玉データを確認してください';
  const same=existing.filter(p=>p.id!==editingId&&p.account===item.account&&p.kind===item.kind&&(
   (code(item)&&code(p)&&code(item)===code(p))||
   (String(p.name||'').trim().normalize('NFKC')===String(item.name||'').trim().normalize('NFKC'))
  ));
  if(!same.length)return null;
  const itemLot=lot(item);
  if(!itemLot){
   return '同じ口座・銘柄・売買区分の建玉があります。二重登録を避けるため明細IDを確認してください';
  }
  if(same.some(p=>!lot(p)))return '同銘柄の集約建玉が既にあります。明細を追加すると二重計上になります';
  if(same.some(p=>lot(p)===itemLot))return '同じ建日・明細IDの建玉が既にあります。既存行を編集してください';
  return null;
 }
 return {plan,code,lot,manualIssue};
})();
if(typeof module!=='undefined')module.exports=LotCore;
