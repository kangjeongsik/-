import {randomUUID} from "node:crypto";
import {billingAdvisory,paidBillingEnabled,paidBillingPolicy,verifiedPaidBilling,providerFailureClass} from "./paid-billing-policy.js";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {opusAnnualGoldenRequest,streamOpusAnnualGolden,officialSonnetTransport,opusModel} from "./annual-sonnet-review.js";
import {canonicalizeFocus} from "./annual-sonnet-production.js";
import {normalizeAnnualFocus} from "../src/annual-focus.js";
export const annualOpusModel=opusModel,annualOpusPolicy="annual-opus56-r1",annualOpusFundScope="annual-opus-funded-v1";
export const annualOpusOrderReserve=320000,annualOpusMaxInput=32000,annualOpusMaxOutput=7800;
const fundLimit=env=>usec(env.FORTUNE_ANNUAL_OPUS_FUND_LIMIT_USD);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const credentials=(env,policy)=>typeof env.ANTHROPIC_API_KEY==="string"&&Boolean(env.ANTHROPIC_API_KEY.trim())&&(billingAdvisory(policy)||int(fundLimit(env))&&fundLimit(env)>=annualOpusOrderReserve);
export const annualOpusRequested=(env=process.env)=>env.FORTUNE_ANNUAL_OPUS_ENABLED==="1";
export const annualOpusConfigured=(env=process.env,policy={})=>annualOpusRequested(env)&&credentials(env,policy);
// Read-only status: these flags describe configuration, not a payment authorization or a provider balance.
export function annualOpusStatus(env=process.env){
 const requested=annualOpusRequested(env),staffFiniteConfigured=annualOpusConfigured(env),paidAdvisoryConfigured=paidBillingEnabled(env,"annual");
 return {requested,staffFiniteConfigured,paidAdvisoryConfigured,paidModelConfigured:annualOpusConfigured(env,paidBillingPolicy({},paidAdvisoryConfigured))};
}
function boundsReady(policy){return Boolean(int(policy?.attemptLimit)&&policy.attemptLimit>=1&&int(policy.maxInput)&&policy.maxInput>=annualOpusMaxInput&&int(policy.maxOutput)&&policy.maxOutput>=annualOpusMaxOutput);}
function pendingAnnual(sales,ledger){const funded=new Set(Object.values(ledger.entries??{}).filter(x=>x?.scope===annualOpusFundScope).map(x=>x.orderId));
 return (sales??[]).filter(x=>x.productKey==="annual"&&x.reportModelAtPayment===annualOpusModel&&x.annualPolicyAtPayment===annualOpusPolicy&&!x.refund&&!x.cancellation&&!funded.has(x.orderId)).length;}
export function annualOpusPaymentReady({ledger,sales,policy},env=process.env){
 if(!annualOpusRequested(env))return true;
 if(!credentials(env,policy)||!obj(ledger)||[ledger.orders,ledger.scopes,ledger.entries].some(x=>x!==undefined&&!obj(x))||ledger.frozen||ledger.annualOpusFrozen||!boundsReady(policy)||!billingAdvisory(policy)&&(!int(policy?.orderLimit)||policy.orderLimit<annualOpusOrderReserve))return false;
 const used=ledger.scopes?.[annualOpusFundScope]?.used??0;
 return int(used)&&int(used+annualOpusOrderReserve)&&(billingAdvisory(policy)||used+(pendingAnnual(sales,ledger)+1)*annualOpusOrderReserve<=fundLimit(env));
}
export function annualOpusAtPayment(product,env=process.env,policy){return product==="annual"&&annualOpusConfigured(env,policy)?{reportModelAtPayment:annualOpusModel,annualPolicyAtPayment:annualOpusPolicy}:null;}
export function annualOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation=false},env=process.env){
 if(kind!=="annual"||mode!=="live")return false;
 if(rehearsal){
  if(!staffValidation||!annualOpusRequested(env))return false;
  if(!credentials(env,{}))throw budgetError("ai_key_missing");
 }else{
  if(sale?.reportModelAtPayment!==annualOpusModel&&sale?.annualPolicyAtPayment!==annualOpusPolicy)return false;
  if(sale.reportModelAtPayment!==annualOpusModel||sale.annualPolicyAtPayment!==annualOpusPolicy)throw budgetError("report_evidence_missing");
  if(!credentials(env,paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,rehearsal,env}))))throw budgetError("ai_key_missing");
 }
 if(resume)throw budgetError("ai_attempt_limit");
 return true;
}
function meter(r,spec,amount,actual){
 const rec=r?.receipt??{},input=rec.input??null,output=rec.output??null;
 return {model:annualOpusModel,provider:"anthropic",modelPolicy:annualOpusPolicy,effort:"medium",input:input??0,output:output??0,cached:0,elapsedMs:rec.totalMs??0,providerFirstDeltaMs:rec.firstDeltaMs??null,providerFirstCandidateMs:rec.firstUsableCandidateMs??null,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(input*4+output*20)/1e6,attempts:[{model:annualOpusModel,requestId:rec.requestId??null,messageId:rec.messageId??null,input,output,cached:0,outputLimit:spec.outputBound,provider:"anthropic",reserveMicroUsd:amount,code:actual===null?"provider_usage_unverified":null}]};
}
export async function createOpusAnnualReport({prepared,transaction,policy,transport,signal,env=process.env}){
 if(prepared?.kind!=="annual"||typeof transaction!=="function"||!credentials(env,policy)||policy?.scope||!boundsReady(policy)||!billingAdvisory(policy)&&(!int(policy?.orderLimit)||policy.orderLimit<annualOpusOrderReserve))throw budgetError("ai_budget_unconfigured");
 const spec=opusAnnualGoldenRequest(prepared);if(!spec)throw budgetError("report_evidence_missing");
 if(spec.inputBound>annualOpusMaxInput||spec.inputBound>policy.maxInput||spec.outputBound!==annualOpusMaxOutput||spec.outputBound>policy.maxOutput)throw budgetError("ai_input_limit");
 const amount=Math.ceil(spec.reserveMicroUsd*1.1);if(!int(amount)||amount<1||amount>annualOpusOrderReserve)throw budgetError("ai_budget_exceeded");
 const reservation=randomUUID(),exactTransport=transport??officialSonnetTransport(env.ANTHROPIC_API_KEY.trim());
 await transaction(ledger=>{if(ledger.annualOpusFrozen)throw budgetError("ai_price_unverified");if((ledger.orders?.[policy.orderId]?.attempts??0)>=1)throw budgetError("ai_attempt_limit");
 return reserveBudget(ledger,{...policy,scope:annualOpusFundScope,scopeLimit:fundLimit(env),orderLimit:billingAdvisory(policy)?policy.orderLimit:Math.min(policy.orderLimit,annualOpusOrderReserve),attemptLimit:1,id:reservation,amount});});
 let r=null,actual=null;
 try{
  r=await streamOpusAnnualGolden({prepared,transport:exactTransport,signal});
  const u=r.receipt,valid=u.model===annualOpusModel&&u.cacheWrite===0&&u.cacheRead===0&&u.done&&int(u.input)&&int(u.output)&&u.input<=spec.inputBound&&u.output<=spec.outputBound;
  if(valid)actual=Math.ceil(1.1*(u.input*4+u.output*20));
  await transaction(ledger=>{if(!valid)ledger.annualOpusFrozen=true;settleBudget(ledger,reservation,actual);});
 }catch(e){
  await transaction(ledger=>{ledger.annualOpusFrozen=true;settleBudget(ledger,reservation,null);});
  const code=providerFailureClass(e)??"provider_response_failed";throw Object.assign(budgetError(code),{reportUsage:meter(r,spec,amount,null)});
 }
 const usage=meter(r,spec,amount,actual),focus=normalizeAnnualFocus(r.annualFocus),sections=r.complete&&focus?canonicalizeFocus(r,focus):null;
 if(!r.complete||actual===null||!focus||!sections)throw Object.assign(budgetError("report_evidence_missing"),{reportUsage:usage});
 return {mode:"ai",sections:sections.map(({witnesses,...section})=>section),annualFocus:focus,usage};
}
