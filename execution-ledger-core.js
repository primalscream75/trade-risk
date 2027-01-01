'use strict';
// Synthetic executions only. No financial records or orders are persisted or inferred.
const ExecutionLedger=(()=>{
 const I=typeof module==='object'&&module.exports?require('./local-settlement-import-core'):LocalSettlementImport;
 const F=['orderId','executionId','time','code','product','action','side','qty','price','fee'];
 const A=['A','B','C','D'],K=['cash','margin-long','margin-short'],E=['open','close'],S=['buy','sell'];
 const SAMPLE='注文ID,約定ID,約定日時,銘柄コード,商品区分,取引区分,売買,株数,約定単価,明示費用\nord1,fill1,2026-12-01T09:01:00+09:00,0001,margin-long,open,buy,100,1000.125,10\nord1,fill2,2026-12-01T09:02:00+09:00,0001,margin-long,open,buy,200,1001.250,20\nord2,fill3,2026-12-01T09:03:00+09:00,0001,margin-long,close,sell,100,1050,10';
 const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
 const day=s=>typeof s==='string'&&/^20\d{2}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function timestamp(s){
  // Explicit offset only; restrict supported input to source-confirmed UTC/JST.
  if(typeof s!=='string'||!/^20\d{2}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|\+09:00)$/.test(s)||!day(s.slice(0,10)))throw Error('日時不正・UTC/JST明示が必要');
  const v=Date.parse(s);if(!Number.isFinite(v))throw Error('日時不正');return v;
 }
 const jst=t=>new Date(t+32400000).toISOString().slice(0,10);
 function integer(v,max,allowZero=false){if(typeof v!=='string'||!(/^(0|[1-9]\d*)$/).test(v)||v.length>18)throw Error('数量・件数不正');const n=BigInt(v);if(n>max||(!allowZero&&n===0n))throw Error('数量・件数範囲外');return n;}
 function money(s,allowZero=false){if(typeof s!=='string'||!/^(0|[1-9]\d{0,17})(\.\d{1,3})?$/.test(s))throw Error('円金額・価格は明示小数3桁まで');const [a,b='']=s.split('.');const x=BigInt(a)*1000n+BigInt(b.padEnd(3,'0'));if(!allowZero&&x===0n)throw Error('価格は正の値');return x;}
 const fmt=v=>String(v/1000n)+'.'+String(v%1000n).padStart(3,'0');
 function preview(data,c,now=Date.now()){
  if(!data||!c||!A.includes(c.account)||c.sourceKind!=='synthetic'||c.confirm!==true||!Number.isFinite(now))throw Error('架空資料・口座・定義を確認してください');
  if(!day(c.from)||!day(c.to)||c.from>c.to||c.to>jst(now))throw Error('日本時間の照合期間不正');
  if(!Array.isArray(data.rows)||!data.rows.length||data.rows.length>5000)throw Error('1〜5000件の架空資料のみ');
  const idx=F.map(k=>c.mapping?.[k]);
  if(idx.some(i=>!Number.isInteger(i)||i<0||i>=data.header.length)||new Set(idx).size!==F.length)throw Error('必要列を重複なく明示選択');
  const expected={count:integer(c.count,5000n),qty:integer(c.qty,5000000000000n),amount:money(c.amount),fee:money(c.fee,true)};
  const ids=new Set(),orders=new Map(),rows=[],errors=[];let qty=0n,amount=0n,fee=0n;
  for(let i=0;i<data.rows.length;i++){
   const r=data.rows[i],get=k=>r[c.mapping[k]];
   try{
    const orderId=get('orderId'),executionId=get('executionId'),time=get('time'),code=get('code'),product=get('product'),action=get('action'),side=get('side');
    if(!id(orderId)||!id(executionId)||ids.has(executionId))throw Error('約定ID欠落・不正・口座内重複');ids.add(executionId);
    const t=timestamp(time),d=jst(t);
    if(t>now||d<c.from||d>c.to)throw Error('未来または対象期間外の約定');
    if(!/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/.test(code)||code==='0000')throw Error('銘柄コード不正（予約0000不可）');
    if(!K.includes(product)||!E.includes(action)||!S.includes(side))throw Error('未対応の種別・取引区分・売買方向（現引・現渡等不可）');
    if(product==='cash'&&action!=='open')throw Error('現物売は未対応');
    if(side!==((product==='margin-short')===(action==='open')?'sell':'buy'))throw Error('商品・新規決済・売買方向の矛盾');
    const orderKey=JSON.stringify([code,product,action,side]);if(orders.has(orderId)&&orders.get(orderId)!==orderKey)throw Error('同注文IDの項目不一致');orders.set(orderId,orderKey);
    const q=integer(get('qty'),999999999n),p=money(get('price')),f=money(get('fee'),true);
    qty+=q;amount+=q*p;fee+=f;
    rows.push({account:c.account,orderId,executionId,time:new Date(t).toISOString(),sourceTime:time,code,product,action,side,qty:q.toString(),priceYen:fmt(p),grossYen:fmt(q*p),declaredFeeYen:fmt(f)});
   }catch(e){errors.push({row:i+2,reason:e.message});}
  }
  const count=BigInt(data.rows.length),complete=errors.length===0&&count===expected.count&&qty===expected.qty&&amount===expected.amount&&fee===expected.fee;
  return {account:c.account,readCount:Number(count),orderCount:complete?orders.size:null,qty:complete?qty.toString():null,grossYen:complete?fmt(amount):null,declaredFeeYen:complete?fmt(fee):null,arithmeticMatches:complete,errors,countMatches:count===expected.count,qtyMatches:errors.length===0&&qty===expected.qty,amountMatches:errors.length===0&&amount===expected.amount,feeMatches:errors.length===0&&fee===expected.fee,rows:complete?rows:[],brokerVerified:false,sourceComplete:false,feeComplete:false,mayApply:false,realizedNetPnl:null,planLink:null};
 }
 // Like RC54 local holdings, compare decoded header tokens exactly in
 // original order. The interpreter choice is an extra condition. No
 // external input or source values participate in the reusable profile.
 function matchingProfile(data,p,encoding){
  if(!p||!['utf-8','shift_jis'].includes(encoding)||p.encoding!==encoding||!p.mapping||!Array.isArray(data?.header))return false;
  const H=typeof module==='object'&&module.exports?require('./local-holdings-core'):LocalHoldings;
  if(!H.matchingProfile(data,p))return false;
  const idx=F.map(k=>p.mapping[k]);
  return Object.keys(p.mapping).length===F.length&&idx.every(i=>Number.isInteger(i)&&i>=0&&i<data.header.length)&&new Set(idx).size===F.length;
 }
 function previewWithProfile(data,c,encoding,now=Date.now()){
  const report=preview(data,c,now);
  if(!['utf-8','shift_jis'].includes(encoding))throw Error('解釈文字コード未確認');
  const profile=report.arithmeticMatches?{header:[...data.header],encoding,mapping:Object.fromEntries(F.map(k=>[k,c.mapping[k]]))}:null;
  return {report,profile};
 }
 return {F,SAMPLE,decode:I.decode,inspect:I.inspect,preview,matchingProfile,previewWithProfile};
})();
if(typeof module==='object'&&module.exports)module.exports=ExecutionLedger;
