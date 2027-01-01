'use strict';
// Independent deterministic conformance checker. It proves syntax and fixed
// sample arithmetic only, not provider identity, executions or bilateral use.
const fs=require('node:fs'),crypto=require('node:crypto'),{isDeepStrictEqual}=require('node:util');
const P=require('../../trade-plan-core'),E=require('../../episode-demo-core');
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
const read=p=>{const info=fs.statSync(p);if(!info.isFile()||info.size>131072)throw Error('file limit');return fs.readFileSync(p,'utf8');};
const time=s=>{const n=Date.parse(s);if(typeof s!=='string'||!Number.isFinite(n)||new Date(n).toISOString()!==s)throw Error('UTC fixture time');return n;};
function plan(raw,now=Date.now()){
 const p=P.preview(raw,[],now);if(!P.isInteropPlan(p.plan))throw Error('reserved fixture required');
 return p;
}
function result(rawPlan,rawResult){
 const actual=P.parseStrict(rawResult);
 if(actual?.schema!=='trade-risk-episode-demo-v0.3-interop'||actual.conformance!=='reserved-fixture-v1')throw Error('reserved result required');
 // The result declares a fictional execution clock. Validate the original
 // plan at this clock, never treat it as a live order or proof of generation.
 const t=time(actual.generatedAt),p=plan(rawPlan,t),r=P.register(rawPlan,[],p.canonical,true,t);
 const expected=E.build(r.records,P.identity(p.plan),actual.mode,t);
 if(!isDeepStrictEqual(actual,expected))throw Error('conformance mismatch');
 return {mode:expected.mode,planId:P.INTEROP_ID,revision:1,realizedLinkedNetYen:expected.result.realizedLinkedNetYen,completedNetYen:expected.result.completedNetYen,completed:expected.result.completed,open:expected.result.open,planSha256:sha(rawPlan),resultSha256:sha(rawResult),classification:'synthetic-only',bilateralVerified:false};
}
if(require.main===module){
 try{
  const [cmd,...args]=process.argv.slice(2);
  if(cmd==='generate'&&(!args.length||args.length===2&&args[0]==='--out')){const raw=P.interopDemo()+'\n';if(args.length){fs.writeFileSync(args[1],raw,{encoding:'utf8',flag:'wx'});console.log(JSON.stringify({status:'fixed-synthetic-plan-created',planId:P.INTEROP_ID,revision:1,sha256:sha(raw)}));}else process.stdout.write(raw);}
  else if(cmd==='plan'&&(args.length===1||args.length===3&&args[1]==='--at')){
   const at=args.length===3?time(args[2]):Date.now(),raw=read(args[0]);plan(raw,at);
   console.log(JSON.stringify({status:'fixed-synthetic-plan-accepted',planId:P.INTEROP_ID,revision:1,sha256:sha(raw),validationAt:new Date(at).toISOString(),clock:args.length===3?'explicit-test-clock-not-live':'actual-local-clock',bilateralVerified:false},null,2));
  }else if(cmd==='result'&&args.length===2){console.log(JSON.stringify({status:'fixed-synthetic-result-match',...result(read(args[0]),read(args[1]))},null,2));}
  else throw Error('usage');
 }catch{console.error('FAIL: fixed synthetic conformance mismatch, invalid/expired input, or wrong arguments. No input values printed. See MUSE-CONFORMANCE-KIT.md.');process.exitCode=1;}
}
module.exports={plan,result};
