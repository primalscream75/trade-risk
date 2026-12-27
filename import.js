'use strict';
(()=>{
const $=id=>document.getElementById(id), info=$('importInfo'), files=$('importFiles'), rows=$('importRows'), marginBox=$('importMargin'), assignmentBox=$('importFileAssignments'), state={draft:[],marginByAccount:{},accountList:[],parseWarnings:[],batch:null,serial:0,saving:false,rendering:false,controls:[],revision:0,coverage:null,excludedRows:[],completed:false};
const catalog={"5803":{name:'フジクラ',theme:'AI・生成AI、データセンター、光通信、電線'},"581A":{name:'GO',theme:'モビリティ'},"285A":{name:'キオクシアHD',theme:'半導体'},"4186":{name:'東京応化工業',theme:'半導体、化学・素材'},"6777":{name:'santec Holdings',theme:'光通信、データセンター'},"6787":{name:'メイコー',theme:'AI・生成AI、その他'},"7013":{name:'IHI',theme:'防衛、重工、宇宙'},"7011":{name:'三菱重工業',theme:'防衛、重工、宇宙'}};
Object.assign(catalog,{"5801":{"name":"古河電気工業","theme":"電線"},"5802":{"name":"住友電気工業","theme":"電線"},"6146":{"name":"ディスコ","theme":"半導体"},"6501":{"name":"日立製作所","theme":"その他"},"6503":{"name":"三菱電機","theme":"ロボット・FA"},"6526":{"name":"ソシオネクスト","theme":"半導体"},"6857":{"name":"アドバンテスト","theme":"半導体"},"6920":{"name":"レーザーテック","theme":"半導体"},"7012":{"name":"川崎重工業","theme":"重工"},"7203":{"name":"トヨタ自動車","theme":"自動車"},"8035":{"name":"東京エレクトロン","theme":"半導体"},"8306":{"name":"三菱UFJフィナンシャル・グループ","theme":"銀行"},"8316":{"name":"三井住友フィナンシャルグループ","theme":"銀行"},"8411":{"name":"みずほフィナンシャルグループ","theme":"銀行"},"9432":{"name":"NTT","theme":"通信"},"9433":{"name":"KDDI","theme":"通信"},"9984":{"name":"ソフトバンクグループ","theme":"AI・生成AI"}});
function p(t){info.textContent=t;}
function cell(row,label,value,type='text'){let wrap=document.createElement('label');wrap.textContent=label;let inp=document.createElement('input');inp.type=type;inp.value=value??'';inp.dataset.key=label;wrap.append(inp);row.append(wrap);return inp;}
function select(row,label,choices,value){let l=document.createElement('label');l.textContent=label;let x=document.createElement('select');x.dataset.key=label;for(let [v,t] of choices){let o=document.createElement('option');o.value=v;o.textContent=t;x.append(o);}x.value=value;l.append(x);row.append(l);return x;}
function makeDraft(code,source,account=''){let db=catalog[code]||{};return {code,name:db.name||'',theme:db.theme||'未分類',kind:'long',qty:'',entry:'',current:'',marketValue:'',pnl:'',lotKey:'',source,account,conflicts:[]};}
function parseAll(texts){
 const valid=state.accountList.map(a=>a.id),partition=BatchCore.split(texts,valid);
 if(partition.errors.length)throw Error(partition.errors.join(' / '));
 const all=[],warnings=[],coverage={recognizedRows:0,blockedRows:0,groups:[],unknownIssues:[]};let nextSource=0;
 for(const [account,part] of partition.groups){
  const cash=part.filter(x=>x.view==='cash');
  const structured=part.filter(x=>x.view!=='cash'&&Array.isArray(x.rows));
  const legacy=part.filter(x=>x.view!=='cash'&&!Array.isArray(x.rows)&&x.view!=='margin');
  const gate=(rows,record)=>{
   const sourceRecordId='source-'+(++nextSource),annotated=rows.map((r,i)=>({...r,sourceRecordId,sourceRowIndex:i+1,sourceRecognizedCount:rows.length}));
   const x=BatchCore.isolateSourceRows(annotated),owner=state.accountList.find(a=>a.id===account)?.name||account;
   coverage.recognizedRows+=x.recognizedRows;coverage.blockedRows+=x.blockedRows;
   for(const group of x.blocked){coverage.groups.push({...group,account,sourceRecordId,sourceName:record.name||'元資料'});warnings.push(owner+' '+group.code+' '+({cash:'現物',long:'信用買い',short:'信用売り'}[group.kind]||'区分不明')+'：同じ資料の '+group.rows+'行を全件保留（集約/別明細/重複を判別不能）');}
   return x.accepted;
  };
  const sources=[];
  // The live UI supplies precisely one text record. Parse explicit labels
  // only, and never let a later unknown block feed fields of an earlier code.
  const single=part.length===1&&!Array.isArray(part[0].rows);
  if(single){
   const record=part[0],scan=BatchCore.parseExplicitSource(record.text||'',record.view);
   if(record.view!=='margin'||scan.recognizedRows){
    if(scan.issues.length){
     const sourceRecordId='source-'+(++nextSource);
     coverage.recognizedRows+=scan.recognizedRows;coverage.blockedRows+=scan.recognizedRows;
     for(const x of scan.issues)coverage.unknownIssues.push({...x,sourceRecordId,account});
     if(scan.recognizedRows)coverage.groups.push({code:'資料全体',kind:'unknown',rows:scan.recognizedRows,account,sourceRecordId,sourceName:record.name,sourceRows:scan.anchors.map((r,i)=>({...r,sourceRecordId,sourceRowIndex:i+1,sourceRecognizedCount:scan.recognizedRows}))});
     warnings.push('未識別の資料境界・ラベルがあります。後続の値を銘柄へ割り当てず、資料全体を保存保留しました。');
    }else if(record.view!=='margin'){
     sources.push({positions:SbiParser.reviewRows(gate(scan.rows,record).map(r=>({...r,sources:[record.name]}))),warnings:scan.recognizedRows?[]:['銘柄行を検出できませんでした。元資料を確認してください']});
    }else{
     warnings.push('保証金と建玉の資料が混在するため資料全体を保存保留しました。');
     coverage.unknownIssues.push({sourceRecordId:'source-'+(++nextSource),account,line:null,reason:'保証金・建玉資料混在'});
    }
   }
  }else{
   // Old multiple-image developer API and structured rows remain separate;
   // image OCR is disabled and no live UI submits multiple sources.
   if(structured.length)sources.push(SbiRoi.mergeStructured(structured));
   if(legacy.length)sources.push(SbiParser.mergeImages(legacy,gate));
   for(const record of cash){const result=SbiCash.parse(record.text||'');sources.push({positions:gate(result.positions,record).map(x=>({...x,sources:[record.name]})),warnings:result.warnings});}
  }
  const index=new Map();
  for(const merged of sources){
   for(const warning of merged.warnings||[])warnings.push((state.accountList.find(a=>a.id===account)?.name||account)+'：'+warning);
   for(const r of merged.positions){
   if(!/^(\d{4}|\d{3}[A-Z])$/.test(r.code))continue;
   const d=makeDraft(r.code,(r.sources||[]).join(', '),account);d.sourceName=String(r.name||'').trim();d.catalogName=catalog[r.code]?.name||'';for(const key of ['sourceRecordId','sourceRowIndex','sourceRecognizedCount','sourceLine'])if(r[key]!==undefined)d[key]=r[key];
   for(const k of ['kind','qty','entry','current','marketValue','pnl','lotKey'])if(r[k]!==undefined)d[k]=r[k];
   d.conflicts=r.conflicts||[];d.warnings=[...(r.warnings||[]),...(!catalog[r.code]?['未登録コード：名称・テーマ・コードを原画像で確認']:[])];if(!catalog[r.code])d.needsIdentity=true;
   if(!index.has(r.code+'|'+r.kind))index.set(r.code+'|'+r.kind,[]);
   index.get(r.code+'|'+r.kind).push(d);
  }
  }
  for(const group of index.values())all.push(...(part.length===1&&!Array.isArray(part[0].rows)?group:DraftCore.merge(group)));
 }
 return {draft:all,warnings,coverage};
}
// Fail closed until a pinned local OCR bundle and an offline network-isolation
// review have been completed. Do not read any selected image or load remote code.
const OCR_PAUSED='画像OCRは外部依存コードの無通信検証が未完了のため一時停止中です。SBI画面を目視し、手動追加か端末内で用意した文字を貼り付けてください。';
function renderAssignments(){
 files.disabled=true;
 $('importScan').disabled=true;
 assignmentBox.textContent=OCR_PAUSED;
}
function context(){return {account:$('importAccount').value,raw:$('ocrText').value};}
function sameContext(c){const now=context();return c.account===now.account&&c.raw===now.raw;}
function fieldsMatch(){return state.controls.length===state.draft.length&&state.controls.every((c,i)=>c.d===state.draft[i]&&Object.entries(c.fields).every(([k,f])=>String(f.value)===String(c.d[k]??''))&&(!c.check||c.check.checked===!!c.d.identityConfirmed));}
function accountValid(id){return !!id&&state.accountList.filter(a=>a.id===id).length===1;}
function matches(batch=state.batch){return !!batch&&!batch.stale&&batch===state.batch&&batch.generation===state.serial&&(batch.kind!=='manual'||batch.raw==='')&&accountValid(batch.account)&&context().account===batch.account&&context().raw===batch.raw&&state.draft.every(d=>d.account===batch.account);}
function sourceIssueCount(){return new Set((state.coverage?.unknownIssues||[]).map(x=>x.sourceRecordId+'|'+String(x.line))).size;}
function sourceUnresolved(){return !!(state.coverage?.blockedRows||sourceIssueCount());}
function batchSummary(){
 if(state.rendering)return;
 const owner=state.batch&&state.accountList.find(a=>a.id===state.batch.account)?.name||'未確認口座';
 const missing=state.draft.filter(d=>ImportCore.validatePosition(d).length||(d.conflicts||[]).length||(d.needsIdentity&&!d.identityConfirmed)).length;
 const duplicate=LotCore.plan([],state.draft.filter(d=>typeof d.code==='string'&&/^(?:[0-9]{4}|[0-9]{3}[A-Z])$/.test(d.code.trim().toUpperCase())&&['long','short','cash'].includes(d.kind)&&accountValid(d.account))).issues.length;
 const unresolved=sourceUnresolved(),staleBatch=state.batch&&!matches(),src=state.coverage;
 $('importCount').textContent=(state.completed?'前回（再保存不可）／':'')+(src?'元資料で認識 '+src.recognizedRows+'行／重複等で全件保留 '+src.blockedRows+'行／'+(sourceIssueCount()?'未識別箇所 '+sourceIssueCount()+'／':''):'')+state.draft.length+'候補'+(state.excludedRows.length?'／候補除外 '+state.excludedRows.length+'件':'')+(unresolved?'／全候補保存保留':staleBatch?'／旧候補・保存不可':'');
 $('importSummaryHeader').textContent=(state.batch?'登録先 '+owner+'／':'')+'必須欄等の要修正 '+missing+'件・重複等 '+duplicate+'件';
 $('importMeta').textContent='確認不足は原資料で照合してください。候補数・認識数は実保有全件数ではありません。価格観測時点・信用照合は未確認。';
 const banner=$('importGuardBanner');banner.replaceChildren();banner.hidden=!unresolved&&!staleBatch;
 if(!banner.hidden){
  const title=document.createElement('strong'),reason=document.createElement('p'),next=document.createElement('p');
  title.textContent=unresolved?'保存できません／資料全体を確認':'旧候補・保存できません';
  reason.textContent=unresolved?(sourceIssueCount()?'未識別箇所 '+sourceIssueCount()+'（値の割当なし）':'同資料の重複等 '+src.blockedRows+'行を保留'):'貼付内容または口座が変わりました。';
  next.textContent='原資料を確認→再解析。手動は貼付欄を空に。';
  banner.append(title,reason,next);
 }

}
function actionState(){ batchSummary(); $('importSave').disabled=state.saving||!matches()||!state.draft.length||sourceUnresolved(); $('importAddRow').disabled=state.saving||context().raw!==''; $('importParse').disabled=state.saving; $('ocrText').disabled=state.saving; $('importAccount').disabled=state.saving; for(const field of rows.querySelectorAll('input,select,button'))field.disabled=state.saving||field.dataset.key==='登録先口座'; }
function stale(reason){if(state.saving)return;if(state.batch){state.batch.stale=true;p(reason+'。旧候補は保存不可です。内容確認後、再解析または手動追加で新しい候補を開始してください。');}actionState();}
function startBatch(kind,c,prepared){if(!sameContext(c))throw Error('確認中に元資料・口座が変わりました');state.batch={...c,kind,generation:++state.serial,stale:false};++state.revision;state.draft=prepared.draft;state.parseWarnings=prepared.warnings;state.marginByAccount=prepared.marginByAccount;state.coverage=prepared.coverage||null;state.excludedRows=[];state.completed=false;show();}
function replaceAllowed(){return !(state.draft.length||sourceUnresolved())||confirm('旧未保存候補・保留資料を終了し、新しい候補に切り替えますか？（登録済み建玉は削除されません。保留資料は原資料で確認してください）');}
function excludeButton(d,i){
 const del=document.createElement('button');del.type='button';del.textContent='候補を除外（登録済みは維持）';
 del.onclick=()=>{if(state.saving)return;const batch=state.batch,revision=state.revision;if(!confirm('この未保存候補だけを除外しますか？ 登録済みの建玉は削除されません。資料の全件性・価格時点は未確認のままです。'))return;if(state.saving||state.batch!==batch||state.revision!==revision||state.draft[i]!==d){p('候補が変わりました。もう一度確認してください');return;}state.excludedRows.push({code:d.code,kind:d.kind,sourceRecordId:d.sourceRecordId,sourceRowIndex:d.sourceRowIndex});state.draft.splice(i,1);++state.revision;show();};
 return del;
}
function show(){state.rendering=true;state.controls=[];rows.replaceChildren();$('importCount').textContent=state.draft.length+'件（未確定）';state.draft.forEach((d,i)=>{let box=document.createElement('div');box.className='result importrow';let h=document.createElement('strong');h.textContent='未確定候補 '+(i+1)+'：'+(d.code||'コード未判定');box.append(h);if(sourceUnresolved()){
 box.className='result importrow held-import';h.textContent='保留候補 '+(i+1)+'：'+(d.code||'コード未判定')+'（編集・保存不可）';
 const src=document.createElement('p');src.className='note';src.textContent=d.sourceRecordId?'元資料の認識順 '+d.sourceRowIndex+' / '+d.sourceRecognizedCount+'行（明細IDではありません）':'原資料未確認';box.append(src);
 const values=document.createElement('p');values.className='note';values.textContent=({cash:'現物',long:'信用買い',short:'信用売り'}[d.kind]||'区分不明')+' ／ '+(d.qty||'未読')+'株 ／ 建値 '+(d.entry||'未読')+' ／ 価格 '+(d.current||'未読');box.append(values);box.append(excludeButton(d,i));rows.append(box);return;
 }if(d.sourceRecordId){const src=document.createElement('p');src.className='note';src.textContent='元資料の認識順 '+d.sourceRowIndex+' / '+d.sourceRecognizedCount+'行（明細IDではありません）';box.append(src);}if(d.sourceName||d.catalogName){let source=document.createElement('p');source.className='note';source.textContent='原資料抽出名：'+(d.sourceName||'未抽出')+' ／ 補助名称：'+(d.catalogName||'未登録')+'（照合してください）';box.append(source);}let grid=document.createElement('div');grid.className='pair';let fields={};fields.account=select(grid,'登録先口座',state.accountList.map(a=>[a.id,a.name]),d.account||$('importAccount').value);fields.account.disabled=true;fields.code=cell(grid,'コード',d.code);fields.name=cell(grid,'名称',d.name);fields.theme=cell(grid,'テーマ',d.theme);fields.lotKey=cell(grid,'建日・明細ID（複数建玉のとき任意）',d.lotKey);fields.kind=select(grid,'区分',[['long','信用買い'],['short','信用売り'],['cash','現物']],d.kind);fields.qty=cell(grid,'株数',d.qty,'number');fields.entry=cell(grid,'建単価',d.entry,'number');fields.current=cell(grid,'現在値',d.current,'number');fields.marketValue=cell(grid,'評価額（照合用・任意）',d.marketValue,'number');fields.pnl=cell(grid,'評価損益（照合用・任意）',d.pnl,'number');box.append(grid);let identityCheck=null;if(d.needsIdentity){const label=document.createElement('label'),check=document.createElement('input');identityCheck=check;check.type='checkbox';check.checked=!!d.identityConfirmed;check.onchange=()=>{if(state.saving)return;d.identityConfirmed=check.checked;++state.revision;batchSummary();};label.append(check,document.createTextNode('原画像でコード・名称・売買区分を確認した'));box.append(label);for(const key of ['code','name','kind'])fields[key].addEventListener('input',()=>{if(state.saving)return;d.identityConfirmed=false;check.checked=false;++state.revision;});}for(const key of ['qty','entry','current']){if(fields[key].value===''||!(Number(fields[key].value)>0)){fields[key].style.border='2px solid #ca6a29';fields[key].setAttribute('aria-label',fields[key].dataset.key+'（要入力）');fields[key].placeholder='要確認・入力';}}let issues=document.createElement('p');issues.className='note';box.append(issues);function updated(){Object.keys(fields).filter(k=>k!=='account').forEach(k=>d[k]=fields[k].value);let errs=ImportCore.validatePosition(d);let checks=errs.length?[]:ImportCore.reconcile(d);issues.textContent=[(errs.length?'不足する必須項目だけ入力してください。評価損益は空欄でも登録可能です。':'必要項目は揃っています。'),d.warnings?.length?'OCR注意：'+d.warnings.join('・'):'',d.conflicts?.length?'OCR不一致：'+d.conflicts.join('・')+'（値を確認・修正してください）':'',errs.length?'必須確認：'+errs.join('・'):'必須値OK',...checks].filter(Boolean).join(' / ');issues.className='note '+(errs.length||checks.length||d.conflicts?.length?'warn':'');batchSummary();}Object.entries(fields).forEach(([key,f])=>f.addEventListener('input',()=>{if(state.saving)return;++state.revision;DraftCore.resolve(d,key);updated();}));updated();box.append(excludeButton(d,i));rows.append(box);state.controls.push({d,fields,check:identityCheck});});
const blocked=$('importBlockedRows');blocked.replaceChildren();blocked.hidden=!sourceUnresolved();
if(sourceUnresolved()){
 const title=document.createElement('strong');title.textContent='保留した認識行：'+state.coverage.blockedRows+'行（登録されません）'+(sourceIssueCount()?'／未識別箇所 '+sourceIssueCount()+'（建玉数ではない）':'');blocked.append(title);
 for(const group of state.coverage.groups){
  const box=document.createElement('details'),summary=document.createElement('summary');summary.textContent=group.code+' '+({cash:'現物',long:'信用買い',short:'信用売り'}[group.kind]||'区分不明')+' ／ '+group.rows+'行すべて保留';box.append(summary);
  for(const r of group.sourceRows){const p=document.createElement('p');p.className='note';p.textContent='認識順 '+r.sourceRowIndex+' / '+r.sourceRecognizedCount+'行（明細IDではない）：株数 '+(r.qty??'未読')+' ／ 建単価 '+(r.entry??'未読')+' ／ 現在値 '+(r.current??'未読');box.append(p);}
  blocked.append(box);
 }
 if(sourceIssueCount()){
  const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='未識別箇所の確認（値の割当なし）';detail.append(summary);
  for(const x of state.coverage.unknownIssues){const p=document.createElement('p');p.className='note';p.textContent=(x.line===null?'資料全体':'貼付文字の行 '+x.line)+'：'+x.reason;detail.append(p);}blocked.append(detail);
 }
 const caution=document.createElement('p');caution.className='note warn';caution.textContent='同じ資料の行を集約・別明細・重複と推定しません。独立候補を含め全候補保存保留。原資料の集約数量・実明細IDを確認→再解析。';blocked.append(caution);
}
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
state.rendering=false;actionState();
}
// Even a programmatic click cannot start a remote worker or read a file.
$('importScan').onclick=()=>p(OCR_PAUSED);
$('ocrText').addEventListener('input',()=>stale('貼り付け文字が変わりました'));
$('importAccount').addEventListener('change',()=>stale('登録先口座が変わりました'));
$('importParse').onclick=()=>{
 if(state.saving)return;
 const captured=context(),{account,raw}=captured;
 if(!replaceAllowed())return;
 if(!sameContext(captured)){stale('確認中に元資料・口座が変わりました');return;}
 // An attempted new parse invalidates the old candidate even on exception.
 stale('新しい解析を開始しました');
 try{
  if(!accountValid(account))throw Error('登録先口座が不明です');
  if(!raw.trim())throw Error('貼り付け文字が空です');
  const prepared=parseAll([{name:'貼り付けテキスト',text:raw,view:SbiCash.detect(raw)?'cash':SbiParser.classify(raw),account}]);
  const m=ImportCore.parseMargin(raw);prepared.marginByAccount=Object.values(m).some(v=>v!==null)?{[account]:m}:{};
  startBatch('parsed',captured,prepared);
  p((sourceUnresolved()?'資料全体を保存保留しました。下の理由を確認してください。':state.draft.length?'未確定候補 '+state.draft.length+'件。全件性・価格時点は未確認。登録先：'+state.accountList.find(a=>a.id===account).name+'。原資料と照合してください。':'登録できる候補がありません。原資料・明細を確認してください。')+(sourceUnresolved()?'':state.parseWarnings.join(' / ')));
 }catch(e){stale('解析失敗：'+e.message);if(!state.batch)p('解析失敗：'+e.message);}
};
$('importAddRow').onclick=()=>{
 if(state.saving)return;
 const captured=context(),{account}=captured;if(captured.raw!==''){p('手動候補の新規作成は貼付欄を空にした場合のみ可能です。非空資料は原資料を確認して解析してください。');actionState();return;}if(!accountValid(account)){stale('登録先口座不明');p('登録先口座を選んでください');return;}
 if(!matches()||state.batch.kind!=='manual'){
  if(!replaceAllowed())return;
  if(sourceUnresolved()&&!confirm('旧資料を引き継がず新規手動入力を開始しますか？ 原資料の集約数量または個別の建日・実明細IDと数量を確認し、未確認なら中止してください。'))return;
  if(!sameContext(captured)){stale('確認中に元資料・口座が変わりました');return;}
  startBatch('manual',captured,{draft:[],warnings:[],marginByAccount:{}});
 }
 state.draft.push(makeDraft('','手動追加',account));++state.revision;show();
 p('手動候補：'+state.accountList.find(a=>a.id===account).name+'。未確認の建玉・価格は安全と判断しません。');
};
$('importSave').onclick=async()=>{
 if(state.saving)return;
 if(sourceUnresolved()){p('同一資料の保留行 '+state.coverage.blockedRows+'行・未識別箇所 '+sourceIssueCount()+'が未解決のため、独立候補を含め全候補を保存しません。原資料を確認して再解析してください。');actionState();return;}
 if(!matches()||!state.draft.length){if(state.batch&&!matches())stale('保存時に資料・口座の不一致を検出');else p('候補が未確認、または保存済みです。再解析してください。');actionState();return;}
 if(!fieldsMatch()){p('候補表示と編集値が一致しません。値を入力・再確認してください（保存なし）');return;}
 const batch=state.batch,revision=state.revision,digest=JSON.stringify(state.draft),payload=JSON.parse(digest),warnings=[...state.parseWarnings,...(state.excludedRows.length?['確認候補から '+state.excludedRows.length+'件を明示除外。残りだけを登録し全件照合は行いません。']:[])];
 const confirmedUnchanged=()=>matches(batch)&&revision===state.revision&&digest===JSON.stringify(state.draft)&&fieldsMatch();
 const verifyContext=()=>{if(confirmedUnchanged())return true; if(!matches(batch))stale('確認中に資料・口座が変わりました');else p('確認中に候補が変わりました。再度確認して保存してください（保存なし）');return false;};
 const valid=state.accountList.map(a=>a.id);
 const collision=LotCore.plan([],payload).issues;
 const errors=[...BatchCore.checkDrafts(payload,valid),...collision.map(x=>x.reason),...payload.flatMap((x,i)=>[
  ...(x.needsIdentity&&(!x.identityConfirmed||!String(x.name||'').trim()||(!String(x.theme||'').trim()||x.theme==='未分類'))?['未登録銘柄の名称・テーマ・原画像照合が必要']:[]),
  ...ImportCore.validatePosition(x),...(x.conflicts?.length?['OCR照合不一致（確認して修正）']:[])
 ].map(e=>`${i+1}行目 ${e}`))];
 const mismatches=payload.flatMap((x,i)=>ImportCore.reconcile(x).map(e=>`${i+1}行目 ${e}`));
 if(errors.length){p('保存できません：'+errors.slice(0,6).join(' / '));return;}
 if(warnings.length&&!confirm('未認識行等の警告があります。全件照合ではなく候補だけ登録しますか？\n'+warnings.join(' / ')))return;
 if(!verifyContext())return;
 if(mismatches.length&&!confirm('整合性の注意：'+mismatches.join(' / ')+'。確認済みとして続けますか？'))return;
 if(!verifyContext())return;
 const accountCounts=new Map();for(const x of payload)accountCounts.set(x.account,(accountCounts.get(x.account)||0)+1);
 const detail=[...accountCounts].map(([id,count])=>`${state.accountList.find(a=>a.id===id)?.name||'?'} ${count}件`).join(' / ');
 if(!confirm(`口座別に候補だけ登録します：${detail}。原資料と口座を照合しましたか？ 全件照合・価格時点の確認ではありません。`))return;
 if(!verifyContext())return;
 // Portfolio importer is the single owner of persistence and conflict detection.
 state.saving=true;actionState();p('保存処理中：'+detail+'。確認済み候補を固定しています。');
 let result;try{result=await window.TradeRiskPortfolio.importPositions(payload);}catch(e){result={valid:false,reason:'保存エラー。再確認してください'};}finally{state.saving=false;}
 if(result.valid){state.batch=null;state.draft=[];state.parseWarnings=[];state.marginByAccount={};state.completed=true;++state.serial;show();}else {if(!matches(batch))stale('保存後に入力の不一致を検出しました');actionState();}
 p(result.valid?'保存済み：新規'+result.inserted+'件、更新'+result.updated+'件、登録処理保留'+result.skipped+'件。'+(state.coverage?'元資料認識 '+state.coverage.recognizedRows+'行、資料内重複等の保留 '+state.coverage.blockedRows+'行。':'')+'明示除外 '+state.excludedRows.length+'件。全件性・価格時点・信用照合は未確認。':'保存していません：'+result.reason);
};
window.TradeRiskImport={updateAccounts(accounts){state.accountList=Portfolio.accountChoices(accounts).map(a=>({id:a.id,name:a.label}));let s=$('importAccount'),old=s.value;s.replaceChildren();for(let a of state.accountList){let o=document.createElement('option');o.value=a.id;o.textContent=a.name;s.append(o);}if(state.accountList.some(a=>a.id===old))s.value=old;if(state.batch&&!matches())stale('登録先口座の登録状態が変わりました');renderAssignments();actionState();}};
if(window.TradeRiskPortfolio)window.TradeRiskImport.updateAccounts(window.TradeRiskPortfolio.accounts());
document.addEventListener('trade-risk-portfolio-change',()=>{if(window.TradeRiskPortfolio)window.TradeRiskImport.updateAccounts(window.TradeRiskPortfolio.accounts());});
})();
