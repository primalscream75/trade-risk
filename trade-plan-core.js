'use strict';
/* Provisional local-only interoperability contract. It does not verify an
   analysis provider, quote, plan profitability, or real orders. */
const TradePlanMoney=typeof module!=='undefined'?require('./risk').money:Risk.money;
const TradePlanCore=(()=>{
 const SCHEMA='trade-risk-plan-v0.1',LIMIT=32768,MAX_RECORDS=100,INTEROP_ID='interop-test-001';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const fail=m=>{throw Error(m);};
 function shape(o,required,optional=[],label='項目'){
  if(!o||typeof o!=='object'||Array.isArray(o)||Object.getPrototypeOf(o)!==Object.prototype)fail(label+'はオブジェクトで指定してください。');
  for(const k of required)if(!own(o,k))fail(label+'の必須項目が欠損：'+k);
  for(const k of Object.keys(o))if(!required.includes(k)&&!optional.includes(k))fail(label+'に未対応項目があります。');
 }
 function string(v,max,label,{nullable=false}={}){
  if(v===null&&nullable)return null;
  if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(v)||v!==v.trim())fail(label+'の文字列を確認してください。');
  return v;
 }
 function id(v,label){if(typeof v!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(v))fail(label+'は英数字と . _ : - の80文字以内。');return v;}
 function enumValue(v,values,label){if(!values.includes(v))fail(label+'が未対応です。');return v;}
 function integer(v,min,max,label){if(!Number.isSafeInteger(v)||v<min||v>max)fail(label+'を確認してください。');return v;}
 function timestamp(v,label){
  const x=typeof v==='string'&&v.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/);
  if(!x)fail(label+'は秒・タイムゾーン付きISO日時が必要です。');
  const [,yr,mo,day,h,m,s,ms,zone]=x, y=+yr;
  if(y<2000||y>2100||+h>23||+m>59||+s>59||+mo<1||+mo>12||+day<1||zone==='-00:00')fail(label+'の日付・時刻を確認してください。');
  const offset=zone==='Z'?0:(+zone.slice(1,3)*60+ +zone.slice(4,6))*(zone[0]==='-'?-1:1);
  if(zone!=='Z'&&(+zone.slice(1,3)>14||+zone.slice(4,6)>59||Math.abs(offset)>840))fail(label+'の時差を確認してください。');
  const local=Date.UTC(y,+mo-1,+day,+h,+m,+s,+(ms||'').padEnd(3,'0')),date=new Date(local);
  if(date.getUTCFullYear()!==y||date.getUTCMonth()!==+mo-1||date.getUTCDate()!==+day)fail(label+'の日付が存在しません。');
  const result=local-offset*60000;if(!Number.isFinite(result)||Date.parse(v)!==result)fail(label+'の時刻が不正です。');
  return result;
 }
 function price(v,label){
  // Use exact decimal strings and the production risk calculator's range.
  if(typeof v!=='string'||!/^(?:0|[1-9]\d*)(?:\.\d{1,4})?$/.test(v)||!TradePlanMoney.storableMoney(v))fail(label+'は円の正の十進文字列（小数4桁まで）で指定してください。');
  return TradePlanMoney.display(TradePlanMoney.decimalTicks(v));
 }
 function nullableStrings(arr,maxCount,maxText,label){
  if(arr===null)return null;
  if(!Array.isArray(arr)||arr.length>maxCount)fail(label+'の配列件数を確認してください。');
  return arr.map(v=>string(v,maxText,label));
 }
 // JSON.parse silently discards duplicate keys. Check all object token names
 // before parsing, including escapes; a bounded scanner rejects deep input.
 function parseText(raw){
  if(typeof raw!=='string'||raw.length>LIMIT||!raw.trim())fail('JSONは32,768文字以内で入力してください。');
  let p=0;
  function ws(){while(/[ \t\r\n]/.test(raw[p]||'')&&p<raw.length)p++;}
  function str(){
   if(raw[p]!=='"')fail('JSON形式が不正です。');
   const begin=p++;
   while(p<raw.length){const c=raw[p++];if(c==='\\'){p++;continue;}if(c==='"'){try{return JSON.parse(raw.slice(begin,p));}catch{fail('JSON文字列が不正です。');}}}
   fail('JSON文字列が閉じていません。');
  }
  function value(depth){
   if(depth>12)fail('JSON階層が深すぎます。');
   ws();const c=raw[p];
   if(c==='"'){str();return;}
   if(c==='{'){
    p++;ws();if(raw[p]==='}'){p++;return;}
    const keys=new Set();
    while(p<raw.length){ws();const k=str();if(keys.has(k))fail('同一JSON内に重複項目があります。');keys.add(k);ws();if(raw[p++]!==':')fail('JSON形式が不正です。');value(depth+1);ws();const next=raw[p++];if(next==='}')return;if(next!==',')fail('JSON形式が不正です。');}
    fail('JSON形式が不正です。');
   }
   if(c==='['){
    p++;ws();if(raw[p]===']'){p++;return;}
    while(p<raw.length){value(depth+1);ws();const next=raw[p++];if(next===']')return;if(next!==',')fail('JSON形式が不正です。');}
    fail('JSON形式が不正です。');
   }
   const m=raw.slice(p).match(/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/);if(!m)fail('JSON値が不正です。');p+=m[0].length;
  }
  value(0);ws();if(p!==raw.length)fail('JSON末尾に余分な情報があります。');
  try{return JSON.parse(raw);}catch{fail('JSON形式が不正です。');}
 }
 function validate(raw,now=Date.now()){
  if(!Number.isFinite(now))fail('端末時刻を確認してください。');
  const p=parseText(raw);
  shape(p,['schema','classification','planId','revision','previousRevision','source','analysisAt','dataAsOf','expiresAt','currency','security','direction','style','theme','method','market','entry','exit','rationale','holdingPeriod','invalidation','events','confidence'],['journalRecordId'],'計画');
  enumValue(p.schema,[SCHEMA],'暫定仕様');enumValue(p.currency,['JPY'],'通貨');
  const classification=enumValue(p.classification,['synthetic','external-unverified'],'データ区分'),planId=id(p.planId,'計画ID'),revision=integer(p.revision,1,1000000,'改訂番号');
  if(revision===1?p.previousRevision!==null:p.previousRevision!==revision-1)fail('前改訂番号が不整合です。');
  shape(p.source,['kind','modelVersion'],[],'分析元');
  const source={kind:enumValue(p.source.kind,['muse-market','muse-security','chatgpt'],'分析元'),modelVersion:string(p.source.modelVersion,80,'分析元バージョン')};
  const analysisAt=timestamp(p.analysisAt,'分析日時'),dataAsOf=timestamp(p.dataAsOf,'データ基準日時'),expiresAt=timestamp(p.expiresAt,'計画有効期限');
  if(dataAsOf>analysisAt||analysisAt>now||expiresAt<=analysisAt)fail('基準日時・分析日時・有効期限の順序が不正です。');
  if(now>=expiresAt)fail('計画の有効期限が切れています。');
  shape(p.security,['code','name'],[],'銘柄');
  if(typeof p.security.code!=='string'||!/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/.test(p.security.code))fail('銘柄コードは半角4文字で指定してください。');
  if(classification==='synthetic'&&p.security.code!=='0000')fail('合成例は架空コード 0000 に限定します。');
  if(classification!=='synthetic'&&p.security.code==='0000')fail('架空コードは合成例だけで使えます。');
  const security={code:p.security.code,name:string(p.security.name,60,'銘柄名')};
  const direction=enumValue(p.direction,['long','short','cash'],'売買区分'),style=enumValue(p.style,['day','swing'],'保有区分');
  if(!Array.isArray(p.theme)||!p.theme.length||p.theme.length>8)fail('主・関連テーマは1〜8項目で指定してください。');
  const theme=p.theme.map(x=>string(x,40,'テーマ'));
  if(theme.some(x=>x!==x.normalize('NFKC')||/[、,，]/.test(x)||x==='未分類'||x==='__custom__')||new Set(theme).size!==theme.length||theme.join('、').length>240)fail('テーマは正規化済みの重複なし・未分類なしで指定してください。');
  const method=string(p.method,80,'手法');
  let market=null;
  if(p.market!==null){
   shape(p.market,['regime','score'],[],'地合い');
   let score=null;
   if(p.market.score!==null){
    shape(p.market.score,['value','min','max'],[],'分析元スコア');
    const {value,min,max}=p.market.score;
    if(![value,min,max].every(v=>typeof v==='number'&&Number.isFinite(v))||min>=max||value<min||value>max)fail('分析元スコアの値と尺度が不正です。');
    score={value,min,max};
   }
   market={regime:string(p.market.regime,80,'地合い'),score};
  }
  shape(p.entry,['price','condition'],[],'エントリー');
  const entry={price:price(p.entry.price,'建値候補'),condition:string(p.entry.condition,600,'成立条件')};
  shape(p.exit,['stop','targets'],[],'出口');
  const stop=price(p.exit.stop,'撤退候補');
  if(!Array.isArray(p.exit.targets)||p.exit.targets.length>5)fail('利確候補は0〜5件で指定してください。');
  const targets=p.exit.targets.map(v=>price(v,'利確候補'));
  const e=TradePlanMoney.decimalTicks(entry.price),s=TradePlanMoney.decimalTicks(stop);
  if(direction==='short'?s<=e:s>=e)fail('売買方向と撤退候補の上下関係が矛盾しています。');
  if(targets.some(v=>direction==='short'?TradePlanMoney.decimalTicks(v)>=e:TradePlanMoney.decimalTicks(v)<=e)||new Set(targets).size!==targets.length)fail('利確候補の上下関係または重複を確認してください。');
  const rationale=string(p.rationale,1200,'投資根拠'),holdingPeriod=string(p.holdingPeriod,100,'予定保有期間',{nullable:true}),invalidation=string(p.invalidation,600,'否定条件'),events=nullableStrings(p.events,10,200,'決算・重要予定');
  const confidence=string(p.confidence,160,'分析元の信頼性',{nullable:true});
  const out={schema:SCHEMA,classification,planId,revision,previousRevision:p.previousRevision,source,analysisAt:new Date(analysisAt).toISOString(),dataAsOf:new Date(dataAsOf).toISOString(),expiresAt:new Date(expiresAt).toISOString(),currency:'JPY',security,direction,style,theme,method,market,entry,exit:{stop,targets},rationale,holdingPeriod,invalidation,events,confidence};
  if(own(p,'journalRecordId'))out.journalRecordId=p.journalRecordId===null?null:id(p.journalRecordId,'参照元分析記録ID');
  if(planId===INTEROP_ID&&!isInteropPlan(out))fail('相互試験用の予約IDは固定合成例・改訂1以外に使用できません。');
  return out;
 }
 function identity(plan){return plan.planId+'#'+plan.revision;}
 function canonical(plan){return JSON.stringify(plan);}
 function classify(plan,records){
  if(!Array.isArray(records)||records.length>MAX_RECORDS)fail('計画一覧の件数が上限を超えています。');
  const group=records.filter(r=>r.plan.planId===plan.planId),same=group.find(r=>r.plan.revision===plan.revision);
  if(same){if(canonical(same.plan)!==canonical(plan))fail('同じ計画ID・改訂番号の内容が衝突しました。');return 'duplicate';}
  if(records.length>=MAX_RECORDS)fail('計画一覧は100件までです。');
  if(group.length){
   const previous=group.reduce((a,b)=>a.plan.revision>b.plan.revision?a:b).plan;
   if(plan.revision!==previous.revision+1||plan.previousRevision!==previous.revision)fail('改訂の前版が未登録または最新版ではありません。');
   if(plan.security.code!==previous.security.code||plan.direction!==previous.direction||plan.classification!==previous.classification||plan.source.kind!==previous.source.kind)fail('銘柄・方向・区分・分析元が変わる場合は新しい計画IDを使用してください。');
   if(Date.parse(plan.analysisAt)<Date.parse(previous.analysisAt)||Date.parse(plan.dataAsOf)<Date.parse(previous.dataAsOf))fail('改訂の分析日時・基準日時が前版より古くなっています。');
  }else if(plan.revision!==1)fail('前改訂がこのセッションにありません。');
  return 'new';
 }
 function preview(raw,records=[],now=Date.now()){const plan=validate(raw,now);return {plan,canonical:canonical(plan),status:classify(plan,records)};}
 function register(raw,records,previewToken,confirmed,now=Date.now()){
  if(confirmed!==true)fail('現在の明示確認が必要です。');
  const next=preview(raw,records,now);
  if(next.canonical!==previewToken)fail('読込内容が変わりました。再プレビューしてください。');
  if(next.status==='duplicate')return {records:[...records],status:'duplicate',record:records.find(r=>identity(r.plan)===identity(next.plan))};
  const record=Object.freeze({plan:deepFreeze(next.plan),registeredAt:new Date(now).toISOString(),executionStatus:'unverified',fills:null,settlements:null});
  return {records:[...records,record],status:'new',record};
 }
 function deepFreeze(value){if(value&&typeof value==='object'){for(const v of Object.values(value))deepFreeze(v);Object.freeze(value);}return value;}
 function toPretrade(record,account,target,now=Date.now()){
  if(!record||record.executionStatus!=='unverified')fail('登録済み計画を確認してください。');
  const p=validate(canonical(record.plan),now);
  if(p.classification==='synthetic'&&account)fail('合成例は口座なしの簡易試算に限定します。');
  if(typeof account!=='string')fail('端末内の口座選択を確認してください。');
  if(target!==null&&!p.exit.targets.includes(target))fail('本人が選択した利確候補を確認してください。');
  return {identity:identity(p),planId:p.planId,revision:p.revision,analysisAt:p.analysisAt,dataAsOf:p.dataAsOf,expiresAt:p.expiresAt,classification:p.classification,account,securityCode:p.security.code,direction:p.direction,entry:p.entry.price,stop:p.exit.stop,theme:p.theme.join('、'),target,condition:p.entry.condition,invalidation:p.invalidation};
 }
 function snapshot(records,now=Date.now()){
  return JSON.stringify({schema:'trade-risk-plan-session-v0.1',exportedAt:new Date(now).toISOString(),scope:'unverified-local-plan-records-only',records},null,2)+'\n';
 }
 function demo(now=Date.now()){
  const dt=x=>new Date(x).toISOString();
  return JSON.stringify({schema:SCHEMA,classification:'synthetic',planId:'demo-'+Math.trunc(now),revision:1,previousRevision:null,source:{kind:'chatgpt',modelVersion:'demo-v1'},analysisAt:dt(now-60000),dataAsOf:dt(now-120000),expiresAt:dt(now+3600000),currency:'JPY',security:{code:'0000',name:'架空銘柄'},direction:'long',style:'day',theme:['検証'],method:'合成デモ',market:null,entry:{price:'1000',condition:'架空の条件が成立した場合のみ'},exit:{stop:'950',targets:['1100']},rationale:'合成例。実取引・分析結果ではない。',holdingPeriod:'当日',invalidation:'架空の撤退条件',events:null,confidence:null},null,2);
 }
 // Only the fixed, non-personal synthetic fixture may use this public
 // correlation ID.  The normal plan validator still enforces actual expiry.
 function interopDemo(now=Date.now()){
  const p=JSON.parse(demo(now));p.planId=INTEROP_ID;p.source={kind:'muse-security',modelVersion:'interop-fixture-v1'};p.method='相互試験合成例';p.rationale='固定架空例。Muse実分析・実取引ではない。';
  return JSON.stringify(p,null,2);
 }
 function isInteropPlan(p){
  if(!p||p.planId!==INTEROP_ID||p.classification!=='synthetic'||p.revision!==1)return false;
  const anchor=Date.parse(p.analysisAt)+60000;if(!Number.isFinite(anchor))return false;
  try{return JSON.stringify(p)===JSON.stringify(JSON.parse(interopDemo(anchor)));}catch{return false;}
 }
 return {SCHEMA,LIMIT,INTEROP_ID,preview,register,toPretrade,snapshot,demo,interopDemo,isInteropPlan,identity,parseStrict:parseText};
})();
if(typeof module!=='undefined')module.exports=TradePlanCore;
