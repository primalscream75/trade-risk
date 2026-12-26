'use strict';
const PortfolioQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const PortfolioThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
const PortfolioCreditNumber=v=>typeof v==='number'?v:typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())?Number(v):NaN;
const PortfolioCreditZero=v=>Number.isFinite(PortfolioCreditNumber(v))&&PortfolioCreditNumber(v)===0;
const Portfolio={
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
 summarize(positions, equity, shock,account=null,now=Date.now()){if(!Number.isFinite(equity)||equity<=0||!Number.isFinite(shock)||shock<0||shock>=100)throw Error('純資産・逆行率を確認');let gross=0,risk=0,unknown=0,stale=0,stress=0,creditStress=0,principal=0,themes=new Map();for(const p of positions){if(![p.entry,p.current,p.qty].every(x=>Number.isFinite(x)&&x>0)||!Number.isInteger(p.qty)||!['cash','long','short'].includes(p.kind))throw Error('建玉入力を確認');const stalePrice=!PortfolioQuote.fresh(p,now);if(stalePrice)stale++;let val=p.current*p.qty,sign=p.kind==='short'?-1:1,loss=p.stop>0&&(p.current-p.stop)*sign>0?(p.current-p.stop)*sign*p.qty:null;gross+=val;stress+=val*shock/100;if(p.kind!=='cash'){creditStress+=val*shock/100;principal+=p.entry*p.qty;}if(loss===null)unknown++;else risk+=loss;for(const tag of PortfolioThemeTags.list(p.theme||'未分類')){let t=themes.get(tag)||{gross:0,risk:0,unknown:0,stale:0};if(stalePrice)t.stale++;t.gross+=val;if(loss===null)t.unknown++;else t.risk+=loss;themes.set(tag,t);}}const gate=account?this.creditReconciliation(account,positions,now):{valid:true,missing:false,reasons:[]};return {gross,risk,unknown,stale,stress,creditStress,principal,themes,ratio:risk/equity*100,coverageMissing:gate.missing,coverageReason:gate.missing?gate.reasons[0]:null,reconcileMissing:!gate.valid,reconcileReasons:gate.reasons,riskComplete:gate.valid&&unknown+stale===0&&positions.length>0};},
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
