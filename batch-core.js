'use strict';
const BatchMoney=(typeof module!=='undefined'?require('./risk'):Risk).money;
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
 // Single pasted text is not a spreadsheet: only explicit code/type and
 // labelled, contiguous fields may be attributed. An unknown boundary stops
 // attribution and makes the complete source read-only. Legacy image merging
 // intentionally remains a separate, disabled UI workflow.
 function parseExplicitSource(raw,view){
  if(typeof raw!=='string')throw Error('貼付資料が不正です');
  const lines=raw.normalize('NFKC').replace(/[−―－]/g,'-').split(/\r?\n/).map((text,i)=>({text:text.trim(),line:i+1})).filter(x=>x.text);
  const labels=[
   ['qty',['保有数量','保有株数','建株数','保有数','数量','株数'],'株',true],
   ['entry',['平均取得単価','平均取得価格','平均建単価','取得単価','取得価格','建単価'],'円',true],
   ['current',['現在値','現在価格','現値'],'円',true],
   ['marketValue',['時価評価額','評価額'],'円',true],
   ['pnl',['評価損益'],'円',false],
   ['prev',['評価額前日比','前日比'],'円',false],
   ['rate',['評価損益率','損益率'],'%',false],
   ['orderQty',['注文数量','注文数'],'株',false],
  ].flatMap(([field,names,unit,positive])=>names.map(name=>({field,name,unit,positive}))).sort((a,b)=>b.name.length-a.name.length);
  const labelOf=line=>labels.find(x=>line.startsWith(x.name))||null;
  const anchorOf=line=>{
   if(labelOf(line)||/^(?:建日|信用期限|約定日)/.test(line)||/[円%]$/.test(line)||/\d株/.test(line))return null;
   const matches=[...line.toUpperCase().matchAll(/(?<![A-Z0-9])([0-9]{4}|[0-9]{3}[A-Z])(?![A-Z0-9])/g)];
   if(matches.length!==1)return null;
   const m=matches[0],token=m[1];
   if(line.toUpperCase()!==token&&!/買建|売建|現物|NISA|特定|一般|保有|買付/i.test(line))return null;
   const suffix=line.slice(m.index+token.length).trim(),prefix=line.slice(0,m.index).trim();
   const tokens=suffix.replace(/[／/]/g,' ').split(/\s+/).filter(Boolean),allowed=new Set(['買建','売建','現物','NISA','特定','一般','保有','買付','信用','現物株式']);
   if(tokens.some(x=>!allowed.has(x.toUpperCase()))||/買建|売建|現物|NISA|特定|一般|保有|買付|信用/i.test(prefix))return {code:token,kind:null,name:'',malformed:true};
   const buy=tokens.includes('買建'),sell=tokens.includes('売建'),cash=tokens.some(x=>['現物','NISA','保有','買付','現物株式'].includes(x.toUpperCase()));
   const kind=Number(buy)+Number(sell)+Number(cash)===1&&!(cash&&tokens.includes('信用'))?(buy?'long':sell?'short':'cash'):null;
   // Extra numbers in a code line could be a different field/row. Do not
   // use them as values, and fail closed rather than guess.
   const other=line.slice(0,m.index)+line.slice(m.index+token.length);
   if(/\d/.test(other))return {code:token,kind:null,name:'',malformed:true};
   return {code:token,kind,name:line.slice(0,m.index).trim()};
  };
  const header=/^(?:(?:国内株式|現物保有|保有証券|保有株式|現物株式|現物取引|保有銘柄|信用建玉|保有明細|建玉明細)(?:一覧|明細)?|信用取引)$/;
  const date=/^建日\s*[:：]?\s*(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{4}年\d{1,2}月\d{1,2}日)$/;
  const rows=[],issues=[];let active=null,pendingName='',sourceKind=null;
  const issue=(line,reason)=>{issues.push({line:line.line,reason});active=null;pendingName='';};
  const keys=new Set(['qty','entry','current','marketValue','pnl']);
  for(let i=0;i<lines.length;i++){
   const line=lines[i],text=line.text,anchor=anchorOf(text),label=labelOf(text),next=lines[i+1]&&anchorOf(lines[i+1].text);
   if(anchor){
    active={code:anchor.code,kind:anchor.kind||'unknown',name:anchor.name||pendingName,sourceLine:line.line,seen:new Set()};
    rows.push(active);pendingName='';
    if(!anchor.kind){issue(line,'銘柄コード行の売買区分または数値境界が不明');continue;}
    const category=anchor.kind==='cash'?'cash':'credit';
    if(sourceKind&&sourceKind!==category){issue(line,'資料ヘッダ・既存認識行と現物/信用区分が矛盾');continue;}
    sourceKind=category;continue;
   }
   if(!rows.length&&header.test(text)){
    const category=/^信用/.test(text)?'credit':/^(?:現物|保有証券|保有株式|保有銘柄)/.test(text)?'cash':null;
    if(category&&sourceKind&&category!==sourceKind){issue(line,'先頭ヘッダの現物/信用区分が混在');continue;}
    if(category)sourceKind=category;pendingName='';continue;
   }
   if(label){
    if(!active){issue(line,'銘柄行に対応しない明示ラベル');continue;}
    const cashOnly=['保有数量','保有株数','保有数','平均取得単価','平均取得価格','取得単価','取得価格'].includes(label.name),creditOnly=['建株数','平均建単価','建単価','注文数量','注文数'].includes(label.name);
    if(cashOnly&&active.kind!=='cash'||creditOnly&&active.kind==='cash'){issue(line,'明示ラベルと銘柄行の現物/信用区分が矛盾');continue;}
    if(active.seen.has(label.field)){issue(line,'同一銘柄行に同じ項目が複数（別明細・重複を判別不能）');continue;}
    active.seen.add(label.field);
    const rest=text.slice(label.name.length).replace(/^\s*[:：]?\s*/,'').trim(),m=rest.match(/^(?<num>[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(?<unit>円|株|%)?$/);
    if(!m||m.groups.unit&&m.groups.unit!==label.unit){issue(line,'ラベルの値・単位を判別できない');continue;}
    const raw=m.groups.num.replace(/,/g,''),n=Number(raw);
    const numericOK=['qty','orderQty'].includes(label.field)?(label.field==='orderQty'&&n===0?raw.match(/^[+]?0+(?:\.0+)?$/)!==null:BatchMoney.qty(raw)!==null):BatchMoney.decimalTicks(raw,{signed:true,allowZero:true})!==null;
    if(!numericOK||!Number.isFinite(n)||label.positive&&n<=0||label.field==='qty'&&!Number.isSafeInteger(n)||label.field==='orderQty'&&(!Number.isSafeInteger(n)||n<0)){issue(line,'ラベルの数値が不正');continue;}
    if(keys.has(label.field))active[label.field]=n;continue;
   }
   if(/^(?:6カ月|6か月|6ヶ月|無期限|一般信用|制度信用)$/.test(text)&&active&&active.kind!=='cash'){if(active.seen.has('term')){issue(line,'信用期限ラベルが複数');continue;}active.seen.add('term');continue;}
   if(date.test(text)&&active){if(active.kind==='cash'){issue(line,'現物行に信用建日ラベル');continue;}if(active.seen.has('date')){issue(line,'建日ラベルが複数');continue;}active.seen.add('date');continue;}
   // A single nonnumeric title immediately preceding a recognized code may
   // name the next row, never supply prices/quantities to the previous row.
   if(next&&next.kind&&!/[0-9円%]/.test(text)&&!header.test(text)&&text.length<=100&&(!active||active.seen.size)){
    pendingName=text;active=null;continue;
   }
   issue(line,'未識別の文・数値・資料境界（後続値は割り当てない）');
  }
  for(const row of rows)if(![...row.seen].some(k=>keys.has(k)))issues.push({line:row.sourceLine,reason:'銘柄行に対応する明示項目なし'});
  const clean=rows.map(({seen,...row})=>row);
  return {rows:issues.length?[]:clean,anchors:clean.map(r=>({code:r.code,kind:r.kind,sourceLine:r.sourceLine})),recognizedRows:clean.length,issues};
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
 return {split,checkDrafts,isolateSourceRows,parseExplicitSource};
})();
if(typeof module!=='undefined')module.exports=BatchCore;
