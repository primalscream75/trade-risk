'use strict';
// Generic CSV reader research. No SBI format claim, no I/O or trade inference.
// Every cell remains text; numbers, codes, account and lot mapping are separate.
const CsvSyntheticContract=(()=>{
 const DEFAULTS={maxChars:2_000_000,maxBytes:4_000_000,maxRows:10000,maxColumns:100,maxCellChars:10000};
 const limits=opts=>{const r={...DEFAULTS,...opts};for(const k of Object.keys(DEFAULTS))if(!Number.isSafeInteger(r[k])||r[k]<1||r[k]>DEFAULTS[k])throw Error('制限値不正');return r;};
 function decode(bytes,encoding,opts={}){
  const l=limits(opts);
  if(!['utf-8','shift_jis'].includes(encoding))throw Error('文字コードの明示選択が必要');
  if(!(bytes instanceof ArrayBuffer)&&!ArrayBuffer.isView(bytes))throw Error('ファイル形式不正');
  if(bytes.byteLength>l.maxBytes)throw Error('ファイルサイズ上限');
  let text;try{text=new TextDecoder(encoding,{fatal:true}).decode(bytes);}catch{throw Error('文字コード不一致または破損');}
  if(text.includes('\uFFFD'))throw Error('文字化けの可能性');
  return text;
 }
 function parse(text,opts={}){
  const l=limits(opts);
  if(typeof text!=='string'||!text.length||text.length>l.maxChars)throw Error('資料形式・サイズ不正');
  if(text.startsWith('\uFEFF'))text=text.slice(1);
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)||text.includes('\uFFFD'))throw Error('制御文字または破損文字を含む');
  const records=[];let cells=[],cell='',quoted=false,closed=false,fieldStarted=false,physicalLine=1,recordLine=1,lastEnded=false;
  const append=x=>{cell+=x;if(cell.length>l.maxCellChars)throw Error('セルサイズ上限');};
  const finishCell=()=>{if(cells.length>=l.maxColumns)throw Error('列数上限');cells.push(cell);cell='';closed=false;fieldStarted=false;};
  const finishRecord=()=>{finishCell();if(records.length>=l.maxRows+1)throw Error('行数上限');records.push({cells,line:recordLine});cells=[];};
  for(let i=0;i<text.length;i++){
   const ch=text[i],next=text[i+1];
   if(quoted){
    if(ch==='"'){
     if(next==='"'){append('"');i++;}
     else{quoted=false;closed=true;}
    }else if(ch==='\r'||ch==='\n'){
     if(ch==='\r'&&next==='\n'){append('\r\n');i++;}else append(ch);
     physicalLine++;
    }else append(ch);
    lastEnded=false;continue;
   }
   if(ch===','){finishCell();lastEnded=false;continue;}
   if(ch==='\r'||ch==='\n'){
    if(ch==='\r'&&next==='\n')i++;
    finishRecord();physicalLine++;recordLine=physicalLine;lastEnded=true;continue;
   }
   if(closed)throw Error('引用符終了後に余分な文字があります（行 '+physicalLine+'）');
   if(ch==='"'){
    if(fieldStarted||cell.length)throw Error('引用符の位置不正（行 '+physicalLine+'）');
    quoted=true;fieldStarted=true;lastEnded=false;continue;
   }
   append(ch);fieldStarted=true;lastEnded=false;
  }
  if(quoted)throw Error('引用符が閉じていません');
  if(!lastEnded&&(fieldStarted||closed||cell.length||cells.length))finishRecord();
  if(!records.length||records.length===1)throw Error('見出しまたは明細がありません');
  const headers=records[0].cells;
  const identity=headers.map(x=>x.normalize('NFKC').trim().toUpperCase());
  if(identity.some(x=>!x||/[\r\n\t]/.test(x))||new Set(identity).size!==identity.length)throw Error('見出し空欄・重複・改行');
  const rows=records.slice(1);
  for(const r of rows)if(r.cells.length!==headers.length||r.cells.every(x=>x.trim()===''))throw Error('空行または見出しとの列数不一致（行 '+r.line+'）');
  return {headers,rows:rows.map(r=>({cells:r.cells,line:r.line})),recognizedRecords:rows.length,format:'generic-csv-only',sourceComplete:false};
 }
 return {decode,parse};
})();
if(typeof module!=='undefined')module.exports=CsvSyntheticContract;
