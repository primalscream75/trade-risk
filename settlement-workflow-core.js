'use strict';
// Read-only analysis of one explicitly reconciled local CSV sample.
// All totals are exact integer yen; rate and mean are descriptive statistics.
const SettlementWorkflow=(()=>{
 const MAX=100000000000n;
 const A=['A','B','C','D'];
 const purposes={close:'引け後の振り返り（16:00）',week:'週間レビュー',month:'月間レビュー',range:'取込全期間の比較（明示選択）'};
 const day=s=>typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const money=v=>typeof v==='bigint'&&v>=-MAX&&v<=MAX;
 function validate(r){
  if(!r||r.arithmeticMatches!==true||r.excluded!==0||r.countResidual!==0||r.netResidual!==0n||r.residualRows!==0||!['demo','anonymous'].includes(r.sourceKind)||!['net','separate'].includes(r.mode)||!A.includes(r.account)||!day(r.from)||!day(r.to)||!day(r.asOf)||r.from>r.to||r.to>r.asOf)
   throw Error('元資料との件数・費用後合計・必要な費用内訳の照合が一致した候補だけを集計します。');
  const rows=r.candidates;
  if(!Array.isArray(rows)||rows.length<1||rows.length>5000||[r.total,r.expectedCount,r.readNetCount,r.accepted].some(n=>n!==rows.length))throw Error('明細件数が一致しません。');
  let total=0n;const ids=new Set();
  for(const x of rows){
   if(!x||x.account!==r.account||typeof x.id!=='string'||!/^[-A-Za-z0-9_]{1,80}$/.test(x.id)||ids.has(x.id)||!day(x.date)||x.date<r.from||x.date>r.to||typeof x.security!=='string'||!/^[0-9A-Z]{4}$/.test(x.security)||!['long','short'].includes(x.side)||!money(x.net))throw Error('口座・明細・期間・損益を再確認してください。');
   if(r.mode==='separate'){
    if(!money(x.gross)||typeof x.costs!=='bigint'||x.costs<0n||x.costs>MAX*3n||x.gross-x.costs!==x.net)throw Error('費用内訳が一致しません。');
   }else if(x.gross!==null||x.costs!==null)throw Error('費用控除済みの定義が一致しません。');
   ids.add(x.id);total+=x.net;
  }
  if(total!==r.candidateNet)throw Error('費用後合計が一致しません。');
  return rows;
 }
 const mean=(n,d)=>d?Number(n)/d:null;
 function summarize(rows,mode){
  let net=0n,profit=0n,loss=0n,gross=0n,costs=0n,wins=0,losses=0,flat=0;
  for(const x of rows){
   net+=x.net;
   if(x.net>0n){wins++;profit+=x.net;}else if(x.net<0n){losses++;loss-=x.net;}else flat++;
   if(mode==='separate'){gross+=x.gross;costs+=x.costs;}
  }
  return {n:rows.length,netYen:String(net),grossYen:mode==='separate'?String(gross):null,costsYen:mode==='separate'?String(costs):null,
   profitYen:String(profit),lossYen:String(loss),wins,losses,flat,
   winRate:rows.length?wins/rows.length:null,avgWinYen:mean(profit,wins),avgLossYen:mean(loss,losses),
   avgNetPerSettlementYen:mean(net,rows.length),profitFactor:loss>0n?Number(profit)/Number(loss):null};
 }
 function monday(s){const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
 function groups(rows,key,mode){
  const map=new Map();for(const x of rows){let k=key(x);if(!map.has(k))map.set(k,[]);map.get(k).push(x);}
  return [...map].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,value])=>({key,...summarize(value,mode)}));
 }
 function build(r,purpose){
  if(!Object.hasOwn(purposes,purpose))throw Error('分析用途を選択してください。');
  // Reconcile the *whole* input before separating time periods. Do not borrow later rows or claim zero on no observations.
  const allRows=validate(r), requestedFrom=purpose==='close'?r.to:purpose==='week'?monday(r.to):purpose==='month'?r.to.slice(0,7)+'-01':r.from;
  const from=requestedFrom>r.from?requestedFrom:r.from;
  const rows=allRows.filter(x=>x.date>=from&&x.date<=r.to);
  if(!rows.length)throw Error('対象期間 '+from+'〜'+r.to+' に決済明細がありません。取引なし・損益0円とは判定できません。全取込期間と終了日を確認してください。');
  const scope={anchorDate:r.to,anchorMeaning:'selected-import-end-date-not-necessarily-today',requestedFrom,through:r.to,availableFrom:from,
   inputStartsAfterRequested:r.from>requestedFrom,recordsIncluded:rows.length,outsidePeriodCount:allRows.length-rows.length};
  const summary=summarize(rows,r.mode);
  const byDay=groups(rows,x=>x.date,r.mode);
  let cumulative=0n,peak=0n,dd=0n;
  for(const d of byDay){cumulative+=BigInt(d.netYen);if(cumulative>peak)peak=cumulative;const decline=peak-cumulative;if(decline>dd)dd=decline;}
  const periodGroup=(purpose==='close'||purpose==='range')?'day':purpose==='week'?'monday-week':'calendar-month';
  const intervals=periodGroup==='day'?byDay:groups(rows,x=>purpose==='week'?monday(x.date):x.date.slice(0,7),r.mode);
  const sides=groups(rows,x=>x.side,r.mode);
  const securities=groups(rows,x=>x.security,r.mode).sort((a,b)=>{const abs=s=>{const n=BigInt(s.netYen);return n<0n?-n:n;};return abs(a)>abs(b)?-1:abs(a)<abs(b)?1:a.key.localeCompare(b.key);});
  return {format:'trade-risk-settlement-analysis-v2',purpose,account:r.account,sourceKind:r.sourceKind,from,to:r.to,asOf:r.asOf,scope,inputRange:{from:r.from,to:r.to},
   feeMode:r.mode,arithmeticMatches:true,brokerVerified:false,sourceComplete:false,unit:'settlement-row-not-round-trip-trade',summary,
   observedDailyRealizedDrawdownYen:String(dd),periodGroup,periods:intervals.slice(-31),omittedPeriods:Math.max(0,intervals.length-31),
   sides,securities:securities.slice(0,20),omittedSecurities:Math.max(0,securities.length-20),
   limitations:['同一匿名口座・入力資料・表示対象期間のみ。基準日は指定された取込終了日で今日とは限らない。算術照合一致は証券会社の真正性・全件性を保証しない。','決済明細単位。分割決済は別明細になり得る。勝率・過去平均は取引手法の期待値ではない。','費用控除後・税引前という本人指定の定義。費用内訳未確認時はnull。','日別確定損益累積のピークからの低下額。含み損益・資産移動・場中の口座ドローダウンは未計測。','手法・テーマ・地合い・見送り・約定後の値動きは未連携。収益改善の実証なし。']};
 }
 function text(r,purpose,now=Date.now()){
  if(!Number.isFinite(now))throw Error('出力時刻を確認してください。');
  const report=build(r,purpose);report.generatedAt=new Date(now).toISOString();
  return '株トレード防衛｜'+purposes[purpose]+'\n'+(report.sourceKind==='demo'?'合成例（実績ではありません）。':'本人選択の匿名資料（全件性・真正性は未確認）。')+'\n範囲外の明細・未収録期間を推定せず、基準日と資料の範囲を明記してください。以下の集計対象・明細数・制約を確認し、利益・損失の傾向、追加確認が必要なデータ、検証可能な改善仮説を整理してください。欠落・小標本から因果や期待値を断定せず、既存の投資プロジェクトのルールを参照してください。\n'+JSON.stringify(report,null,2);
 }
 return {build,text};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SettlementWorkflow;
