'use strict';
const assert=require('node:assert/strict'),Q=require('./pretrade-quick');
let n=0;const ok=(x,m)=>{assert.ok(x,m);n++;};
ok(Q.stopFromPercent(5000,2,'long')===4900,'buy stop two percent');
ok(Q.stopFromPercent('5000','3','long')===4850,'string input');
ok(Q.stopFromPercent(5000,5,'short')===5250,'short stop above entry');
ok(Q.stopFromPercent(5000,5,'cash')===4750,'cash buy stop below');
ok(Q.stopFromPercent('',2,'long')===null,'blank price rejected');
ok(Q.stopFromPercent(' ',2,'long')===null,'whitespace price rejected');
ok(Q.stopFromPercent(5000,'', 'long')===null,'blank percent rejected');
ok(Q.stopFromPercent(5000,0,'long')===null,'zero stop rejected');
ok(Q.stopFromPercent(5000,100,'long')===null,'full loss rejected');
ok(Q.stopFromPercent(5000,4,'unknown')===null,'direction required');
ok(Q.stopFromPercent(-1,2,'long')===null,'negative price rejected');
ok(Q.elapsedSeconds(1000,7510)===7,'seconds measured');
ok(Q.elapsedSeconds(8000,1000)===null,'negative duration invalid');
ok(Q.FOR_NEW_TRADE.join(',')==='entry,qty,stop,theme,securityCode','reset only order fields not accounts or risk configuration');
console.log('PASS '+n+' quick pretrade entry assertions');

assert.deepEqual(Q.themeCandidates('５８０３',[],'a'),['光通信','電線','データセンター','AI・生成AI']);
assert.deepEqual(Q.themeCandidates('5803',[{account:'a',code:'5803',theme:'独自分類'},{account:'b',code:'5803',theme:'他口座'}],'a'),['独自分類','光通信','電線','データセンター','AI・生成AI']);
assert.deepEqual(Q.themeCandidates('0000',[],'a'),[]);

assert.equal(Q.stopFromPercent(5000,7,'long'),4650);
assert.equal(Q.stopFromPercent(5000,8,'long'),4600);
assert.equal(Q.stopFromPercent(5000,7,'short'),5350);
assert.equal(Q.stopFromPercent(5000,8,'short'),5400);
