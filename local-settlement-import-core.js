'use strict';
// Local-only synthetic settlement mapping; no persistence, network or order side effects.
const LocalSettlementImport=(()=>{
 const S=typeof module==='object'&&module.exports?require('./settlement-review-core'):SettlementReview;
 const MAX_BYTES=2000000, A=['A','B','C','D'], BASE=['id','date','security','side','net'], SEPARATE=['gross','commission','financing','other'];
 const SAMPLE='明細番号,日付,銘柄,区分,費用前損益,手数料,金利,その他,費用後損益\ns1,2026-12-01,0001,買,18000,400,300,0,17300\ns2,2026-12-02,0002,売,-7000,400,300,200,-7900';
 function decode(bytes,encoding){
  if(!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>MAX_BYTES||!['utf-8','shift_jis'].includes(encoding))throw Error('ファイル形式・容量・文字コードを確認（200万バイトまで）');
  if(encoding==='shift_jis'&&bytes[0]===239&&bytes[1]===187&&bytes[2]===191)throw Error('UTF-8 BOMと選択文字コードが不一致');
  let text;try{text=new TextDecoder(encoding,{fatal:true}).decode(bytes);}catch{throw Error('文字コード不一致または文字化け');}
  if(/[\u0000\uFFFD]/.test(text))throw Error('文字化け・制御文字を検出');
  return text;
 }
 function inspect(text){
  if(typeof text!=='string'||/[\u0000\uFFFD]/.test(text))throw Error('文字化け・制御文字を検出');
  const [header,...rows]=S.csv(text);
  if(!header||header.length<1||header.length>60||header.some(h=>!h.trim()||h.length>120||/[\x00-\x1f\x7f]/.test(h))||new Set(header.map(h=>h.trim())).size!==header.length)throw Error('空・重複・不正見出し、または列上限超過');
  if(!rows.length)throw Error('明細なし');
  if(rows.some(r=>r.length!==header.length))throw Error('列数不一致：全件保留');
  return {header,rows};
 }
 const day=s=>typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function amount(s,positive=false){
  if(typeof s!=='string'||!(positive?/^(0|[1-9]\d{0,11})$/:/^-?(0|[1-9]\d{0,11})$/).test(s))throw Error('円整数または費用の欠落・不正');
  const v=BigInt(s);if(v>100000000000n||v< -100000000000n)throw Error('金額範囲外');return v;
 }
 function preview(data,c){
  if(!data||!c||!A.includes(c.account)||!['net','separate'].includes(c.mode))throw Error('口座・費用の意味を選択してください');
  if(c.confirm!==true)throw Error('匿名合成・対象口座・決済明細・費用の意味を確認してください');
  if(!day(c.asOf)||!['demo','anonymous'].includes(c.sourceKind))throw Error('入力の種類・現在日付未確認');
  if(!day(c.from)||!day(c.to)||c.from>c.to||c.to>c.asOf)throw Error('照合対象期間が不正・未来日');
  const fields=[...BASE,...(c.mode==='separate'?SEPARATE:[])], idx=fields.map(k=>c.mapping?.[k]);
  if(idx.some(i=>!Number.isInteger(i)||i<0||i>=data.header.length)||new Set(idx).size!==idx.length)throw Error('必要列を重複なしで全て明示選択してください');
  if(typeof c.long!=='string'||typeof c.short!=='string'||!c.long||!c.short||c.long===c.short)throw Error('信用買・売の元表記を明示確認してください');
  if(!/^[1-9]\d{0,3}$/.test(c.count)||Number(c.count)>5000)throw Error('元資料の件数を入力してください');
  if(typeof c.total!=='string'||!/^-?(?:0|[1-9]\d{0,14})$/.test(c.total))throw Error('元資料の費用後合計（円整数）を入力してください');
  const sourceTotal=BigInt(c.total), expectedCount=Number(c.count), ids=new Map(), errors=[], candidates=[];
  for(const r of data.rows){let id=r[c.mapping.id];ids.set(id,(ids.get(id)||0)+1);}
  let readNet=0n,readNetCount=0,residualRows=0;
  data.rows.forEach((r,i)=>{
   const get=k=>r[c.mapping[k]];
   try{
    let net=amount(get('net'));readNet+=net;readNetCount++;
    const id=get('id'),date=get('date'),security=get('security'),side=get('side')===c.long?'long':get('side')===c.short?'short':null;
    if(!/^[-A-Za-z0-9_]{1,80}$/.test(id)||ids.get(id)!==1)throw Error('決済ID不正・同口座重複（全該当行保留）');
    if(!day(date)||date<c.from||date>c.to)throw Error('決済日不正・対象期間外');
    if(!/^[0-9A-Z]{4}$/.test(security)||!side)throw Error('銘柄または売買の元表記未確認');
    let gross=null,costs=null,residual=null;
    if(c.mode==='separate'){
     gross=amount(get('gross'));costs=amount(get('commission'),true)+amount(get('financing'),true)+amount(get('other'),true);
     residual=gross-costs-net;
     if(residual!==0n){residualRows++;throw Error('明細の費用内訳残差：'+residual.toString()+'円');}
    }
    candidates.push({account:c.account,id,date,security,side,net,gross,costs});
   }catch(e){errors.push({row:i+2,reason:e.message});}
  });
  const countResidual=data.rows.length-expectedCount, netResidual=readNetCount===data.rows.length?readNet-sourceTotal:null;
  const candidateNet=candidates.reduce((s,r)=>s+r.net,0n);
  return {account:c.account,sourceKind:c.sourceKind,asOf:c.asOf,mode:c.mode,from:c.from,to:c.to,total:data.rows.length,expectedCount,countResidual,readNetCount,netResidual,residualRows,accepted:candidates.length,excluded:errors.length,candidateNet,errors,candidates,
   arithmeticMatches:!errors.length&&countResidual===0&&netResidual===0n,sourceComplete:false,brokerVerified:false,mayApply:false};
 }
 return {SAMPLE,decode,inspect,preview};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LocalSettlementImport;
