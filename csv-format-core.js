'use strict';
// Local header-only snapshot. Never exports unknown header text or row data.
const CSVFormat=(()=>{
 const LIMIT=32768;
 const decoder=typeof module==='object'&&module.exports?require('./local-settlement-import-core'):LocalSettlementImport;
 const parser=typeof module==='object'&&module.exports?require('./settlement-review-core'):SettlementReview;
 const VOCAB=Object.freeze(Object.assign(Object.create(null),{
  '銘柄コード':'security-code','銘柄名':'security-name','銘柄':'security-label','取引区分':'transaction-kind','取引種別':'transaction-type','種類':'position-kind','売買':'side','売買区分':'side-type','信用区分':'margin-kind','預り区分':'custody-kind',
  '株数':'shares','数量':'quantity','建株数':'margin-shares','取得単価':'acquisition-price','建単価':'margin-entry-price','建値':'entry-price','約定単価':'execution-price','現在値':'current-price','評価単価':'valuation-price','評価額':'valuation-amount','時価評価額':'market-value','評価損益':'valuation-pnl','実現損益':'realized-pnl','決済損益':'settlement-pnl',
  '約定日':'execution-date','約定時刻':'execution-time','受渡日':'settlement-date','決済日':'closing-date','建日':'position-date','信用期日':'margin-expiry','注文番号':'order-id-column','約定番号':'execution-id-column','明細番号':'detail-id-column','建玉番号':'position-id-column',
  '手数料':'commission','金利':'interest','信用金利':'margin-interest','諸経費':'other-costs','税額':'tax','費用前損益':'gross-pnl','費用後損益':'net-pnl','保証金':'collateral','信用建余力':'margin-capacity','委託保証金率':'margin-ratio'
 }));
 const fail=()=>{throw Error('先頭CSV見出しを確認できません。文字コード・CSV形式・先頭行をご確認ください。');};
 function snapshot(bytes,encoding,complete){
  if(!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>LIMIT||!['utf-8','shift_jis'].includes(encoding)||typeof complete!=='boolean')fail();
  const bom=bytes[0]===239&&bytes[1]===187&&bytes[2]===191;
  if(bom&&encoding!=='utf-8')fail();
  // ASCII quote/comma/newline bytes cannot be continuation/trail bytes in
  // UTF-8 or Shift_JIS for the encodings accepted here. Scan only first record.
  let quoted=false,started=false,closed=false,end=-1;
  for(let i=bom?3:0;i<bytes.length;i++){
   const c=bytes[i];
   if(quoted){if(c===34){if(bytes[i+1]===34)i++;else{quoted=false;closed=true;}}continue;}
   if(c===10||c===13){end=i;break;}
   if(c===44){started=false;closed=false;continue;}
   if(c===34&&!started&&!closed){quoted=true;started=true;continue;}
   if(c===34||closed)fail();started=true;
  }
  if(end<0){if(!complete||quoted)fail();end=bytes.length;}
  if(end<=(bom?3:0))fail();
  let rows;try{rows=parser.csv(decoder.decode(bytes.slice(0,end),encoding));}catch{fail();}
  if(!rows||rows.length!==1)fail();
  const h=rows[0];if(!h.length||h.length>60||h.some(x=>!x||x.length>120||/[\x00-\x1f\x7f]/.test(x)))fail();
  // Full literal matches only, no normalization, partial matching or leakage.
  return {schema:'trade-risk-csv-header-report-v0.1',scope:'first-record-only-no-row-data',encodingInterpretation:encoding,bom:bom?'utf8-bom':'no-utf8-bom',delimiter:h.length>1?'comma-separated-first-record':'single-column-delimiter-unconfirmed',columnCount:h.length,duplicateHeaders:new Set(h).size!==h.length,columnKinds:h.map(x=>Object.hasOwn(VOCAB,x)?VOCAB[x]:'unknown'),brokerFormatVerified:false,rowDataVerified:false,limitations:['固定候補語彙のみ、列の意味・単位・文字コード・実SBI様式は未確認','明細行・件数・価格時点・取引データ・ファイルの完全性を検証していない']};
 }
 return {LIMIT,snapshot};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CSVFormat;
