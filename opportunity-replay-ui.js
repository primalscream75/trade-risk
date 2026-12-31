'use strict';
(()=>{
 const by=id=>document.getElementById(id),sel=document.querySelector('[data-replay-rule]'),fmt=n=>n.toLocaleString('ja-JP')+' 円',
  avg=n=>n===null?'未判定':n.toLocaleString('ja-JP',{maximumFractionDigits:1})+' 円';
 const e=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
 const reason={'baseline-skip':'事前見送り',market:'地合い条件',lot:'半量では単位不足',capital:'資金不足',stop:'損切観測後の約定',take:'利確観測後の約定',planned:'予定決済'};
 let report=null,phase='test';
 for(const r of OpportunityReplay.RULES){const opt=e('option',r.name);opt.value=r.id;sel.append(opt);}
 function trades(){
  if(!report)return;
  const p=by('replayTrades'),row=report[phase].find(x=>x.rule===sel.value);p.replaceChildren();
  for(const t of row.records){
   const a=e('div',undefined,'replay-row');
   a.append(e('strong',t.id+'／'+(t.side==='long'?'信用買い':'信用売り')+'／'+reason[t.reason]));
   if(t.decision==='skip')a.append(e('p','見送り（事後仮定・従来の同量損益） '+(t.hypotheticalBaseline===null?'資金条件不成立／未判定':fmt(t.hypotheticalBaseline)),'note'));
   else {
    a.append(e('p',t.qty+'株／費用後 '+fmt(t.net),t.net<0n?'warn':''));
    if(t.triggerAt!==null)a.append(e('p','観測 '+new Date(t.triggerAt).toISOString()+' → 後続約定 '+new Date(t.exitAt).toISOString(),'note'));
    a.append(e('p','仮定約定 '+t.entryExec+' → '+t.exitExec+' 円（決済観測 '+t.exitQuote+' 円）、手数料 '+fmt(t.commission)+'・信用費用 '+fmt(t.financing)+'・滑り '+fmt(t.slippage)+' は価格に反映済み','note'));
   }
   p.append(a);
  }
 }
 function render(){
  if(!report)return;
  const rows=report[phase],base=rows[0].net,p=by('replayCards'),max=Math.max(1,...rows.map(r=>Math.abs(Number(r.net))));
  by('replayScope').textContent=(phase==='train'?'訓練期間 11/1〜11/30':'検証期間 12/1〜12/31')+'（架空、各期間開始100万円・固定6ルール）。計 '+rows[0].opportunities+' 候補、事前見送りも分母に含む。';
  document.querySelectorAll('[data-replay-phase]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.replayPhase===phase)));
  p.replaceChildren();
  for(const r of rows){
   const a=e('div',undefined,'replay-row');
   a.append(e('h3',r.name),e('p','純損益 '+fmt(r.net)+' ／ 従来との差 '+fmt(r.net-base),r.net<0n?'warn':''));
   const bar=e('div',undefined,'replay-bar'),fill=e('span',undefined,r.net<0n?'loss':'gain');
   fill.style.width=(Math.abs(Number(r.net))/max*50)+'%';bar.append(fill);bar.setAttribute('aria-hidden','true');a.append(bar);
   a.append(e('p','最大DD '+fmt(r.maxDD)+' ／ '+(r.maxDDRate*100).toFixed(2)+'%（観測ベース）','note'));
   a.append(e('p','実行仮定 '+r.executed+'／見送り '+r.skipped+'　候補あたり過去標本平均 '+avg(r.meanPerOpportunity),'note'));
   a.append(e('p','見送り仮定：取り逃し利益 '+fmt(r.missedProfit)+'／回避損失額 '+fmt(r.avoidedLoss)+'／資金不成立 '+r.unpricedSkipped+'件','note'));p.append(a);
  }
  trades();
 }
 by('replayRun').onclick=()=>{report=OpportunityReplay.run();if(!report.valid){by('replayReport').hidden=true;by('replayStatus').textContent='対象外：'+report.reason;return;}phase='test';sel.value='stop';by('replayReport').hidden=false;by('replayStatus').textContent='合成試験のみ。将来期待値・実収益改善は未評価。閾値は例示（損切4%・利確6%、数量半分・平常地合いのみ）。';render();};
 document.querySelectorAll('[data-replay-phase]').forEach(b=>b.addEventListener('click',()=>{phase=b.dataset.replayPhase;render();}));sel.addEventListener('change',trades);
})();
