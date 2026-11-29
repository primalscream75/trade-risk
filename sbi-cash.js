'use strict';
/* Conservative parsing of SBI domestic cash holding OCR text.
 * Do not guess values from unlabeled columns. All rows remain draft-only.
 */
const SbiCash=(()=>{
 const known=new Set(['5803','581A','285A','4186','6777','6787','7013','7011']);
 const n=s=>{const t=String(s||'').normalize('NFKC').replace(/[,，\s]/g,'').replace(/[円株]/g,'').replace(/[−－]/g,'-');if(!/^[0-9]+(?:\.[0-9]+)?$/.test(t))return null;const v=Number(t);return Number.isFinite(v)&&v>0?v:null;};
 function detect(text){
  const t=String(text||'').normalize('NFKC');
  return (/保有証券|保有株式|現物保有|現物株式|現物取引|保有銘柄/.test(t)&&!/信用建玉/.test(t))||(/(?:保有数量|保有株数).*(?:取得単価|取得価格)/s.test(t)&&!/建株数/.test(t));
 }
 function anchors(lines){
  let hits=[];for(let i=0;i<lines.length;i++){
   const line=lines[i].normalize('NFKC').toUpperCase();
   if(!/^[\s\d]/.test(line)&&!/買付|特定|一般|NISA|保有/.test(line))continue;
   let codes=[...line.matchAll(/(?<![0-9A-Z])([0-9]{4}|[0-9]{3}[A-Z])(?![0-9A-Z])/g)].map(m=>m[1]).filter(c=>known.has(c)||(/特定|一般|NISA|現物|買付/.test(line)&&!/円|株|年|月|日/.test(line)));
   if(codes.length===1)hits.push({i,code:codes[0]});
  }return hits;
 }
 function labeled(section,labels,integer=false){
  // Exact label required: unlabelled numbers may be evaluation amounts or percentages.
  const pattern=new RegExp('(?:'+labels+')\\s*[:：]?\\s*([0-9０-９,，]+(?:[.．][0-9０-９]+)?)\\s*(?:円|株)?','i');
  const m=section.match(pattern);if(!m)return null;
  const v=n(m[1]);return v!==null&&(!integer||Number.isInteger(v))?v:null;
 }
 function parse(text){
  const raw=String(text||'').normalize('NFKC').replace(/\r/g,'');
  const lines=raw.split('\n').map(x=>x.trim()).filter(Boolean),hits=anchors(lines),positions=[],warnings=[];
  for(let i=0;i<hits.length;i++){
   const hit=hits[i],end=hits[i+1]?.i??lines.length;
   const body=lines.slice(hit.i,end).join('\n');
   const qty=labeled(body,'保有数量|保有株数|保有数|数量|株数',true);
   const entry=labeled(body,'平均取得単価|平均取得価格|取得単価|取得価格');
   const current=labeled(body,'現在値|現在価格|現値');
   const marketValue=labeled(body,'評価額|時価評価額');
   const missing=[['qty',qty],['entry',entry],['current',current]].filter(([,v])=>v===null).map(([k])=>k);
   positions.push({code:hit.code,kind:'cash',...(qty!==null?{qty}:{}),...(entry!==null?{entry}:{}),...(current!==null?{current}:{}),...(marketValue!==null?{marketValue}:{}),warnings:[...(!known.has(hit.code)?['未登録コード候補：原画像照合が必須']:[]),...missing.map(k=>k+'はラベル付きOCRから取得できず、画像照合が必要')]});
  }
  if(!hits.length)warnings.push('対応する既知銘柄コードを安全に識別できませんでした（未登録銘柄は手動追加）');
  return {positions,warnings};
 }
 return {detect,parse};
})();
if(typeof module!=='undefined')module.exports=SbiCash;
