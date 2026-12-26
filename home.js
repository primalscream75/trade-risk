'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const root=$('homeSummary'),accounts=$('homeAccounts'),issues=$('homeIssues');
 if(!root||!accounts||!issues)return;
 const node=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
 const nav=id=>document.querySelector('[data-tab="'+id+'"]')?.click();
 function render(){
  const state=window.TradeRiskPortfolio?.snapshot?.();if(!state)return;
  const result=TradeRiskHome.summarize(state);
  root.replaceChildren();accounts.replaceChildren();issues.replaceChildren();
  root.append(node('h3',result.status,result.errors?'warn':''));
  const overview=node('p',result.accountCount+' / 4口座登録・'+result.positionCount+'建玉・要修正'+result.errors+'件・要確認'+result.warnings+'件','note');
  root.append(overview);
  root.append(node('p','この表示は端末に保存した情報の確認です。最新のSBI残高や安全性は保証しません。','note'));
  if(!result.accountCount){
   const msg=node('p','まず口座を登録し、SBIの明細を目視して手入力または端末内の文字を貼り付けてください。','note');root.append(msg);
  }
  if(!result.issues.length)issues.append(node('p','登録データの形式チェックでは問題が見つかりませんでした。ただし実際の保有・追証状況は未確認です。','note'));
  for(const x of result.issues){
   const line=node('div','','metric');
   line.append(node('span',x.scope+'：'+x.msg));
   line.append(node('b',x.severity==='error'?'要修正':'要確認',x.severity==='error'?'warn':''));
   issues.append(line);
  }
  for(const a of result.accounts){
   const card=node('div','','result');
   card.append(node('h3',a.name));
   card.append(node('p',a.positions+'建玉／'+(a.issues?a.issues+'件の確認事項':'入力上の警告なし（最新・完全を保証しません）'),'note'));
   const btn=node('button','口座・建玉を確認');btn.type='button';btn.addEventListener('click',()=>nav('portfolio'));card.append(btn);
   accounts.append(card);
  }
 }
 for(const [id,destination] of [['homeOpenImport','import'],['homeOpenDashboard','dashboard'],['homeOpenPortfolio','portfolio'],['homeOpenPosition','position']]){
  $(id)?.addEventListener('click',()=>nav(destination));
 }
 document.addEventListener('trade-risk-portfolio-change',render);
 render();
})();
