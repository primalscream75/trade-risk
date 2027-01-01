'use strict';
// Deliberately fixed fictional observations; never consumes broker data or
// claims that the displayed execution quantities are present in source CSV.
const EpisodeDemo=(()=>{
 const P=typeof module==='object'&&module.exports?require('./trade-plan-core'):TradePlanCore;
 const I=typeof module==='object'&&module.exports?require('./local-settlement-import-core'):LocalSettlementImport;
 const E=typeof module==='object'&&module.exports?require('./episode-link-core'):EpisodeLink;
 const copy=x=>JSON.parse(JSON.stringify(x));
 function build(refs,key,mode,now=Date.now()){
  if(!['partial','complete'].includes(mode))throw Error('合成シナリオを選択してください。');
  const record=refs.find(x=>P.identity(x.plan)===key),p=record?.plan;
  if(!p||p.classification!=='synthetic'||p.security.code!=='0000'||!['long','short'].includes(p.direction))throw Error('架空銘柄0000の登録合成計画のみ対象です。');
  if(refs.some(x=>x.plan.planId===p.planId&&x.plan.revision>p.revision))throw Error('旧改訂は選択できません。');
  if(!Number.isFinite(now)||now<Date.parse(record.registeredAt)||now+5000>=Date.parse(p.expiresAt))throw Error('計画の有効期限・登録時刻を確認してください。');
  const planRefs=refs.filter(x=>x.plan.planId===p.planId).map(copy);
  const side=p.direction==='long'?'買':'売',short=p.direction==='short';
  const at=i=>new Date(now+i*1000).toISOString(),day=i=>new Date(now+i*1000+9*3600000).toISOString().slice(0,10);
  const event=(account,fillId,type,price,i,settlementId)=>({account,security:'0000',direction:p.direction,fillId,type,quantity:100,price,at:at(i),settlementId});
  const e=(account,events)=>({account,episodeId:'demo-'+account,classification:'synthetic',basis:'explicit-synthetic-links-not-broker-verified',planId:p.planId,revision:p.revision,security:'0000',direction:p.direction,events});
  const a=[event('A','a1','open','1000',1,null),event('A','a2','open','1000',2,null),event('A','a3','close',short?'950':'1050',3,'s1')];
  if(mode==='complete')a.push(event('A','a4','close',short?'1020':'980',5,'s2'));
  const b=[event('B','b1','open','1000',1,null),event('B','b2','close',short?'1040':'960',4,'s1')];
  const csv=(rows)=>'ID,日,銘柄,方向,費用前,手数料,金利,その他,費用後\n'+rows.join('\n');
  // Include the second A settlement as an unlinked candidate in partial mode.
  const raw={A:csv(['s1,'+day(3)+',0000,'+side+',5000,100,0,0,4900','s2,'+day(5)+',0000,'+side+',-2000,100,0,0,-2100']),B:csv(['s1,'+day(4)+',0000,'+side+',-4000,100,0,0,-4100'])};
  const source=(account,count,total)=>I.preview(I.inspect(raw[account]),{account,confirm:true,sourceKind:'demo',mode:'separate',from:day(3),to:day(5),asOf:day(5),mapping:{id:0,date:1,security:2,side:3,gross:4,commission:5,financing:6,other:7,net:8},long:'買',short:'売',count,total});
  const episodes=[e('A',a),e('B',b)],result=E.analyze([source('A','2','2800'),source('B','1','-4100')],episodes,planRefs);
  // Do not export free text, user-entered IDs, analysis metadata, or
  // candidate prices. Mapping is local to this single generated demo.
  const interop=P.isInteropPlan(p);if(p.planId===P.INTEROP_ID&&!interop)throw Error('相互試験の固定合成計画を確認してください。');
  const alias=interop?P.INTEROP_ID:'demo-plan';
  const safeEpisodes=episodes.map(x=>({...x,planId:alias}));
  const safeResult={...result,details:result.details.map(x=>({...x,planId:alias}))};
  return {schema:interop?'trade-risk-episode-demo-v0.3-interop':'trade-risk-episode-demo-v0.2',...(interop?{conformance:'reserved-fixture-v1'}:{}),classification:'synthetic-only',mode,generatedAt:at(0),plan:{planId:alias,revision:p.revision,classification:'synthetic',direction:p.direction,security:{code:'0000'}},sourceCsv:raw,episodes:safeEpisodes,result:safeResult,notVerified:['実データ・約定可能性・決済数量照合・計画遵守・MFE/MAE・手法成績・実収益効果','架空時系列の数秒後は実際に起きた取引ではない。CSVは固定合成例、未リンク行は集計外。']};
 }
 return {build};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=EpisodeDemo;
