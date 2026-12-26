'use strict';
const PortfolioQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const PortfolioThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
const Portfolio={
 summarize(positions, equity, shock){if(!Number.isFinite(equity)||equity<=0||!Number.isFinite(shock)||shock<0||shock>=100)throw Error('純資産・逆行率を確認');let gross=0,risk=0,unknown=0,stale=0,stress=0,creditStress=0,principal=0,themes=new Map();for(const p of positions){if(![p.entry,p.current,p.qty].every(x=>Number.isFinite(x)&&x>0)||!Number.isInteger(p.qty)||!['cash','long','short'].includes(p.kind))throw Error('建玉入力を確認');const stalePrice=!PortfolioQuote.fresh(p);if(stalePrice)stale++;let val=p.current*p.qty,sign=p.kind==='short'?-1:1,loss=p.stop>0&&(p.current-p.stop)*sign>0?(p.current-p.stop)*sign*p.qty:null;gross+=val;stress+=val*shock/100;if(p.kind!=='cash'){creditStress+=val*shock/100;principal+=p.entry*p.qty;}if(loss===null)unknown++;else risk+=loss;for(const tag of PortfolioThemeTags.list(p.theme||'未分類')){let t=themes.get(tag)||{gross:0,risk:0,unknown:0,stale:0};if(stalePrice)t.stale++;t.gross+=val;if(loss===null)t.unknown++;else t.risk+=loss;themes.set(tag,t);}}return {gross,risk,unknown,stale,stress,creditStress,principal,themes,ratio:risk/equity*100};},
 marginGate(account,positions,now=Date.now()){
  const credit=positions.filter(x=>x.account===account.id&&x.kind!=='cash');
  if(!credit.length)return {valid:false,reason:'信用建玉が登録されていません'};
  const m=account.margin;
  if(!m||!Number.isFinite(Number(m.principal))||Number(m.principal)<=0||!Number.isFinite(Number(m.effective))||!Number.isFinite(Number(m.collateral))||Number(m.collateral)<0)return {valid:false,reason:'保証金情報が未登録または不正です'};
  const expected=credit.reduce((n,p)=>n+Number(p.entry)*Number(p.qty),0);
  if(credit.some(p=>!(Number(p.entry)>0&&Number.isInteger(Number(p.qty))&&Number(p.qty)>0))||Math.abs(Number(m.principal)-expected)>Math.max(1,Number(m.principal)*.001))return {valid:false,reason:'SBI建代金と登録信用建玉が一致しません'};
  const stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
  const reconciled=stamp(account.reconciledAt);
  const latest=credit.reduce((n,p)=>Math.max(n,PortfolioQuote.latestChange(p)),0);
  if(!reconciled||reconciled<latest||reconciled>now+300000||now-reconciled>=86400000)return {valid:false,reason:'信用建玉の全件照合が未完了、または照合時刻が不正です'};
  const ev=account.reconciliationEvidence;
  if(!ev||ev.source!=='manual-comparison'||stamp(ev.verifiedAt)!==reconciled||ev.count!==credit.length||!Number.isFinite(ev.principal)||Math.abs(ev.principal-expected)>Math.max(1,expected*.001))return {valid:false,reason:'SBI明細件数・建代金の照合記録がありません、または一致しません'};
  if(credit.some(p=>!['long','short'].includes(p.kind)||!Number.isFinite(Number(p.current))||Number(p.current)<=0||!PortfolioQuote.fresh(p,now)))return {valid:false,reason:'信用建玉の価格時点が未確認または古いです'};
  const marginAt=stamp(account.marginUpdatedAt);
  if(!marginAt||marginAt>now+300000||now-marginAt>=86400000)return {valid:false,reason:'保証金の更新が24時間以内と確認できません'};
  return {valid:true};
 },
 margin(m,creditStress,collateralShock){if(![m.effective,m.principal,m.collateral,m.threshold,creditStress,collateralShock].every(Number.isFinite)||m.principal<=0||m.collateral<0||m.threshold<=0||m.threshold>100||creditStress<0||collateralShock<0||collateralShock>100)throw Error('保証金情報を確認');const after=m.effective-creditStress-m.collateral*collateralShock/100;return {before:m.effective/m.principal*100,after:after/m.principal*100,shortfall:Math.max(0,m.principal*m.threshold/100-after),buffer:m.effective-m.principal*m.threshold/100};}
};if(typeof module!=='undefined')module.exports=Portfolio;
