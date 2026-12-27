'use strict';
const HoldingReduction=(()=>{
 const P=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
 const L=typeof module!=='undefined'?require('./lot-core'):LotCore;
 const T=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
 const id=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=120;
 const amount=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const validRate=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=100;
 const result=(reason)=>({valid:false,reason});
 const normalize=p=>({...p,code:L.code(p).normalize('NFKC').toUpperCase(),name:String(p.name||'').trim().normalize('NFKC')});
 function assess(input){
  if(!input||!Array.isArray(input.accounts)||!Array.isArray(input.positions)||!Array.isArray(input.reductions)||!P.validAccountId(input.accountId)||!Number.isFinite(input.now)||!amount(input.shock)||input.shock>=100)return result('口座・建玉・縮小条件を確認');
  const accounts=input.accounts,all=input.positions,aid=input.accountId;
  if(accounts.length>100||all.length>10000||accounts.some(a=>!a||!P.validAccountId(a.id))||new Set(accounts.map(a=>a.id)).size!==accounts.length)return result('口座一覧形式または重複を確認');
  const a=accounts.find(a=>a.id===aid);if(!a||!amount(a.equity)||a.equity<=0||P.money.decimalTicks(a.equity)===null)return result('選択口座の純資産を確認');
  const own=all.filter(p=>p?.account===aid);if(!own.length||own.length>1000)return result('選択口座の登録建玉0件または上限超過。0円を安全とは判断しません');
  if(own.some(p=>!P.validPositionId(p.id)||!integer(p.qty)||p.qty<=0)||new Set(own.map(p=>p.id)).size!==own.length)return result('明細ID・株数の不正または重複。縮小の対象を確定できません');
  const idCounts=new Map();for(const p of all)if(p?.id)idCounts.set(p.id,(idCounts.get(p.id)||0)+1);
  if(own.some(p=>idCounts.get(p.id)!==1))return result('別口座を含む明細IDが重複しています。縮小の対象を確定できません');
  if(input.reductions.length>own.length)return result('縮小明細件数を確認');
  const cuts=new Map();
  for(const x of input.reductions){
   if(!x||!P.validPositionId(x.positionId)||!integer(x.qty)||cuts.has(x.positionId))return result('縮小数量・明細IDの不正または重複');
   const p=own.find(p=>p.id===x.positionId);
   if(!p||x.qty>p.qty)return result('対象口座にない明細、または保有株数を超えています');
   cuts.set(x.positionId,x.qty);
  }
  const invalidStop=own.some(p=>p.stop!==null&&p.stop!==undefined&&(!amount(p.stop)||p.stop<=0));
  const normalizedStops=own.map(p=>({...p,stop:amount(p.stop)&&p.stop>0?p.stop:null}));
  const afterPositions=normalizedStops.map(p=>({...p,qty:p.qty-(cuts.get(p.id)||0)})).filter(p=>p.qty>0);
  let before,after,beforeEvidence,afterEvidence;
  try{
   const scope=[...normalizedStops,...all.filter(p=>p.account!==aid)];
   beforeEvidence=P.holdingEvidence(a,scope,input.now);
   afterEvidence=P.holdingEvidence(a,afterPositions,input.now);
   before=P.summarize(normalizedStops,a.equity,input.shock,a,input.now,scope);
   // The pre-simulation account reconciliation applies to the original holdings.
   // Do not pass the old principal to hypothetical holdings or assert a new reconciliation.
   after=P.summarizeRegistered(a,afterPositions,input.shock,input.now);
  }catch(e){return result(e.message||'登録建玉計算に失敗');}
  const validNumbers=r=>['gross','risk','stress','creditStress','principal','ratio'].every(k=>amount(r[k]))&&[...r.themes.values()].every(t=>amount(t.gross)&&amount(t.risk));
  const amountBound=Number(P.money.MAX)/Number(P.money.SCALE);
  if(before.overflow||after.overflow||!validNumbers(before)||!validNumbers(after)||beforeEvidence.rows.some(r=>Number.isFinite(r.current)&&Math.abs(r.current)>amountBound)){
   const accountBreach=P.riskBudgetEvidence(a,beforeEvidence.rows).kind==='exceeded',themeBreach=[...new Set(beforeEvidence.rows.flatMap(r=>r.tags))].some(t=>P.riskBudgetEvidence(a,beforeEvidence.rows,t).kind==='exceeded');
   return result('登録値の金額が範囲外。'+(accountBreach||themeBreach?'計算可能分で損失予算超過あり。':'')+(beforeEvidence.counts.breached?'登録撤退価格の突破あり。':'')+'ダッシュボードで確認してください');
  }
  const reasons=[];
  if(input.holdingsConfirmed!==true)reasons.push('選択口座の全建玉を本人が確認していません');
  if(all.some(p=>!p||!accounts.some(x=>x.id===p.account)))reasons.push('口座未紐付けの建玉があります');
  const normalized=own.map(normalize);
  if(normalized.some(p=>!p.code&&!p.name)||normalized.some(p=>L.manualIssue(normalized,p,p.id)))reasons.push('同一銘柄・集約/明細の重複または銘柄不明があります');
  if(invalidStop)reasons.push('撤退価格の入力値が不正です');
  if(before.unknown)reasons.push('撤退価格未設定・既突破・方向不整合の建玉があります');
  if(before.stale)reasons.push('現在値時点が古い・未確認の建玉があります');
  if(before.reconcileMissing)reasons.push(...before.reconcileReasons);
  for(const reason of before.evidenceReasons||[])if(!reasons.includes(reason))reasons.push(reason);
  const themeUnknown=own.some(p=>{const tags=T.list(p.theme);return !tags.length||tags.includes('未分類');});
  if(themeUnknown)reasons.push('テーマ未分類の建玉があります');
  const complete=before.riskComplete&&reasons.length===0;
  const limitSafe=beforeEvidence.accountBudget,themeLimitSafe=beforeEvidence.themeBudget;
  const budget=(risk,cap,rawRate,ev,theme=null)=>{
   const exact=P.riskBudgetEvidence(a,ev.rows,theme);
   return {registeredRisk:risk,limit:cap,status:cap===null?(rawRate===null||rawRate===undefined?'unconfigured':'invalid-limit'):exact.kind==='exceeded'?(complete?'hypothetical-exceeded':'registered-exceeded-unverified'):complete?'hypothetical-within-as-of':'unverified'};
  };
  const metrics=r=>({gross:r.gross,registeredRisk:r.risk,stress:r.stress,creditPrincipal:r.principal,creditStress:r.creditStress,unknownStops:r.unknown,staleQuotes:r.stale});
  const themes=[...new Set([...before.themes.keys(),...after.themes.keys()])].map(name=>{
   const x=before.themes.get(name)||{gross:0,risk:0},y=after.themes.get(name)||{gross:0,risk:0};
   return {name,before:{gross:x.gross,...budget(x.risk,themeLimitSafe,a.themeLimit,beforeEvidence,name)},after:{gross:y.gross,...budget(y.risk,themeLimitSafe,a.themeLimit,afterEvidence,name)}};
  });
  return {valid:true,accountId:aid,complete,currentAssessment:'unverified',reasons,before:{...metrics(before),budget:budget(before.risk,limitSafe,a.limit,beforeEvidence)},after:{...metrics(after),budget:budget(after.risk,limitSafe,a.limit,afterEvidence)},themes,
   reductions:own.filter(p=>(cuts.get(p.id)||0)>0).map(p=>({positionId:p.id,kind:p.kind,beforeQty:p.qty,reduceQty:cuts.get(p.id),afterQty:p.qty-cuts.get(p.id)})),
   notice:'仮定の比較のみ。実際の手仕舞い、利確・損切り、日週確定損失、約定・余力・維持率・追証、税費用、発注可否は確認・更新しません。'};
 }
 return {assess};
})();if(typeof module!=='undefined')module.exports=HoldingReduction;
