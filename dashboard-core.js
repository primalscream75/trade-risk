'use strict';
const DashboardMoney=(typeof module!=='undefined'?require('./risk'):Risk).money;
const DashboardQuote=typeof module!=='undefined'?require('./price-update-core'):PriceUpdate;
const DashboardPortfolio=typeof module!=='undefined'?require('./portfolio-core'):Portfolio;
const DashboardPeriod=typeof module!=='undefined'?require('./period-loss-core'):PeriodLossCore;
const DashboardHistoryIntegration=typeof module!=='undefined'?require('./stop-history-integration'):StopHistoryIntegration;
const DashboardPeriodIntegration=typeof module!=='undefined'?require('./period-loss-integration'):PeriodLossIntegration;
const DashboardThemeTags=typeof module!=='undefined'?require('./theme-core'):ThemeCore;
/* Pure calculations. No persisted data is changed. */
const RiskDashboard = (() => {
  const finitePositive=x=>Number.isFinite(x)&&x>0;
  function calculate(accounts,positions,shock=10,collateralShock=10,now=Date.now(),contextPositions=positions){
    if(!Array.isArray(accounts)||!Array.isArray(positions)||!Number.isFinite(shock)||shock<0||shock>99||!Number.isFinite(collateralShock)||collateralShock<0||collateralShock>100)throw Error('試算条件が不正です');
    let totalEquity=0,totalGross=0,totalCredit=0,totalRisk=0,totalStress=0,totalCreditStress=0,totalUnrealized=0,totalStopPnl=0,missing=0,breached=0,invalid=0,stale=0,unmatched=0,coverageMissing=0,reconcileMissing=0,marginEligible=0,marginUnknown=0,emptyAccounts=0,duplicateAccounts=0,unclassified=0,budgetUnknown=0;
    const byAccount=[],themeMap=new Map(),ids=new Map(),names=new Map();
    for(const a of accounts){if(DashboardPortfolio.validAccountId(a.id))ids.set(a.id,(ids.get(a.id)||0)+1);const name=String(a.name||'無名口座');names.set(name,(names.get(name)||0)+1);}
    const accountIds=new Set([...ids].filter(([,n])=>n===1).map(([id])=>id)),validPositions=positions.filter(p=>DashboardPortfolio.validAccountId(p.account)&&accountIds.has(p.account));
    unmatched=positions.length-validPositions.length;
    for(const [i,a] of accounts.entries()){
      const name=String(a.name||'無名口座'),displayName=names.get(name)>1?name+'（口座'+(i+1)+'）':name;
      const equity=Number(a.equity),limit=Number(a.limit),themeLimit=Number(a.themeLimit),subset=accountIds.has(a.id)?validPositions.filter(p=>p.account===a.id):[];
      const row={id:a.id,name:displayName,equity:finitePositive(equity)?equity:0,gross:0,credit:0,risk:0,stress:0,creditStress:0,unrealized:0,stopPnl:0,missing:0,breached:0,invalid:0,stale:0,limit,themeLimit,margin:null,positionCount:subset.length,updatedAt:a.updatedAt||null,marginUpdatedAt:a.marginUpdatedAt||null,reconciledAt:a.reconciledAt||null,lastPositionChange:subset.reduce((last,p)=>!last||p.updatedAt>last?p.updatedAt:last,null)};
      const evidence=DashboardPortfolio.holdingEvidence(a,accountIds.has(a.id)?contextPositions:[],now),gate=evidence.credit;
      row.evidenceReasons=[...evidence.reasons];row.empty=evidence.counts.empty;row.duplicate=evidence.counts.duplicate||!accountIds.has(a.id);row.unclassified=evidence.counts.unclassified;row.identityUnknown=evidence.counts.identityUnknown;row.accountBudget=evidence.accountBudget;row.themeBudget=evidence.themeBudget;row.marketEvidence=evidence.marketEvidence;row.currentAssessment='unverified';
      row.missing=evidence.counts.missing;row.breached=evidence.counts.breached;row.invalid=evidence.counts.invalid;row.stale=evidence.counts.stale;
      missing+=row.missing;breached+=row.breached;invalid+=row.invalid;stale+=row.stale;unclassified+=row.unclassified;emptyAccounts+=Number(row.empty);duplicateAccounts+=Number(row.duplicate);budgetUnknown+=Number(row.accountBudget===null||row.themeBudget===null);
      if(!accountIds.has(a.id))row.evidenceReasons.unshift('口座IDが欠落・不正・重複しています');row.coverageMissing=gate.missing;row.coverageReason=gate.missing?gate.reasons[0]:null;row.reconcileMissing=!gate.valid;row.reconcileReasons=gate.reasons;if(gate.missing)coverageMissing++;if(!gate.valid)reconcileMissing++;
      totalEquity+=row.equity;
      let creditPrincipal=0;const accountThemes=new Map();
      for(const item of evidence.rows){
        const {p,qty,entry,current,kind,tags,fresh,valid,exposureValid,risk,stopPnl}=item;
        for(const tag of tags)if(!accountThemes.has(tag))accountThemes.set(tag,0);
        if(!exposureValid){for(const tag of tags){if(!themeMap.has(tag))themeMap.set(tag,{name:tag,gross:0,risk:0,missing:0,breached:0,stale:0,count:0,stress:0});const t=themeMap.get(tag);t.count++;if(!fresh)t.stale++;}continue;}
        const val=qty*current,credit=kind!=='cash',loss=val*shock/100;
        if(![row.gross+val,totalGross+val,row.stress+loss,totalStress+loss].every(Number.isFinite)){row.invalid++;invalid++;continue;}
        row.gross+=val;row.stress+=loss;totalGross+=val;totalStress+=loss;
        const direction=kind==='short'?-1:1,unrealized=valid?(current-entry)*qty*direction:null;
        if(Number.isFinite(unrealized)&&Number.isFinite(row.unrealized+unrealized)&&Number.isFinite(totalUnrealized+unrealized)){row.unrealized+=unrealized;totalUnrealized+=unrealized;}
        if(credit){row.credit+=val;row.creditStress+=loss;totalCredit+=val;totalCreditStress+=loss;if(valid)creditPrincipal+=entry*qty;}
        const ts=tags.map(theme=>{if(!themeMap.has(theme))themeMap.set(theme,{name:theme,gross:0,risk:0,missing:0,breached:0,stale:0,count:0,stress:0});const t=themeMap.get(theme);t.gross+=val;t.count++;t.stress+=loss;if(!fresh)t.stale++;return t;});
        if(risk===null){if(!(item.stop>0))ts.forEach(t=>t.missing++);else ts.forEach(t=>t.breached++);continue;}
        if(!Number.isFinite(row.risk+risk)||!Number.isFinite(totalRisk+risk)){row.invalid++;invalid++;continue;}
        row.risk+=risk;totalRisk+=risk;ts.forEach(t=>t.risk+=risk);
        for(const theme of tags)accountThemes.set(theme,(accountThemes.get(theme)||0)+risk);
        if(Number.isFinite(stopPnl)&&Number.isFinite(row.stopPnl+stopPnl)&&Number.isFinite(totalStopPnl+stopPnl)){row.stopPnl+=stopPnl;totalStopPnl+=stopPnl;}
      }
      const accountExact=DashboardPortfolio.riskBudgetEvidence(a,evidence.rows),themeExact=new Map([...accountThemes.keys()].map(t=>[t,DashboardPortfolio.riskBudgetEvidence(a,evidence.rows,t)]));
      if(!accountExact.displayable||[...themeExact.values()].some(x=>!x.displayable)){row.invalid++;invalid++;row.evidenceReasons.push('登録損失合計の金額精度・計算範囲を確認してください');}
      row.riskComplete=evidence.complete&&!row.duplicate&&row.invalid===0;
      row.budgetStatus=row.accountBudget===null?'unknown':accountExact.kind==='exceeded'?'exceeded':row.riskComplete?'reference':'unknown';
      row.themeRisks=[...accountThemes].map(([theme,risk])=>({theme,risk,budget:row.themeBudget,status:row.themeBudget===null?'unknown':themeExact.get(theme)?.kind==='exceeded'?'exceeded':row.riskComplete?'reference':'unknown'}));
      row.budgetRemaining=row.accountBudget!==null&&row.riskComplete?Math.max(0,row.accountBudget-row.risk):null;
      const m=a.margin;row.recordedMargin=DashboardPortfolio.recordedMarginRatio(a);
      if(!gate.valid||row.duplicate||row.invalid){row.margin={valid:false,reason:!gate.valid?gate.reasons[0]:'建玉内容・IDの整合性を確認してください'};marginUnknown++;}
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
    const amountBound=Number(DashboardMoney.MAX)/Number(DashboardMoney.SCALE);
    const aggregateOverflow=[totalEquity,totalGross,totalCredit,totalRisk,totalStress,totalCreditStress,totalUnrealized,totalStopPnl].some(x=>!Number.isFinite(x)||Math.abs(x)>amountBound);
    if(aggregateOverflow)invalid++;
    const riskComplete=accounts.length>0&&unmatched===0&&!aggregateOverflow&&byAccount.every(a=>a.riskComplete);
    const themes=[...themeMap.values()].map(t=>({...t,coverageMissing:coverageMissing>0,reconcileMissing:reconcileMissing>0,riskComplete})).sort((a,b)=>b.gross-a.gross);
    return {totalEquity,totalGross,totalCredit,totalRisk,totalStress,totalCreditStress,totalUnrealized,totalStopPnl,missing,breached,invalid,stale,unmatched,coverageMissing,reconcileMissing,marginEligible,marginUnknown,emptyAccounts,duplicateAccounts,unclassified,budgetUnknown,byAccount,themes,positionCount:byAccount.reduce((n,a)=>n+a.positionCount,0),riskComplete,hasAssets:totalEquity>0,shock,collateralShock};
  }
  // Compare canonical decimal values without binary floating point error at
  // the user's inclusive boundary. Numbers have already passed finite/positive
  // validation. Exponents also handle canonical scientific notation.
  function decimalInteger(value){
    const text=String(value).trim(),m=text.match(/^([+]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d{1,3}))?$/);
    if(!m||text.length>64)return null;
    const fraction=m[3]??m[4]??'',power=Number(m[5]||0)-fraction.length,coefficient=BigInt((m[2]||'0')+fraction);
    if(Math.abs(power)>400)return null;return {coefficient,power};
  }
  function stopDistanceEvidence(current,stop,direction,threshold){
    const c=decimalInteger(current),s=decimalInteger(stop),t=threshold===null?null:decimalInteger(threshold);
    if(!c||!s||c.coefficient<=0n||s.coefficient<=0n||direction===null)return null;
    const power=Math.min(c.power,s.power),cid=c.coefficient*10n**BigInt(c.power-power),sid=s.coefficient*10n**BigInt(s.power-power);
    const delta=(cid-sid)*BigInt(direction);
    let near=null;
    if(t){const left=delta*100n,right=cid*t.coefficient;near=t.power>=0?left<=right*10n**BigInt(t.power):left*10n**BigInt(-t.power)<=right;}
    return {reached:delta<=0n,near};
  }
  // Observation-only proximity. A numeric result never asserts current safety;
  // the user chooses the distance and the quote must have explicit provenance.
  function stopProximity(accounts,positions,thresholdRaw,now=Date.now()){
    const input=typeof thresholdRaw==='string'?thresholdRaw.trim():thresholdRaw;
    const threshold=typeof input==='number'||(typeof input==='string'&&input!==''&&/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input))?Number(input):NaN;
    const configured=Number.isFinite(threshold)&&threshold>=0.01&&threshold<=100;
    const idCounts=new Map(),names=new Map();
    for(const a of accounts){idCounts.set(a.id,(idCounts.get(a.id)||0)+1);const n=String(a.name||'無名口座');names.set(n,(names.get(n)||0)+1);}
    const byId=new Map(accounts.filter(a=>DashboardPortfolio.validAccountId(a.id)&&idCounts.get(a.id)===1).map(a=>{const n=String(a.name||'無名口座'),i=accounts.indexOf(a);return[a.id,{...a,name:names.get(n)>1?n+'（口座'+(i+1)+'）':n}];}));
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
      const exact=stopDistanceEvidence(p.current,p.stop,direction,configured?input:null);
      const registeredReached=exact?.reached===true,precisionUnverified=!DashboardMoney.storableMoney(p.current)||!DashboardMoney.storableMoney(p.stop);
      const row={id:p.id,accountId:a.id,account:String(a.name||'無名口座'),name:String(p.name||p.code||'名称不明'),kind:p.kind,lotKey:String(p.lotKey||''),current,stop,observed,fresh,distance,registeredReached,precisionUnverified,status:'unknown',reason:''};
      if(exact===null||distance===null||!Number.isFinite(distance)){row.reason=stop===null?'撤退価格が未設定または不正':'価格・売買区分が不正';}
      else if(!fresh){row.reason=observed===null?'実際の価格時点が未確認':observed>now?'価格時点が未来':'価格時点が24時間以上前';}
      else if(registeredReached){row.status='reached';}
      else if(!configured){row.status='unconfigured';}
      else{row.status=exact.near===true?'near':exact.near===false?'outside':'unknown';}
      counts[row.status]++;rows.push(row);
    }
    const severity={reached:0,unknown:1,near:2,outside:3,unconfigured:4};
    rows.sort((x,y)=>severity[x.status]-severity[y.status]||(x.distance??Infinity)-(y.distance??Infinity));
    return {configured,threshold:configured?threshold:null,counts,rows,neverLive:true};
  }
  // Validated historical registration evidence only; no inference about
  // exchange execution. Use the latest event of each current unique ID.
  function activeHistoryAttention(snapshot,now=Date.now()){
    const history=DashboardHistoryIntegration.check(snapshot),latest=new Map(),accounts=new Map(),positionIds=new Map(),attention=[];
    if(!history.valid||history.legacy)return {status:history.valid?'unrecorded':'invalid',reason:history.valid?'':history.reason,attention};
    for(const a of snapshot.accounts)accounts.set(a.id,(accounts.get(a.id)||0)+1);
    for(const p of snapshot.positions)positionIds.set(p.id,(positionIds.get(p.id)||0)+1);
    for(const e of history.history.events)latest.set(e.identity.positionId,e);
    for(const p of snapshot.positions){
     if(!DashboardPortfolio.validAccountId(p.account)||accounts.get(p.account)!==1||positionIds.get(p.id)!==1)continue;
     const e=latest.get(p.id);if(e?.identity.accountId!==p.account||!e.attention)continue;
     attention.push({accountId:p.account,positionId:p.id,name:String(p.name||p.code||'名称不明'),kind:p.kind,at:e.at,timeKnown:Number.isFinite(Date.parse(e.at))&&Date.parse(e.at)<=now,type:e.type,before:e.before,after:e.after});
    }
    return {status:'registered',reason:'',attention};
  }
  // One read-only opening view, independent of the detail filter and order draft.
  // Ranking uses known warnings, never invents a market signal or trade action.
  function overview(snapshot,{shock=10,collateralShock=10,threshold='',expectedAccounts=4}={},now=Date.now()){
    const result=calculate(snapshot.accounts,snapshot.positions,shock,collateralShock,now);
    const proximity=stopProximity(snapshot.accounts,snapshot.positions,threshold,now),marketEvidence=DashboardQuote.summarizeMarketEvidence(snapshot.positions,now),market=marketEvidence.market;
    const issues=[],add=(rank,kind,account,label,value=null,shortLabel=null,accountId=null)=>issues.push({rank,kind,account,label,value,shortLabel:shortLabel||label,accountId});
    const money=n=>Number.isFinite(n)?Math.round(n).toLocaleString('ja-JP')+'円':'未確認';
    const pct=n=>Number.isFinite(n)?n.toFixed(1)+'%':'未確認';
    const periodCheck=DashboardPeriodIntegration.check(snapshot,now),periodRows=[],history=activeHistoryAttention(snapshot,now);
    if(!periodCheck.valid)add(1,'period-unknown','全口座','期間損失の保存形式が不明：'+periodCheck.reason);
    for(const a of result.byAccount){
      const accountIssue=(rank,kind,_name,label,value=null,shortLabel=null)=>add(rank,kind,a.name,label,value,shortLabel,a.id);
      if(a.recordedMargin&&a.recordedMargin.ratio<=a.recordedMargin.threshold)accountIssue(0,'margin-breach',a.name,'登録保証金/信用建代金の比率が基準以下 '+pct(a.recordedMargin.ratio)+' / '+pct(a.recordedMargin.threshold)+(a.margin?.valid?'（登録値）':'（時点・照合等未確認、実維持率は未判定）')+'。SBIで確認',null,'登録保証金比率 '+pct(a.recordedMargin.ratio)+'／基準 '+pct(a.recordedMargin.threshold)+(a.margin?.valid?'・登録値':'・未照合'));
      if(a.budgetStatus==='exceeded')accountIssue(1,'budget-breach',a.name,'通常損失予算を登録値で超過 '+money(a.risk)+' / '+money(a.accountBudget)+(a.riskComplete?'':'（未確認あり）'),null,'登録値で口座予算超過 '+money(a.risk)+' / '+money(a.accountBudget));
      for(const t of a.themeRisks.filter(t=>t.status==='exceeded'))accountIssue(1,'theme-breach',a.name,t.theme+' の通常テーマ予算を登録値で超過 '+money(t.risk)+' / '+money(t.budget)+(a.riskComplete?'':'（未確認あり）'),null,t.theme+' 予算超過（登録値）');
      if(a.empty||a.duplicate||a.reconcileMissing||a.invalid||a.stale||a.missing||a.breached||a.unclassified||!a.riskComplete)accountIssue(2,'holding-unknown',a.name,a.evidenceReasons[0]||'保有建玉・価格・撤退条件を確認',null,a.duplicate?'口座・建玉IDを確認':a.empty?'建玉未登録':a.reconcileMissing?'信用照合未確認':a.stale?'価格時点未確認':a.missing||a.breached?'撤退条件を確認':'保有情報を確認');
      if(a.accountBudget===null||a.themeBudget===null)accountIssue(3,'budget-unknown',a.name,'通常口座/テーマの損失予算が未設定または不正');
      if(a.margin?.valid&&a.margin.after<=a.margin.threshold&&a.margin.before>a.margin.threshold)accountIssue(3,'margin-stress',a.name,shock+'%逆行等で維持率 '+pct(a.margin.after)+' の仮定（基準以下）');
      if(periodCheck.valid){
       const m=DashboardPeriod.assess({ledger:periodCheck.ledger,accountIds:snapshot.accounts.map(a=>a.id),accountId:a.id,now,requiredObservedAt:DashboardPeriodIntegration.requiredObservedAt(snapshot,a.id),positionsAfterRealizedConfirmed:false});
       if(!m.valid){accountIssue(2,'period-unknown',a.name,'日週損失予算未確認');continue;}
       const slots=[['本日',m.account.day],['今週',m.account.week],...m.themes.flatMap(t=>[[t.theme+' 本日',t.day],[t.theme+' 今週',t.week]])];
       const accountSlots=slots.slice(0,2).map(([label,s])=>({label,limit:s.limit,known:s.knownLoss,remaining:s.realizedRemaining,status:s.realizedStatus}));
       periodRows.push({id:a.id,name:a.name,slots:accountSlots});
       for(const [label,s] of slots){
        if(s.realizedExceeded)accountIssue(1,'period-breach',a.name,label+' 確定損失の既知分が上限超過 '+money(s.knownLoss)+' / '+money(s.limit),null,label+' 確定損失の既知分超過');
        else if(['unverified','invalid-limit'].includes(s.realizedStatus))accountIssue(2,'period-unknown',a.name,label+' 確定損失の確認不足');
       }
      }
    }
    if(history.status==='invalid')add(2,'stop-history-unknown','全口座','撤退登録履歴が未確認：'+history.reason);
    for(const e of history.attention){
      const a=result.byAccount.find(a=>a.id===e.accountId);if(!a)continue;
      const change=e.type==='loosened'?'不利方向の変更':e.type==='stop-removed'?'撤退価格の解除':'撤退価格の異常変更';
      const fmt=x=>x.status==='set'?String(x.value)+'円':x.status==='unset'?'未設定':'不明';
      add(1,'stop-history-attention',a.name,e.name+' 最新の登録履歴：'+change+' '+fmt(e.before)+' → '+fmt(e.after)+(e.timeKnown?'':'（時刻未確認）')+'。実逆指値・実約定ではありません。',null,e.name+' 撤退条件の'+change+'（登録履歴）',e.accountId);
    }
    for(const p of proximity.rows){
      if(p.status==='reached'||p.registeredReached)add(0,'stop-breach',p.account,p.name+' 撤退価格到達・突破相当（'+(p.fresh?'登録値':'価格時点未確認の登録値')+'）',null,p.name+' 撤退突破相当'+(p.fresh?'・登録値':'・古値/時点未確認'),p.accountId);
      else if(p.status==='near')add(3,'stop-near',p.account,p.name+' 指定幅に接近（登録値）',null,null,p.accountId);
    }
    if(result.unmatched)add(1,'unmatched','全口座',result.unmatched+'建玉の口座紐付けが不明');
    if(snapshot.accounts.length!==expectedAccounts)add(2,'account-coverage','全口座','登録 '+snapshot.accounts.length+' / '+expectedAccounts+'口座。全口座の網羅性は未確認');
    const sessionOlder=marketEvidence.counts['earlier-session']||0;
    if(sessionOlder)add(2,'session-quote','全口座',sessionOlder+'明細は現在の予定区分より前の価格時点。最新価格を確認');
    if(marketEvidence.counts['age-5m'])add(2,'session-age','全口座',marketEvidence.counts['age-5m']+'明細は観測から5分以上（注意の目安）。最新価格を確認');
    issues.sort((a,b)=>a.rank-b.rank);
    const credit=result.byAccount.filter(a=>a.credit>0).sort((a,b)=>b.credit-a.credit)[0]||null;
    const theme=result.themes[0]||null;
    return {result,proximity,market,marketEvidence,sessionOlder,issues,history,periodRows,credit,theme,allRegisteredComplete:result.riskComplete&&snapshot.accounts.length===expectedAccounts,neverLive:true};
  }
  // The full issue order is authoritative. In the compact two-slot view,
  // diversify only among equally severe warnings with unique registered accounts.
  function compactPriority(issues,accounts){
    const full=Array.isArray(issues)?issues:[],ids=new Map();
    for(const a of Array.isArray(accounts)?accounts:[])if(DashboardPortfolio.validAccountId(a?.id))ids.set(a.id,(ids.get(a.id)||0)+1);
    const owner=i=>i&&ids.get(i.accountId)===1?i.accountId:null;
    const primary=full.slice(0,2),rank=primary[0]?.rank;
    if(rank!==0&&rank!==1)return {primary,urgent:null};
    const urgent=full.filter(i=>i.rank===rank),firstOwner=owner(primary[0]);
    if(primary.length===2&&firstOwner&&primary[1].rank===rank&&owner(primary[1])===firstOwner){
      const next=urgent.find(i=>owner(i)!==null&&owner(i)!==firstOwner);
      if(next)primary[1]=next;
    }
    const owners=new Set(urgent.map(owner).filter(id=>id!==null));
    return {primary,urgent:{rank,count:urgent.length,accountCount:owners.size,unassigned:urgent.filter(i=>owner(i)===null).length,hidden:urgent.length-primary.filter(i=>i.rank===rank).length}};
  }
  // Existing features are composed into a read-only holding/close review.
  // IDs, never display-name text, define each account's warning scope.
  function holdingReview(snapshot,model,selectedId=null){
    const history=model.history,accountIds=new Map();
    for(const a of snapshot.accounts)accountIds.set(a.id,(accountIds.get(a.id)||0)+1);
    const accounts=[];
    for(const row of model.result.byAccount){
     if(selectedId!==null&&row.id!==selectedId)continue;
     const canNavigate=DashboardPortfolio.validAccountId(row.id)&&accountIds.get(row.id)===1;
     const positions=canNavigate?snapshot.positions.filter(p=>p.account===row.id):[],stops=model.proximity.rows.filter(p=>p.accountId===row.id);
     const attention=canNavigate?history.attention.filter(e=>e.accountId===row.id):[];
     const warnings=canNavigate?model.issues.filter(i=>i.accountId===row.id):[];
     const period=model.periodRows.find(p=>p.id===row.id),periodSlots=period?.slots||[];
     accounts.push({id:row.id,name:row.name,canNavigate,positionCount:canNavigate?positions.length:null,warnings:canNavigate?warnings:null,
      reached:canNavigate?stops.filter(p=>p.registeredReached).length:null,near:canNavigate?stops.filter(p=>p.status==='near').length:null,unknownStops:canNavigate?stops.filter(p=>p.status==='unknown').length:null,
      nearConfigured:model.proximity.configured,attention:canNavigate?attention:null,periodSlots:canNavigate?periodSlots:[],registeredRisk:canNavigate?row.risk:null,marketEvidence:canNavigate?row.marketEvidence:null,currentAssessment:'unverified'});
    }
    return {accounts,unmatched:model.result.unmatched,globalWarnings:model.issues.filter(i=>i.accountId===null&&['unmatched','account-coverage','period-unknown','stop-history-unknown'].includes(i.kind)),historyStatus:history.status,historyReason:history.reason,
      market:model.market,neverLive:true,eventStatus:'unverified'};
  }
  return {calculate,stopProximity,overview,compactPriority,holdingReview};
})();
if(typeof module!=='undefined')module.exports=RiskDashboard;
