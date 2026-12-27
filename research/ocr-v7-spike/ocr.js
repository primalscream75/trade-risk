'use strict';
const $=id=>document.getElementById(id);
let worker=null,fixture=null,previewURL=null;
const text=x=>{$('out').textContent=String(x)};
async function verify(){
 const manifest=await (await fetch('/asset-manifest.json',{cache:'no-store'})).json();
 for(const [path,m] of Object.entries(manifest)){
  const r=await fetch('/'+path,{cache:'no-store'});if(!r.ok)throw Error('asset missing '+path);
  const a=await r.arrayBuffer();const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
  if(a.byteLength!==m.bytes||h!==m.sha256)throw Error('asset mismatch '+path);
 }
}
async function clean(){
 $('run').disabled=true;fixture=null;if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;
 $('preview').removeAttribute('src');
 if(worker){await worker.terminate();worker=null}
}
$('stop').onclick=async()=>{await clean();text('停止')};
$('prepare').onclick=async()=>{
 $('prepare').disabled=true;
 try{
  await clean();const t=performance.now();text('固定asset検証中');await verify();
  // Deliberately no remote fallback; no old IndexedDB dictionary.
  text('worker準備中');
  worker=await Tesseract.createWorker('jpn+eng',1,{workerPath:location.origin+'/dist/worker.min.js',corePath:location.origin+'/dist/core',langPath:location.origin+'/dist/lang',workerBlobURL:false,cacheMethod:'none',logger:()=>{}});
  const name=$('fixture').value, r=await fetch('/fixtures/'+name+'.png');if(!r.ok)throw Error('fixture missing');
  fixture=await r.blob();previewURL=URL.createObjectURL(fixture);$('preview').src=previewURL;
  $('run').disabled=false;text('準備完了（'+Math.round(performance.now()-t)+'ms）。ここで試験ハーネスによるネット出口遮断を行う。')
 }catch(e){await clean();text('停止：'+e.message)}finally{$('prepare').disabled=false}
};
$('run').onclick=async()=>{
 $('run').disabled=true;
 try{
  if(!worker||!fixture)throw Error('not prepared');
  const t=performance.now(), result=await worker.recognize(fixture);
  text('認識時間 '+Math.round(performance.now()-t)+'ms\n'+result.data.text);
 }catch(e){text('停止：'+e.message)}finally{await clean()}
};
