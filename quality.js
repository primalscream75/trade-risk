'use strict';
(()=>{
 const root=document.getElementById('qualityReport');if(!root)return;
 const view=()=>{
  const s=window.TradeRiskPortfolio?.snapshot?.(); if(!s)return;
  const a=TradeRiskQuality.audit(s);
  root.replaceChildren();const p=document.createElement('p');p.className='note';p.textContent=`${a.readiness}｜重大 ${a.errors}件・注意 ${a.warnings}件（取得済みの端末内データのみ）`;root.append(p);
  const list=document.createElement('div');const max=35;
  for(const issue of a.issues.slice(0,max)){
   const e=document.createElement('div');e.className='metric';const l=document.createElement('span');l.textContent=issue.scope+'：'+issue.msg;const mark=document.createElement('b');mark.textContent=issue.severity==='error'?'要修正':'要確認';if(issue.severity==='error')mark.className='warn';e.append(l,mark);list.append(e);
  }root.append(list);
  if(a.issues.length>max){const more=document.createElement('p');more.className='note';more.textContent=`ほか${a.issues.length-max}件。全件はJSON監査レポートで確認してください。`;root.append(more);}
 };
 function download(name,content,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 const csvCell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const safeText=v=>/^[\s]*[=+@\-\t\r]/.test(String(v??''))?"'"+String(v):String(v??'');
 const exportCSV=()=>{
  const s=window.TradeRiskPortfolio?.snapshot?.();if(!s)return;
  if(!confirm('口座名・銘柄・価格・株数を含む機密CSVを端末に保存します。安全な保存先を確認しましたか？'))return;
  const a=new Map(s.accounts.map(x=>[x.id,x.name]));
  const header=['口座名','銘柄名','銘柄コード','テーマ','取引種類','明細ID','株数','建単価','現在値','撤退価格','建玉編集日時','実際の価格時点（自己確認）'];
  const rows=s.positions.map(x=>[safeText(a.get(x.account)||'不明'),safeText(x.name),safeText(x.code||''),safeText(x.theme||''),x.kind,safeText(x.lotKey||''),x.qty,x.entry,x.current,x.stop||'',x.updatedAt||'',PriceUpdate.observedTime(x)===null?'':new Date(PriceUpdate.observedTime(x)).toISOString()]);
  download('trade-risk-positions-'+new Date().toISOString().slice(0,10)+'.csv','\ufeff'+[header,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
 };
 document.getElementById('exportPositionsCSV')?.addEventListener('click',exportCSV);
 document.getElementById('exportAuditJSON')?.addEventListener('click',()=>{
  const s=window.TradeRiskPortfolio?.snapshot?.();if(!s)return;
  const a=TradeRiskQuality.audit(s);
  download('trade-risk-quality-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({format:'trade-risk-quality',version:1,...a},null,2),'application/json');
 });
 document.addEventListener('trade-risk-portfolio-change',view);document.addEventListener('DOMContentLoaded',view);view();
})();
