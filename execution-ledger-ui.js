'use strict';
(()=>{
 const wrap=document.querySelector('[data-execution-ledger]'),q=k=>wrap.querySelector('[data-el="'+k+'"]'),E=ExecutionLedger;
 if(!wrap)return;let input=null,generation=0,preview=null;
 const labels={orderId:'注文ID',executionId:'約定ID',time:'約定日時（UTC/JST）',code:'銘柄コード',product:'商品区分',action:'取引区分',side:'売買',qty:'株数',price:'約定単価（円）',fee:'明示費用（円）'};
 function row(l,v){const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b');d.className='metric';s.textContent=l;b.textContent=v;d.append(s,b);return d;}
 function invalidate(){preview=null;q('result').replaceChildren();q('status').textContent='照合条件を確認して再表示してください。';}
 function controls(){const a=['A','B','C','D'].includes(q('account').value);q('file').disabled=!a||!q('synthetic').checked;q('demo').disabled=!a;}
 function wipe(message){generation++;input=null;preview=null;q('file').value='';q('map').replaceChildren();q('mapping').hidden=true;q('confirm').checked=false;for(const k of ['from','to','count','qty','amount','fee'])q(k).value='';q('result').replaceChildren();q('status').textContent=message;controls();}
 function install(text){
  input=E.inspect(text);q('mapping').hidden=false;q('map').replaceChildren();
  for(const k of E.F){const label=document.createElement('label'),s=document.createElement('select');label.textContent=labels[k];s.dataset.elMap=k;const opt=document.createElement('option');opt.value='';opt.textContent='列を選択';s.append(opt);input.header.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=(i+1)+': '+h;s.append(o);});label.append(s);q('map').append(label);}
  q('status').textContent='架空CSV '+input.rows.length+' 件。列、定義、照合資料を確認してください。';
 }
 function config(){const c={sourceKind:q('synthetic').checked?'synthetic':'',confirm:q('confirm').checked,mapping:{}};for(const k of ['account','from','to','count','qty','amount','fee'])c[k]=q(k).value;wrap.querySelectorAll('[data-el-map]').forEach(s=>c.mapping[s.dataset.elMap]=s.value===''?null:Number(s.value));return c;}
 q('account').onchange=()=>{q('synthetic').checked=false;wipe('口座を変更しました。架空資料を再選択してください。');};
 q('synthetic').onchange=()=>wipe('架空資料のみを選択してください。');
 q('encoding').onchange=()=>wipe('文字コードを変更しました。再選択してください。');
 q('clear').onclick=()=>wipe('入力と一時候補を消去しました。');
 q('demo').onclick=()=>{wipe('架空例');q('synthetic').checked=true;q('encoding').value='utf-8';controls();install(E.SAMPLE);E.F.forEach((k,i)=>wrap.querySelector('[data-el-map="'+k+'"]').value=String(i));Object.entries({from:'2026-12-01',to:'2026-12-01',count:'3',qty:'400',amount:'405262.5',fee:'40'}).forEach(([k,v])=>q(k).value=v);};
 q('file').onchange=async()=>{const f=q('file').files[0];wipe('読み込み中');if(!f||q('file').disabled)return;const g=generation,encoding=q('encoding').value;try{if(f.size>2000000)throw Error('200万バイト上限');const b=new Uint8Array(await f.arrayBuffer());if(g!==generation||q('file').disabled||!wrap.open||document.hidden||document.querySelector('#import').hidden)return;install(E.decode(b,encoding));}catch(e){if(g===generation)wipe('読取保留：'+e.message);}};
 q('mapping').addEventListener('input',e=>{if(e.target!==q('confirm'))q('confirm').checked=false;invalidate();});
 q('preview').onclick=()=>{
  invalidate();
  try{
   if(document.hidden||!wrap.open||document.querySelector('#import').hidden)throw Error('表示中に再確認してください');
   const r=E.preview(input,config(),Date.now()),p=q('result');preview=r;
   p.append(row('架空口座・件数',r.account+' / '+r.readCount),row('元資料との件数／数量／代金／明示費用', [r.countMatches,r.qtyMatches,r.amountMatches,r.feeMatches].map(x=>x?'一致':'保留').join(' / ')));
   if(r.arithmeticMatches){p.append(row('注文ID数／約定ID数',r.orderCount+' / '+r.readCount),row('約定株数合計',r.qty+' 株'),row('数量×約定単価の合計（費用別）',r.grossYen+' 円'),row('明示費用合計（総費用未確認）',r.declaredFeeYen+' 円'));
    const d=document.createElement('details'),s=document.createElement('summary');s.textContent='全件照合候補の明細（'+r.rows.length+'件）';d.append(s);
    for(const rec of r.rows){const n=document.createElement('p');n.className='note';n.textContent=rec.orderId+' / '+rec.executionId+' / '+rec.code+' '+rec.product+' '+rec.action+' '+rec.side+' / '+rec.sourceTime+' / '+rec.qty+'株 × '+rec.priceYen+'円 = '+rec.grossYen+'円 / 明示費用 '+rec.declaredFeeYen+'円';d.append(n);}p.append(d);
   }else {for(const e of r.errors.slice(0,20))p.append(row('論理行 '+e.row,e.reason));if(r.errors.length>20)p.append(row('その他保留',String(r.errors.length-20)));}
   q('status').textContent=r.arithmeticMatches?'算術照合一致（架空の候補のみ）。全件性・真正性・費用完全性・同時刻順序は未確認。実損益・計画・建玉へ結合しません。':'全件保留：不一致または不正な資料です。台帳候補は作成しません。';
  }catch(e){q('status').textContent='全件保留：'+e.message;}
 };
 function leave(){q('synthetic').checked=false;q('account').value='';wipe('入力を消去しました。口座・架空資料を選び直してください。');}
 new MutationObserver(()=>{if(document.querySelector('#import').hidden)leave();}).observe(document.querySelector('#import'),{attributes:true,attributeFilter:['hidden']});
 wrap.addEventListener('toggle',()=>{if(!wrap.open)leave();});document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});window.addEventListener('pagehide',leave);window.addEventListener('pageshow',e=>{if(e.persisted)leave();});controls();
})();
