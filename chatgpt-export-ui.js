/* User must select source/scope and generate, then explicitly copy preview. No network/storage writes. */
(function(){
'use strict';
const panel=document.getElementById('chatgptExport');if(!panel)return;
const api=window.TradeChatExport,find=n=>panel.querySelector('[data-export="'+n+'"]');
const source=find('source'),purpose=find('purpose'),scope=find('scope'),position=find('position'),format=find('format'),preview=find('preview'),status=find('status'),copy=find('copy'),generate=find('generate');
let generated=null,selectedSnapshot=null,expiryTimer=null;
const allowed=()=>GuardedStorage.accountDataAllowed()&&!GuardedStorage.isBusy();
const feedbackFind=n=>panel.querySelector('[data-feedback="'+n+'"]');
const feedbackPreview=feedbackFind('preview'),feedbackStatus=feedbackFind('status');
function clearFeedback(){if(feedbackPreview)feedbackPreview.value='';if(feedbackStatus)feedbackStatus.textContent='';}
feedbackFind('generate')?.addEventListener('click',()=>{clearFeedback();try{feedbackPreview.value=JSON.stringify(api.sampleFeedback(purpose.value),null,2);feedbackStatus.textContent='合成例のみ。実結果ではありません。本人未確認・未適用・未保存。';}catch(e){feedbackStatus.textContent=e.message;}});
feedbackFind('clear')?.addEventListener('click',clearFeedback);
function invalidate(message='選択内容を確認し、出力を作成してください。'){generated=null;if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}preview.value='';copy.disabled=true;status.textContent=message;}
function snapshot(){if(source.value==='demo')return api.demo(Date.now());if(!allowed())throw Error('端末内データを照合中です');return window.TradeRiskPortfolio.snapshot();}
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
function localAccountLabel(a,i){return '口座'+(i+1)+(source.value==='demo'?'（合成）':'｜'+String(a.name||'無名口座').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,40)+'（出力は匿名）');}
function dropLocalChoices(){selectedSnapshot=null;scope.replaceChildren(option('','対象を選択'));position.replaceChildren(option('','建玉を選択'));}
function refresh(){
invalidate();dropLocalChoices();
try {selectedSnapshot=snapshot();scope.append(option('all','登録全口座'));selectedSnapshot.accounts.forEach((a,i)=>{const valid=Portfolio.validAccountId(a.id)&&selectedSnapshot.accounts.filter(b=>b.id===a.id).length===1;const opt=option(String(i),localAccountLabel(a,i)+(valid?'':'（照合が必要）'));opt.disabled=!valid;scope.append(opt);});}catch(e){status.textContent=e.message;return;}
if(source.value==='demo')scope.value='all';refreshPositions();}
function refreshPositions(){
invalidate();position.replaceChildren(option('','建玉を選択'));find('positionWrap').hidden=purpose.value!=='security';
if(!selectedSnapshot||!scope.value)return;
const accounts=selectedSnapshot.accounts;selectedSnapshot.positions.forEach((p,i)=>{const a=accounts.findIndex(x=>x.id===p.account);if(a<0||scope.value!=='all'&&String(a)!==scope.value)return;position.append(option(String(i),localAccountLabel(accounts[a],a)+'｜'+String(p.name||p.code||'名称不明').slice(0,80)));});
}
source.addEventListener('change',()=>{clearFeedback();refresh();});purpose.addEventListener('change',()=>{clearFeedback();refreshPositions();});scope.addEventListener('change',refreshPositions);
position.addEventListener('change',()=>invalidate());format.addEventListener('change',()=>invalidate());
generate.addEventListener('click',()=>{invalidate();try{
if(!scope.value)throw Error('出力する口座を選択してください');
if(purpose.value==='security'&&!position.value)throw Error('対象建玉を選択してください');
const fresh=snapshot();if(source.value==='registered'&&JSON.stringify(fresh)!==JSON.stringify(selectedSnapshot)){refresh();throw Error('登録内容が変わりました。再選択してください');}
const now=Date.now();const model=RiskDashboard.overview(fresh,{shock:10,collateralShock:10,threshold:2,expectedAccounts:4},now);
const data=api.build(fresh,model,{purpose:purpose.value,source:source.value,scope:scope.value==='all'?'all':Number(scope.value),positionIndex:position.value===''?-1:Number(position.value)},now);
const wire=api.serialize(data,format.value);preview.value=wire;generated={value:wire,previewValue:preview.value,registered:source.value==='registered',generatedAt:now};copy.disabled=false;
const token=generated;expiryTimer=setTimeout(()=>{if(generated===token)invalidate('生成から5分の期限が過ぎました。再作成してください。');},api.previewMaxAgeMs);
status.textContent='生成：'+new Date(now).toLocaleString('ja-JP')+'。5分以内に内容を確認してコピー。まだ外部送信していません。';
}catch(e){status.textContent=e.message;preview.value='';}});
copy.addEventListener('click',async()=>{
if(!generated||preview.value!==generated.previewValue)return;
if(!api.previewFresh(generated.generatedAt)){invalidate('生成から5分の期限が過ぎたか時計が変わりました。再作成してください。');return;}
if(generated.registered){try{if(!allowed()||JSON.stringify(snapshot())!==JSON.stringify(selectedSnapshot)){invalidate('登録内容が変わったため再出力してください');return;}}catch(e){invalidate('登録内容を照合できません。再出力してください');return;}}
try {if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(generated.value);status.textContent='コピーしました。送信先はご自身で選んでください。';}catch(e){preview.focus();preview.select();status.textContent='自動コピーできませんでした。選択した文章を端末のコピー操作でコピーしてください。';}});
function refreshIfOpen(){if(source.value!=='registered')return;if(panel.hidden||document.hidden){dropLocalChoices();invalidate();}else refresh();}
document.addEventListener('trade-risk-portfolio-change',refreshIfOpen);
window.addEventListener('pagehide',()=>{clearFeedback();if(source.value==='registered'){dropLocalChoices();invalidate('再選択してください');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearFeedback();if(document.hidden&&source.value==='registered'){dropLocalChoices();invalidate('画面を離れたため再出力が必要です。');}else if(!document.hidden&&source.value==='registered'&&!selectedSnapshot&&!panel.hidden)refresh();});
window.addEventListener('storage',refreshIfOpen);
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.tab==='chatgptExport')refresh();else{clearFeedback();if(source.value==='registered'){dropLocalChoices();invalidate();}}}));
refresh();
})();
