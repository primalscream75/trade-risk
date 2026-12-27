'use strict';
/* Portable backup validation and rollback-safe restoration. No network access. */
const BackupCore=(()=>{
 const Period=typeof module!=='undefined'?require('./period-loss-integration'):PeriodLossIntegration;
 const History=typeof module!=='undefined'?require('./stop-history-integration'):StopHistoryIntegration;
 const Credit=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
 const PORTFOLIO_KEY='trade-risk-portfolio-v1';
 const SETTINGS_KEY='trade-risk-v01';
 const finitePositive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
 const saneText=(v,max=100)=>typeof v==='string'&&v.length>0&&v.length<=max;
 // Reject only a raw numeric lexeme which JSON.parse would round into an
 // apparently supported amount. An old unsupported but unchanged value is
 // still restorable under the original checks, and its assessment stays unknown.
 function parseRaw(raw){
  if(typeof raw!=='string'||raw.length>8*1024*1024)throw Error('バックアップ形式・サイズが不正です');
  const parsed=JSON.parse(raw),money=Credit.money;
  const amounts=new Set(['entry','current','stop','equity','limit','themeLimit','principal','effective','collateral','threshold','lossBudget','price','planned','target','assets','risk','ap','bp','astop','gp','gg']),
   quantities=new Set(['qty','aq','bq','gq','unit']);
  let prev='',before='';
  for(const m of raw.matchAll(/"(?:[^"\\]|\\.)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\]:,]/g)){
   const token=m[0];
   if(prev===':'&&before.startsWith('"')&&/^[-0-9]/.test(token)){
    const key=JSON.parse(before);
    const convert=quantities.has(key)?money.qty:amounts.has(key)?(v=>money.decimalTicks(v,{signed:true,allowZero:true})):null;
    if(convert&&convert(token)===null&&convert(Number(token))!==null)throw Error('数値の原文がJSON変換で丸められます。復元を保留し元ファイルをそのまま保全してください');
   }
   before=prev;prev=token;
  }
  return parsed;
 }
 function check(s){
  if(!s||typeof s!=='object'||Array.isArray(s))throw Error('バックアップ形式が不正です');
  if(s.format!=='trade-risk-backup'||s.version!==1)throw Error('対応していないバックアップ形式です');
  const p=s.portfolio;
  if(!p||!Array.isArray(p.accounts)||!Array.isArray(p.positions))throw Error('口座・建玉情報の形式が不正です');
  if(p.accounts.length>100||p.positions.length>10000)throw Error('データ件数が上限を超えています');
  const ids=new Set(),positionIds=new Set();
  for(const a of p.accounts){
   if(!a||!saneText(a.id,100)||!saneText(a.name)||ids.has(a.id)||!finitePositive(a.equity))throw Error('口座ID・名称・純資産が不正です');
   if(a.margin!==undefined&&a.margin!==null){
    const m=a.margin;
    if(typeof m!=='object'||!Number.isFinite(m.effective)||!Number.isFinite(m.principal)||m.principal<0||!Number.isFinite(m.collateral)||m.collateral<0||!Number.isFinite(m.threshold)||m.threshold<=0||m.threshold>100)throw Error('信用保証金データが不正です。通常バックアップ・復元を保留します。未照合rawの復旧用出力で原データを保全してください');
   }
   ids.add(a.id);
  }
  for(const x of p.positions){
   if(!x||typeof x!=='object'||!ids.has(x.account)||!['cash','long','short'].includes(x.kind)||!finitePositive(x.entry)||!finitePositive(x.current)||!Number.isSafeInteger(x.qty)||x.qty<=0||!saneText(x.id,120)||positionIds.has(x.id))throw Error('建玉内容・IDが不正です');
   if(x.stop!==undefined&&x.stop!==null&&(!Number.isFinite(x.stop)||x.stop<0))throw Error('撤退価格が不正です');
   if(x.lotKey!==undefined&&typeof x.lotKey!=='string')throw Error('建玉識別子が不正です');
   positionIds.add(x.id);
  }
  // Restoration deliberately invalidates old reconciliation evidence. Do not
  // allow a zero-credit-row account with positive/invalid explicit evidence
  // to lose that evidence and later look like a cash-only account.
  for(const a of p.accounts){
   if(p.positions.some(x=>x.account===a.id&&['long','short'].includes(x.kind)))continue;
   const gate=Credit.creditReconciliation(a,p.positions);
   if(!gate.valid&&!gate.zeroConfirmationStale)throw Error('信用資料と建玉が不整合です：'+gate.reasons[0]+'。通常バックアップ・復元を保留します。未照合rawの復旧用出力で原データを保全してください');
  }
  const period=Period.check(p);if(!period.valid)throw Error(period.reason);const history=History.check(p);if(!history.valid)throw Error(history.reason);
  if(s.settings!==null&&s.settings!==undefined&&(typeof s.settings!=='object'||Array.isArray(s.settings)))throw Error('基本設定が不正です');
  return {accounts:p.accounts.length,positions:p.positions.length};
 }
 function make(portfolio,settings){
  const obj={format:'trade-risk-backup',version:1,exportedAt:new Date().toISOString(),portfolio:portfolio||{accounts:[],positions:[]},settings:settings??null};
  check(obj);return obj;
 }
 function currentCreditCarryIds(current){
  if(current===null||current===undefined)return new Set();
  if(!current||!Array.isArray(current.accounts)||!Array.isArray(current.positions))throw Error('現行口座データの整合性が不明です。復元を保留し元rawを保全してください');
  const ids=new Set();
  for(const a of current.accounts){
   if(!a||typeof a!=='object'||!saneText(a.id,100)||ids.has(a.id))throw Error('現行口座IDが不正・重複しています。復元を保留し元rawを保全してください');
   ids.add(a.id);
  }
  for(const p of current.positions)if(!p||typeof p!=='object'||!ids.has(p.account))throw Error('現行建玉の口座が不明です。復元を保留し元rawを保全してください');
  const carry=new Set();
  for(const a of current.accounts){
   const owned=current.positions.filter(p=>p.account===a.id);
   const possiblyCredit=owned.some(p=>p.kind!=='cash');
   if(possiblyCredit||!Credit.creditReconciliation(a,[]).valid||Credit.isDatedZeroEvidence(a.reconciliationEvidence))carry.add(a.id);
  }
  return carry;
 }
 function prepare(s,currentPortfolio){
  check(s);
  const carry=currentCreditCarryIds(currentPortfolio);
  const restored={...s.portfolio,accounts:s.portfolio.accounts.map(a=>({...a,...(carry.has(a.id)?{creditHistoryRequired:true}:{}),reconciledAt:null,reconciliationEvidence:Credit.isDatedZeroEvidence(a.reconciliationEvidence)?{...a.reconciliationEvidence,count:0,principal:0}:null,marginUpdatedAt:null})),positions:s.portfolio.positions.map(p=>({...p,updatedAt:null,quoteObservedAt:null,quoteSource:null}))};
  const result=Period.restored(restored),history=History.check(result);if(!history.valid)throw Error(history.reason);
  return {[PORTFOLIO_KEY]:JSON.stringify(result),[SETTINGS_KEY]:s.settings===null||s.settings===undefined?null:JSON.stringify(s.settings)};
 }
 function restore(storage,s){
  check(s);
  const before=new Map([[PORTFOLIO_KEY,storage.getItem(PORTFOLIO_KEY)],[SETTINGS_KEY,storage.getItem(SETTINGS_KEY)]]);
  let current=null;
  if(before.get(PORTFOLIO_KEY)!==null){
   try{current=JSON.parse(before.get(PORTFOLIO_KEY));if(!current)throw Error('empty');}catch{throw Error('現行口座データを読めません。復元を保留し元rawを保全してください');}
  }
  const changes=prepare(s,current);
  const apply=(key,value)=>value===null?storage.removeItem(key):storage.setItem(key,value);
  const afterPortfolio=changes[PORTFOLIO_KEY],afterSettings=changes[SETTINGS_KEY];
  try{
   apply(PORTFOLIO_KEY,afterPortfolio);
   // null means no settings in the backup. Do not keep stale settings.
   apply(SETTINGS_KEY,afterSettings);
   if(storage.getItem(PORTFOLIO_KEY)!==afterPortfolio||storage.getItem(SETTINGS_KEY)!==afterSettings)throw Error('復元結果の読み戻しに失敗しました');
  }catch(e){
   let rollbackError=null;
   for(const [k,v] of before)try{apply(k,v);}catch(err){rollbackError=err;}
   if(rollbackError)throw Error('復元に失敗し、元データへの復旧も完了していません。再読み込みせず、端末データを保全してください');
   throw Error('復元に失敗したため元データに戻しました：'+e.message);
  }
  return {accounts:s.portfolio.accounts.length,positions:s.portfolio.positions.length};
 }
 return {PORTFOLIO_KEY,SETTINGS_KEY,parseRaw,check,make,prepare,restore};
})();
if(typeof module!=='undefined')module.exports=BackupCore;
