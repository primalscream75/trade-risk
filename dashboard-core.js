'use strict';
const DashboardQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const DashboardPortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
const DashboardThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
/* Pure calculations. No persisted data is changed. */
const RiskDashboard = (() => {
  const finitePositive=x=>Number.isFinite(x)&&x>0;
  function calculate(accounts,positions,shock=10,collateralShock=10,now=Date.now()){
    if(!Array.isArray(accounts)||!Array.isArray(positions)||!Number.isFinite(shock)||shock<0||shock>99||!Number.isFinite(collateralShock)||collateralShock<0||collateralShock>100)throw Error('試算条件が不正です');
    let totalEquity=0,totalGross=0,totalCredit=0,totalRisk=0,totalStress=0,totalCreditStress=0,totalUnrealized=0,totalStopPnl=0,missing=0,breached=0,invalid=0,stale=0,unmatched=0,coverageMissing=0,reconcileMissing=0,marginEligible=0,marginUnknown=0;
    const byAccount=[],themeMap=new Map(),accountIds=new Set(accounts.map(a=>a.id));
    for(const p of positions)if(!accountIds.has(p.account))unmatched++;
    for(const a of accounts){
      const equity=Number(a.equity),limit=Number(a.limit),themeLimit=Number(a.themeLimit),subset=positions.filter(p=>p.account===a.id);
      const row={id:a.id,name:String(a.name||'無名口座'),equity:finitePositive(equity)?equity:0,gross:0,credit:0,risk:0,stress:0,creditStress:0,unrealized:0,stopPnl:0,missing:0,breached:0,invalid:0,stale:0,limit,themeLimit,margin:null,positionCount:subset.length,updatedAt:a.updatedAt||null,marginUpdatedAt:a.marginUpdatedAt||null,reconciledAt:a.reconciledAt||null,lastPositionChange:subset.reduce((last,p)=>!last||p.updatedAt>last?p.updatedAt:last,null)};
      const gate=DashboardPortfolio.creditReconciliation(a,subset,now);row.coverageMissing=gate.missing;row.coverageReason=gate.missing?gate.reasons[0]:null;row.reconcileMissing=!gate.valid;row.reconcileReasons=gate.reasons;if(gate.missing)coverageMissing++;if(!gate.valid)reconcileMissing++;
      totalEquity+=row.equity;
      let creditPrincipal=0;
      for(const p of subset){
        const stalePrice=!DashboardQuote.fresh(p,now);if(stalePrice){stale++;row.stale++;}
        const qty=Number(p.qty),entry=Number(p.entry),current=Number(p.current),stop=Number(p.stop),kind=p.kind;
        if(!finitePositive(qty)||!Number.isInteger(qty)||!finitePositive(entry)||!finitePositive(current)||!['cash','long','short'].includes(kind)){invalid++;row.invalid++;continue;}
        const val=qty*current,credit=kind!=='cash',loss=val*shock/100; if(p.updatedAt&&(!row.updatedAt||p.updatedAt>row.updatedAt))row.updatedAt=p.updatedAt;
        row.gross+=val;row.stress+=loss;totalGross+=val;totalStress+=loss;
        const direction=kind==='short'?-1:1;
        const unrealized=(current-entry)*qty*direction;
        row.unrealized+=unrealized;totalUnrealized+=unrealized;
        if(credit){row.credit+=val;row.creditStress+=loss;totalCredit+=val;totalCreditStress+=loss;creditPrincipal+=entry*qty;}
        const tags=DashboardThemeTags.list(p.theme||'未分類');
        const ts=(tags.length?tags:['未分類']).map(theme=>{if(!themeMap.has(theme))themeMap.set(theme,{name:theme,gross:0,risk:0,missing:0,breached:0,stale:0,count:0,stress:0});const t=themeMap.get(theme);t.gross+=val;t.count++;t.stress+=loss;if(stalePrice)t.stale++;return t;});
        const sign=direction;
        if(!finitePositive(stop)){missing++;row.missing++;ts.forEach(t=>t.missing++);continue;}
        const distance=(current-stop)*sign;
        if(!(distance>0)){breached++;row.breached++;ts.forEach(t=>t.breached++);continue;}
        const risk=distance*qty;row.risk+=risk;totalRisk+=risk;ts.forEach(t=>t.risk+=risk);
        const stopPnl=(stop-entry)*qty*direction;
        row.stopPnl+=stopPnl;totalStopPnl+=stopPnl;
      }
      const m=a.margin;
      if(!gate.valid){row.margin={valid:false,reason:gate.reasons[0]};marginUnknown++;}
      else if(m&&finitePositive(Number(m.principal))&&Number.isFinite(Number(m.effective))&&Number(m.collateral)>=0&&Number(m.threshold)>0&&Number(m.threshold)<=100){
        const principal=Number(m.principal),effective=Number(m.effective),collateral=Number(m.collateral),threshold=Number(m.threshold);
        const matched=Math.abs(principal-creditPrincipal)<=Math.max(1,principal*0.001)&&row.invalid===0;
        const complete=!!(a.reconciledAt && (!row.lastPositionChange || Date.parse(a.reconciledAt)>=Date.parse(row.lastPositionChange)));
        const marginFresh=!!(a.marginUpdatedAt && Number.isFinite(Date.parse(a.marginUpdatedAt)) && now-Date.parse(a.marginUpdatedAt)>=-300000 && now-Date.parse(a.marginUpdatedAt)<86400000);
        const gate=DashboardPortfolio.marginGate(a,subset,now);
        if(matched && complete && marginFresh && gate.valid){
          const stressed=effective-row.creditStress-collateral*collateralShock/100;
          row.margin={valid:true,before:effective/principal*100,after:stressed/principal*100,threshold,
           buffer:effective-principal*threshold/100,
           shortfall:Math.max(0,principal*threshold/100-stressed),
           currentShortfall:Math.max(0,principal*threshold/100-effective),
           effectiveAfter:stressed,creditLoss:row.creditStress,collateralLoss:collateral*collateralShock/100};
          marginEligible++;
        }else{row.margin={valid:false,reason:!gate.valid?gate.reason:!matched?'登録信用建玉の建代金が保証金画面と一致しません':!complete?'全信用建玉の照合完了が未確認です（SBI画面で全件照合してください）':'保証金情報が24時間以上前、または更新時刻不明です'};marginUnknown++;}
      }else if(row.credit>0){row.margin={valid:false,reason:'保証金情報が未登録または不正です'};marginUnknown++;}
      byAccount.push(row);
    }
    const themes=[...themeMap.values()].map(t=>({...t,coverageMissing:coverageMissing>0,reconcileMissing:reconcileMissing>0})).sort((a,b)=>b.gross-a.gross);
    return {totalEquity,totalGross,totalCredit,totalRisk,totalStress,totalCreditStress,totalUnrealized,totalStopPnl,missing,breached,invalid,stale,unmatched,coverageMissing,reconcileMissing,marginEligible,marginUnknown,byAccount,themes,positionCount:byAccount.reduce((n,a)=>n+a.positionCount,0),riskComplete:missing+breached+invalid+stale+unmatched+reconcileMissing===0&&positions.length>0,hasAssets:totalEquity>0,shock,collateralShock};
  }
  // Compare canonical decimal values without binary floating point error at
  // the user's inclusive boundary. Numbers have already passed finite/positive
  // validation. Exponents also handle canonical scientific notation.
  function decimalInteger(value){
    const [mantissa,exponent='0']=String(value).split('e');
    const [whole,fraction='']=mantissa.split('.');
    return {coefficient:BigInt(whole+fraction),power:Number(exponent)-fraction.length};
  }
  function withinStopDistance(current,stop,direction,threshold){
    const c=decimalInteger(current),s=decimalInteger(stop),t=decimalInteger(threshold);
    const power=Math.min(c.power,s.power);
    const cid=c.coefficient*10n**BigInt(c.power-power);
    const sid=s.coefficient*10n**BigInt(s.power-power);
    const left=(cid-sid)*BigInt(direction)*100n,right=cid*t.coefficient;
    return t.power>=0?left<=right*10n**BigInt(t.power):left*10n**BigInt(-t.power)<=right;
  }
  // Observation-only proximity. A numeric result never asserts current safety;
  // the user chooses the distance and the quote must have explicit provenance.
  function stopProximity(accounts,positions,thresholdRaw,now=Date.now()){
    const input=typeof thresholdRaw==='string'?thresholdRaw.trim():thresholdRaw;
    const threshold=typeof input==='number'||(typeof input==='string'&&input!==''&&/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input))?Number(input):NaN;
    const configured=Number.isFinite(threshold)&&threshold>=0.01&&threshold<=100;
    const byId=new Map(accounts.map(a=>[a.id,a]));
    const rows=[],counts={registered:0,reached:0,near:0,outside:0,unconfigured:0,unknown:0};
    for(const p of positions){
      const a=byId.get(p.account);if(!a)continue;
      counts.registered++;
      const validNumber=x=>(typeof x==='number'||(typeof x==='string'&&x.trim()!==''))&&Number.isFinite(Number(x))&&Number(x)>0;
      const current=validNumber(p.current)?Number(p.current):null,stop=validNumber(p.stop)?Number(p.stop):null;
      const direction=p.kind==='short'?-1:['cash','long'].includes(p.kind)?1:null;
      const observed=DashboardQuote.observedTime(p),fresh=DashboardQuote.fresh(p,now);
      const delta=current!==null&&stop!==null&&direction!==null?(current-stop)*direction:null;
      const distance=delta===null?null:delta/current*100;
      const registeredReached=distance!==null&&Number.isFinite(distance)&&distance<=0;
      const row={id:p.id,account:String(a.name||'無名口座'),name:String(p.name||p.code||'名称不明'),kind:p.kind,lotKey:String(p.lotKey||''),current,stop,observed,fresh,distance,registeredReached,status:'unknown',reason:''};
      if(distance===null||!Number.isFinite(distance)){row.reason=stop===null?'撤退価格が未設定または不正':'価格・売買区分が不正';}
      else if(!fresh){row.reason=observed===null?'実際の価格時点が未確認':observed>now?'価格時点が未来':'価格時点が24時間以上前';}
      else if(registeredReached){row.status='reached';}
      else if(!configured){row.status='unconfigured';}
      else{row.status=withinStopDistance(current,stop,direction,threshold)?'near':'outside';}
      counts[row.status]++;rows.push(row);
    }
    const severity={reached:0,unknown:1,near:2,outside:3,unconfigured:4};
    rows.sort((x,y)=>severity[x.status]-severity[y.status]||(x.distance??Infinity)-(y.distance??Infinity));
    return {configured,threshold:configured?threshold:null,counts,rows,neverLive:true};
  }
  return {calculate,stopProximity};
})();
if(typeof module!=='undefined')module.exports=RiskDashboard;
