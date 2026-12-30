import {internalEcbCostWon} from "./ecb-reference.mjs";
import {currencyCost,estimateBomiVoice} from "./hq-cost-fx.mjs";
﻿import {createHash,timingSafeEqual} from "node:crypto";
import {kioskId,validDay} from "../src/product-catalog.js";

const digest=value=>createHash("sha256").update(value).digest();
export function operatorFor(secrets,provided){
  if(typeof provided!=="string"||provided.length<32||provided.length>200)return null;
  const matches=Object.entries(secrets??{}).filter(([id,config])=>config&&typeof config.token==="string"&&
    config.token.length>=32&&timingSafeEqual(digest(provided),digest(config.token))&&kioskId(id));
  if(matches.length!==1)return null;
  const [id,{role,storeId}]=matches[0];
  if(role==="owner"&&kioskId(storeId))return {id,role,storeId};
  return ["sales","hq"].includes(role)?{id,role}:null;
}

const payoutState=row=>row.payout?.state??(row.settledAt?"paid":"pending");
const businessDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",dateStyle:"short"});
const saleDate=row=>validDay(row.businessDate)?row.businessDate:Number.isFinite(Date.parse(row.createdAt))?businessDay.format(new Date(row.createdAt)):null;
const refundTotal=row=>row.refund?.amount??(row.refundRecords??[]).reduce((sum,item)=>sum+item.amount,0);
const deduction=(row,refunded)=>refunded&&row.amount>0?Math.floor((row.settlement?.storeShare??0)*Math.min(refunded,row.amount)/row.amount):0;
const pendingShare=row=>row.cancellation||row.refund?0:row.settlement?.storeShare==null?null:row.settlement.storeShare-deduction(row,refundTotal(row));

export function scheduleSettlement(row,period){
  const {start,end,due}=period??{};
  if(!row||row.provider==="mock"||payoutState(row)!=="pending"||row.refund||row.cancellation||
    !validDay(start)||!validDay(end)||start>end||due!==""&&(!validDay(due)||due<end))throw Error("invalid_state");
  const businessDate=saleDate(row);
  if(!validDay(businessDate)||businessDate<start||businessDate>end)throw Error("invalid_state");
  return {...row,settlementPeriod:{start,end,due:due||null}};
}

export function recordRefund(rows,index,{reference,amount,candidate=false},now){
  const row=rows[index];
  if(!row||row.provider==="mock"||row.cancellation||!kioskId(reference)||!Number.isSafeInteger(amount)||amount<=0)throw Error("invalid_state");
  for(const [i,sale] of rows.entries()){
    const records=[...(sale.refundRecords??[]),...(sale.adjustments??[]),...(sale.refund&&!sale.refund.aggregate?[sale.refund]:[])];
    const duplicate=records.find(item=>item.reference===reference);
    if(duplicate){
      if(i===index&&duplicate.amount===amount&&Boolean(duplicate.candidate)===candidate)return row;
      throw Error("invalid_state");
    }
  }
  const state=payoutState(row),refunded=refundTotal(row);
  if(candidate){
    const staged=(row.adjustments??[]).reduce((sum,item)=>sum+item.amount,0),total=refunded+staged+amount;
    if(state==="pending"||total>row.amount||!Number.isSafeInteger(row.settlement?.storeShare))throw Error("invalid_state");
    const adjustment={reference,amount,at:now,candidate:true,mode:state==="paid"?"next_payout":"before_payout",
      shareDeduction:deduction(row,total)-deduction(row,total-amount)};
    return {...row,adjustments:[...(row.adjustments??[]),adjustment]};
  }
  if(state!=="pending"||refunded+amount>row.amount)throw Error("invalid_state");
  const refundRecords=[...(row.refundRecords??[]),{reference,amount,at:now}];
  return {...row,refundRecords,...(refunded+amount===row.amount?{refund:{amount:row.amount,reference,at:now,aggregate:true}}:{})};
}

export function projectSettlementAdjustments(rows,storeId){
  const scoped=rows.filter(row=>(row.storeId??"default")===storeId);
  const candidates=scoped.flatMap(row=>(row.adjustments??[]).filter(item=>item.candidate===true).map(item=>({row,item})));
  const pending=scoped.filter(row=>payoutState(row)==="pending"&&row.settlementPeriod?.due&&pendingShare(row)>0)
    .sort((a,b)=>a.settlementPeriod.due.localeCompare(b.settlementPeriod.due)||a.orderId.localeCompare(b.orderId))
    .map(row=>({orderId:row.orderId,due:row.settlementPeriod.due,available:pendingShare(row)}));
  return candidates.sort((a,b)=>a.item.at.localeCompare(b.item.at)||a.item.reference.localeCompare(b.item.reference))
    .map(({row,item})=>{
      let remaining=item.shareDeduction;
      const deductions=[];
      if(item.mode==="next_payout")for(const payout of pending){
        const date=saleDate({createdAt:item.at});
        if(!remaining||!date||payout.due<date)continue;
        const amount=Math.min(remaining,payout.available);
        if(amount){payout.available-=amount;remaining-=amount;deductions.push({orderId:payout.orderId,amount});}
      }
      if(item.mode==="before_payout"&&payoutState(row)==="confirmed"){
        const previous=candidates.filter(entry=>entry.row===row&&entry.item.mode==="before_payout").map(entry=>entry.item);
        const used=previous.slice(0,previous.indexOf(item)).reduce((sum,entry)=>sum+entry.shareDeduction,0);
        const amount=Math.min(remaining,Math.max(0,(row.payout?.amount??0)-used));
        if(amount){remaining-=amount;deductions.push({orderId:row.orderId,amount});}
      }
      return {reference:item.reference,mode:item.mode,requested:item.shareDeduction,deductions,remaining};
    });
}

export function ownerOverview(rows,storeId){
  const transactions=rows.filter(row=>storeId===undefined||(row.storeId??"default")===storeId).map(row=>({
    date:saleDate(row),product:row.offerName??row.productKey??row.product,
    storeId:row.storeId??"default",productKey:row.productKey??"legacy",
    deviceId:kioskId(row.deviceId)??"default",
    amount:row.amount,mock:row.provider==="mock",fee:row.settlement?.fee??null,supply:row.settlement?.supply??null,
    settlementType:row.settlement?.type??null,storeBps:row.settlement?.storeBps??null,storeShare:row.settlement?.storeShare??null,
    refundAmount:refundTotal(row),refunded:refundTotal(row)>0,cancelled:Boolean(row.cancellation),closed:Boolean(row.refund||row.cancellation),
    state:payoutState(row),settledAt:row.settledAt??null,settlementPeriod:row.settlementPeriod??null,
    adjustments:(row.adjustments??[]).map(({mode,amount,shareDeduction})=>({mode,amount,shareDeduction})),
    unappliedAdjustmentCandidates:(row.adjustments??[]).filter(a=>a.candidate===true&&Number.isSafeInteger(a.amount)&&a.amount>0).map(({amount,shareDeduction})=>({amount,shareDeduction})),
    appliedShare:row.provider==="mock"?null:payoutState(row)==="pending"?pendingShare(row):
      row.refund||row.cancellation?null:row.payout?.amount??row.settlement?.storeShare??null
  }));
  const real=transactions.filter(row=>!row.mock);
  const devices=new Map();
  for(const row of real){
    const summary=devices.get(row.deviceId)??{deviceId:row.deviceId,count:0,gross:0,refunds:0,cancellations:0,net:0};
    summary.count++;
    summary.gross+=row.amount;
    summary.refunds+=row.refundAmount;
    if(row.cancelled&&!row.refunded)summary.cancellations+=row.amount;
    summary.net=summary.gross-summary.refunds-summary.cancellations;
    devices.set(row.deviceId,summary);
  }
  return {transactions,count:real.length,amount:real.reduce((sum,row)=>sum+row.amount,0),
    deviceSales:[...devices.values()].sort((a,b)=>a.deviceId.localeCompare(b.deviceId)),
    netAmount:[...devices.values()].reduce((sum,row)=>sum+row.net,0),
    pending:real.reduce((sum,row)=>sum+(row.state==="pending"?(row.appliedShare??0):0),0),
    confirmed:real.reduce((sum,row)=>sum+(row.state==="confirmed"?(row.appliedShare??0):0),0),
    settled:real.reduce((sum,row)=>sum+(row.state==="paid"?(row.appliedShare??0):0),0)};
}

const stages=["inquiry","contract","installation","installed","closed"];
export function updateLead(previous,input,operator,now){
  const account=typeof input.account==="string"?input.account.trim():"";
  if(!kioskId(input.id)||!account||account.length>80||!stages.includes(input.stage))throw Error("invalid_lead");
  if(previous&&operator.role==="sales"&&previous.assignee!==operator.id)throw Error("forbidden");
  const assignee=operator.role==="sales"?operator.id:(input.assignee??previous?.assignee??operator.id);
  const contractValue=operator.role==="hq"&&Object.hasOwn(input,"contractValue")?input.contractValue:previous?.contractValue??null;
  const commissionBps=operator.role==="hq"&&Object.hasOwn(input,"commissionBps")?input.commissionBps:previous?.commissionBps??null;
  if(contractValue!=null&&(!Number.isSafeInteger(contractValue)||contractValue<0||contractValue>1000000000)||
    commissionBps!=null&&(!Number.isSafeInteger(commissionBps)||commissionBps<0||commissionBps>10000))throw Error("invalid_lead");
  const commission=contractValue!=null&&commissionBps!=null?Math.floor(contractValue*commissionBps/10000):
    operator.role==="hq"&&Object.hasOwn(input,"commission")?input.commission:previous?.commission??null;
  if(!kioskId(assignee)||commission!==null&&(!Number.isSafeInteger(commission)||commission<0||commission>100000000))throw Error("invalid_lead");
  if(previous?.commissionPayment&&(commission!==previous.commission||assignee!==previous.assignee||input.stage!==previous.stage||
    contractValue!==(previous.contractValue??null)||commissionBps!==(previous.commissionBps??null)))throw Error("forbidden");
  return {id:input.id,account,stage:input.stage,assignee,contractValue,commissionBps,commission,commissionPayment:previous?.commissionPayment,updatedAt:now};
}

export function recordSettlement(row,action,reference,now){
  if(!row||row.provider==="mock")throw Error("invalid_state");
  const state=payoutState(row);
  if(["refund","cancel"].includes(action)&&state==="pending"&&kioskId(reference)){
    const field=action==="refund"?"refund":"cancellation";
    if(row[field]?.reference===reference)return row;
    if(row.refund||row.cancellation||refundTotal(row)>0)throw Error("invalid_state");
    return {...row,[field]:{amount:row.amount,reference,at:now}};
  }
  if(!Number.isSafeInteger(row.settlement?.storeShare)||row.refund||row.cancellation)throw Error("invalid_state");
  if(action==="confirm"&&state==="confirmed")return row;
  if(action==="confirm"&&state==="pending")return {...row,payout:{state:"confirmed",confirmedAt:now,amount:pendingShare(row)}};
  if(action==="paid"&&state==="paid"&&row.payout?.reference===reference)return row;
  if(action==="paid"&&state==="confirmed"&&kioskId(reference))
    return {...row,payout:{...row.payout,state:"paid",reference,paidAt:now},settledAt:now};
  throw Error("invalid_state");
}

export function commissionPayment(lead,reference,now){
  if(lead?.commissionPayment?.reference===reference&&lead.commissionPayment)return lead;
  if(!lead||lead.stage!=="installed"||lead.commissionPayment||!Number.isSafeInteger(lead.commission)||
    lead.commission<=0||!kioskId(reference))throw Error("invalid_state");
  return {...lead,commissionPayment:{reference,amount:lead.commission,at:now}};
}

export function validationCostSamples(checkpoints){
  return checkpoints.flatMap(({phase,attempts})=>(attempts??[]).flatMap(record=>{
    const kind=record.id?.split(" ")[0],usage=record.usage;
    if(!["saju","tarot","couple","annual","premium"].includes(kind)||!usage)return [];
    const failed=Boolean(record.error);
    const measured=Number.isFinite(usage.estimatedUsd)&&(!failed||usage.input>0||usage.output>0);
    return [{phase,kind,failed,model:usage.model,input:usage.input,output:usage.output,cached:usage.cached,
      elapsedMs:usage.elapsedMs??record.ms,usd:measured?usage.estimatedUsd:null}];
  }));
}

export function modelComparisonSample(record,kind,model){
  const {usage,sections}=record?.report??{};
  if(record?.mode!=="actual_api"||record.kind!==kind||usage?.model!==model||!Array.isArray(sections))return null;
  return {model,sections:sections.length,totalMs:record.totalMs??null,
    input:usage.input??null,output:usage.output??null,cached:usage.cached??null,usd:usage.estimatedUsd??null,
    retries:usage.retries??null,validationErrors:usage.validationIssues?.length??null};
}

export function productCostOverview(rows,ledger){
  const result={};
  const uncertainByOrder=new Map();
  for(const entry of Object.values(ledger?.entries??{})){
    if(entry.status==="reserved"||entry.status==="uncertain")
      uncertainByOrder.set(entry.orderId,(uncertainByOrder.get(entry.orderId)??0)+entry.amount);
  }
  for(const row of rows){
    if(row.provider==="mock")continue;
    const key=kioskId(row.productKey)||"legacy";
    const item=result[key]??={revenue:0,refunds:0,orders:0,knownAiKrw:0,imageAiKrw:0,voiceKrw:0,
      pricedTextAttempts:0,pricedImageAttempts:0,pricedVoiceEntries:0,
      billedUsd:0,billedOrders:0,billedKrw:0,billedKrwOrders:0,pricedKrwOrders:0,ecbAnalysisKrw:0,ecbAnalysisOrders:0,ecbVoiceKrw:0,ecbVoiceOrders:0,uncertainKrw:0,uncertainKrwOrders:0,estimatedVoiceCredits:0,unknownAiAttempts:0,unknownVoiceAttempts:0,failedAttempts:0,attempts:0,input:0,output:0,cached:0,
      supplyKrw:0,supplyOrders:0,feesKrw:0,feeOrders:0,storeShareKrw:0,storeShareOrders:0,
      contributionKrw:0,contributionOrders:0,contributionRevenue:0,successfulOrders:0,ordersWithAttempts:0,
      elapsedMs:0,timedOrders:0,pricedOrders:0,usageBasedUsd:0,failedUsageUsd:0,uncertainMicros:0,retries:0,validationErrors:0,
      models:{},modelSelections:{}};
    item.orders++;
    item.revenue+=row.amount;
    item.refunds+=refundTotal(row);
    const {supply,fee,storeShare,type}=row.settlement??{};
    for(const [value,total,count] of [[supply,"supplyKrw","supplyOrders"],[fee,"feesKrw","feeOrders"],[storeShare,"storeShareKrw","storeShareOrders"]]){
      if(Number.isFinite(value)){item[total]+=value;item[count]++;}
    }
    if(Number.isFinite(row.providerInvoice?.amountUsd)){
      item.billedUsd+=row.providerInvoice.amountUsd;
      item.billedOrders++;
    }
    const inv=Number.isSafeInteger(row.providerInvoice?.amountKrw)&&row.providerInvoice.amountKrw>=0?row.providerInvoice.amountKrw:
      Number.isFinite(row.providerInvoice?.amountUsd)?currencyCost(Math.round(row.providerInvoice.amountUsd*1e6),row.providerInvoice.fxSnapshot?.rate):null;
    if(inv!==null){item.billedKrw+=inv;item.billedKrwOrders++;}
    item.estimatedVoiceCredits+=row.voiceAudit?.estimated?.estimatedCredits??0;
    const attempts=row.reportAttempts??[];
    if(attempts.length)item.ordersWithAttempts++;
    const success=[...attempts].reverse().find(attempt=>!attempt.code&&attempt.usage);
    if(success){
      item.successfulOrders++;
      if(Number.isFinite(success.usage.elapsedMs)){item.elapsedMs+=success.usage.elapsedMs;item.timedOrders++;}
    }
    if(attempts.some(attempt=>Number.isFinite(attempt.aiKrw)))item.pricedKrwOrders++;
    const uncertain=uncertainByOrder.get(row.orderId)??0;
    const uncertainKrw=uncertain>0?currencyCost(uncertain,row.settlement?.exchangeRate):null;
    if(uncertainKrw!==null){item.uncertainKrw+=uncertainKrw;item.uncertainKrwOrders++;}
    if(attempts.some(attempt=>Number.isFinite(attempt.usage?.estimatedUsd)))item.pricedOrders++;
    item.uncertainMicros+=uncertainByOrder.get(row.orderId)??0;
    for(const attempt of attempts){
      item.attempts++;
      item.failedAttempts+=Number(Boolean(attempt.code));
      if(Number.isSafeInteger(attempt.usage?.retries))item.retries+=attempt.usage.retries;
      if(Array.isArray(attempt.usage?.validationIssues))item.validationErrors+=attempt.usage.validationIssues.length;
      const usd=attempt.usage?.estimatedUsd;
      if(Number.isFinite(usd)){
        item.usageBasedUsd+=usd;
        if(attempt.code)item.failedUsageUsd+=usd;
      }
      const model=attempt.usage?.model;
      if(typeof model==="string"&&/^[a-z0-9_.-]{1,80}$/iu.test(model)&&!Object.hasOwn(Object.prototype,model))
        item.models[model]=(item.models[model]??0)+1;
      const selection=[attempt.modelSelection?.atPayment,attempt.modelSelection?.atReading,attempt.modelSelection?.requested];
      if(selection.some(Boolean)&&selection.every(value=>value===null||typeof value==="string"&&/^[a-z0-9_.-]{1,80}$/iu.test(value))){
        const label=selection.map(value=>value??"미기록").join(" / ");
        item.modelSelections[label]=(item.modelSelections[label]??0)+1;
      }
      if(Number.isFinite(attempt.aiKrw)){
        item.knownAiKrw+=attempt.aiKrw;
        if(attempt.usage?.imageAnalysis){item.imageAiKrw+=attempt.aiKrw;item.pricedImageAttempts++;}
        else item.pricedTextAttempts++;
      }else item.unknownAiAttempts++;
      if(Number.isFinite(attempt.voiceCost)){item.voiceKrw+=attempt.voiceCost;item.pricedVoiceEntries++;}
      else item.unknownVoiceAttempts++;
      for(const metric of ["input","output","cached"])item[metric]+=attempt.usage?.[metric]??0;
    }
    if(Number.isFinite(row.voiceAudit?.estimatedKrw)){item.voiceKrw+=row.voiceAudit.estimatedKrw;item.pricedVoiceEntries++;}
    const ecbUsages=attempts.filter(a=>Number.isFinite(a.usage?.estimatedUsd)&&a.usage.estimatedUsd>=0);
    const ecbAnalysis=row.settlement?.exchangeRate==null&&ecbUsages.length?internalEcbCostWon(Math.round(ecbUsages.reduce((sum,a)=>sum+a.usage.estimatedUsd,0)*1e6),row.ecbEstimateFx):null;
    if(ecbAnalysis){item.ecbAnalysisKrw+=ecbAnalysis.estimatedKrw;item.ecbAnalysisOrders++;}
    const bomi=estimateBomiVoice(row.bomiVoiceScenes,row.settlement?.exchangeRate);
    const ecbVoice=row.settlement?.exchangeRate==null?internalEcbCostWon(bomi?.microUsd,row.ecbEstimateFx):null;
    if(ecbVoice){item.ecbVoiceKrw+=ecbVoice.estimatedKrw;item.ecbVoiceOrders++;}
    if(bomi?.knownKrw!=null){item.voiceKrw+=bomi.knownKrw;item.pricedVoiceEntries++;}
    const aiKnown=attempts.length>0&&attempts.every(attempt=>Number.isFinite(attempt.aiKrw));
    const voiceKnown=(!row.narrationRequestedAt||Number.isFinite(row.voiceAudit?.estimatedKrw))&&!row.bomiVoiceScenes?.length;
    // Quote only positively itemized costs; do not imply contribution was reconciled from partial voice estimates.
    const share=type==="direct"?0:type==="revenueShare"?storeShare:null;
    if(aiKnown&&voiceKnown&&Number.isFinite(fee)&&Number.isFinite(share)&&!refundTotal(row)&&!row.cancellation){
      const aiKrw=attempts.reduce((sum,attempt)=>sum+attempt.aiKrw,0);
      item.contributionKrw+=row.amount-fee-share-aiKrw-(row.voiceAudit?.estimatedKrw??0);
      item.contributionOrders++;
      item.contributionRevenue+=row.amount;
    }
  }
  return result;
}
