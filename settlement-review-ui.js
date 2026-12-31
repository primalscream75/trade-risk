'use strict';
(()=>{
 const by=id=>document.getElementById(id), source=by('settlementCsv'), account=document.querySelector('[data-settlement-account]'), group=document.querySelector('[data-settlement-group]');
 let parsed=null;
 const currency=n=>n.toLocaleString('ja-JP')+' 円';
 const average=n=>n===null?'未判定':n.toLocaleString('ja-JP',{maximumFractionDigits:2})+' 円';
 const rate=n=>n===null?'未判定':(n*100).toFixed(1)+'%';
 const pf=n=>n===null?'未判定（除外あり・損失なし・対象なし）':n.toFixed(2);
 const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
 function metric(parent,label,value,cls){const row=node('div',undefined,'metric');row.append(node('span',label),node('b',value,cls));parent.append(row);}
 const names={long:'信用買い',short:'信用売り',day:'デイトレ',swing:'スイング',unknown:'未分類'};
 function hideResults(message){
  parsed=null;by('settlementFilters').hidden=true;by('settlementErrors').hidden=true;
  by('settlementResult').replaceChildren();by('settlementGroups').replaceChildren();by('settlementErrorList').replaceChildren();
  by('settlementStatus').textContent=message;
 }
 function render(){
  if(!parsed?.valid)return;
  const result=SettlementReview.analyze(parsed,account.value,group.value);
  if(!result)return;
  const p=by('settlementResult'),g=by('settlementGroups'),s=result.summary;
  p.replaceChildren();g.replaceChildren();
  metric(p,'対象決済明細',s.n+' 件');
  if(!s.n){p.append(node('p','対象明細なし（0円の実績とは判定しません）','note'));return;}
  metric(p,'入力標本・計算可能分の費用後損益',currency(s.net),s.net<0n?'warn':'hero');
  metric(p,'粗損益',currency(s.gross));metric(p,'確認済み費用（計）',currency(s.costs));
  metric(p,'勝・負・損益0',s.wins+' / '+s.losses+' / '+s.flat+' 件');
  metric(p,'勝率（全明細数を分母）',rate(s.winRate));
  metric(p,'平均利益／平均損失額',average(s.avgWin)+' / '+average(s.avgLoss));
  metric(p,'費用後平均損益／決済明細',average(s.historicMean));metric(p,'PF（利益計／損失額計）',pf(s.profitFactor));
  if(s.ratesHeld)p.append(node('p','入力全体に除外明細があるため、勝率・平均・PFは全範囲で未判定。','note warn'));
  p.append(node('p','全件性は未確認。小標本も含む記述統計であり有効性・収益改善の証拠ではありません。','note'));
  const max=result.groups.reduce((a,b)=>Math.max(a,Math.abs(Number(b.net))),1);
  g.append(node('h3','入力標本の比較'));
  for(const r of result.groups){
   const card=node('div',undefined,'settlement-group');
   const label=['side','style'].includes(group.value)?names[r.key]||r.key:r.key;
   card.append(node('h4',label),node('p',currency(r.net)+' ／ '+r.n+' 明細',r.net<0n?'warn':''));
   const bar=node('div',undefined,'settlement-bar'),fill=node('div',undefined,r.net<0n?'loss':'gain');
   fill.style.width=(Math.abs(Number(r.net))/max*100)+'%';bar.append(fill);bar.setAttribute('aria-hidden','true');card.append(bar);
   card.append(node('p','勝率 '+rate(r.winRate)+' ／ 過去平均 '+average(r.historicMean)+' ／ PF '+pf(r.profitFactor),'note'));g.append(card);
  }
 }
 function analyze(){
  hideResults('集計中');account.value='all';parsed=SettlementReview.parse(source.value);
  const p=parsed;
  by('settlementStatus').textContent=p.valid?'合成・匿名入力：'+p.total+' 明細／計算可能 '+p.accepted+'／除外 '+p.excluded+'。元データの全件性は未確認。':'解析保留：'+p.errors[0].reason+'。明細数不明・全件集計なし。';
  by('settlementStatus').classList.toggle('warn',!p.valid||p.excluded!==0);
  if(p.errors.length){by('settlementErrors').hidden=false;by('settlementErrors').open=true;
   p.errors.slice(0,100).forEach(e=>by('settlementErrorList').append(node('li',(e.row?'論理行 '+e.row+'：':'')+e.reason)));
   if(p.errors.length>100)by('settlementErrorList').append(node('li','ほか '+(p.errors.length-100)+' 件'));}
  if(!p.valid)return;
  by('settlementFilters').hidden=false;render();
 }
 function clear(){source.value='';account.value='all';group.value='theme';hideResults('入力を消去しました。');by('settlementStatus').classList.remove('warn');}
 by('settlementDemo').onclick=()=>{source.value=SettlementReview.SAMPLE;account.value='all';group.value='theme';analyze();};
 by('settlementAnalyze').onclick=analyze;by('settlementClear').onclick=clear;
 source.addEventListener('input',()=>{hideResults('入力が変わりました。再度、分析してください。');by('settlementStatus').classList.remove('warn');});
 account.addEventListener('change',render);group.addEventListener('change',render);
 by('settlementSchema').textContent=SettlementReview.HEADER.join(', ');
 window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)clear();});
})();
