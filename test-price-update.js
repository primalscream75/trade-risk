'use strict';
const A=require('node:assert/strict'),P=require('./price-update-core');
const now=Date.parse('2026-11-29T10:00:00Z'),t='2026-11-29T09:00:00Z';
const positions=[{id:'a',account:'one',current:100,updatedAt:'2026-11-29T08:00:00.000Z',quoteObservedAt:'2026-11-29T08:00:00.000Z',quoteSource:'manual-confirmation'},{id:'b',account:'two',current:200}];
const run=(rows,time=t)=>P.plan(positions,'one',rows,time,now);
A.deepEqual(run([{id:'a',price:'123.5'}]).updates,[{id:'a',current:123.5,updatedAt:'2026-11-29T10:00:00.000Z',quoteObservedAt:'2026-11-29T09:00:00.000Z',quoteSource:'manual-confirmation'}]);
for(const rows of [[],[{id:'b',price:100}],[{id:'a',price:0}],[{id:'a',price:''}],[{id:'a',price:Infinity}],[{id:'a',price:100},{id:'a',price:200}]])A.equal(run(rows).valid,false);
for(const time of ['', '2026-11-28T09:00:00Z','2026-11-29T11:00:00Z','2026-11-29T07:00:00Z'])A.equal(run([{id:'a',price:100}],time).valid,false);
A.equal(positions[0].current,100);
console.log('PASS bulk price update checks');

const q=P.parseQuotes('code,price\n5803,123.5\n7011,456',[{id:'a',account:'one',code:'5803'},{id:'b',account:'two',code:'7011'},{id:'c',account:'one',name:'銘柄 [5803]'}],'one');
A.deepEqual(q.rows,[{id:'a',price:123.5},{id:'c',price:123.5}]);A.deepEqual(q.unmatched,['7011']);
A.equal(P.parseQuotes('5803,1\n5803,2',positions,'one').valid,false);
A.equal(P.parseQuotes('5803,0',positions,'one').valid,false);

A.deepEqual(P.symbols([{account:'a',code:'5803'},{account:'a',name:'銘柄 [5803]'},{account:'a',code:'285A'},{account:'b',code:'7011'},{account:'a',name:'不明'}],'a'),['285A','5803']);

A.equal(P.plan(positions,'one',[{id:'a',price:true}],t,now).valid,false);
A.equal(P.plan(positions,'one',[{id:'a',price:null}],t,now).valid,false);
A.equal(P.plan([{id:'a',account:'two',current:99},...positions],'one',[{id:'a',price:100}],t,now).valid,false,'duplicated ID across accounts cannot update the first match');

// Partial lists remain partial, by selected account and actual registered
// positions (not by number of distinct symbols or pasted rows).
const multi=[{id:'p1',account:'a',code:'5803',current:120,quoteObservedAt:'2026-11-29T08:00:00.000Z',quoteSource:'manual-confirmation'},
 {id:'p2',account:'a',code:'5803',current:120},{id:'p3',account:'a',code:'7011',current:200},
 {id:'p4',account:'a',name:'銘柄コードなし',current:300},{id:'p5',account:'b',code:'5803',current:400}];
const before=JSON.stringify(multi),partial=P.parseQuotes('5803,130\n9999,200',multi,'a');
A.deepEqual(partial.coverage,{total:4,updated:2,omitted:2});
A.deepEqual(partial.unmatched,['9999']);
const manualPartial=P.plan(multi,'a',partial.rows,t,now);
A.deepEqual(manualPartial.coverage,partial.coverage);
A.deepEqual(manualPartial.updates.map(x=>x.id),['p1','p2']);
A.equal(JSON.stringify(multi),before,'partial plan must not change original prices or timestamps');
A.deepEqual(P.plan(multi,'a',[{id:'p4',price:310}],t,now).coverage,{total:4,updated:1,omitted:3});
console.log('PASS partial quote coverage and unchanged omitted observations');

// Execute the actual portfolio bulk handler source in a minimal DOM VM.
// No production storage, network, or actual account data is used.
(async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const src=fs.readFileSync('portfolio.js','utf8');
 const start=src.indexOf("const bulkAccount=get('bulkPriceAccount')"),end=src.indexOf('async function updatePeriod',start);
 A.ok(start>=0&&end>start);
 const element=(value='')=>({value,textContent:'',listeners:{},addEventListener(k,f){this.listeners[k]=f;},input(value){this.value=value;this.listeners.input?.();}});
 const row=element();row.dataset={priceId:'p1'};
 const fields=Object.fromEntries(['bulkPriceAccount','bulkPriceRows','bulkPriceTime','bulkPriceInfo','bulkPricePaste','bulkPriceRequest','bulkPriceFill','bulkPriceSave'].map(id=>[id,element()]));
 fields.bulkPriceAccount.value='a';fields.bulkPriceRows.querySelectorAll=()=>[row];fields.bulkPriceRows.replaceChildren=()=>{row.value='';};fields.bulkPriceRows.append=()=>{};
 const state={accounts:[{id:'a',name:'架空A'},{id:'b',name:'架空B'}],positions:[{id:'p1',account:'a',code:'1000',current:120,quoteObservedAt:'2026-11-28T08:00:00.000Z',quoteSource:'manual-confirmation'},{id:'p2',account:'b',code:'2000',current:210,qty:100,name:'合成B'}]};
 let saves=0,confirmations=0,copied=null,clipboardReject=false,deferClipboard=false,resolveClip,rejectClip,confirmMutation=null,invalidated=[],pageshow=null,saveFail=false,deferSave=false,resolveSave,planNow=now,visibility=null;
 vm.runInNewContext(src.slice(start,end),{
  get:k=>fields[k],state,el:()=>({append(){}}),document:{createElement:()=>({dataset:{}}),hidden:true,addEventListener:(k,f)=>{if(k==='visibilitychange')visibility=f;}},window:{addEventListener:(k,f)=>{if(k==='pageshow')pageshow=f;}},Portfolio:require('./portfolio-core'),money:n=>String(n),PriceUpdate:{...P,plan:(positions,account,rows,observedAt)=>P.plan(positions,account,rows,observedAt,planNow)},
  Date,Number,Map,navigator:{clipboard:{writeText:text=>{if(deferClipboard)return new Promise((resolve,reject)=>{resolveClip=()=>{copied=text;resolve();};rejectClip=reject;});if(clipboardReject)return Promise.reject(Error('clipboard blocked'));copied=text;return Promise.resolve();}}},readyToSave:()=>true,confirm:()=>{confirmations++;if(confirmMutation)confirmMutation();return true;},invalidateReconciliation:id=>invalidated.push(id),save:async()=>{saves++;if(deferSave)return new Promise(resolve=>{resolveSave=resolve});if(saveFail){row.value='';fields.bulkPriceTime.value='';return false;}return true;},render:()=>{}
 });
 await fields.bulkPriceRequest.onclick();A.match(copied,/リスク管理アプリへの価格データ取込利用を取得元が明示許可/);A.match(copied,/TradingView由来のデータは本アプリへ流用しない/);A.match(copied,/許可\/時点\/価格\/遅延が未確認/);A.equal(copied.split('\n').at(-1),'1000');A.equal(saves,0);
 clipboardReject=true;await fields.bulkPriceRequest.onclick();A.match(fields.bulkPricePaste.value,/TradingView由来のデータは本アプリへ流用しない/);A.equal(fields.bulkPriceTime.value,'');A.equal(saves,0);
 // Clipboard may settle after a new account or candidate has been selected.
 // Never paste a prior account's request into the new account's draft.
 deferClipboard=true;let pending=fields.bulkPriceRequest.onclick();A.equal(fields.bulkPriceRequest.disabled,true);const firstReject=rejectClip;await fields.bulkPriceRequest.onclick();A.equal(rejectClip,firstReject,'no parallel clipboard writes');
 fields.bulkPriceAccount.value='b';fields.bulkPriceAccount.onchange();fields.bulkPricePaste.input('2000,215');row.value='215';fields.bulkPriceRows.listeners.input();fields.bulkPriceTime.input(t);
 rejectClip(Error('late failure'));await pending;A.equal(fields.bulkPriceRequest.disabled,false);
 A.equal(fields.bulkPricePaste.value,'2000,215');A.equal(row.value,'215');A.equal(fields.bulkPriceTime.value,t);A.match(fields.bulkPriceInfo.textContent,/再操作/);A.equal(saves,0);
 fields.bulkPriceAccount.value='a';fields.bulkPriceAccount.onchange();pending=fields.bulkPriceRequest.onclick();
 fields.bulkPricePaste.input('1000,132');row.value='132';fields.bulkPriceRows.listeners.input();fields.bulkPriceTime.input(t);rejectClip(Error('late same-account failure'));await pending;
 A.equal(fields.bulkPricePaste.value,'1000,132');A.equal(row.value,'132');A.equal(fields.bulkPriceTime.value,t);A.equal(saves,0);
 pending=fields.bulkPriceRequest.onclick();fields.bulkPriceAccount.value='b';fields.bulkPriceAccount.onchange();fields.bulkPriceAccount.value='a';fields.bulkPriceAccount.onchange();resolveClip();await pending;
 A.match(fields.bulkPriceInfo.textContent,/旧口座の取得依頼を使用せず/);A.equal(fields.bulkPricePaste.value,'');A.equal(saves,0);deferClipboard=false;

 const paste=value=>fields.bulkPricePaste.input(value);
 const fill=()=>fields.bulkPriceFill.onclick();
 const save=()=>fields.bulkPriceSave.onclick();
 paste('1000,125');fill();fields.bulkPriceTime.input(t);A.equal(row.value,'125');
 paste('1000,130\n1000,140');A.equal(row.value,'');A.equal(fields.bulkPriceTime.value,'');
 fields.bulkPriceTime.input(t);await save();A.equal(saves,0);A.equal(confirmations,0);
 fill();A.match(fields.bulkPriceInfo.textContent,/重複コード/);A.equal(row.value,'');A.equal(fields.bulkPriceTime.value,'');
 fields.bulkPriceTime.input(t);await save();A.equal(saves,0);A.equal(confirmations,0);A.equal(state.positions[0].current,120);A.equal(state.positions[0].quoteObservedAt,'2026-11-28T08:00:00.000Z');
 // New deliberate hand input is permitted even after invalid pasted text.
 row.value='131';fields.bulkPriceRows.listeners.input();A.equal(fields.bulkPriceTime.value,'');await save();A.equal(saves,0);
 fields.bulkPriceTime.input(t);await save();A.equal(saves,1);A.equal(confirmations,1);A.equal(state.positions[0].current,131);A.equal(state.positions[0].quoteObservedAt,'2026-11-29T09:00:00.000Z');
 A.deepEqual(invalidated,['a'],'only the actual saved account reconciles again');
 const reset=()=>{fields.bulkPriceAccount.value='a';fields.bulkPriceAccount.onchange();row.value='132';fields.bulkPriceRows.listeners.input();fields.bulkPriceTime.input(t);};
 reset();const beforeConfirm=JSON.stringify(state.positions);confirmMutation=()=>{fields.bulkPriceAccount.value='b';fields.bulkPriceAccount.onchange();};await save();A.equal(saves,1);A.equal(JSON.stringify(state.positions),beforeConfirm);A.deepEqual(invalidated,['a']);A.match(fields.bulkPriceInfo.textContent,/確認中.*保存しません/);
 reset();confirmMutation=()=>{row.value='999';};await save();A.equal(saves,1);A.equal(row.value,'999','new visible price not silently overwritten');A.equal(JSON.stringify(state.positions),beforeConfirm);
 reset();confirmMutation=()=>{fields.bulkPriceTime.value='2026-11-29T08:59:00Z';};await save();A.equal(saves,1);A.equal(fields.bulkPriceTime.value,'2026-11-29T08:59:00Z');A.equal(JSON.stringify(state.positions),beforeConfirm);
 reset();confirmMutation=()=>{fields.bulkPriceAccount.value='b';fields.bulkPriceAccount.onchange();fields.bulkPriceAccount.value='a';fields.bulkPriceAccount.onchange();row.value='132';fields.bulkPriceTime.value=t;};await save();A.equal(saves,1,'A→B→A context revision still rejects');A.equal(JSON.stringify(state.positions),beforeConfirm);
 reset();confirmMutation=()=>{fields.bulkPriceSave.onclick();};await save();A.equal(saves,2,'recursive confirmation cannot save a second time');A.deepEqual(invalidated,['a','a']);
 reset();confirmMutation=null;pageshow({persisted:true});A.equal(row.value,'132');A.equal(fields.bulkPriceTime.value,'');await save();A.equal(saves,2,'restored page requires a new observed time');
 reset();deferSave=true;const pendingSave=save();A.equal(fields.bulkPriceAccount.disabled,true);A.equal(fields.bulkPriceTime.disabled,true);A.equal(row.disabled,true);A.equal(fields.bulkPriceSave.disabled,true);await save();A.equal(saves,3,'duplicate action cannot persist twice');resolveSave(true);await pendingSave;deferSave=false;A.equal(fields.bulkPriceAccount.disabled,false);A.equal(fields.bulkPriceSave.disabled,false);A.deepEqual(invalidated,['a','a','a']);
 reset();saveFail=true;await save();saveFail=false;A.equal(row.value,'132');A.equal(fields.bulkPriceTime.value,t);A.match(fields.bulkPriceInfo.textContent,/保存できません/);A.equal(fields.bulkPriceAccount.disabled,false);
 reset();deferClipboard=true;const concurrentCopy=fields.bulkPriceRequest.onclick();deferSave=true;const concurrentSave=save();
 A.equal(fields.bulkPriceSave.disabled,true,'clipboard pending never blocks deliberate manual price save');
 rejectClip(Error('late clipboard rejection during save'));await concurrentCopy;
 A.equal(row.value,'132');A.equal(fields.bulkPriceTime.value,t,'late clipboard cannot erase an approved input while saving');
 resolveSave(true);await concurrentSave;deferSave=false;deferClipboard=false;A.equal(fields.bulkPriceSave.disabled,false);
 // Independent deadline and lifecycle counterexamples.
 reset();const saveCount=saves,oldPositions=JSON.stringify(state.positions);row.value='999';await save();A.equal(saves,saveCount,'programmatic raw price change cannot inherit prior explicit time');A.equal(JSON.stringify(state.positions),oldPositions);A.match(fields.bulkPriceInfo.textContent,/時点を入力し直/);
 reset();fields.bulkPriceTime.value='2026-11-29T08:59:00Z';await save();A.equal(saves,saveCount,'programmatic time value cannot create provenance');
 reset();visibility();A.equal(fields.bulkPriceTime.value,'');A.equal(row.value,'132');await save();A.equal(saves,saveCount);
 const preExpiry=JSON.stringify(state.positions);state.positions[0].quoteObservedAt=null;state.positions[0].quoteSource=null;
 reset();fields.bulkPriceTime.input('2026-11-28T10:00:01Z');const preConfirmExpiry=JSON.stringify(state.positions);
 confirmMutation=()=>{planNow+=2000;};await save();A.equal(saves,saveCount,'24h−1s confirmation cannot save after crossing expiry');A.equal(JSON.stringify(state.positions),preConfirmExpiry);A.equal(fields.bulkPriceTime.value,'');A.equal(row.value,'132');A.match(fields.bulkPriceInfo.textContent,/価格時点が無効/);
 planNow=now;confirmMutation=null;state.positions=JSON.parse(preExpiry);
 reset();const beforeRollback=JSON.stringify(state.positions);deferSave=true;const rollback=save();A.equal(fields.bulkPriceSave.disabled,true);pageshow({persisted:true});state.positions=JSON.parse(beforeRollback);row.value='';fields.bulkPriceTime.value='';resolveSave(false);await rollback;deferSave=false;
 A.equal(row.value,'132','rollback restores candidate prices only');A.equal(fields.bulkPriceTime.value,'','old timestamp cannot revive after pageshow invalidation');A.match(fields.bulkPriceInfo.textContent,/時点を再入力/);
 const afterRollback=saves;await save();A.equal(saves,afterRollback,'cannot retry with resurrected time');fields.bulkPriceTime.input(t);await save();A.equal(saves,afterRollback+1,'only deliberate fresh time permits retry');
 console.log('PASS actual price handler immutable account/price/time/revision, one in-flight save, restored time reset, rejected draft retained and scoped reconciliation');
 console.log('PASS real bulk handlers reject replaced/invalid stale drafts; explicit fresh manual input saves');
})().catch(e=>{console.error(e);process.exitCode=1;});

// RC30 draft (execution held to RC29 approval): time classification is not live evidence.
{
 const P=require('./price-update-core'),A=require('node:assert/strict');
 const value=t=>({quoteObservedAt:new Date(Date.parse(t)).toISOString(),quoteSource:'manual-confirmation'});
 const obs=(at,now)=>P.marketEvidence(value(at),Date.parse(now));
 const cases=[
  ['2026-12-28T09:00:00+09:00','2026-12-28T09:04:59+09:00','recent-session'],
  ['2026-12-28T09:00:00+09:00','2026-12-28T09:05:00+09:00','age-5m'],
  ['2026-12-28T11:29:00+09:00','2026-12-28T11:30:00+09:00','outside-session'],
  ['2026-12-28T11:30:00+09:00','2026-12-28T12:30:00+09:00','earlier-session'],
  ['2026-12-28T15:24:59+09:00','2026-12-28T15:25:00+09:00','outside-session'],
  ['2026-12-28T15:29:59+09:00','2026-12-28T15:30:00+09:00','outside-session'],
  ['2026-12-28T15:30:00+09:00','2026-12-29T09:00:00+09:00','earlier-session'],
  ['2026-12-26T10:00:00+09:00','2026-12-27T10:00:00+09:00','expired'],
  ['2027-01-01T09:00:00+09:00','2027-01-01T10:00:00+09:00','outside-session'],
  ['2028-01-05T09:00:00+09:00','2028-01-05T09:01:00+09:00','unknown-session'],
  ['2026-12-28T09:01:00+09:00','2026-12-28T09:00:00+09:00','future']
 ];
 for(const [at,now,kind] of cases){const r=obs(at,now);A.equal(r.kind,kind);A.equal(r.currentConfirmed,false);A.equal(r.neverLive,true);}
 A.equal(P.marketContext(Date.parse('2026-12-28T15:25:00+09:00')).kind,'closing');
 A.equal(P.marketEvidence({quoteObservedAt:'2026-12-28T00:00:00.000Z',quoteSource:'unknown'},Date.parse('2026-12-28T09:01:00+09:00')).kind,'unknown');
 const fixed=value('2026-12-28T09:01:00+09:00'),before=JSON.stringify(fixed);
 for(const n of ['2026-12-28T09:00:00+09:00','2026-12-28T09:02:00+09:00','2026-12-28T08:59:00+09:00'])A.equal(P.marketEvidence(fixed,Date.parse(n)).currentConfirmed,false);
 A.equal(JSON.stringify(fixed),before);
 console.log('PASS RC30 market time classifier (registration/market context/current unknown separated)');
}
