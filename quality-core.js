'use strict';
const QualityQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
/* Data completeness review; never asserts live account safety. Pure and deterministic. */
const TradeRiskQuality=(()=>{
 const ts=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 const pos=x=>Number.isFinite(Number(x))&&Number(x)>0;
 function audit(data,now=Date.now(),expectedAccounts=4){
  if(!data||!Array.isArray(data.accounts)||!Array.isArray(data.positions))throw Error('データ形式が不正です');
  const issues=[],accountReports=[];let errors=0,warnings=0;
  const push=(severity,scope,msg)=>{issues.push({severity,scope,msg});if(severity==='error')errors++;else warnings++;};
  const ids=new Set();
  if(data.accounts.length!==expectedAccounts)push('warning','全口座',`登録口座は${data.accounts.length}/${expectedAccounts}件。4口座の網羅性を確認してください`);
  for(const a of data.accounts){
   const scope=String(a.name||'無名口座');
   if(ids.has(a.id))push('error',scope,'口座IDが重複しています');ids.add(a.id);
   const own=data.positions.filter(p=>p.account===a.id),credit=own.filter(p=>p.kind==='long'||p.kind==='short');
   if(!pos(a.equity))push('error',scope,'純資産が未登録または不正です');
   if(!own.length)push('warning',scope,'建玉登録0件。保有なしとは判定できません');
   const distinct=new Set(),groups=new Map(),positionIds=new Set();
   for(const p of own){
    if(p.id&&positionIds.has(p.id))push('error',scope,'建玉IDが重複しています。二重計上の可能性があります');
    if(p.id)positionIds.add(p.id);
    const code=String(p.code||'').trim().toUpperCase()||String(p.name||'').match(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/)?.[1]||String(p.name||'').trim().normalize('NFKC').toUpperCase();
    const key=[p.kind,code].join('|');
    if(!code)continue;
    const g=groups.get(key)||{aggregate:0,details:0};
    if(String(p.lotKey||'').trim())g.details++;else g.aggregate++;
    groups.set(key,g);
   }
   for(const g of groups.values()){
    if(g.aggregate>1)push('error',scope,'同銘柄の集約建玉が複数あります。二重計上を確認してください');
    else if(g.aggregate>0&&g.details>0)push('error',scope,'同銘柄の集約建玉と明細建玉が混在。二重計上の可能性があります');
   }
   for(const p of own){
    const ident=[p.kind,String(p.code||p.name||'').trim(),String(p.lotKey||'').trim()].join('|');
    if(p.lotKey&&distinct.has(ident))push('error',scope,`同一建玉識別子の重複候補：${p.name||p.code||'名称不明'}。二重計上の可能性があります`);
    distinct.add(ident);
    if(!pos(p.entry)||!pos(p.current)||!Number.isInteger(Number(p.qty))||Number(p.qty)<=0||!['cash','long','short'].includes(p.kind))push('error',scope,'建玉の種類・株数・価格が不正です');
    if(!pos(p.stop))push('warning',scope,`${p.name||'銘柄名不明'}：撤退価格が未設定です`);
    else if((p.kind==='short' && Number(p.stop)<=Number(p.current))||(p.kind!=='short'&&Number(p.stop)>=Number(p.current)))push('warning',scope,`${p.name||'銘柄名不明'}：撤退価格が既に突破または方向不整合です`);
    if(!QualityQuote.fresh(p,now))push('warning',scope,`${p.name||'銘柄名不明'}：実際の価格時点が24時間以内と確認できません`);
   }
   if(credit.length){
    const m=a.margin,mt=ts(a.marginUpdatedAt),rt=ts(a.reconciledAt);
    if(!m||!pos(m.principal)||!Number.isFinite(Number(m.effective))||Number(m.collateral)<0)push('warning',scope,'保証金情報が欠落・不正です');
    else{
     const expected=credit.reduce((sum,p)=>sum+Number(p.entry)*Number(p.qty),0);
     if(!Number.isFinite(expected)||Math.abs(expected-Number(m.principal))>Math.max(1,Number(m.principal)*.001))push('warning',scope,'SBI建代金と登録信用建玉代金が不一致です');
     if(Number(m.effective)/Number(m.principal)*100<=Number(m.threshold||20))push('warning',scope,'入力値に基づく保証金率が追証基準以下です（SBIで要確認）');
    }
    if(!mt||now-mt>86400000||mt>now+300000)push('warning',scope,'保証金情報が24時間以内と確認できません');
    const newest=credit.reduce((n,p)=>Math.max(n,QualityQuote.latestChange(p)),0);
    if(!rt||(newest&&rt<newest))push('warning',scope,'SBI信用建玉全件との照合が未確認です');
    const evidence=a.reconciliationEvidence;
    const computed=credit.reduce((sum,p)=>sum+Number(p.entry)*Number(p.qty),0);
    if(!evidence||evidence.source!=='manual-comparison'||ts(evidence.verifiedAt)!==rt||
       evidence.count!==credit.length||!Number.isFinite(Number(evidence.principal))||
       !Number.isFinite(computed)||Math.abs(Number(evidence.principal)-computed)>Math.max(1,computed*.001))
      push('warning',scope,'SBI建玉の明細件数・建代金の手動照合記録がありません、または現在の登録値と一致しません');

   }
   accountReports.push({name:scope,positions:own.length,credit:credit.length});
  }
  for(const p of data.positions)if(!ids.has(p.account))push('error','全口座',`${p.name||'名称不明'}：存在しない口座に紐付きます`);
  return {issues,errors,warnings,accountReports,checkedAt:new Date(now).toISOString(),readiness:errors===0&&warnings===0?'入力チェック通過（実口座の安全を意味しません）':'要確認・未判定'};
 }
 return {audit};
})();
if(typeof module!=='undefined')module.exports=TradeRiskQuality;