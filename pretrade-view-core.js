'use strict';
/* One-glance decision helper. Warning states are NOT order permissions. */
const AdditionPortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
const AdditionRisk=typeof module!=='undefined'?require('./risk'):Risk;
const AdditionMoney=AdditionRisk.money;
const PretradeView=(()=>{
 function summarize(r,margin,direction){
  if(!r||r.status==='unavailable')return {kind:'unavailable',headline:'口座情報が必要',detail:'取引口座と建玉を登録してください',canShowMax:false};
  if(r.status==='invalid'&&!r.exceeds&&!r.themeExceeds)return {kind:'invalid',headline:'注文条件を確認',detail:'建値・撤退価格・株数などを修正してください',canShowMax:false};
  if(r.standalone)return {kind:'standalone',headline:'注文単体の参考試算',detail:'口座全体・テーマ・信用維持率は未判定',canShowMax:false};
  // A known limit breach must not be hidden even with stale other data.
  if(r.exceeds||r.themeExceeds||r.status==='exceeded'){
    return {kind:'exceeded',headline:'登録値で損失予算を超過（現在未確認）',detail:!r.complete?'予算超過が検出されました。ほかに未確認データもあります':'口座またはテーマの損失上限を超えています',canShowMax:false};
  }
  if(r.status!=='within-budget'||!r.complete){
    return {kind:'unverified',headline:'情報不足で未判定',detail:'保有建玉・撤退価格・更新時点の確認が必要です',canShowMax:false};
  }
  if(direction!=='cash'){
    if(!margin||!margin.valid)return {kind:'unverified',headline:'登録値では損失予算内／現在・信用条件は未確認',detail:'SBI保証金・新規建余力の確認が必要です',canShowMax:true};
    if(margin.warningLevel!=='hypothetical-only')return {kind:'caution',headline:'登録値では損失予算内／現在未確認・信用リスク再確認',detail:'維持率は参考シナリオです。SBI公式条件を確認してください',canShowMax:true};
  }
  return {kind:'budget-only',headline:'登録値では損失予算内／現在未確認',detail:'発注可能・安全を意味しません。SBIの余力・規制を別途確認してください',canShowMax:true};
 }
 function metrics(r){
  if(!r)return [];
  const rows=[];
  if(Number.isFinite(r.newRisk))rows.push({label:'今回の撤退損失',value:r.newRisk});
  if(Number.isFinite(r.total))rows.push({label:'既存建玉を含む撤退リスク（計算可能分）',value:r.total,partial:!r.complete});
  if(Number.isFinite(r.budget))rows.push({label:'口座の損失予算',value:r.budget});
  return rows;
 }
 function gauge(used,budget,complete){
  if(!Number.isFinite(used)||used<0||!Number.isFinite(budget)||budget<=0)return {kind:'unknown',percent:null,width:0};
  const percent=used/budget*100;
  if(!Number.isFinite(percent))return {kind:'unknown',percent:null,width:0};
  return {kind:percent>100?'danger':!complete?'unknown':percent>=80?'caution':'neutral',percent,width:Math.min(100,percent),used,budget,partial:!complete};
 }
 function comparison(existing,added,budget,complete){
  const before=gauge(existing,budget,complete);
  const after=gauge(Number.isFinite(existing)&&existing>=0&&Number.isFinite(added)&&added>=0?existing+added:null,budget,complete);
  if(before.percent===null||after.percent===null)return {...after,beforePercent:null,addedWidth:0,beforeWidth:0,remaining:null,over:null};
  return {...after,beforePercent:before.percent,beforeWidth:before.width,addedWidth:Math.max(0,after.width-before.width),increase:after.percent-before.percent,remaining:complete?Math.max(0,budget-after.used):null,over:Math.max(0,after.used-budget)};
 }
 function focus(r,m,g,direction){
  const account=comparison(r.existingRisk,r.newRisk,r.budget,r.complete);
  const theme=comparison(r.themeRisk,r.newRisk,r.themeBudget,r.complete);
  const gapAccount=g&&Number.isFinite(r.existingRisk)?gauge(r.existingRisk+g.loss,r.budget,r.complete):null;
  const gapTheme=g&&Number.isFinite(r.themeRisk)?gauge(r.themeRisk+g.loss,r.themeBudget,r.complete):null;
  if(r.exactRisk){
   const x=r.exactRisk,u=BigInt(x.units),over=(b,n,d)=>AdditionMoney.exceedsRational({numerator:BigInt(b.n),denominator:BigInt(b.d)},BigInt(b.known),n,d,u);
   const mark=(g,v)=>{if(!g)return;if(v===null){g.kind='unknown';return;}if(v)g.kind='danger';else if(g.kind==='danger')g.kind='caution';};
   mark(account,r.exceeds);mark(theme,r.themeExceeds);
   const gapN=g?.exact?BigInt(g.exact.n):null,gapD=g?.exact?BigInt(g.exact.d):null;
   mark(gapAccount,gapN!==null&&x.account?over(x.account,gapN,gapD):null);
   mark(gapTheme,gapN!==null&&x.themes.every(t=>t)?x.themes.some(t=>over(t,gapN,gapD)):null);
  }
  const issues=[];
  if(direction!=='cash'&&m?.valid&&m.belowThreshold)issues.push({kind:'danger',title:'信用維持率の仮定値が基準以下',next:'SBIの保証金・追証状況を確認'});
  if(r.exceeds||r.themeExceeds||account.kind==='danger'||theme.kind==='danger')issues.push({kind:'danger',title:'損失予算超過：'+[r.exceeds||account.kind==='danger'?'口座':null,r.themeExceeds||theme.kind==='danger'?'テーマ':null].filter(Boolean).join('・'),next:'株数・既存建玉を見直す'});
  if(gapAccount?.kind==='danger'||gapTheme?.kind==='danger')issues.push({kind:'danger',title:'急落時の仮定損失で予算超過',next:'急落を考慮した株数・持越し条件を見直す'});
  if(!r.complete||account.kind==='unknown'||theme.kind==='unknown')issues.push({kind:'unknown',title:'建玉データ未確認',next:'価格・撤退価格・照合記録を更新'});
  if(r.currentAssessment==='unverified')issues.push({kind:'unknown',title:'現在価格・予算判定は未確認',next:'SBIで価格時点・全保有を確認。以下は登録値による参考'});
  if(direction!=='cash'&&!m?.valid)issues.push({kind:'unknown',title:'信用条件は未判定',next:'SBIで保証金・信用建余力を確認'});
  else if(direction!=='cash'&&m?.warningLevel==='new-order-recheck')issues.push({kind:'caution',title:'参考維持率が31%以下',next:'SBIで新規建条件を確認'});
  if(!g||gapAccount?.percent==null||gapTheme?.percent==null)issues.push({kind:'unknown',title:'急落条件は未判定',next:'追加逆行率を確認'});
  if(account.kind==='caution'||theme.kind==='caution')issues.push({kind:'caution',title:'損失予算の残りが少ない',next:'追加建玉の余地を確認'});
  return {account,theme,gapAccount,gapTheme,issues,top:issues[0]||{kind:'neutral',title:'登録条件による参考試算',next:'証券会社の注文条件を確認'}};
 }
 // Registered holdings only. An order may add to a position, but this
 // does not establish actual exposure or decide a sale/buy order.
 function additionReview(accounts,positions,order,result,now=Date.now()){
  const unknown={kind:'unknown',matched:null,otherDirection:null,otherType:null,weightedEntry:null,qty:null,addedRisk:null,adverse:null,comparison:null,currentConfirmed:false};
  const code=x=>typeof x==='string'?x.normalize('NFKC').trim().toUpperCase():'',validCode=x=>/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/.test(x);
  if(!Array.isArray(accounts)||!Array.isArray(positions)||!order)return unknown;
  const c=code(order.securityCode),dir=order.direction,account=accounts.filter(a=>a?.id===order.account);
  if(!validCode(c)||!AdditionPortfolio.validAccountId(order.account)||account.length!==1||!['cash','long','short'].includes(dir))return unknown;
  const identity=p=>{
   const explicit=code(p.code),bracket=[...new Set([...code(p.name).matchAll(/\[([0-9]{4}|[0-9]{3}[A-Z])\]/g)].map(m=>m[1]))];
   if(bracket.length>1||validCode(explicit)&&bracket.length&&bracket[0]!==explicit)return {known:null,hints:[explicit,...bracket]};
   if(validCode(explicit))return {known:explicit,hints:[]};
   if(!explicit&&bracket.length===1)return {known:bracket[0],hints:[]};
   return {known:null,hints:bracket};
  };
  if(positions.some(p=>!p||typeof p!=='object'))return unknown;
  const own=positions.filter(p=>p.account===order.account).map(p=>({p,...identity(p)}));
  const exact=own.filter(x=>x.known===c),possible=own.filter(x=>x.known===null),same=exact.filter(x=>x.p.kind===dir),otherDirection=exact.filter(x=>['cash','long','short'].includes(x.p.kind)&&(dir==='short')!==(x.p.kind==='short')).length,otherType=exact.filter(x=>x.p.kind!==dir&&['cash','long'].includes(x.p.kind)&&['cash','long'].includes(dir)).length;
  const ev=AdditionPortfolio.holdingEvidence(account[0],positions,now);
  const unmatched=positions.some(p=>!AdditionPortfolio.validAccountId(p.account)||accounts.filter(a=>a?.id===p.account).length!==1);
  const ambiguous=unmatched||ev.counts.duplicate||possible.length>0||exact.some(x=>!['cash','long','short'].includes(x.p.kind));
  if(!exact.length)return {...unknown,kind:ambiguous?'unknown':'no-registered-match',matched:ambiguous?null:0,otherDirection:ambiguous?null:otherDirection,otherType:ambiguous?null:otherType};
  const out={...unknown,kind:'registered-exposure',matched:ambiguous?null:same.length,otherDirection:ambiguous?null:otherDirection,otherType:ambiguous?null:otherType};
  if(ambiguous||!same.length)return out;
  const rows=ev.rows.filter(r=>same.some(x=>x.p===r.p));
  // Cost-basis comparison does not assume current quote correctness:
  // quantity and entry only, never current or market-value estimates.
  if(rows.length!==same.length)return out;
  const basis=AdditionMoney.costBasis(rows.map(r=>({entry:r.p.entry,qty:r.p.qty})));
  if(!basis)return out;
  const qty=Number(basis.units),weightedEntry=AdditionMoney.meanForDisplay(basis),plannedTicks=AdditionMoney.qty(order.qty),entryTicks=AdditionMoney.decimalTicks(order.entry);
  const adverse=entryTicks===null?null:(dir==='short'?entryTicks*basis.units>basis.principal:entryTicks*basis.units<basis.principal);
  const proposedLoss=AdditionMoney.loss(order.entry,order.stop,order.qty,dir),planned=plannedTicks===null?null:Number(plannedTicks);
  const loss=proposedLoss.kind==='known'?Number(AdditionMoney.display(proposedLoss.ticks)):null;
  const addedRisk=loss!==null&&result?.newRisk===loss&&result.status!=='invalid'&&result.status!=='unavailable'?loss:null;
  let comparison=null;
  if(addedRisk!==null&&plannedTicks!==null&&Number.isSafeInteger(qty+planned)){
   const prior=rows.every(r=>AdditionMoney.decimalTicks(r.p.stop)!==null&&AdditionMoney.decimalTicks(r.p.stop)===AdditionMoney.decimalTicks(rows[0].p.stop))?rows[0].p.stop:null,
    totalBasis=AdditionMoney.costBasis([...rows.map(r=>({entry:r.p.entry,qty:r.p.qty})),{entry:order.entry,qty:order.qty}]),
    prev=AdditionMoney.atStop(basis,order.stop,dir),all=AdditionMoney.atStop(totalBasis,order.stop,dir);
   const n=t=>Number(AdditionMoney.display(t));
   if(prev!==null&&all!==null&&totalBasis&&AdditionMoney.display(proposedLoss.ticks)!==null){
    comparison={total:Number(totalBasis.units),avg:AdditionMoney.meanForDisplay(totalBasis),loss:n(-all),sameStopBefore:n(-prev),addition:addedRisk,priorKnown:false,priorStop:null,plannedStop:Number(order.stop),currentConfirmed:false};
    if(prior!==null){const old=AdditionMoney.atStop(basis,prior,dir),change=old===null?null:old-prev,totalChange=old===null?null:old-all;
     if(old!==null&&AdditionMoney.display(change)!==null&&AdditionMoney.display(totalChange)!==null)Object.assign(comparison,{priorKnown:true,priorStop:Number(prior),priorLoss:n(-old),stopChange:n(change),totalChange:n(totalChange),relaxed:change>0n});
    }
   }
  }
  return {...out,kind:'registered-addition',weightedEntry,qty,adverse,addedRisk,comparison};
 }
 // Session-only event reminder. It is a user's observation, never an
 // authoritative event calendar or a substitute for the calculated budget.
 function eventIdentity(account,code){
  return JSON.stringify([String(account||''),String(code||'').normalize('NFKC').trim().toUpperCase()]);
 }
 function eventReview(record,account,code,now=Date.now()){
  const unknown={kind:'unknown',summary:'決算・重要イベント：未確認',detail:'予定保有期間中の決算・重要予定を自分で確認してください。未確認は予定なしではありません。'};
  if(!record||!['scheduled','none-in-checked-scope'].includes(record.status)||record.identity!==eventIdentity(account,code))return unknown;
  const validTime=[now,record.at].every(t=>Number.isFinite(t)&&Math.abs(t)<8640000000000000-32400000)&&record.at<=now&&now-record.at<86400000;
  if(!validTime||new Date(record.at+32400000).toISOString().slice(0,10)!==new Date(now+32400000).toISOString().slice(0,10))return unknown;
  const normalized=String(code||'').normalize('NFKC').trim().toUpperCase(),hasCode=/^(?:\d{4}|\d{3}[A-Z])$/.test(normalized);
  if(record.status==='scheduled')return {kind:'caution',summary:'決算・重要イベント：予定あり（本人申告）',detail:(hasCode?'':'銘柄コード未入力。')+'ギャップで撤退価格を超える損失も想定し、持越し条件と既存の急落仮定を確認してください。'};
  if(!hasCode)return {...unknown,detail:'予定なしの記録には銘柄コードを指定してください。未確認のままです。'};
  return {kind:'checked-scope',summary:'決算・重要イベント：確認範囲で予定なし',detail:'本人が予定保有期間について確認した範囲の申告のみです。予定の変更・未発表情報・ギャップ損失や発注安全性を保証しません。'};
 }
 // Order-only hypothesis. Never modifies budget, broker or period verdict.
 function rewardScenario(order,result,target){
  if(typeof target!=='number'||!Number.isFinite(target)||target<.01)return {kind:'unknown',detail:'利確価格は未確認です。'};
  const parse=v=>typeof v==='number'||typeof v==='string'&&v.trim()!==''?Number(v):NaN;
  const {direction}=order||{},entry=parse(order?.entry),stop=parse(order?.stop),qty=parse(order?.qty);
  if(!['long','cash','short'].includes(direction)||!Number.isFinite(entry)||entry<=0||!Number.isFinite(stop)||stop<=0||!Number.isSafeInteger(qty)||qty<=0||!result||['invalid','unavailable'].includes(result.status)||!Number.isFinite(result.newRisk)||result.newRisk<=0)return {kind:'unknown',detail:'建値・撤退価格・予定株数を確認してください。'};
  const sign=direction==='short'?-1:1,loss=(entry-stop)*sign*qty,reward=(target-entry)*sign*qty;
  if(!Number.isFinite(loss)||loss<=0||loss!==result.newRisk)return {kind:'unknown',detail:'撤退方向・損失試算を確認してください。'};
  if(!Number.isFinite(reward)||reward<=0)return {kind:'unknown',detail:'利確価格は買いなら建値より上、売りなら建値より下を指定してください。'};
  const ratio=reward/loss;
  if(!Number.isFinite(ratio)||ratio<=0)return {kind:'unknown',detail:'試算範囲を確認してください。'};
  return {kind:'reference',loss,reward,ratio};
 }
 return {summarize,metrics,gauge,comparison,focus,eventIdentity,eventReview,rewardScenario,additionReview};
})();
if(typeof module!=='undefined')module.exports=PretradeView;
