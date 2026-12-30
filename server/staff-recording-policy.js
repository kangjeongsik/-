import {premiumOpusFundScope,premiumOpusPolicy,premiumOpusModel,premiumOpusOrderReserve,premiumOpusMaxInput,premiumOpusMaxOutput} from "./premium-opus-production.js";
import {coupleOpusFundScope,coupleOpusPolicy,coupleOpusModel,coupleOpusOrderReserve} from "./couple-opus-production.js";
import {annualSonnetModel,annualSonnetOrderReserve,annualSonnetMaxInput,annualSonnetMaxOutput} from "./annual-sonnet-production.js";
import {annualOpusFundScope,annualOpusPolicy,annualOpusModel,annualOpusOrderReserve,annualOpusMaxInput,annualOpusMaxOutput} from "./annual-opus-production.js";
import {tarotOpusFundScope,tarotOpusPolicy,tarotOpusModel,tarotStaffOrderReserve,tarotOpusMaxInput,tarotStaffMaxOutput} from "./tarot-opus-production.js";
import {staffScopeCheck} from "./ai-budget.js";
const bounds={
 premium:{model:premiumOpusModel,reserve:premiumOpusOrderReserve,maxInput:premiumOpusMaxInput,maxOutput:premiumOpusMaxOutput},
 couple:{model:coupleOpusModel,reserve:coupleOpusOrderReserve,maxInput:25000,maxOutput:8500},
 annual:{model:annualSonnetModel,reserve:annualSonnetOrderReserve,maxInput:annualSonnetMaxInput,maxOutput:annualSonnetMaxOutput},
 tarot:{model:tarotOpusModel,reserve:tarotStaffOrderReserve,maxInput:tarotOpusMaxInput,maxOutput:tarotStaffMaxOutput}
};
export function staffRecordingBounds(kind,model){if(kind==="annual"&&model===annualOpusModel)return {model:annualOpusModel,reserve:annualOpusOrderReserve,maxInput:annualOpusMaxInput,maxOutput:annualOpusMaxOutput};const b=bounds[kind];return b?.model===model?b:null;}
export function staffRecordingPolicyReady(policy,kind,model){const b=staffRecordingBounds(kind,model);return Boolean(b&&Number.isSafeInteger(policy?.orderLimit)&&policy.orderLimit>=b.reserve&&Number.isSafeInteger(policy.maxInput)&&policy.maxInput>=b.maxInput&&Number.isSafeInteger(policy.maxOutput)&&policy.maxOutput>=b.maxOutput&&Number.isSafeInteger(policy.attemptLimit)&&policy.attemptLimit>=1); }
// Server staff recording only: the caller is authenticated and TEST-scoped.
// Defaults are existing bounded model reserves, never paid billing advisory and never a new provider fund.
export function staffRecordingPolicy(base,config={},kind,model){
 const b=staffRecordingBounds(kind,model);
 if(!b)return base;
 const {billingPolicy,...bounded}=base;
 return {...bounded,
  orderLimit:Object.hasOwn(config,"orderUsd")?base.orderLimit===null?null:Math.min(base.orderLimit,b.reserve):b.reserve,
  maxInput:Object.hasOwn(config,"maxInput")?base.maxInput:b.maxInput,
  maxOutput:Object.hasOwn(config,"maxOutput")?base.maxOutput:b.maxOutput,
  attemptLimit:Math.min(base.attemptLimit,1)};
}

const staffTextRoutes=new Map([
 ["premium",[premiumOpusFundScope,premiumOpusPolicy]],["couple",[coupleOpusFundScope,coupleOpusPolicy]],
 ["annual",[annualOpusFundScope,annualOpusPolicy]],["tarot",[tarotOpusFundScope,tarotOpusPolicy]]
]);
// Attached after staff authentication and route pinning, never to billing or model-status queries.
export function staffTextReservation(policy,kind,model,testRow){
 const route=staffTextRoutes.get(kind);
 if(!route||model!=="claude-opus-5-6"||!testRow||policy.billingPolicy||!staffRecordingPolicyReady(policy,kind,model))return policy;
 return {...policy,[staffScopeCheck](ledger,p){
  const row=ledger.testTransactions?.[testRow];
  if(!row||row.status!=="pending"||row.productKey!==kind||row.budgetKey!==p.orderId||policy.orderId!==p.orderId||
     !/^rehearsal:[a-f0-9]{64}:TEST-K[0-9]{8,24}$/u.test(p.orderId)||row.receipt!==p.orderId.split(":")[2]||
     row.staffModelRoute?.model!==model||row.staffModelRoute.policy!==route[1]||p.scope!==route[0]||
     p.attemptLimit!==1||ledger[kind+"OpusFrozen"]||Object.hasOwn(ledger.orders,p.orderId))return false;
  // Never discount a pending, uncertain or unreconciled reservation.
  let settled=0;
  for(const entry of Object.values(ledger.entries)){
   if(entry?.scope!==p.scope)continue;
   if(entry.status!=="settled"||!Number.isSafeInteger(entry.actual)||entry.actual<0||
      !Number.isSafeInteger(entry.amount)||entry.actual>entry.amount||entry.orderId===p.orderId)return false;
   settled+=entry.actual;
  }
  return settled===ledger.scopes[p.scope]?.used&&p.amount<=p.scopeLimit;
 }};
}
