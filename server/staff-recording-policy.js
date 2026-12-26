import {premiumOpusModel,premiumOpusOrderReserve,premiumOpusMaxInput,premiumOpusMaxOutput} from "./premium-opus-production.js";
import {coupleOpusModel,coupleOpusOrderReserve} from "./couple-opus-production.js";
import {annualSonnetModel,annualSonnetOrderReserve,annualSonnetMaxInput,annualSonnetMaxOutput} from "./annual-sonnet-production.js";
import {annualOpusModel,annualOpusOrderReserve,annualOpusMaxInput,annualOpusMaxOutput} from "./annual-opus-production.js";
import {tarotOpusModel,tarotOpusOrderReserve,tarotOpusMaxInput,tarotOpusMaxOutput} from "./tarot-opus-production.js";
const bounds={
 premium:{model:premiumOpusModel,reserve:premiumOpusOrderReserve,maxInput:premiumOpusMaxInput,maxOutput:premiumOpusMaxOutput},
 couple:{model:coupleOpusModel,reserve:coupleOpusOrderReserve,maxInput:25000,maxOutput:8500},
 annual:{model:annualSonnetModel,reserve:annualSonnetOrderReserve,maxInput:annualSonnetMaxInput,maxOutput:annualSonnetMaxOutput},
 tarot:{model:tarotOpusModel,reserve:tarotOpusOrderReserve,maxInput:tarotOpusMaxInput,maxOutput:tarotOpusMaxOutput}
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
