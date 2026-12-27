'use strict';
(()=>{
const $=id=>document.getElementById(id), info=$('importInfo'), files=$('importFiles'), rows=$('importRows'), marginBox=$('importMargin'), assignmentBox=$('importFileAssignments'), state={draft:[],marginByAccount:{},accountList:[],parseWarnings:[]};
const catalog={"5803":{name:'フジクラ',theme:'AI・生成AI、データセンター、光通信、電線'},"581A":{name:'GO',theme:'モビリティ'},"285A":{name:'キオクシアHD',theme:'半導体'},"4186":{name:'東京応化工業',theme:'半導体、化学・素材'},"6777":{name:'santec Holdings',theme:'光通信、データセンター'},"6787":{name:'メイコー',theme:'AI・生成AI、その他'},"7013":{name:'IHI',theme:'防衛、重工、宇宙'},"7011":{name:'三菱重工業',theme:'防衛、重工、宇宙'}};
Object.assign(catalog,{"5801":{"name":"古河電気工業","theme":"電線"},"5802":{"name":"住友電気工業","theme":"電線"},"6146":{"name":"ディスコ","theme":"半導体"},"6501":{"name":"日立製作所","theme":"その他"},"6503":{"name":"三菱電機","theme":"ロボット・FA"},"6526":{"name":"ソシオネクスト","theme":"半導体"},"6857":{"name":"アドバンテスト","theme":"半導体"},"6920":{"name":"レーザーテック","theme":"半導体"},"7012":{"name":"川崎重工業","theme":"重工"},"7203":{"name":"トヨタ自動車","theme":"自動車"},"8035":{"name":"東京エレクトロン","theme":"半導体"},"8306":{"name":"三菱UFJフィナンシャル・グループ","theme":"銀行"},"8316":{"name":"三井住友フィナンシャルグループ","theme":"銀行"},"8411":{"name":"みずほフィナンシャルグループ","theme":"銀行"},"9432":{"name":"NTT","theme":"通信"},"9433":{"name":"KDDI","theme":"通信"},"9984":{"name":"ソフトバンクグループ","theme":"AI・生成AI"}});
function p(t){info.textContent=t;}
function cell(row,label,value,type='text'){let wrap=document.createElement('label');wrap.textContent=label;let inp=document.createElement('input');inp.type=type;inp.value=value??'';inp.dataset.key=label;wrap.append(inp);row.append(wrap);return inp;}
function select(row,label,choices,value){let l=document.createElement('label');l.textContent=label;let x=document.createElement('select');x.dataset.key=label;for(let [v,t] of choices){let o=document.createElement('option');o.value=v;o.textContent=t;x.append(o);}x.value=value;l.append(x);row.append(l);return x;}
function makeDraft(code,source,account=''){let db=catalog[code]||{};return {code,name:db.name||'',theme:db.theme||'未分類',kind:'long',qty:'',entry:'',current:'',marketValue:'',pnl:'',lotKey:'',source,account,conflicts:[]};}
function parseAll(texts){
 const valid=state.accountList.map(a=>a.id),partition=BatchCore.split(texts,valid);
 if(partition.errors.length)throw Error(partition.errors.join(' / '));
 const all=[];state.parseWarnings=[];
 for(const [account,part] of partition.groups){
  const cash=part.filter(x=>x.view==='cash');
  const structured=part.filter(x=>x.view!=='cash'&&Array.isArray(x.rows));
  const legacy=part.filter(x=>x.view!=='cash'&&!Array.isArray(x.rows)&&x.view!=='margin');
  const sources=[];
  if(structured.length)sources.push(SbiRoi.mergeStructured(structured));
  if(legacy.length)sources.push(SbiParser.mergeImages(legacy));
  for(const record of cash){
   const result=SbiCash.parse(record.text||'');
   sources.push({positions:result.positions.map(x=>({...x,sources:[record.name]})),warnings:result.warnings});
  }
  const index=new Map();
  for(const merged of sources){
   for(const warning of merged.warnings||[])state.parseWarnings.push((state.accountList.find(a=>a.id===account)?.name||account)+'：'+warning);
   for(const r of merged.positions){
   if(!/^(\d{4}|\d{3}[A-Z])$/.test(r.code))continue;
   const d=makeDraft(r.code,(r.sources||[]).join(', '),account);
   for(const k of ['kind','qty','entry','current','marketValue','pnl','lotKey'])if(r[k]!==undefined)d[k]=r[k];
   d.conflicts=r.conflicts||[];d.warnings=[...(r.warnings||[]),...(!catalog[r.code]?['未登録コード：名称・テーマ・コードを原画像で確認']:[])];if(!catalog[r.code])d.needsIdentity=true;
   if(!index.has(r.code+'|'+r.kind))index.set(r.code+'|'+r.kind,[]);
   index.get(r.code+'|'+r.kind).push(d);
  }
  }
  for(const group of index.values())all.push(...DraftCore.merge(group));
 }
 return all;
}
// Fail closed until a pinned local OCR bundle and an offline network-isolation
// review have been completed. Do not read any selected image or load remote code.
const OCR_PAUSED='画像OCRは外部依存コードの無通信検証が未完了のため一時停止中です。SBI画面を目視し、手動追加か端末内で用意した文字を貼り付けてください。';
function renderAssignments(){
 files.disabled=true;
 $('importScan').disabled=true;
 assignmentBox.textContent=OCR_PAUSED;
}
function show(){rows.replaceChildren();$('importCount').textContent=state.draft.length+'件（未確定）';state.draft.forEach((d,i)=>{let box=document.createElement('div');box.className='result importrow';let h=document.createElement('strong');h.textContent='未確定候補 '+(i+1)+'：'+(d.code||'コード未判定');box.append(h);let grid=document.createElement('div');grid.className='pair';let fields={};fields.account=select(grid,'登録先口座',state.accountList.map(a=>[a.id,a.name]),d.account||$('importAccount').value);fields.code=cell(grid,'コード',d.code);fields.name=cell(grid,'名称',d.name);fields.theme=cell(grid,'テーマ',d.theme);fields.lotKey=cell(grid,'建日・明細ID（複数建玉のとき任意）',d.lotKey);fields.kind=select(grid,'区分',[['long','信用買い'],['short','信用売り'],['cash','現物']],d.kind);fields.qty=cell(grid,'株数',d.qty,'number');fields.entry=cell(grid,'建単価',d.entry,'number');fields.current=cell(grid,'現在値',d.current,'number');fields.marketValue=cell(grid,'評価額（照合用・任意）',d.marketValue,'number');fields.pnl=cell(grid,'評価損益（照合用・任意）',d.pnl,'number');box.append(grid);if(d.needsIdentity){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!d.identityConfirmed;check.onchange=()=>d.identityConfirmed=check.checked;label.append(check,document.createTextNode('原画像でコード・名称・売買区分を確認した'));box.append(label);for(const key of ['code','name','kind'])fields[key].addEventListener('input',()=>{d.identityConfirmed=false;check.checked=false;});}for(const key of ['qty','entry','current']){if(fields[key].value===''||!(Number(fields[key].value)>0)){fields[key].style.border='2px solid #ca6a29';fields[key].setAttribute('aria-label',fields[key].dataset.key+'（要入力）');fields[key].placeholder='要確認・入力';}}let issues=document.createElement('p');issues.className='note';box.append(issues);function updated(){Object.keys(fields).forEach(k=>d[k]=fields[k].value);let errs=ImportCore.validatePosition(d);let checks=errs.length?[]:ImportCore.reconcile(d);issues.textContent=[(errs.length?'不足する必須項目だけ入力してください。評価損益は空欄でも登録可能です。':'必要項目は揃っています。'),d.warnings?.length?'OCR注意：'+d.warnings.join('・'):'',d.conflicts?.length?'OCR不一致：'+d.conflicts.join('・')+'（値を確認・修正してください）':'',errs.length?'必須確認：'+errs.join('・'):'必須値OK',...checks].filter(Boolean).join(' / ');issues.className='note '+(errs.length||checks.length||d.conflicts?.length?'warn':'');}Object.entries(fields).forEach(([key,f])=>f.addEventListener('input',()=>{DraftCore.resolve(d,key);updated();}));updated();let del=document.createElement('button');del.type='button';del.textContent='候補を除外';del.onclick=()=>{state.draft.splice(i,1);show();};box.append(del);rows.append(box);});
marginBox.replaceChildren();
for(const [accountId,m] of Object.entries(state.marginByAccount)){
 if(!m)continue;
 let title=document.createElement('h3');title.textContent='保証金のOCR参考値：'+(state.accountList.find(a=>a.id===accountId)?.name||'不明口座');marginBox.append(title);
 for(let [k,v] of Object.entries(m)){
  let x=document.createElement('div');x.className='metric';let a=document.createElement('span');a.textContent=({cash:'現金',collateral:'代用評価額',effective:'実質保証金',principal:'建代金',rate:'維持率'}[k]||k);
  let b=document.createElement('b');b.textContent=v===null?'未判定':v.toLocaleString('ja-JP');x.append(a,b);marginBox.append(x);
 }
 const errors=ImportCore.reconcileMargin(m);
 if(errors.length){let x=document.createElement('p');x.className='warn';x.textContent=errors.join('・');marginBox.append(x);}
}
if(Object.keys(state.marginByAccount).length){let note=document.createElement('p');note.className='note';note.textContent='保証金OCRは確認用で自動保存しません。実際の追証判定はSBI証券で確認してください。';marginBox.append(note);}
}
// Even a programmatic click cannot start a remote worker or read a file.
$('importScan').onclick=()=>p(OCR_PAUSED);
$('importParse').onclick=()=>{let raw=$('ocrText').value;state.draft=parseAll([{name:'貼り付けテキスト',text:raw,view:SbiCash.detect(raw)?'cash':SbiParser.classify(raw),account:$('importAccount').value}]);let m=ImportCore.parseMargin(raw);state.marginByAccount={};if(Object.values(m).some(v=>v!==null))state.marginByAccount[$('importAccount').value]=m;show();p(state.draft.length ? '銘柄の未確定候補を表示しました。すべて確認してから保存してください。'+state.parseWarnings.join(' / ') : '安全に識別できる銘柄がありません。誤ったコードは表示せず、手動追加を利用してください。');};
$('importAddRow').onclick=()=>{state.draft.push(makeDraft('','手動追加',$('importAccount').value));show();};
$('importSave').onclick=async()=>{
 if(!state.draft.length){p('登録候補がありません。');return;}
 const valid=state.accountList.map(a=>a.id);
 const errors=[...BatchCore.checkDrafts(state.draft,valid),...state.draft.flatMap((x,i)=>[
  ...(x.needsIdentity&&(!x.identityConfirmed||!String(x.name||'').trim()||(!String(x.theme||'').trim()||x.theme==='未分類'))?['未登録銘柄の名称・テーマ・原画像照合が必要']:[]),
  ...ImportCore.validatePosition(x),...(x.conflicts?.length?['OCR照合不一致（確認して修正）']:[])
 ].map(e=>`${i+1}行目 ${e}`))];
 const mismatches=state.draft.flatMap((x,i)=>ImportCore.reconcile(x).map(e=>`${i+1}行目 ${e}`));
 if(errors.length){p('保存できません：'+errors.slice(0,6).join(' / '));return;}
 if(state.parseWarnings.length&&!confirm('未認識行等の警告があります。全件照合ではなく候補だけ登録しますか？\n'+state.parseWarnings.join(' / ')))return;
 if(mismatches.length&&!confirm('整合性の注意：'+mismatches.join(' / ')+'。確認済みとして続けますか？'))return;
 const accountCounts=new Map();for(const x of state.draft)accountCounts.set(x.account,(accountCounts.get(x.account)||0)+1);
 const detail=[...accountCounts].map(([id,count])=>`${state.accountList.find(a=>a.id===id)?.name||'?'} ${count}件`).join(' / ');
 if(!confirm(`口座別に登録します：${detail}。SBIの原資料と口座が正しいことを確認しましたか？`))return;
 // Portfolio importer is the single owner of persistence and conflict detection.
 const result=await window.TradeRiskPortfolio.importPositions(state.draft.map(x=>({...x})));
 p(result.valid?'保存済み：新規'+result.inserted+'件、更新'+result.updated+'件、保留'+result.skipped+'件。':'保存していません：'+result.reason);
};
window.TradeRiskImport={updateAccounts(accounts){state.accountList=Portfolio.accountChoices(accounts).map(a=>({id:a.id,name:a.label}));let s=$('importAccount'),old=s.value;s.replaceChildren();for(let a of state.accountList){let o=document.createElement('option');o.value=a.id;o.textContent=a.name;s.append(o);}if(state.accountList.some(a=>a.id===old))s.value=old;renderAssignments();}};
if(window.TradeRiskPortfolio)window.TradeRiskImport.updateAccounts(window.TradeRiskPortfolio.accounts());
document.addEventListener('trade-risk-portfolio-change',()=>{if(window.TradeRiskPortfolio)window.TradeRiskImport.updateAccounts(window.TradeRiskPortfolio.accounts());});
})();
