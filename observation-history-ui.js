'use strict';
(()=>{
 const panel=document.querySelector('[data-observation-demo]');if(!panel)return;
 const q=n=>panel.querySelector('[data-observation="'+n+'"]'),C=ObservationHistory;
 const text=(tag,s)=>{const e=document.createElement(tag);e.textContent=s;return e;};
 let position,state,step;
 function start(){position=C.demoPosition(q('direction').value);state=null;step=0;render();}
 function render(){
  const r=C.summary(state),out=q('result');out.replaceChildren();
  out.append(text('strong','架空試作 ｜ '+(r.count?'区間 '+r.interval+'・観測 '+r.count+'点':'観測未成立')));
  const fmt=x=>x===null?'未判定':x+'円';
  const row=(label,value)=>{const div=text('div','');div.className='metric';div.append(text('span',label),text('b',value));out.append(div);};
  if(r.count){row('観測開始（日本時間）',new Date(r.startAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}));row('最新観測（日本時間）',new Date(r.lastAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}));row('最新の含み損益',fmt(r.latest));row('観測最大／最小',fmt(r.max)+' ／ '+fmt(r.min));row('観測最大からの縮小',fmt(r.shrink));}
  out.append(text('p',r.reason||(!r.comparison?'2点未満のため最大・最小・縮小は比較しません。':'観測点だけの数値比較（費用前）。連続MFE/MAE・実全期間は不明。縮小は最大点からの悪化幅です。')));
  q('next').disabled=step>=5;
 }
 q('next').addEventListener('click',()=>{
  if(step>=5)return;
  const price=(position.kind==='short'?[990,930,970,970,960]:[1010,1070,1030,1030,1040])[step];
  const event=C.demoEvent(position,price,Date.parse('2027-01-01T01:00:00Z')+(step===3?2:step)*60000);
  state=C.advance(state,event,position.account,position.id);position=event.after[0];step++;render();
 });
 q('interrupt').addEventListener('click',()=>{state=C.advance(state,{kind:'unconfirmed-change'},position.account,position.id);render();});
 q('reset').addEventListener('click',start);q('direction').addEventListener('change',start);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)start();});
 document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',start));
 panel.addEventListener('toggle',()=>{if(!panel.open)start();});
 start();
})();
