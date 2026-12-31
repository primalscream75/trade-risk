'use strict';
(()=>{
 const wrap=document.querySelector('[data-local-settlement]'), q=k=>wrap.querySelector('[data-lsi="'+k+'"]'), core=LocalSettlementImport;
 let inspected=null,generation=0,sourceKind=null,verified=null,review=null;
 const validAccount=()=>['A','B','C','D'].includes(q('account').value);
 function accountControls(){q('file').disabled=!validAccount();q('demo').disabled=!validAccount();q('confirmLabel').textContent='合成・匿名化済みの口座 '+(validAccount()?q('account').value:'未選択')+' のみ・信用決済明細で、費用の定義も確認した';}
 function todayJst(){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+'-'+v.month+'-'+v.day;}
 const fields={id:'決済明細ID',date:'決済日（YYYY-MM-DD）',security:'銘柄コード',side:'売買区分',net:'費用控除後損益',gross:'費用控除前損益',commission:'手数料',financing:'信用金利等',other:'その他費用'};
 const yen=x=>x===null?'未確認':x.toLocaleString('ja-JP')+' 円';
 function dropReviewOutput(){review=null;q('reviewResult').replaceChildren();q('reviewText').value='';q('reviewCopy').disabled=true;q('reviewStatus').textContent='';}
 function dropReview(){verified=null;dropReviewOutput();q('reviewWrap').hidden=true;}
 function invalidate(){dropReview();q('result').replaceChildren();q('status').textContent='設定を確認し、もう一度プレビューしてください。';}
 function config(){
  const mapping={};wrap.querySelectorAll('[data-lsi-map]').forEach(s=>mapping[s.dataset.lsiMap]=s.value===''?null:Number(s.value));
  const c={mapping,confirm:q('confirm').checked,sourceKind,asOf:todayJst()};
  for(const k of ['account','mode','from','to','count','total','long','short'])c[k]=q(k).value;
  return c;
 }
 function reviewCurrent(){
  if(!verified||verified.input!==inspected||JSON.stringify(config())!==verified.signature||!wrap.open||document.querySelector('#tradeReview').hidden)throw Error('資料・口座・確認内容が変わりました。再度、照合プレビューしてください。');
  return verified.result;
 }
 const rate=v=>v===null?'未判定':(v*100).toFixed(1)+'%';
 const mean=v=>v===null?'未判定':v.toLocaleString('ja-JP',{maximumFractionDigits:2})+' 円';
 const amount=v=>v===null?'未確認':yen(BigInt(v));
 q('reviewPurpose').addEventListener('change',dropReviewOutput);
 q('reviewBuild').onclick=()=>{
  dropReviewOutput();
  try{
   const r=reviewCurrent(),purpose=q('reviewPurpose').value,report=SettlementWorkflow.build(r,purpose),s=report.summary,now=Date.now(),wire=SettlementWorkflow.text(r,purpose,now),p=q('reviewResult');
   p.append(row('分析の基準日（取込終了日）',report.scope.anchorDate),row('対象口座・分析した範囲',report.account+' / '+report.from+'〜'+report.to),row('対象期間の費用後損益',amount(s.netYen)),row('対象の決済明細',s.n+'件（範囲外 '+report.scope.outsidePeriodCount+'件を除外）'),row('取込全期間の照合用合計（対象成績とは別）',report.inputRange.from+'〜'+report.inputRange.to+' / '+amount(r.candidateNet)),row('資料の開始日',report.scope.inputStartsAfterRequested?'対象期間の先頭 '+report.scope.requestedFrom+' から '+report.from+' の前日まで資料外。全期間の成績は不明。':'指定範囲を含む（資料の完全性は未確認）'),row('勝・負・損益0（決済明細）',s.wins+' / '+s.losses+' / '+s.flat),row('勝率（決済明細）',rate(s.winRate)),row('平均利益／平均損失',mean(s.avgWinYen)+' / '+mean(s.avgLossYen)),row('過去平均損益／明細',mean(s.avgNetPerSettlementYen)),row('PF（利益計／損失計）',s.profitFactor===null?'未判定':s.profitFactor.toFixed(2)),row('費用内訳の合計',amount(s.costsYen)),row('日別確定損益累積の低下額',amount(report.observedDailyRealizedDrawdownYen)));
   for(const x of report.periods.slice(-6))p.append(row(x.key+'（'+x.n+'明細）',amount(x.netYen)));
   const note=document.createElement('p');note.className='note';note.textContent='決済明細の記述統計。実取引の期待値・口座の最大ドローダウンではありません。表示は直近6期間、出力は最大31期間。対象外の取引金額はコピーに含めません。';p.append(note);
   q('reviewText').value=wire;review={verified,purpose,wire,now};q('reviewCopy').disabled=false;q('reviewStatus').textContent='未送信。5分以内にプレビューを確認して、必要な場合だけコピーしてください。';
  }catch(e){q('reviewStatus').textContent='集計保留：'+e.message;}
 };
 q('reviewCopy').onclick=async()=>{
  const token=review;
  try{
   reviewCurrent();
   const elapsed=token?Date.now()-token.now:Infinity;
   if(!token||token.verified!==verified||token.purpose!==q('reviewPurpose').value||token.wire!==q('reviewText').value||elapsed<0||elapsed>=300000)throw Error('出力が変わったか期限切れです。再作成してください。');
  }catch(e){dropReviewOutput();q('reviewStatus').textContent=e.message;return;}
  try{
   if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
   await navigator.clipboard.writeText(token.wire);
   if(review===token)q('reviewStatus').textContent='コピーしました。既存の投資チャットへご自身で貼り付けてください。';
  }catch(e){if(review===token){q('reviewText').focus();q('reviewText').select();q('reviewStatus').textContent='選択した文章を端末の操作でコピーしてください。';}}
 };
 function wipe(message){dropReview();generation++;inspected=null;sourceKind=null;q('file').value='';q('map').replaceChildren();q('mapping').hidden=true;q('confirm').checked=false;for(const k of ['from','to','count','total','long','short'])q(k).value='';q('result').replaceChildren();q('status').textContent=message;}
 function row(label,txt){const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b');d.className='metric';s.textContent=label;b.textContent=txt;d.append(s,b);return d;}
 function renderMap(){
  q('map').replaceChildren();if(!inspected)return;
  for(const key of Object.keys(fields)){
   if(q('mode').value!=='separate'&&['gross','commission','financing','other'].includes(key))continue;
   const label=document.createElement('label'),s=document.createElement('select');label.textContent=fields[key];s.dataset.lsiMap=key;
   const empty=document.createElement('option');empty.value='';empty.textContent='列を選択';s.append(empty);
   inspected.header.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+': '+h;s.append(o);});
   label.append(s);q('map').append(label);
  }
 }
 function install(text){
  inspected=core.inspect(text);q('mapping').hidden=false;renderMap();q('status').textContent='CSV読取：'+inspected.rows.length+' 明細。見出し・費用の意味を選択し、元資料と照合してください。';
 }
 q('demo').onclick=()=>{
  if(!validAccount())return wipe('先に匿名口座を選択してください。');wipe('合成例を準備');q('mode').value='separate';q('encoding').value='utf-8';sourceKind='demo';install(core.SAMPLE);
  Object.entries({id:0,date:1,security:2,side:3,gross:4,commission:5,financing:6,other:7,net:8}).forEach(([k,v])=>wrap.querySelector('[data-lsi-map="'+k+'"]').value=String(v));
  Object.entries({from:'2026-12-01',to:'2026-12-02',count:'2',total:'9400',long:'買',short:'売'}).forEach(([k,v])=>q(k).value=v);
  q('status').textContent='合成例2明細・口座 '+q('account').value+'。例示の設定を確認してからプレビューしてください。';
 };
 q('file').addEventListener('change',async()=>{
  const file=q('file').files[0];wipe('読み込み中');if(!file||!validAccount())return;
  const g=generation,encoding=q('encoding').value;
  try{if(file.size>2000000)throw Error('200万バイトまで');const bytes=new Uint8Array(await file.arrayBuffer());if(g!==generation||!validAccount())return;sourceKind='anonymous';install(core.decode(bytes,encoding));}
  catch(e){if(g===generation){wipe('読取保留：'+e.message);}}
 });
 q('encoding').addEventListener('change',()=>wipe('文字コードを変更しました。ファイルを再選択してください。'));
 q('account').addEventListener('change',()=>{wipe('口座を変更しました。合成例またはファイルを再選択してください。');accountControls();});
 q('mode').addEventListener('change',()=>{q('confirm').checked=false;renderMap();invalidate();});
 q('mapping').addEventListener('input',e=>{if(e.target!==q('confirm'))q('confirm').checked=false;invalidate();});
 q('clear').onclick=()=>wipe('入力と候補を消去しました。');
 q('preview').onclick=()=>{
  invalidate();
  try{
   const c=config();
   const r=core.preview(inspected,c), p=q('result');
   p.append(row('入力の種類',r.sourceKind==='demo'?'合成例':'本人選択の匿名資料（真正性未確認）'),row('日付照合基準（端末時計・日本時間）',r.asOf),row('対象口座・期間',c.account+' / '+c.from+'〜'+c.to),row('読取／元資料件数',r.total+' / '+r.expectedCount),row('計算可能／保留',r.accepted+' / '+r.excluded),row('件数残差',String(r.countResidual)),row('費用後元資料との残差',yen(r.netResidual)),row('費用内訳不一致',r.mode==='separate'?r.residualRows+' 件':'未確認（控除済みのみ）'));
   if(r.accepted){p.append(row('計算可能明細の費用後合計',yen(r.candidateNet)));for(const record of r.candidates.slice(0,5)){p.append(row(record.date+' / '+record.security+' / '+(record.side==='long'?'買':'売'),yen(record.net)));}if(r.accepted>5)p.append(row('残りの計算可能明細',String(r.accepted-5)));}
   for(const e of r.errors.slice(0,30)){const n=document.createElement('p');n.className='note warn';n.textContent='論理行 '+e.row+'：'+e.reason;p.append(n);}
   if(r.errors.length>30)p.append(row('その他保留',String(r.errors.length-30)));
   q('status').textContent=(r.arithmeticMatches?'入力した元資料との算術照合一致。':'照合保留：残差または欠落あり。')+' 実SBI定義・全件性未確認／未保存・未適用。';
   if(r.arithmeticMatches){verified={input:inspected,signature:JSON.stringify(c),result:r};q('reviewWrap').hidden=false;}
  }catch(e){q('status').textContent='プレビュー保留：'+e.message;}
 };
 function leave(){q('account').value='';wipe('入力を消去しました。匿名口座を選び直してください。');accountControls();}
 new MutationObserver(()=>{if(document.querySelector('#tradeReview').hidden||!wrap.open)leave();}).observe(document.querySelector('#tradeReview'),{attributes:true,attributeFilter:['hidden']});
 wrap.addEventListener('toggle',()=>{if(!wrap.open)leave();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)dropReview();});window.addEventListener('pagehide',leave);window.addEventListener('pageshow',e=>{if(e.persisted)leave();});accountControls();
})();
