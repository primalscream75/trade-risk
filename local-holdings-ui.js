'use strict';
(()=>{
 const root=document.querySelector('[data-local-holdings]');if(!root)return;
 const el=k=>root.querySelector('[data-holdings="'+k+'"]');
 const K=['cash','long','short'],F=['security','kind','qty','entry','current','lot'];
 const names={cash:'現物',long:'信用買',short:'信用売'};
 let data=null,sourceKind=null,revision=0,report=null,profile=null;
 const invalidate=()=>{report=null;el('output').textContent='';el('status').textContent='列・件数を確認してプレビューしてください。';el('preview').disabled=!data;el('reuseFormat').disabled=!(sourceKind==='anonymous'&&LocalHoldings.matchingProfile(data,profile));};
 function clear(keepProfile=false){if(keepProfile!==true)profile=null;revision++;data=null;sourceKind=null;for(const k of F)el(k).replaceChildren(new Option('未選択',''));el('file').value='';el('account').value='';for(const k of K){el(k+'Label').value='';el(k+'Count').value='';}el('confirm').checked=false;invalidate();}
 function load(t,kind){data=LocalHoldings.inspect(t);sourceKind=kind;for(const k of F)el(k).replaceChildren(new Option('未選択',''),...data.header.map((h,i)=>new Option(h,String(i))));el('confirm').checked=false;invalidate();el('status').textContent=data.rows.length+'行を読み込み。元資料と列・件数を照合してください。';}
 function fail(e){profile=null;data=null;sourceKind=null;el('reuseFormat').disabled=true;el('preview').disabled=true;el('status').textContent=e.message;}
 el('sample').addEventListener('click',()=>{clear();try{load(LocalHoldings.SAMPLE,'demo');const vals={security:0,kind:1,qty:2,entry:3,current:4};for(const [k,v] of Object.entries(vals))el(k).value=String(v);el('mode').value='aggregate';el('lot').disabled=true;el('account').value='A';for(const k of K){el(k+'Label').value=names[k];el(k+'Count').value='1';}}catch(e){fail(e);}});
 el('file').addEventListener('change',async()=>{const f=el('file').files?.[0];const encoding=el('encoding').value;clear(true);if(!f)return;const seq=revision;try{if(f.size>2000000)throw Error('200万バイトまで');const bytes=new Uint8Array(await f.arrayBuffer());if(seq!==revision)return;load(LocalHoldings.decode(bytes,encoding),'anonymous');if(!LocalHoldings.matchingProfile(data,profile)){profile=null;invalidate();el('status').textContent=data.rows.length+'行を読み込み。元資料と列・件数を照合してください。';}}catch(e){if(seq===revision)fail(e);}});
 root.addEventListener('input',e=>{if(e.target===el('file'))return;if(e.target===el('encoding')){clear();return;}el('lot').disabled=el('mode').value!=='detail';if(e.target!==el('confirm'))el('confirm').checked=false;invalidate();});
 root.addEventListener('change',e=>{if(e.target===el('file')||e.target===el('encoding'))return;el('lot').disabled=el('mode').value!=='detail';if(e.target!==el('confirm'))el('confirm').checked=false;invalidate();});
 el('preview').addEventListener('click',()=>{invalidate();try{
  const mapping=Object.fromEntries(F.map(k=>[k,el(k).value===''?-1:Number(el(k).value)]));
  const config={mapping,account:el('account').value,mode:el('mode').value,sourceKind,confirm:el('confirm').checked,labels:Object.fromEntries(K.map(k=>[k,el(k+'Label').value])),counts:Object.fromEntries(K.map(k=>[k,el(k+'Count').value]))};
  report=LocalHoldings.preview(data,config);if(report.matched&&sourceKind==='anonymous')profile=LocalHoldings.makeProfile(data,config);else profile=null;el('reuseFormat').disabled=true;
  el('status').textContent=report.matched?'入力件数と候補件数が一致（原資料の完全性・価格時点・実口座は未確認）':'照合不一致・保留。集計値は確定値ではありません。';
  el('output').textContent=report.groups.map(g=>names[g.kind]+'：候補 '+g.accepted+' / 原資料 '+g.expected+' 件\n評価額 '+g.notionalYen+' 円 / 取得・建値ベース '+g.entryNotionalYen+' 円\n費用前評価損益 '+g.unrealizedBeforeCostsYen+' 円').join('\n\n')+'\n\n'+report.errors.slice(0,20).map(e=>'行 '+e.row+'：'+e.reason).join('\n')+(report.errors.length>20?'\nほか '+(report.errors.length-20)+'件':'')+'\n\n候補明細（最大20件）\n'+report.candidates.slice(0,20).map(r=>r.security+' '+names[r.kind]+' '+r.qty+'株 / 取得・建値 '+r.entry+' / 評価単価 '+r.current).join('\n')+(report.candidates.length>20?'\nほか '+(report.candidates.length-20)+'件':'')+'\n\n登録・外部送信なし。価格時点不明。保証金・維持率・実資産額には使用しません。';
 }catch(e){profile=null;el('reuseFormat').disabled=true;el('status').textContent=e.message;}});
 el('reuseFormat').addEventListener('click',()=>{if(sourceKind!=='anonymous'||!LocalHoldings.matchingProfile(data,profile))return;
  el('mode').value=profile.mode;el('lot').disabled=profile.mode!=='detail';for(const k of F)el(k).value=Object.hasOwn(profile.mapping,k)?String(profile.mapping[k]):'';
  for(const k of K){el(k+'Label').value=profile.labels[k];el(k+'Count').value='';}el('account').value='';el('confirm').checked=false;invalidate();el('status').textContent='同じ見出しの書式候補を反映しました。新しい口座・原資料件数・列の意味を必ず再確認してください。';
 });
 el('clear').addEventListener('click',()=>clear());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 document.addEventListener('click',e=>{if(e.target.closest('[data-tab]')?.dataset.tab!=='import'&&e.target.closest('[data-tab]'))clear();});
 root.addEventListener('toggle',()=>{if(!root.open)clear();});
 clear();
})();
