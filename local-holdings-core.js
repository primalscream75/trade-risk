'use strict';
// One anonymous account, explicit source semantics, preview only.
const LocalHoldings=(()=>{
 const Import=typeof module==='object'&&module.exports?require('./local-settlement-import-core'):LocalSettlementImport;
 const K=['cash','long','short'], F=['security','kind','qty','entry','current'];
 const SAMPLE='銘柄コード,種類,株数,取得単価,評価単価\n0001,現物,100,1200.5,1250.5\n0002,信用買,200,1500,1450\n0003,信用売,300,700,680';
 const money=s=>{if(typeof s!=='string'||!/^(0|[1-9]\d{0,7})(\.\d{1,3})?$/.test(s))throw Error('価格は正の円数値（小数3桁まで）');const [a,b='']=s.split('.');const v=BigInt(a)*1000n+BigInt(b.padEnd(3,'0'));if(v<=0n)throw Error('価格は正の数値');return v;};
 const qty=s=>{if(typeof s!=='string'||!/^[1-9]\d{0,8}$/.test(s))throw Error('株数は正の整数');return BigInt(s);};
 const count=s=>{if(typeof s!=='string'||! /^(0|[1-9]\d{0,3})$/.test(s)||Number(s)>5000)throw Error('原資料の区分別件数を確認');return Number(s);};
 const str=v=>{const sign=v<0n?'-':'';if(v<0n)v=-v;return sign+(v/1000n).toString()+'.'+(v%1000n).toString().padStart(3,'0');};
 // Source reference = gross market value (positive for short), never equity, P&L or margin.
 function reference(v){
  if(v===undefined||v==='')return null;
  if(typeof v!=='string'||v.length>34||!/^(?:(?:0|[1-9]\d*)|(?:[1-9]\d{0,2}(?:,\d{3})+))(?:\.\d{1,3})?$/.test(v))throw Error('原資料の時価総額は0以上・円単位・小数3桁まで。比較できない場合は空欄にしてください');
  const [a,b='']=v.replace(/,/g,'').split('.');return BigInt(a)*1000n+BigInt(b.padEnd(3,'0'));
 }
 function preview(data,c){
  if(!data||!c||!['A','B','C','D'].includes(c.account)||!['aggregate','detail'].includes(c.mode)||!['demo','anonymous'].includes(c.sourceKind)||c.confirm!==true)throw Error('匿名1口座・対象範囲・明細単位を確認してください');
  const fields=[...F,...(c.mode==='detail'?['lot']:[])],idx=fields.map(k=>c.mapping?.[k]);
  if(idx.some(i=>!Number.isInteger(i)||i<0||i>=data.header.length)||new Set(idx).size!==idx.length)throw Error('必要列を重複なく選択してください');
  const labels=K.map(k=>c.labels?.[k]);if(labels.some(v=>typeof v!=='string'||!v.trim())||new Set(labels).size!==3)throw Error('現物・信用買・信用売の元表記を区別してください');
  const expected=Object.fromEntries(K.map(k=>[k,count(c.counts?.[k])]));
  const now=Object.fromEntries(K.map(k=>[k,{read:0,accepted:0,notional:0n,principal:0n,pnl:0n}]));
  const errors=[],parsed=[],seen=new Map();
  for(let i=0;i<data.rows.length;i++){
   const get=k=>data.rows[i][c.mapping[k]];
   try{
    const security=get('security'),kind=K[labels.indexOf(get('kind'))];if(!kind)throw Error('未確認の売買区分');now[kind].read++;
    if(!/^[0-9A-Z]{4}$/.test(security))throw Error('銘柄コード不正');
    const lot=c.mode==='detail'?get('lot'):null;if(c.mode==='detail'&&!/^[A-Za-z0-9_-]{1,80}$/.test(lot))throw Error('原資料の明細IDが必要');
    const key=JSON.stringify([security,kind,lot]);seen.set(key,(seen.get(key)||0)+1);
    const q=qty(get('qty')),entry=money(get('entry')),current=money(get('current'));
    parsed.push({row:i+2,key,security,kind,lot,qty:q,entry,current});
   }catch(e){errors.push({row:i+2,reason:e.message});}
  }
  const candidates=[];
  for(const r of parsed){if(seen.get(r.key)!==1){errors.push({row:r.row,reason:'同一銘柄・区分・明細ID重複（全該当行保留）'});continue;}
   const s=now[r.kind];s.accepted++;s.notional+=r.current*r.qty;s.principal+=r.entry*r.qty;s.pnl+=(r.current-r.entry)*r.qty*(r.kind==='short'?-1n:1n);
   candidates.push({security:r.security,kind:r.kind,lot:r.lot,qty:r.qty.toString(),entry:str(r.entry),current:str(r.current)});
  }
  const groups=K.map(k=>{
   const g=now[k],ref=reference(c.referenceNotional?.[k]),complete=errors.length===0&&g.read===expected[k]&&g.accepted===expected[k];
   const delta=ref===null||!complete?null:g.notional-ref;
   return {kind:k,expected:expected[k],read:g.read,accepted:g.accepted,notionalYen:str(g.notional),entryNotionalYen:str(g.principal),unrealizedBeforeCostsYen:str(g.pnl),
    referenceYen:ref===null?null:str(ref),deltaYen:delta===null?null:str(delta),
    valueCheck:ref===null?'missing':!complete?'incomplete':delta===0n?'equal':'different'};
  });
  const countMatched=errors.length===0&&groups.every(g=>g.read===g.expected&&g.accepted===g.expected);
  const matched=countMatched&&!groups.some(g=>g.valueCheck==='different');
  return {schema:'trade-risk-holdings-preview-v1',account:c.account,sourceKind:c.sourceKind,mode:c.mode,countMatched,matched,sourceComplete:false,brokerVerified:false,priceFreshness:'unknown',mayApply:false,rows:data.rows.length,groups,errors:errors.sort((a,b)=>a.row-b.row),candidates};
 }
 // A format profile carries column indices and category labels only. Never copies account, rows or totals.
 function makeProfile(data,c){
  const r=preview(data,c);if(!r.matched||c.sourceKind!=='anonymous')throw Error('匿名資料の件数照合後に書式を再利用できます');
  const fields=[...F,...(c.mode==='detail'?['lot']:[])];
  return {header:[...data.header],mode:c.mode,mapping:Object.fromEntries(fields.map(k=>[k,c.mapping[k]])),labels:Object.fromEntries(K.map(k=>[k,c.labels[k]]))};
 }
 function matchingProfile(data,p){
  if(!data||!p||!Array.isArray(p.header)||p.header.length!==data.header.length||p.header.some((h,i)=>h!==data.header[i]))return false;
  return true;
 }
 return {makeProfile,matchingProfile,SAMPLE,decode:Import.decode,inspect:Import.inspect,preview};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LocalHoldings;
