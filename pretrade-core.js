'use strict';
const PretradeQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const PretradeThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
/* Pre-trade risk budget calculator. No advice, broker margin confirmation or live data. */
const PretradeCore=(()=>{
 const finitePositive=v=>Number.isFinite(v)&&v>0;
 const numeric=v=>v===null||v===undefined||typeof v==='boolean'||(typeof v==='string'&&v.trim()==='')?NaN:Number(v);
 const positiveInt=v=>Number.isSafeInteger(v)&&v>0;
 const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
 const within=(x,limit)=>finitePositive(x)&&x<=limit;
 function standalone(order){
  const entry=numeric(order.entry),stop=numeric(order.stop),qty=numeric(order.qty),lotSize=numeric(order.lotSize??100),shock=numeric(order.shock??10),direction=order.direction;
  const reasons=[];
  const valid=finitePositive(entry)&&finitePositive(stop)&&positiveInt(qty)&&['long','short','cash'].includes(direction)&&(direction==='short'?stop>entry:stop<entry);
  if(!valid)reasons.push('建値・株数・撤退方向を確認してください');
  if(!positiveInt(lotSize)||qty%lotSize!==0)reasons.push('株数は売買単位の整数倍にしてください');
  if(!Number.isFinite(shock)||shock<0||shock>99)reasons.push('逆行率は0〜99%で入力してください');
  const notional=valid?entry*qty:null,newRisk=valid?Math.abs(entry-stop)*qty:null;
  if(valid&&(!Number.isFinite(notional)||!Number.isFinite(newRisk)))reasons.push('金額が計算範囲を超えています');
  const raw=order.lossBudget,hasBudget=raw!==undefined&&raw!==null&&String(raw).trim()!=='',lossBudget=hasBudget?numeric(raw):null;
  if(hasBudget&&!finitePositive(lossBudget))reasons.push('今回の許容損失額は正の数で入力してください');
  const per=valid?Math.abs(entry-stop):null;
  function cap(cost){if(reasons.length||!hasBudget||!finitePositive(cost))return null;let n=Math.floor(lossBudget/cost/lotSize)*lotSize;if(!Number.isSafeInteger(n)||n<0)return null;if(n*cost>lossBudget)n=Math.max(0,n-lotSize);return n;}
  const gapRate=numeric(order.gapRate??5),gapValid=valid&&Number.isFinite(gapRate)&&gapRate>=0&&gapRate<=99;
  const gapPer=gapValid?Math.abs(entry-stop*(1+(direction==='short'?1:-1)*gapRate/100)):null;
  const gapLoss=gapValid?gapPer*qty:null;
  return {status:reasons.length?'invalid':'standalone',standalone:true,complete:false,reasons,newRisk,notional,stopRate:valid?per/entry*100:null,lossBudget:hasBudget&&finitePositive(lossBudget)?lossBudget:null,standaloneCap:cap(per),standaloneGapCap:cap(gapPer),gapLoss:Number.isFinite(gapLoss)?gapLoss:null,newShock:valid&&shock>=0&&shock<=99?notional*shock/100:null,shock,lotSize,warning:'注文単体の参考試算。口座・保有建玉・信用余力・維持率は未判定。費用と実約定は別途確認。'};
 }
 function assess(accounts,positions,order,now=Date.now()){
  if(!Array.isArray(accounts)||!Array.isArray(positions)||!order)throw Error('口座データが不正です');
  if(!order.account)return standalone(order);
  const a=accounts.find(x=>x.id===order.account);
  if(!a)return {status:'unavailable',reasons:['取引口座を選択してください']};
  const entry=numeric(order.entry),stop=numeric(order.stop),qty=numeric(order.qty);
  const direction=order.direction,theme=String(order.theme||'').trim(),lotSize=numeric(order.lotSize??100),shock=numeric(order.shock??10);
  const selectedThemes=PretradeThemeTags.list(theme),themeRisks=new Map(selectedThemes.map(t=>[t,0]));
  const reasons=[];
  const validOrder=finitePositive(entry)&&finitePositive(stop)&&positiveInt(qty)&&['long','short','cash'].includes(direction)&&(direction==='short'?stop>entry:stop<entry);
  if(validOrder&&(!Number.isFinite(entry*qty)||!Number.isFinite(Math.abs(entry-stop)*qty)))reasons.push('新規注文の金額が計算範囲を超えています');
  if(!validOrder)reasons.push('新規注文の価格・株数・撤退方向を確認してください');
  if(!selectedThemes.length)reasons.push('銘柄テーマを入力してください');
  if(!positiveInt(lotSize)||qty%lotSize!==0)reasons.push('株数は売買単位の整数倍にしてください');
  if(!Number.isFinite(shock)||shock<0||shock>99)reasons.push('逆行率は0〜99%で入力してください');
  const budget=Number(a.equity)*Number(a.limit)/100;
  const themeBudget=Number(a.equity)*Number(a.themeLimit)/100;
  const accountBudgetValid=finitePositive(Number(a.equity))&&within(Number(a.limit),100)&&finitePositive(budget);
  const themeBudgetValid=finitePositive(Number(a.equity))&&within(Number(a.themeLimit),100)&&finitePositive(themeBudget);
  if(!accountBudgetValid)reasons.push('口座の損失予算が未設定・不正です');
  if(!themeBudgetValid)reasons.push('テーマ別の損失予算が未設定・不正です');
  const existing=positions.filter(p=>p.account===a.id);
  if(!existing.length)reasons.push('既存建玉が0件です。保有なしと確認できません');
  const lotGroups=new Map(),seenIds=new Set();
  let collision=false;
  for(const p of existing){
   if(p.id&&seenIds.has(p.id))collision=true;
   if(p.id)seenIds.add(p.id);
   const security=(String(p.code||'').trim()||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||String(p.name||'').trim()).normalize('NFKC').toUpperCase();
   if(!security)continue;
   const k=[p.account,security,p.kind].join('|'),g=lotGroups.get(k)||{aggregate:0,detail:new Set(),repeated:false};
   const lot=String(p.lotKey||'').trim().normalize('NFKC');
   if(!lot)g.aggregate++;
   else {if(g.detail.has(lot))g.repeated=true;g.detail.add(lot);}
   lotGroups.set(k,g);
  }
  for(const g of lotGroups.values())if(g.aggregate>1||g.repeated||(g.aggregate>0&&g.detail.size>0))collision=true;
  if(collision)reasons.push('同一銘柄の集約・明細建玉または明細IDに重複があります。二重計上の可能性があるため要照合');

  let existingRisk=0,themeRisk=0,missing=0,stale=0,unclassified=0;
  for(const p of existing){
   const current=Number(p.current),exit=Number(p.stop),n=Number(p.qty);
   if(!PretradeQuote.fresh(p,now))stale++;
   if(!finitePositive(current)||!positiveInt(n)||!['cash','long','short'].includes(p.kind)){missing++;continue;}
   const distance=p.kind==='short'?exit-current:current-exit;
   if(!finitePositive(exit)||!finitePositive(distance)){missing++;continue;}
   const r=distance*n;
   if(!Number.isFinite(r)||!Number.isFinite(existingRisk+r)){missing++;continue;}
   existingRisk+=r;
   const tags=PretradeThemeTags.list(p.theme);if(!tags.length||tags.includes('未分類'))unclassified++;
   for(const tag of PretradeThemeTags.list(p.theme||'未分類'))if(themeRisks.has(tag))themeRisks.set(tag,themeRisks.get(tag)+r);
  }
  const themeBreakdown=[...themeRisks].map(([name,risk])=>({name,risk})).sort((a,b)=>b.risk-a.risk);themeRisk=themeBreakdown[0]?.risk||0;
  if(missing)reasons.push('既存建玉の撤退価格が未設定・突破済み・不正：'+missing+'件');
  if(unclassified)reasons.push('テーマ未分類の既存建玉：'+unclassified+'件。テーマ集中リスクは未確認');
  if(stale)reasons.push('既存建玉の価格更新（実際の価格時点）が24時間以内と確認できない：'+stale+'件');
  const credit=existing.filter(p=>p.kind==='long'||p.kind==='short');
  // A remaining positive credit balance is evidence of missing credit rows.
  // Cash holdings must not make an incomplete account look fully reconciled.
  const reportedCredit=[a.margin?.principal,a.reconciliationEvidence?.principal,a.reconciliationEvidence?.count].some(v=>finitePositive(numeric(v)));
  if(!credit.length&&reportedCredit)reasons.push('信用建代金または照合記録があるのに信用建玉が未登録です。SBIと照合してください');
  if(credit.length){
   const marginTime=time(a.marginUpdatedAt);
   if(!marginTime||marginTime>now+300000||now-marginTime>=86400000)
    reasons.push('登録されたSBI保証金画面の更新時刻が24時間以内と確認できません');
   const reconciled=time(a.reconciledAt);
   const newest=credit.reduce((n,p)=>Math.max(n,PretradeQuote.latestChange(p)),0);
   if(!reconciled||reconciled>now+300000||now-reconciled>=86400000||(newest&&reconciled<newest))
    reasons.push('SBIの全信用建玉との照合が24時間以内・登録更新後に確認されていません');
   // Old checkboxes from previous app versions carry no count/notional proof.
   // Even a fresh timestamp must not imply the entire SBI position list was checked.
   const evidence=a.reconciliationEvidence;
   const sum=credit.reduce((total,p)=>total+numeric(p.entry)*numeric(p.qty),0);
   const evTime=evidence&&time(evidence.verifiedAt);
   const marginPrincipal=numeric(a.margin?.principal);
   if(!evidence||evidence.source!=='manual-comparison'||evTime!==reconciled||
      evidence.count!==credit.length||!Number.isFinite(sum)||!Number.isFinite(numeric(evidence.principal))||!Number.isFinite(marginPrincipal)||
      !(marginPrincipal>0)||Math.abs(Number(evidence.principal)-sum)>Math.max(1,sum*0.001)||
      Math.abs(marginPrincipal-sum)>Math.max(1,sum*0.001)){
    reasons.push('SBI信用建玉の明細件数・建代金の照合記録が未確認、または現在の登録建玉と不一致です');
   }
  }
  const orderRisk=validOrder?(direction==='short'?stop-entry:entry-stop)*qty:null;
  const riskPerShare=validOrder?orderRisk/qty:null;
  const total=orderRisk===null?null:existingRisk+orderRisk;
  const remaining=accountBudgetValid?Math.max(0,budget-existingRisk):null;
  const themeRemaining=themeBudgetValid?Math.max(0,themeBudget-themeRisk):null;
  function cap(left){if(!validOrder||!positiveInt(lotSize)||!finitePositive(riskPerShare)||!Number.isFinite(left))return null;let n=Math.floor(left/riskPerShare/lotSize)*lotSize;if(!Number.isSafeInteger(n)||n<0)return null;if(n*riskPerShare>left)n=Math.max(0,n-lotSize);return n;}
  const accountUpperQty=accountBudgetValid?cap(remaining):null;
  const themeUpperQty=themeBudgetValid?cap(themeRemaining):null;
  const upperQty=accountUpperQty!==null&&themeUpperQty!==null?Math.min(accountUpperQty,themeUpperQty):null;
  const exceeds=total!==null&&accountBudgetValid&&total>budget;
  const themeExceeds=orderRisk!==null&&themeBudgetValid&&themeRisk+orderRisk>themeBudget;
  const newShock=validOrder&&Number.isFinite(shock)&&shock>=0&&shock<=99?entry*qty*shock/100:null;
  const invalid=reasons.some(x=>/新規注文|銘柄テーマ|売買単位|逆行率/.test(x));
  const complete=reasons.length===0;
  return {status:invalid?'invalid':exceeds||themeExceeds?'exceeded':!complete?'unverified':'within-budget',
   reasons,account:a.name,existingRisk,newRisk:orderRisk,total,budget:accountBudgetValid?budget:null,remaining,
   themeRisk,themeBreakdown,limitingTheme:themeBreakdown[0]?.name||'',themeBudget:themeBudgetValid?themeBudget:null,themeRemaining,themeExceeds,exceeds,
   accountUpperQty,themeUpperQty,upperQty,lotSize,shock,newShock,complete,missing,stale,
   warning:'損失予算内でも注文の許可ではありません。価格変動、売買余力、信用維持率、追証、約定価格、費用は別途確認してください。'};
 }
 return {assess};
})();
if(typeof module!=='undefined')module.exports=PretradeCore;
