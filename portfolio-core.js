'use strict';
const PortfolioMoney=(typeof module!=='undefined'?require('./risk'):Risk).money;
const PortfolioQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const PortfolioThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
const PortfolioCreditNumber=v=>typeof v==='number'?v:typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())?Number(v):NaN;
const PortfolioCreditZero=v=>Number.isFinite(PortfolioCreditNumber(v))&&PortfolioCreditNumber(v)===0;
const Portfolio={
 money:PortfolioMoney,
 validAccountId(id){return typeof id==='string'&&id.length>0&&id.length<=100&&id.trim()===id&&!/[\u0000-\u001f]/.test(id);},
 validPositionId(id){return typeof id==='string'&&id.length>0&&id.length<=120&&id.trim()===id&&!/[\u0000-\u001f]/.test(id);},
 securityIdentity(p){const code=typeof p?.code==='string'?p.code.normalize('NFKC').trim().toUpperCase():'',name=typeof p?.name==='string'?p.name.normalize('NFKC').trim().toUpperCase():'';const matched=name.match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1];return /^(?:[0-9]{4}|[0-9]{3}[A-Z])$/.test(code)?code:matched||name||null;},
 accountChoices(accounts){
  if(!Array.isArray(accounts))return [];
  const choices=accounts.flatMap((a,i)=>{
   if(!this.validAccountId(a?.id)||accounts.filter(b=>b?.id===a.id).length!==1)return [];
   const name=String(a.name||'無名口座'),label=accounts.filter(b=>String(b?.name||'無名口座')===name).length>1?name+'（口座'+(i+1)+'）':name;
   return [{id:a.id,name,label,order:i+1}];
  });
  if(new Set(choices.map(a=>a.label)).size!==choices.length)return choices.map(a=>({...a,label:'口座'+a.order+'｜'+a.name}));
  return choices;
 },
 // Shared read-only gate for registered holdings, not proof of broker coverage.
 holdingEvidence(account,positions,now=Date.now()){
  const accountIdValid=this.validAccountId(account?.id),own=accountIdValid?positions.filter(p=>this.validAccountId(p.account)&&p.account===account.id):[],num=PortfolioCreditNumber,positive=x=>Number.isFinite(x)&&x>0;
  const budget=limit=>PortfolioMoney.budget(account?.equity,limit)!==null&&positive(num(account.equity)*num(limit)/100)?num(account.equity)*num(limit)/100:null;
  const counts={empty:own.length===0,invalid:0,missing:0,breached:0,stale:0,unclassified:0,identityUnknown:0,duplicate:false,precision:0};
  const idCount=new Map();for(const p of positions)if(p.id)idCount.set(p.id,(idCount.get(p.id)||0)+1);
  const groups=new Map(),rows=[];
  for(const p of own){
   const qty=num(p.qty),entry=num(p.entry),current=num(p.current),stop=num(p.stop),kind=p.kind;
   const currentAmount=PortfolioMoney.amount(p.current,p.qty),entryAmount=PortfolioMoney.amount(p.entry,p.qty);
   const exposureValid=currentAmount!==null&&['cash','long','short'].includes(kind);
   const valid=exposureValid&&entryAmount!==null;
   let precisionDefect=positive(current)&&positive(entry)&&Number.isSafeInteger(qty)&&qty>0&&(currentAmount===null||entryAmount===null);
   const fresh=PortfolioQuote.fresh(p,now),tags=typeof p.theme==='string'?PortfolioThemeTags.list(p.theme):[];
   if(!valid)counts.invalid++;if(!fresh)counts.stale++;if(!tags.length||tags.includes('未分類'))counts.unclassified++;
   if(!this.validPositionId(p.id)||idCount.get(p.id)>1)counts.duplicate=true;
   const security=this.securityIdentity(p);if(!security)counts.identityUnknown++;
   if(security){
    const key=JSON.stringify([security,kind]),g=groups.get(key)||{aggregate:0,lots:new Set()},lot=String(p.lotKey||'').trim().normalize('NFKC');
    if(!lot)g.aggregate++;else {if(g.lots.has(lot))counts.duplicate=true;g.lots.add(lot);}
    if(g.aggregate>1||g.aggregate&&g.lots.size)counts.duplicate=true;groups.set(key,g);
   }
   let risk=null,riskTicks=null,stopPnl=null;
   const loss=PortfolioMoney.loss(p.current,p.stop,p.qty,kind);
   if(!positive(stop))counts.missing++;
   else if(loss.kind==='breached'||loss.breached===true)counts.breached++;
   if(positive(stop)&&loss.kind==='unknown'&&positive(current)&&Number.isSafeInteger(qty)&&qty>0&&['cash','long','short'].includes(kind))precisionDefect=true;
   if(loss.kind==='known'&&exposureValid){riskTicks=String(loss.ticks);risk=Number(PortfolioMoney.display(loss.ticks));
    if(valid){const basis=PortfolioMoney.costBasis([{entry:p.entry,qty:p.qty}]),pnl=PortfolioMoney.atStop(basis,p.stop,kind);if(pnl!==null)stopPnl=Number(PortfolioMoney.display(pnl));}
   }
   if(precisionDefect){counts.precision++;if(valid)counts.invalid++;}
   rows.push({p,qty,entry,current,stop,kind,tags:tags.length?tags:['未分類'],fresh,valid,exposureValid,risk,riskTicks,stopPnl});
  }
  const accountBudget=budget(account?.limit),themeBudget=budget(account?.themeLimit),credit=this.creditReconciliation(account,own,now),reasons=[];
  if(!accountIdValid)reasons.push('口座IDが欠落または不正です');
  if(counts.duplicate)reasons.push('建玉ID・集約/明細・明細IDの重複またはID欠落。二重計上の可能性があります');
  if(counts.empty)reasons.push('建玉登録0件。保有なしとは判定できません');
  if(counts.identityUnknown)reasons.push('銘柄コード・名称が未確認のため保有明細を識別できません：'+counts.identityUnknown+'件');
  if(counts.invalid)reasons.push('既存建玉の種類・株数・価格が不正：'+counts.invalid+'件');
  if(counts.precision)reasons.push('登録金額の精度・計算範囲が未確認：'+counts.precision+'件');
  if(counts.missing+counts.breached)reasons.push('既存建玉の撤退価格（損切り）が未設定・突破済み・不正：'+(counts.missing+counts.breached)+'件');
  if(counts.stale)reasons.push('既存建玉の価格更新（実際の価格時点）が24時間以内と確認できない：'+counts.stale+'件');
  if(counts.unclassified)reasons.push('テーマ未分類の既存建玉：'+counts.unclassified+'件。テーマ集中リスクは未確認');
  if(!credit.valid)reasons.push(...credit.reasons);
  if(PortfolioMoney.decimalTicks(account?.equity)===null)reasons.push('口座純資産が未登録・不正・計算範囲外です');
  return {rows,counts,credit,accountBudget,themeBudget,complete:reasons.length===0,reasons,marketEvidence:PortfolioQuote.summarizeMarketEvidence(own,now),currentAssessment:'unverified'};
 },
 // Exact comparison of registered loss evidence, optional extra hypothetical
 // row. The result holds no BigInt in persisted or public data.
 riskBudgetEvidence(account,rows,theme=null,extra=null){
  const filtered=rows.filter(r=>theme===null||r.tags.includes(theme));
  const inputs=filtered.map(r=>r.riskTicks===null||r.riskTicks===undefined?{kind:'unknown',ticks:null}:{kind:'known',ticks:BigInt(r.riskTicks)});
  if(extra!==null)inputs.push(extra);
  const r=PortfolioMoney.assess(account?.equity,theme===null?account?.limit:account?.themeLimit,inputs);
  return {kind:r.kind,complete:r.complete,knownTicks:r.knownTicks===null?null:String(r.knownTicks),displayable:r.displayable===true};
 },
 // A strictly numeric historical input ratio can be a warning even if
 // live/registered credit reconciliation is absent. It is not a verified rate.
 recordedMarginRatio(account){
  const m=account?.margin;if(!m||typeof m!=='object'||Array.isArray(m))return null;
  const principal=PortfolioCreditNumber(m.principal),effective=PortfolioCreditNumber(m.effective),threshold=PortfolioCreditNumber(m.threshold);
  if(!Number.isFinite(principal)||principal<=0||!Number.isFinite(effective)||!Number.isFinite(threshold)||threshold<=0||threshold>100)return null;
  const ratio=effective/principal*100;return Number.isFinite(ratio)?{ratio,threshold}:null;
 },
 // Earliest next expiry of explicit observations; never prolong the 24h gate.
 evidenceExpiry(accounts,positions,now=Date.now()){
  let next=null;const consider=t=>{if(Number.isFinite(t)&&t<=now&&t+86400000>now&&(next===null||t+86400000<next))next=t+86400000;};
  for(const p of positions)consider(PortfolioQuote.observedTime(p));
  for(const a of accounts)for(const v of [a.marginUpdatedAt,a.reconciledAt,a.reconciliationEvidence?.verifiedAt])if(typeof v==='string')consider(Date.parse(v));
  return next;
 },
 isDatedZeroEvidence(ev){return !!ev&&ev.source==='manual-comparison'&&PortfolioCreditZero(ev.count)&&PortfolioCreditZero(ev.principal);},
 invalidateReconciliation(account,positions,now=Date.now()){
  if(!account)return;
  // Historical uncertainty survives replacing a margin document, deleting or
  // moving the last credit row, and later edits. It is not a fresh SBI proof.
  const hadCredit=positions.some(p=>p.account===account.id&&['long','short'].includes(p.kind));
  const noRowsGate=this.creditReconciliation(account,[],now);
  if(hadCredit||(!noRowsGate.valid&&!noRowsGate.zeroConfirmationStale))account.creditHistoryRequired=true;
  account.reconciledAt=null;
 },
 creditCoverage(account,positions){
  if(!account)return {missing:false,reason:null};
  const own=positions.filter(p=>p.account===account.id);
  const rows=own.filter(p=>p.kind==='long'||p.kind==='short').length;
  const positive=v=>v!==null&&v!==undefined&&typeof v!=='boolean'&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0;
  const reported=[account.margin?.principal,account.reconciliationEvidence?.principal,account.reconciliationEvidence?.count].some(positive);
  const missing=rows===0&&reported;
  return {missing,reason:missing?'信用建代金または照合記録があるのに信用建玉が未登録です。SBIと照合してください':null};
 },
 creditReconciliation(account,positions,now=Date.now()){
  if(!account)return {valid:false,applicable:false,missing:false,reasons:['取引口座を確認してください']};
  const coverage=this.creditCoverage(account,positions);
  if(coverage.missing)return {valid:false,applicable:true,missing:true,reasons:[coverage.reason]};
  if(Object.prototype.hasOwnProperty.call(account,'creditHistoryRequired'))return {valid:false,applicable:true,missing:false,reasons:['過去の信用建玉・保証金資料の確認が必要です。SBIの件数・建代金を再照合してください（信用なしは0件・0円を明示確認）']};
  const credit=positions.filter(p=>p.account===account.id&&['long','short'].includes(p.kind));
  if(!credit.length){
   // No rows is not proof of zero credit when a user-provided record is
   // present but has malformed or missing count/principal. Preserve legacy
   // cash-only accounts with no such record and explicit, consistent zero.
   const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
   const validZero=PortfolioCreditZero;
   const m=account.margin,ev=account.reconciliationEvidence;
   const malformedMargin=m!==undefined&&m!==null&&(!record(m)||!validZero(m.principal));
   const malformedEvidence=ev!==undefined&&ev!==null&&(!record(ev)||!validZero(ev.count)||!validZero(ev.principal));
   if(malformedMargin||malformedEvidence)return {valid:false,applicable:true,missing:false,reasons:['登録信用建玉が0件ですが、保証金資料の信用建代金または照合記録の件数・建代金が不明・不正です。SBIと照合してください']};
   // New explicit zero confirmations are dated evidence, not a permanent
   // assertion that credit rows can never exist. Preserve old numeric-only
   // zero records, but stale/edited new confirmations remain unverified.
   if(ev&&Object.prototype.hasOwnProperty.call(ev,'source')){
    const observed=typeof ev.verifiedAt==='string'?Date.parse(ev.verifiedAt):NaN,
     reconciled=typeof account.reconciledAt==='string'?Date.parse(account.reconciledAt):NaN,
     marginAt=typeof account.marginUpdatedAt==='string'?Date.parse(account.marginUpdatedAt):NaN;
    const fresh=t=>Number.isFinite(t)&&t<=now&&now-t<86400000;
    if(ev.source!=='manual-comparison'||!Number.isFinite(observed)||!m||!validZero(m.principal))return {valid:false,applicable:true,missing:false,reasons:['信用0件の照合証跡と保証金資料が不明・不正です。SBIと照合してください']};
    if(!fresh(observed)||!fresh(reconciled)||!fresh(marginAt)||observed!==reconciled||reconciled<marginAt)return {valid:false,applicable:true,missing:false,zeroConfirmationStale:true,reasons:['信用0件・0円の確認時刻が失効または未確認です。SBIと再照合してください']};
   }
   return {valid:true,applicable:false,missing:false,reasons:[]};
  }
  const number=v=>v===null||v===undefined||typeof v==='boolean'||(typeof v==='string'&&!v.trim())?NaN:Number(v);
  const stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
  const fresh=t=>t!==null&&t<=now&&now-t<86400000;
  const principal=number(account.margin?.principal),sum=credit.reduce((n,p)=>n+number(p.entry)*number(p.qty),0);
  const validBasis=credit.every(p=>Number.isFinite(number(p.entry))&&number(p.entry)>0&&Number.isSafeInteger(number(p.qty))&&number(p.qty)>0)&&Number.isFinite(sum)&&sum>0;
  const tolerance=Math.max(1,sum*.001),reasons=[];
  if(!validBasis||!Number.isFinite(principal)||principal<=0||Math.abs(principal-sum)>tolerance)reasons.push('SBI建代金と登録信用建玉代金が不一致です');
  const marginAt=stamp(account.marginUpdatedAt),reconciled=stamp(account.reconciledAt);
  if(!fresh(marginAt))reasons.push('登録されたSBI保証金画面の更新時刻が24時間以内と確認できません');
  const latest=credit.reduce((n,p)=>Math.max(n,PortfolioQuote.latestChange(p)),0);
  if(!fresh(reconciled)||reconciled<latest||reconciled<marginAt)reasons.push('SBIの全信用建玉との照合が24時間以内・登録更新後に確認されていません');
  const ev=account.reconciliationEvidence;
  if(!ev||ev.source!=='manual-comparison'||!fresh(stamp(ev.verifiedAt))||stamp(ev.verifiedAt)!==reconciled||
     ev.count!==credit.length||!validBasis||!Number.isFinite(number(ev.principal))||Math.abs(number(ev.principal)-sum)>tolerance)
   reasons.push('SBI信用建玉の明細件数・建代金の照合記録が未確認、または現在の登録建玉と不一致です');
  if(credit.some(p=>!Number.isFinite(number(p.current))||number(p.current)<=0||!PortfolioQuote.fresh(p,now)))
   reasons.push('信用建玉の価格時点が未確認または古いです');
  return {valid:reasons.length===0,applicable:true,missing:false,reasons};
 },
 // Actual registered positions share the evidence gate. The no-account
 // summarize path remains for explicitly hypothetical reduced holdings.
 summarizeRegistered(account,positions,shock,now=Date.now()){
  const equity=PortfolioCreditNumber(account?.equity);
  if(!Number.isFinite(equity)||equity<=0||!Number.isFinite(shock)||shock<0||shock>=100)throw Error('純資産・逆行率を確認');
  const ev=this.holdingEvidence(account,positions,now),themes=new Map();
  let gross=0,risk=0,stress=0,creditStress=0,principal=0,overflow=false;
  const bounded=(x,y)=>{const n=x+y;if(!Number.isFinite(n)||n>Number(PortfolioMoney.MAX)/Number(PortfolioMoney.SCALE)){overflow=true;return x;}return n;};
  for(const r of ev.rows){
   const val=r.exposureValid?r.current*r.qty:null,loss=val===null?null:val*shock/100;
   if(val!==null){gross=bounded(gross,val);stress=bounded(stress,loss);if(r.kind!=='cash'){creditStress=bounded(creditStress,loss);if(r.valid)principal=bounded(principal,r.entry*r.qty);}}
   if(r.risk!==null)risk=bounded(risk,r.risk);
   for(const tag of r.tags){const t=themes.get(tag)||{gross:0,risk:0,unknown:0,stale:0};if(val!==null)t.gross=bounded(t.gross,val);if(r.risk!==null)t.risk=bounded(t.risk,r.risk);else t.unknown++;if(!r.fresh)t.stale++;themes.set(tag,t);}
  }
  const accountExact=this.riskBudgetEvidence(account,ev.rows);for(const [tag,t] of themes)t.budgetStatus=this.riskBudgetEvidence(account,ev.rows,tag).kind;
  if(!accountExact.displayable)overflow=true;
  const reasons=[...ev.reasons];if(overflow)reasons.push('登録値の金額合計が計算範囲を超えています');
  const complete=ev.complete&&!overflow,unknown=ev.counts.invalid+ev.counts.missing+ev.counts.breached+Number(overflow);
  return {gross,risk,budgetStatus:accountExact.kind,unknown,stale:ev.counts.stale,stress,creditStress,principal,themes,ratio:risk/equity*100,coverageMissing:ev.credit.missing,coverageReason:ev.credit.missing?ev.credit.reasons[0]:null,reconcileMissing:!ev.credit.valid,reconcileReasons:ev.credit.reasons,riskComplete:complete,evidenceReasons:reasons,counts:ev.counts,duplicate:ev.counts.duplicate,invalid:ev.counts.invalid,overflow,accountBudget:ev.accountBudget,themeBudget:ev.themeBudget,marketEvidence:ev.marketEvidence,currentAssessment:'unverified'};
 },
 summarize(positions, equity, shock,account=null,now=Date.now(),contextPositions=positions){if(account)return this.summarizeRegistered(account,contextPositions,shock,now);if(!Number.isFinite(equity)||equity<=0||!Number.isFinite(shock)||shock<0||shock>=100)throw Error('純資産・逆行率を確認');let gross=0,risk=0,unknown=0,stale=0,stress=0,creditStress=0,principal=0,themes=new Map();for(const p of positions){if(![p.entry,p.current,p.qty].every(x=>Number.isFinite(x)&&x>0)||!Number.isInteger(p.qty)||!['cash','long','short'].includes(p.kind))throw Error('建玉入力を確認');const stalePrice=!PortfolioQuote.fresh(p,now);if(stalePrice)stale++;let val=p.current*p.qty,sign=p.kind==='short'?-1:1,loss=p.stop>0&&(p.current-p.stop)*sign>0?(p.current-p.stop)*sign*p.qty:null;gross+=val;stress+=val*shock/100;if(p.kind!=='cash'){creditStress+=val*shock/100;principal+=p.entry*p.qty;}if(loss===null)unknown++;else risk+=loss;for(const tag of PortfolioThemeTags.list(p.theme||'未分類')){let t=themes.get(tag)||{gross:0,risk:0,unknown:0,stale:0};if(stalePrice)t.stale++;t.gross+=val;if(loss===null)t.unknown++;else t.risk+=loss;themes.set(tag,t);}}const gate=account?this.creditReconciliation(account,positions,now):{valid:true,missing:false,reasons:[]};return {gross,risk,unknown,stale,stress,creditStress,principal,themes,ratio:risk/equity*100,coverageMissing:gate.missing,coverageReason:gate.missing?gate.reasons[0]:null,reconcileMissing:!gate.valid,reconcileReasons:gate.reasons,riskComplete:gate.valid&&unknown+stale===0&&positions.length>0};},
 marginGate(account,positions,now=Date.now()){
  const gate=this.creditReconciliation(account,positions,now);
  if(!gate.valid)return {valid:false,reason:gate.reasons[0]};
  if(!gate.applicable)return {valid:false,reason:'信用建玉が登録されていません'};
  const m=account.margin,valid=v=>v!==null&&v!==undefined&&typeof v!=='boolean'&&!(typeof v==='string'&&!v.trim())&&Number.isFinite(Number(v));
  if(!m||!valid(m.effective)||!valid(m.collateral)||Number(m.collateral)<0)return {valid:false,reason:'保証金情報が未登録または不正です'};
  return {valid:true};
 },
 margin(m,creditStress,collateralShock){if(![m.effective,m.principal,m.collateral,m.threshold,creditStress,collateralShock].every(Number.isFinite)||m.principal<=0||m.collateral<0||m.threshold<=0||m.threshold>100||creditStress<0||collateralShock<0||collateralShock>100)throw Error('保証金情報を確認');const after=m.effective-creditStress-m.collateral*collateralShock/100;return {before:m.effective/m.principal*100,after:after/m.principal*100,shortfall:Math.max(0,m.principal*m.threshold/100-after),buffer:m.effective-m.principal*m.threshold/100};}
};if(typeof module!=='undefined')module.exports=Portfolio;
