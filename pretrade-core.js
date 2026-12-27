'use strict';
const PretradeMoney=(typeof module!=='undefined'?require('./risk'):Risk).money;
const PretradePortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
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
  const loss=PretradeMoney.loss(order.entry,order.stop,order.qty,direction),notionalTicks=PretradeMoney.amount(order.entry,order.qty),strictLot=PretradeMoney.qty(order.lotSize??100);
  const valid=loss.kind==='known'&&notionalTicks!==null;
  if(!valid)reasons.push('建値・株数・撤退方向または金額精度・計算範囲を確認してください');
  if(strictLot===null||qty%lotSize!==0)reasons.push('株数は売買単位の整数倍にしてください');
  if(!Number.isFinite(shock)||shock<0||shock>99)reasons.push('逆行率は0〜99%で入力してください');
  const notional=valid?Number(PretradeMoney.display(notionalTicks)):null,newRisk=valid?Number(PretradeMoney.display(loss.ticks)):null;
  const raw=order.lossBudget,hasBudget=raw!==undefined&&raw!==null&&String(raw).trim()!=='',lossBudget=hasBudget?numeric(raw):null;
  if(hasBudget&&PretradeMoney.decimalTicks(raw)===null)reasons.push('今回の許容損失額は正の数・計算範囲内で入力してください');
  const per=valid?Math.abs(entry-stop):null;
  function cap(cost){if(reasons.length||!hasBudget||!finitePositive(cost))return null;let n=Math.floor(lossBudget/cost/lotSize)*lotSize;if(!Number.isSafeInteger(n)||n<0)return null;if(n*cost>lossBudget)n=Math.max(0,n-lotSize);return n;}
  const gapRate=numeric(order.gapRate??5),gapModel=valid?PretradeMoney.gapDistance(order.entry,order.stop,order.gapRate??5,direction):null;
  const gapLoss=gapModel?PretradeMoney.ratioDisplay(gapModel.numerator*PretradeMoney.qty(order.qty),gapModel.denominator):null;
  const budgetTicks=hasBudget?PretradeMoney.decimalTicks(raw):null,soloBudget=budgetTicks===null?null:{numerator:budgetTicks,denominator:1n};
  const standaloneExceeds=valid&&budgetTicks!==null?loss.ticks>budgetTicks:null;
  const standaloneGapExceeds=gapModel&&gapLoss!==null&&budgetTicks!==null?PretradeMoney.exceedsRational(soloBudget,0n,gapModel.numerator,gapModel.denominator,PretradeMoney.qty(order.qty)):null;
  return {status:reasons.length?'invalid':'standalone',standalone:true,complete:false,reasons,newRisk,notional,stopRate:valid?per/entry*100:null,lossBudget:hasBudget&&PretradeMoney.decimalTicks(raw)!==null?lossBudget:null,standaloneCap:!reasons.length&&valid&&hasBudget?PretradeMoney.capFromBudget({numerator:PretradeMoney.decimalTicks(raw),denominator:1n},0n,loss.ticks/PretradeMoney.qty(order.qty),order.lotSize??100):null,standaloneGapCap:!reasons.length&&gapLoss!==null&&gapModel&&soloBudget?PretradeMoney.capRational(soloBudget,0n,gapModel.numerator,gapModel.denominator,order.lotSize??100):null,standaloneExceeds,standaloneGapExceeds,gapLoss,newShock:valid&&shock>=0&&shock<=99?notional*shock/100:null,shock,lotSize,warning:'注文単体の参考試算。口座・保有建玉・信用余力・維持率は未判定。費用と実約定は別途確認。'};
 }
 function assess(accounts,positions,order,now=Date.now()){
  if(!Array.isArray(accounts)||!Array.isArray(positions)||!order)throw Error('口座データが不正です');
  if(!order.account)return standalone(order);
  if(!PretradePortfolio.validAccountId(order.account)||accounts.filter(x=>x.id===order.account).length!==1)return {status:'unavailable',reasons:['取引口座IDが不正・未登録・重複です']};
  const a=accounts.find(x=>x.id===order.account);
  if(!a)return {status:'unavailable',reasons:['取引口座を選択してください']};
  const entry=numeric(order.entry),stop=numeric(order.stop),qty=numeric(order.qty);
  const direction=order.direction,theme=String(order.theme||'').trim(),lotSize=numeric(order.lotSize??100),shock=numeric(order.shock??10);
  const selectedThemes=PretradeThemeTags.list(theme),themeRisks=new Map(selectedThemes.map(t=>[t,0]));
  const reasons=[];
  const orderLoss=PretradeMoney.loss(order.entry,order.stop,order.qty,direction),orderNotional=PretradeMoney.amount(order.entry,order.qty);
  const rawSemanticValid=finitePositive(entry)&&finitePositive(stop)&&positiveInt(qty)&&['long','short','cash'].includes(direction)&&(direction==='short'?stop>entry:stop<entry);
  const validOrder=orderLoss.kind==='known'&&orderNotional!==null;
  const orderPrecision=rawSemanticValid&&!validOrder;
  if(!validOrder)reasons.push('新規注文の価格・株数・撤退方向または金額精度・計算範囲を確認してください');
  if(!selectedThemes.length||selectedThemes.includes('未分類'))reasons.push('銘柄テーマを入力してください');
  if(PretradeMoney.qty(order.lotSize??100)===null||qty%lotSize!==0)reasons.push('株数は売買単位の整数倍にしてください');
  if(!Number.isFinite(shock)||shock<0||shock>99)reasons.push('逆行率は0〜99%で入力してください');
  const evidence=PretradePortfolio.holdingEvidence(a,positions,now);
  const budget=evidence.accountBudget,themeBudget=evidence.themeBudget,accountBudgetValid=budget!==null,themeBudgetValid=themeBudget!==null;
  if(!accountBudgetValid)reasons.push('口座の損失予算が未設定・不正です');
  if(!themeBudgetValid)reasons.push('テーマ別の損失予算が未設定・不正です');
  if(accounts.filter(x=>x.id===order.account).length!==1)reasons.push('口座IDが重複しています');
  reasons.push(...evidence.reasons);
  let existingRisk=0,themeRisk=0,missing=evidence.counts.missing+evidence.counts.breached+evidence.counts.invalid,stale=evidence.counts.stale;
  for(const row of evidence.rows){
   if(row.risk===null)continue;
   if(!Number.isFinite(existingRisk+row.risk)){reasons.push('既存建玉リスクの合計が計算範囲を超えています');missing++;continue;}
   existingRisk+=row.risk;
   for(const tag of row.tags)if(themeRisks.has(tag))themeRisks.set(tag,themeRisks.get(tag)+row.risk);
  }
  // Display of complete monetary evidence is derived from the same exact
  // subtotal handed to downstream period comparison, not float accumulation.
  const displayKnown=(tag=null)=>{const known=PretradePortfolio.riskBudgetEvidence(a,evidence.rows,tag).knownTicks;return known===null?null:Number(PretradeMoney.display(BigInt(known)));};
  const displayAccount=displayKnown();if(displayAccount!==null)existingRisk=displayAccount;
  for(const tag of selectedThemes){const exact=displayKnown(tag);if(exact!==null)themeRisks.set(tag,exact);}
  const themeBreakdown=[...themeRisks].map(([name,risk])=>({name,risk})).sort((a,b)=>b.risk-a.risk);themeRisk=themeBreakdown[0]?.risk||0;
  const orderRisk=validOrder?Number(PretradeMoney.display(orderLoss.ticks)):null;
  const riskPerShare=validOrder?orderRisk/qty:null;
  const total=orderRisk===null?null:existingRisk+orderRisk;
  const remaining=accountBudgetValid?Math.max(0,budget-existingRisk):null;
  const themeRemaining=themeBudgetValid?Math.max(0,themeBudget-themeRisk):null;
  function cap(left){if(!validOrder||!positiveInt(lotSize)||!finitePositive(riskPerShare)||!Number.isFinite(left))return null;let n=Math.floor(left/riskPerShare/lotSize)*lotSize;if(!Number.isSafeInteger(n)||n<0)return null;if(n*riskPerShare>left)n=Math.max(0,n-lotSize);return n;}
  const exactCap=(limit,tag=null)=>{
   if(!validOrder)return null;
   const prior=PretradePortfolio.riskBudgetEvidence(a,evidence.rows,tag);
   return prior.knownTicks===null?null:PretradeMoney.capFromBudget(PretradeMoney.budget(a.equity,limit),BigInt(prior.knownTicks),orderLoss.ticks/PretradeMoney.qty(order.qty),order.lotSize??100);
  };
  const accountUpperQty=accountBudgetValid?exactCap(a.limit):null;
  const perThemeCaps=selectedThemes.map(t=>exactCap(a.themeLimit,t));
  const themeUpperQty=themeBudgetValid&&perThemeCaps.length&&perThemeCaps.every(x=>x!==null)?Math.min(...perThemeCaps):null;
  const upperQty=accountUpperQty!==null&&themeUpperQty!==null?Math.min(accountUpperQty,themeUpperQty):null;
  const accountExact=PretradePortfolio.riskBudgetEvidence(a,evidence.rows,null,validOrder?orderLoss:{kind:'unknown',ticks:null});
  const themesExact=selectedThemes.map(t=>PretradePortfolio.riskBudgetEvidence(a,evidence.rows,t,validOrder?orderLoss:{kind:'unknown',ticks:null}));
  const precisionBlocked=orderPrecision||evidence.counts.precision>0||!accountExact.displayable&&accountBudgetValid||themesExact.some(x=>!x.displayable)&&themeBudgetValid;
  if(precisionBlocked)reasons.push('登録損失の金額精度・計算範囲を確認してください');
  const exceeds=accountBudgetValid&&accountExact.kind==='exceeded';
  const themeExceeds=themeBudgetValid&&themesExact.some(x=>x.kind==='exceeded');
  const contract=(limit,tag=null)=>{const b=PretradeMoney.budget(a.equity,limit),prior=PretradePortfolio.riskBudgetEvidence(a,evidence.rows,tag);return b&&prior.knownTicks!==null?{n:String(b.numerator),d:String(b.denominator),known:prior.knownTicks}:null;};
  const exactRisk=validOrder?{normalPer:String(orderLoss.ticks/PretradeMoney.qty(order.qty)),units:String(PretradeMoney.qty(order.qty)),account:contract(a.limit),themes:selectedThemes.map(t=>{const x=contract(a.themeLimit,t);return x?{...x,name:t}:null;})}:null;
  const newShock=validOrder&&Number.isFinite(shock)&&shock>=0&&shock<=99?entry*qty*shock/100:null;
  const invalid=reasons.some(x=>/新規注文|銘柄テーマ|売買単位|逆行率/.test(x));
  const complete=reasons.length===0;
  return {status:invalid?'invalid':exceeds||themeExceeds?'exceeded':!complete?'unverified':'within-budget',
   reasons,account:a.name,existingRisk,newRisk:orderRisk,total,budget:accountBudgetValid?budget:null,remaining,
   marketEvidence:evidence.marketEvidence,currentAssessment:'unverified',themeRisk,themeBreakdown,limitingTheme:themeBreakdown[0]?.name||'',themeBudget:themeBudgetValid?themeBudget:null,themeRemaining,themeExceeds,exceeds,
   accountUpperQty:precisionBlocked?null:accountUpperQty,themeUpperQty:precisionBlocked?null:themeUpperQty,upperQty:precisionBlocked?null:upperQty,precisionBlocked,exactRisk,lotSize,shock,newShock,complete,missing,stale,
   warning:'損失予算内でも注文の許可ではありません。価格変動、売買余力、信用維持率、追証、約定価格、費用は別途確認してください。'};
 }
 return {assess};
})();
if(typeof module!=='undefined')module.exports=PretradeCore;
