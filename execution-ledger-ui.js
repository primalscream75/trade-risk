'use strict';
const ExecutionLedgerUI=(()=>{
 function init(currentPlans){
 const wrap=document.querySelector('[data-execution-ledger]'),q=k=>wrap.querySelector('[data-el="'+k+'"]'),E=ExecutionLedger;
 if(!wrap)return;let input=null,generation=0,preview=null,comparison=null,timer=null,orderCache=[],profile=null,sourceInput=null,inputEncoding=null,reading=false,canReuse=false;
 const C=ExecutionPlanCompare;
 const labels={orderId:'注文ID',executionId:'約定ID',time:'約定日時（UTC/JST）',code:'銘柄コード',product:'商品区分',action:'取引区分',side:'売買',qty:'株数',price:'約定単価（円）',fee:'明示費用（円）'};
 function row(l,v){const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b');d.className='metric';s.textContent=l;b.textContent=v;d.append(s,b);return d;}
 function clearComparison(message='元計画版を選び、改めて架空資料を確認してください。',reset=false){clearTimeout(timer);comparison=null;q('comparisonResult').replaceChildren();q('comparisonStatus').textContent=message;q('planConfirm').checked=false;if(reset){orderCache=[];q('orderFilter').value='';q('orderInfo').textContent='';q('comparison').hidden=true;q('order').replaceChildren(new Option('選択してください',''));q('plan').replaceChildren(new Option('選択してください',''));}}
 function selectPlans(){clearComparison();const o=C.order(preview,q('account').value,q('order').value);q('plan').replaceChildren(new Option('選択してください',''));const matches=C.candidates(currentPlans(),o);for(const r of matches)q('plan').append(new Option(r.plan.planId+' / 改訂'+r.plan.revision+' / '+r.plan.security.code,TradePlanCore.identity(r.plan)));q('planInfo').textContent=o.valid?matches.length+'版の同コード・区分候補。元登録日時と全約定を比較時に確認。自動紐付けなし。':'新規注文IDを選択してください。';}
 function renderOrders(){
  q('order').replaceChildren(new Option('選択してください',''));
  const filter=q('orderFilter').value.trim();
  const {total,items}=C.searchOrders(orderCache,filter);
  for(const o of items)q('order').append(new Option(o.orderId+' / '+o.code+' / '+o.product+' / '+o.fillCount+'約定',o.orderId));
  q('orderInfo').textContent='新規候補 '+total+'件 / 提供範囲 '+orderCache.length+'件。'+(total>100?'先頭100件のみ。注文ID・銘柄コードで絞ってください。':'全候補を表示。')+' 絞込は表示だけ。選んだ注文の資料内全約定で比較（全件性未確認）。';
  selectPlans();
 }
 function prepareComparison(){clearComparison('',true);if(!preview?.arithmeticMatches)return;q('comparison').hidden=false;orderCache=C.orders(preview);renderOrders();}
 q('orderFilter').addEventListener('input',renderOrders);
 const ids=()=>({account:q('account').value,order:q('order').value,plan:q('plan').value});
 function checkComparison(){if(!comparison)return;if(!C.remainsCurrent(comparison,preview,currentPlans(),ids(),q('planConfirm').checked,Date.now())){clearComparison('時刻・日付・元計画・台帳が変わりました。再比較してください。');return;}const delay=comparison.nextCheck-Date.now();if(delay<=0){clearComparison('期限または日付が変わりました。再比較してください。');return;}timer=setTimeout(checkComparison,Math.min(2147483647,delay+1));}
 q('order').onchange=selectPlans;q('plan').onchange=()=>clearComparison();q('planConfirm').onchange=()=>{if(comparison)clearComparison();};
 q('compare').onclick=()=>{const confirmed=q('planConfirm').checked;clearTimeout(timer);comparison=null;q('comparisonResult').replaceChildren();
  if(!wrap.open||document.hidden||document.querySelector('#import').hidden){clearComparison('表示中に確認してください。');return;}
  const m=C.compare(preview,currentPlans(),ids(),confirmed,Date.now());
  if(!m.valid){q('comparisonStatus').textContent='比較保留：'+m.reason;q('planConfirm').checked=false;return;}
  comparison=m;const o=m.out,p=q('comparisonResult'),note=document.createElement('p');
  const relation=({equal:'同値',adverse:'不利方向',favorable:'有利方向'})[o.relation];
  note.className=o.relation==='adverse'?'warn':'note';note.dataset.executionPlanDelta='yes';
  note.textContent='元候補 '+o.planPrice+'円 → 資料内加重平均 '+o.averagePrice+'円 / '+relation+'（単価差 '+o.differencePrice+'円、数値のみ）';
  p.append(note,row('架空口座／注文ID',o.account+' / '+o.orderId),row('元計画版',o.planIdentity+(o.oldRevision?'（旧版・歴史参照）':'')+(o.expired?'（期限切れ・参照のみ）':'（期限内・未確認）')),row('提供範囲の新規約定',o.fillCount+'件 / '+o.quantity+'株'),row('費用別約定代金',o.grossYen+'円'),row('明示費用（総費用未確認）',o.feeYen+'円'),row('元登録日時（申告）',o.registeredAt),row('提供約定時刻範囲（UTC）',o.minTime+' ～ '+o.maxTime),row('元計画期限（申告）',o.expiresAt),row('計画数量・真正性・執行遵守・実損益','未確認'));
  const detail=document.createElement('p');detail.className='note';detail.textContent='平均＝提供全fillの数量×単価合計÷数量。小数4桁四捨五入（方向は丸め前の厳密差）'+(o.roundedAverage?'・端数丸めあり':'・表示精度内')+'。費用は別、同時刻順序・全件性・実約定との対応・当初の注文数は未確認。'+(o.atRegistrationTie?' 元登録と最初の約定が同時刻で順序不明。':'')+' 実績・保有・注文へ結合しません。';p.append(detail);q('comparisonStatus').textContent='架空の登録値を並べた参照比較のみ。';note.scrollIntoView({block:'nearest'});checkComparison();
 };
 window.addEventListener('trade-risk-plan-records-changed',()=>{if(preview?.arithmeticMatches)selectPlans();});
 window.addEventListener('storage',()=>{leave();q('status').textContent='別タブの登録変更。列候補と一時資料を消去しました。再確認してください。';});
 function updateFormat(){
  const available=canReuse&&sourceInput==='file'&&E.matchingProfile(input,profile,inputEncoding);
  q('reuseFormat').disabled=!available;
  q('formatInfo').textContent=available?'同じ見出し・列順・選択文字コードです。前回の列候補だけ反映できます。列の意味は未確認、毎回照合してください。':profile?'前回照合済みの列候補をこの画面内だけ保持。今回の承認は別に必要です。':'列候補なし。10列を元資料から明示選択してください。';
 }
 function invalidate(){clearComparison('',true);preview=null;q('result').replaceChildren();q('status').textContent='照合条件を確認して再表示してください。';updateFormat();}
 function controls(){const a=['A','B','C','D'].includes(q('account').value);q('file').disabled=!a||!q('synthetic').checked;q('demo').disabled=!a;}
 function wipe(message,keepProfile=false){if(!keepProfile||reading)profile=null;reading=false;canReuse=false;sourceInput=null;inputEncoding=null;clearComparison('',true);generation++;input=null;preview=null;q('file').value='';q('map').replaceChildren();q('mapping').hidden=true;q('confirm').checked=false;for(const k of ['from','to','count','qty','amount','fee'])q(k).value='';q('result').replaceChildren();q('status').textContent=message;controls();updateFormat();}
 function install(text,kind,encoding){
  input=E.inspect(text);sourceInput=kind;inputEncoding=encoding;canReuse=kind==='file'&&E.matchingProfile(input,profile,encoding);if(!canReuse)profile=null;q('mapping').hidden=false;q('map').replaceChildren();
  for(const k of E.F){const label=document.createElement('label'),s=document.createElement('select');label.textContent=labels[k];s.dataset.elMap=k;const opt=document.createElement('option');opt.value='';opt.textContent='列を選択';s.append(opt);input.header.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+': '+h;s.append(o);});label.append(s);q('map').append(label);}
  q('status').textContent='架空CSV '+input.rows.length+' 件。列、定義、照合資料を確認してください。';updateFormat();
 }
 function config(){const c={sourceKind:q('synthetic').checked?'synthetic':'',confirm:q('confirm').checked,mapping:{}};for(const k of ['account','from','to','count','qty','amount','fee'])c[k]=q(k).value;wrap.querySelectorAll('[data-el-map]').forEach(s=>c.mapping[s.dataset.elMap]=s.value===''?null:Number(s.value));return c;}
 q('account').onchange=()=>{q('synthetic').checked=false;wipe('口座を変更しました。架空資料を再選択してください。',true);};
 q('synthetic').onchange=()=>wipe('架空資料のみを選択してください。',q('synthetic').checked);
 q('encoding').onchange=()=>wipe('文字コードを変更しました。再選択してください。');
 q('clear').onclick=()=>wipe('入力と一時候補を消去しました。');
 q('demo').onclick=()=>{wipe('架空例');q('synthetic').checked=true;q('encoding').value='utf-8';controls();install(E.SAMPLE,'demo','utf-8');E.F.forEach((k,i)=>wrap.querySelector('[data-el-map="'+k+'"]').value=String(i));Object.entries({from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40'}).forEach(([k,v])=>q(k).value=v);};
 q('file').onchange=async()=>{const f=q('file').files[0];wipe('読み込み中',true);if(!f||q('file').disabled){profile=null;updateFormat();return;}const g=generation,encoding=q('encoding').value;reading=true;try{if(f.size>2000000)throw Error('200万バイト上限');const b=new Uint8Array(await f.arrayBuffer());if(g!==generation||q('file').disabled||!wrap.open||document.hidden||document.querySelector('#import').hidden)return;reading=false;install(E.decode(b,encoding),'file',encoding);}catch(e){if(g===generation)wipe('読取保留：'+e.message);}finally{if(g===generation)reading=false;}};
 q('reuseFormat').onclick=()=>{
  if(!canReuse||sourceInput!=='file'||!E.matchingProfile(input,profile,inputEncoding)||q('encoding').value!==inputEncoding||!wrap.open||document.hidden||document.querySelector('#import').hidden){profile=null;canReuse=false;updateFormat();return;}
  for(const k of E.F)wrap.querySelector('[data-el-map="'+k+'"]').value=String(profile.mapping[k]);
  canReuse=false;q('confirm').checked=false;invalidate();q('status').textContent='前回の列候補10列のみ反映。今回の口座・期間・元資料の値と列の意味を確認して照合してください。';
 };

 q('mapping').addEventListener('input',e=>{if(e.target.matches('[data-el-map]')){profile=null;canReuse=false;}if(e.target!==q('confirm'))q('confirm').checked=false;invalidate();});
 q('preview').onclick=()=>{
  invalidate();
  try{
   if(document.hidden||!wrap.open||document.querySelector('#import').hidden)throw Error('表示中に再確認してください');
   const c=config(),now=Date.now(),p=q('result');let r;
   if(sourceInput==='file'&&inputEncoding===q('encoding').value){const v=E.previewWithProfile(input,c,inputEncoding,now);r=v.report;profile=v.profile;}else{r=E.preview(input,c,now);profile=null;}
   canReuse=false;updateFormat();preview=r;
   p.append(row('架空口座・件数',r.account+' / '+r.readCount),row('元資料との件数／数量／代金／明示費用', [r.countMatches,r.qtyMatches,r.amountMatches,r.feeMatches].map(x=>x?'一致':'保留').join(' / ')));
   if(r.arithmeticMatches){prepareComparison();p.append(row('注文ID数／約定ID数',r.orderCount+' / '+r.readCount),row('約定株数合計',r.qty+' 株'),row('数量×約定単価の合計（費用別）',r.grossYen+' 円'),row('明示費用合計（総費用未確認）',r.declaredFeeYen+' 円'));
    const d=document.createElement('details'),s=document.createElement('summary');s.textContent='全件照合候補の明細（'+r.rows.length+'件）';d.append(s);
    let pageIndex=0;const pageSize=100,list=document.createElement('div'),note=document.createElement('p'),buttons=document.createElement('div'),prev=document.createElement('button'),next=document.createElement('button');
    note.className='note';note.dataset.executionDetailRange='yes';buttons.className='pair';prev.type=next.type='button';prev.textContent='前の100件';next.textContent='次の100件';prev.dataset.executionPrev='yes';next.dataset.executionNext='yes';buttons.append(prev,next);d.append(note,buttons,list);
    function renderPage(){const start=pageIndex*pageSize,end=Math.min(start+pageSize,r.rows.length);list.replaceChildren();note.textContent=(start+1)+'〜'+end+'件 / '+r.rows.length+'件（提供範囲の表示のみ）';prev.disabled=pageIndex===0;next.disabled=end===r.rows.length;buttons.hidden=r.rows.length<=pageSize;
     for(const rec of r.rows.slice(start,end)){const n=document.createElement('p');n.className='note';n.textContent=rec.orderId+' / '+rec.executionId+' / '+rec.code+' '+rec.product+' '+rec.action+' '+rec.side+' / '+rec.sourceTime+' / '+rec.qty+'株 × '+rec.priceYen+'円 = '+rec.grossYen+'円 / 明示費用 '+rec.declaredFeeYen+'円';list.append(n);}
    }
    prev.onclick=()=>{if(pageIndex>0){pageIndex--;renderPage();}};next.onclick=()=>{if((pageIndex+1)*pageSize<r.rows.length){pageIndex++;renderPage();}};renderPage();p.append(d);
   }else {for(const e of r.errors.slice(0,20))p.append(row('論理行 '+e.row,e.reason));if(r.errors.length>20)p.append(row('その他保留',String(r.errors.length-20)));}
   q('status').textContent=r.arithmeticMatches?'算術照合一致（架空の候補のみ）。全件性・真正性・費用完全性・同時刻順序は未確認。実損益・計画・建玉へ結合しません。':'全件保留：不一致または不正な資料です。台帳候補は作成しません。';
  }catch(e){profile=null;canReuse=false;updateFormat();q('status').textContent='全件保留：'+e.message;}
 };
 function leave(){q('synthetic').checked=false;q('account').value='';wipe('入力を消去しました。口座・架空資料を選び直してください。');}
 new MutationObserver(()=>{if(document.querySelector('#import').hidden)leave();}).observe(document.querySelector('#import'),{attributes:true,attributeFilter:['hidden']});
 wrap.addEventListener('toggle',()=>{if(!wrap.open)leave();});document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});window.addEventListener('pagehide',leave);window.addEventListener('pageshow',e=>{if(e.persisted)leave();});controls();updateFormat();
 }
 return {init};
})();
