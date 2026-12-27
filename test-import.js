'use strict';const assert=require('node:assert/strict');const C=require('./import-core');
assert.deepEqual(C.parseCodes('銘柄A 5803 買建\n銘柄B 581A 買建\n5803'),['5803','581A']);
assert.equal(C.numeric('-1,234,567円'),-1234567);
const m=C.parseMargin('委託保証金現金 1,000,000円\n代用有価証券評価額合計 2,000,000円\n実質保証金(A) 1,500,000円\n建代金合計(B) 5,000,000円\n委託保証金率(A/B)×100 30.00%');
assert.equal(m.cash,1000000);assert.equal(m.effective,1500000);assert.equal(m.principal,5000000);assert.equal(m.collateral,2000000);assert.equal(m.rate,30);
assert.deepEqual(C.reconcileMargin(m),[]);
assert.deepEqual(C.validatePosition({code:'581A',kind:'long',qty:100,entry:3000,current:2800}),[]);
assert.ok(C.validatePosition({code:'581A',kind:'long',qty:0,entry:3000,current:2800}).includes('株数'));
assert.deepEqual(C.reconcile({kind:'long',qty:100,entry:3000,current:2800,marketValue:280000,pnl:-20000}),[]);
assert.ok(C.reconcile({kind:'long',qty:100,entry:3000,current:2800,marketValue:999,pnl:''}).length>0);
console.log('ImportCore: 9 assertions PASS');

// Actual import handlers, synthetic DOM/portfolio stub. No persistence/network.
(async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
 class E{
  constructor(){this.value='';this.children=[];this.dataset={};this.style={};this.events={};this.disabled=false;}
  append(...x){this.children.push(...x);if(x.length===1&&x[0].tag==='option'&&!this.value)this.value=x[0].value;}
  replaceChildren(){this.children=[];this.value='';}
  addEventListener(n,f){(this.events[n]||=[]).push(f);}
  emit(n){for(const f of this.events[n]||[])f({target:this});}
  setAttribute(){}
  querySelectorAll(){return this.children.flatMap(c=>c instanceof E?[...( ['input','select','button'].includes(c.tag)?[c]:[]),...c.querySelectorAll()]:[]);}
 }
 const ids=new Map(),get=id=>{if(!ids.has(id))ids.set(id,new E());return ids.get(id);};
 const accounts=[{id:'a',name:'A'},{id:'b',name:'B'}];let writes=[],resolver,confirmHook=()=>true;
 const context={document:{getElementById:get,createElement(tag){const e=new E();e.tag=tag;return e;},createTextNode(s){return s;},addEventListener(){}},window:{TradeRiskPortfolio:{accounts:()=>accounts,importPositions:payload=>{writes.push(payload);return new Promise(r=>resolver=r);}}},confirm:(s)=>confirmHook(s),Portfolio:require('./portfolio-core'),BatchCore:require('./batch-core'),DraftCore:require('./draft-core'),ImportCore:require('./import-core'),LotCore:require('./lot-core'),SbiCash:require('./sbi-cash'),SbiParser:require('./sbi-parser')};
 vm.runInNewContext(fs.readFileSync(require.resolve('./import.js'),'utf8'),context);
 const raw='5803 現物 特定\n保有数量 200株\n取得単価 5,000円\n現在値 5,200円\n評価額 1,040,000円';
 const parse=()=>{get('importAccount').value='a';get('ocrText').value=raw;get('importParse').onclick();assert.equal(get('importSave').disabled,false);};
 parse();
 get('ocrText').value='';get('ocrText').emit('input');await get('importSave').onclick();assert.equal(writes.length,0);
 get('importParse').onclick();assert.equal(get('importSave').disabled,true);
 parse();get('ocrText').value=raw+'\n変更';await get('importSave').onclick();assert.equal(writes.length,0);get('ocrText').value=raw;await get('importSave').onclick();assert.equal(writes.length,0,'observed direct DOM mismatch requires new batch even after restore');
 parse();get('importAccount').value='b';get('importAccount').emit('change');await get('importSave').onclick();assert.equal(writes.length,0);
 parse();get('importAccount').value='';get('importParse').onclick();await get('importSave').onclick();assert.equal(writes.length,0);
 parse();confirmHook=()=>{get('importAccount').value='b';return true;};await get('importSave').onclick();assert.equal(writes.length,0);
 confirmHook=()=>true;parse();const qtyField=()=>get('importRows').querySelectorAll().find(x=>x.dataset.key==='株数');
 qtyField().value='500';await get('importSave').onclick();assert.equal(writes.length,0,'direct DOM edit cannot save old validated value');
 qtyField().value='200';
 confirmHook=()=>{qtyField().value='500';qtyField().emit('input');return true;};await get('importSave').onclick();assert.equal(writes.length,0,'confirm-time candidate edit cannot send changed payload');
 confirmHook=()=>true;parse();confirmHook=()=>{get('ocrText').value=raw+'\n別資料';return true;};get('importParse').onclick();assert.equal(get('importSave').disabled,true,'replacement confirmation cannot relabel earlier parse');await get('importSave').onclick();assert.equal(writes.length,0);
 confirmHook=()=>true;parse();let pending=get('importSave').onclick();
 assert.equal(writes.length,1);assert.equal(writes[0][0].account,'a');assert.equal(get('ocrText').disabled,true);assert.equal(get('importAccount').disabled,true);
 await get('importSave').onclick();assert.equal(writes.length,1);
 resolver({valid:false,reason:'合成失敗'});await pending;assert.equal(get('importSave').disabled,false);assert.equal(get('ocrText').disabled,false);
 pending=get('importSave').onclick();assert.equal(writes.length,2);resolver({valid:true,inserted:1,updated:0,skipped:0});await pending;
 assert.equal(get('importSave').disabled,true);await get('importSave').onclick();assert.equal(writes.length,2);
 // Same pasted document duplicate rows are not a 100-share/200-share inference.
 const cashPart='5803 現物 特定\n保有数量 100株\n取得単価 1,000円\n現在値 1,200円\n評価額 120,000円';
 const quantityPart='合成銘柄\n5803 買建 特定\n建株数 100株';
 const pricePart='合成銘柄\n5803 買建 特定\n現在値 1200円\n平均建単価 1000円';
 for(const duplicated of ['現物保有\n'+cashPart+'\n'+cashPart,'信用建玉\n'+quantityPart+'\n'+quantityPart,'信用建玉\n'+pricePart+'\n'+pricePart,'信用建玉\n'+quantityPart+'\n建日 2026-01-01\n'+quantityPart+'\n建日 2026-01-02','現物保有\n'+cashPart+'\n5803 現物 特定\n取得単価 1,000円']){
  get('ocrText').value=duplicated;get('importParse').onclick();
  assert.match(get('importCount').textContent,/認識 2行／重複等で全件保留 2行／0候補/);
  assert.equal(get('importRows').children.length,0);assert.equal(get('importBlockedRows').hidden,false);assert.equal(get('importSave').disabled,true);
  await get('importSave').onclick();assert.equal(writes.length,2);
 }
 get('ocrText').value='現物保有\n'+cashPart+'\n'+cashPart+'\n7011 現物 特定\n保有数量 300株\n取得単価 2,000円\n現在値 2,100円';get('importParse').onclick();
 assert.match(get('importCount').textContent,/認識 3行／重複等で全件保留 2行／1候補/);
 assert.equal(get('importRows').children.length,1);
 const exclude=get('importRows').querySelectorAll().find(e=>String(e.textContent).startsWith('候補を除外'));
 confirmHook=()=>false;exclude.onclick();assert.equal(get('importRows').children.length,1);
 confirmHook=()=>true;exclude.onclick();assert.match(get('importCount').textContent,/候補除外 1件/);assert.equal(get('importSave').disabled,true);assert.equal(writes.length,2);
 get('importParse').onclick();let partial=get('importSave').onclick();assert.equal(writes.length,3);assert.equal(writes[2].length,1);assert.equal(writes[2][0].code,'7011');assert.equal(writes[2][0].sourceRowIndex,3);assert.equal(writes[2][0].sourceRecognizedCount,3);
 resolver({valid:true,inserted:1,updated:0,skipped:0});await partial;assert.equal(get('importSave').disabled,true);assert.match(get('importInfo').textContent,/資料内重複等の保留 2行/);assert.match(get('importCount').textContent,/前回の登録結果（再保存不可）/);assert.equal(get('importBlockedRows').hidden,false);
 console.log('PASS RC34A single-source duplicate cash/credit/price/lot-label/missing rows held; independent row, explicit exclusion and source ordinal');
 console.log('PASS RC32 actual import handlers: stale source/account/failed parse, confirm-time change, save lock, retry and consumed candidate');
})().catch(e=>{console.error(e);process.exitCode=1;});

// Shared UI and importer numeric contract rejects coercions and overflow.
{
 const C=require('./import-core'),base={code:'1000',kind:'cash',qty:'100',entry:'100.5',current:'101'};
 assert.deepEqual(C.validatePosition(base),[]);
 for(const patch of [{qty:true},{qty:[100]},{qty:9007199254740992},{qty:'0x64'},{entry:true},{current:[100]},{entry:Infinity},{current:' '},{entry:'1e308'},{code:1000}])assert.ok(C.validatePosition({...base,...patch}).length,JSON.stringify(patch));
}

{
 const B=require('./batch-core'),base={code:'1000',kind:'long',qty:100,sourceRowIndex:1};
 for(const extra of [{...base},{...base,qty:undefined},{...base,qty:200,lotKey:''}]){
  const r=B.isolateSourceRows([base,extra,{...base,code:'2000'},{...base,kind:'short'}]);
  assert.equal(r.recognizedRows,4);assert.equal(r.blockedRows,2);assert.equal(r.accepted.length,2);assert.equal(r.blocked[0].sourceRows.length,2);
 }
 assert.equal(B.isolateSourceRows([{...base,lotKey:'A'},{...base,lotKey:'B'}]).accepted.length,2);
 assert.equal(B.isolateSourceRows([{...base,lotKey:'A'},{...base,lotKey:'A'}]).blockedRows,2);
 assert.equal(B.isolateSourceRows([base,{...base,lotKey:'A'},{...base,lotKey:'B'}]).blockedRows,3);
}
