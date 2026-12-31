'use strict';
// Experimental, normalized settlement ledger. Never reads account storage or network.
const SettlementReview=(()=>{
  const MAX_CHARS=2000000, MAX_ROWS=5000, MAX_YEN=100000000000n;
  const HEADER=['account','settlement_id','closed_date','security','side','style','theme','method','gross_yen','commission_yen','financing_yen','other_cost_yen'];
  const ACCOUNTS=['A','B','C','D'];
  const SAMPLE=HEADER.join(',')+'\n'+[
    'A,s1,2026-12-01,0001,long,day,試作テーマ甲,手法甲,18000,400,300,0',
    'A,s2,2026-12-02,0002,long,swing,試作テーマ乙,手法乙,-7000,400,300,200',
    'B,s1,2026-12-02,0001,short,day,試作テーマ甲,手法甲,14000,400,600,0',
    'B,s2,2026-12-03,0003,short,swing,試作テーマ乙,手法乙,-4000,400,500,0',
    'C,s1,2026-12-03,0001,long,day,試作テーマ甲,手法甲,9000,200,100,0',
    'C,s2,2026-12-04,0004,short,day,試作テーマ乙,,1000,400,300,300',
    'D,s1,2026-12-04,0002,long,swing,,手法乙,-12000,400,900,0',
    'D,s2,2026-12-05,0003,short,day,試作テーマ甲,手法甲,7000,400,300,0'
  ].join('\n');
  // CSV: BOM, quoted fields, commas, CRLF and escaped quotes. A quoting or
  // record-boundary error makes row count unknowable and rejects everything.
  function csv(text){
    if(typeof text!=='string'||text.length>MAX_CHARS)throw Error('入力が空または上限超過（200万文字、5000明細）');
    text=text.replace(/^\uFEFF/,'');
    if(!text.trim())throw Error('CSVを入力してください');
    const rows=[];let row=[],field='',quoted=false,closed=false,started=false;
    function endField(){row.push(field);field='';closed=false;started=false;}
    function endRow(){const explicitField=started||closed||row.length!==0;endField();if(explicitField||row.length!==1||row[0]!==''){rows.push(row);if(rows.length>MAX_ROWS+1)throw Error('CSVは5000明細まで');}row=[];}
    for(let i=0;i<text.length;i++){
      const c=text[i],next=text[i+1];
      if(quoted){if(c==='"'){if(next==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
      if(c===','){endField();continue;}
      if(c==='\n'||c==='\r'){if(c==='\r'&&next==='\n')i++;endRow();continue;}
      if(c==='"'&&!started&&!closed){quoted=true;started=true;continue;}
      if(c==='"'||closed)throw Error('CSVの引用符が不正：全件保留');
      field+=c;started=true;
    }
    if(quoted)throw Error('CSVの引用符が閉じていません：全件保留');
    if(row.length||field!==''||started||closed)endRow();
    return rows;
  }
  function date(s){
    if(!/^20\d{2}-\d{2}-\d{2}$/.test(s))return false;
    const d=new Date(s+'T00:00:00Z');
    return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===s;
  }
  function integer(s,unsigned=false){
    if(!(unsigned?/^(?:0|[1-9]\d{0,11})$/:/^-?(?:0|[1-9]\d{0,11})$/).test(s))return null;
    const n=BigInt(s);return n>MAX_YEN||n< -MAX_YEN?null:n;
  }
  function identity(row){
    if(!ACCOUNTS.includes(row[0])||!/^[-A-Za-z0-9_]{1,80}$/.test(row[1]||''))return null;
    return row[0]+'\0'+row[1];
  }
  function parse(text){
    let data;
    try{data=csv(text);}catch(e){return {valid:false,sourceComplete:false,total:null,accepted:0,excluded:null,records:[],errors:[{row:null,reason:e.message}]};}
    if(!data.length||data[0].length!==HEADER.length||!HEADER.every((v,i)=>v===data[0][i]))return {valid:false,sourceComplete:false,total:null,accepted:0,excluded:null,records:[],errors:[{row:1,reason:'専用の列見出しと一致しません。SBI原本を直接入力しないでください。'}]};
    const rows=data.slice(1),counts=new Map(),errors=[],records=[];
    for(const row of rows){const k=identity(row);if(k!==null)counts.set(k,(counts.get(k)||0)+1);}
    rows.forEach((r,i)=>{
      const reject=reason=>errors.push({row:i+2,reason});
      const k=identity(r);
      // Identify duplicates across all rows before value checking, even when
      // one member was malformed. No guess/first-wins and no cross-account merge.
      if(k!==null&&counts.get(k)!==1)return reject('同口座の決済ID重複：該当全行除外');
      if(r.length!==HEADER.length)return reject('列の不足・余分');
      if(k===null)return reject('匿名口座・決済ID不正');
      if(!date(r[2]))return reject('決済日不正');
      if(!/^[0-9A-Z]{4}$/.test(r[3]))return reject('銘柄コード不正（4桁）');
      if(!['long','short'].includes(r[4]))return reject('信用買い／売り未確認');
      if(!['day','swing','unknown'].includes(r[5]))return reject('保有区分未確認（unknown可）');
      if(r[6].length>80||r[7].length>80||/[\x00-\x1f\x7f]/.test(r[6]+r[7]))return reject('テーマ／手法名不正');
      const gross=integer(r[8]),commission=integer(r[9],true),financing=integer(r[10],true),other=integer(r[11],true);
      if([gross,commission,financing,other].some(v=>v===null))return reject('費用または損益未確認・金額不正（円整数）');
      const costs=commission+financing+other;
      records.push({account:r[0],id:r[1],date:r[2],security:r[3],side:r[4],style:r[5],theme:r[6].trim()||'未分類',method:r[7].trim()||'未分類',gross,costs,net:gross-costs});
    });
    return {valid:true,sourceComplete:false,total:rows.length,accepted:records.length,excluded:errors.length,records,errors};
  }
  // BigInt keeps all yen totals exactly; display only rounded ratios/means.
  function summarize(rows,holdRates=false){
    let gross=0n,costs=0n,net=0n,profit=0n,loss=0n,wins=0,losses=0,flat=0;
    for(const r of rows){gross+=r.gross;costs+=r.costs;net+=r.net;if(r.net>0n){wins++;profit+=r.net;}else if(r.net<0n){losses++;loss-=r.net;}else flat++;}
    const n=rows.length,rateAllowed=n>0&&!holdRates;
    return {n,gross,costs,net,profit,loss,wins,losses,flat,
      winRate:rateAllowed?wins/n:null,
      avgWin:rateAllowed&&wins?Number(profit)/wins:null,
      avgLoss:rateAllowed&&losses?Number(loss)/losses:null,
      historicMean:rateAllowed?Number(net)/n:null,
      profitFactor:rateAllowed&&loss>0n?Number(profit)/Number(loss):null,
      ratesHeld:holdRates};
  }
  function analyze(parsed,account='all',groupBy='theme'){
    if(!parsed||!parsed.valid||!['all',...ACCOUNTS].includes(account)||!['account','security','side','style','theme','method'].includes(groupBy))return null;
    const rows=parsed.records.filter(r=>account==='all'||r.account===account);
    const groups=new Map();
    for(const row of rows){let k=row[groupBy];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);}
    const holdRates=parsed.excluded>0;
    return {account,groupBy,sourceComplete:false,summary:summarize(rows,holdRates),groups:[...groups].map(([key,v])=>({key,...summarize(v,holdRates)})).sort((a,b)=>a.key.localeCompare(b.key,'ja'))};
  }
  return {HEADER,SAMPLE,csv,parse,analyze};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SettlementReview;
