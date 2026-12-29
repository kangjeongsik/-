import {render17,dispatch17} from './staff-trial17.js';
import {randomUUID} from "node:crypto";
import {billingAdvisory,paidBillingPolicy,verifiedPaidBilling,providerFailureClass} from "./paid-billing-policy.js";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {premiumClaudeSpecs,validatePremiumClaudeStreams,premiumClaudeTransport} from "./premium-opus-r31-candidate.js";
export const premiumOpusModel="claude-opus-5-6",premiumOpusPolicy="premium-opus-r31-v1",premiumOpusFundScope="premium-opus-funded-v1";
export const premiumOpusOrderReserve=850000,premiumOpusMaxInput=140000,premiumOpusMaxOutput=10000;
export const premiumOpusRequested=(env=process.env)=>env.FORTUNE_PREMIUM_OPUS_ENABLED==="1";
const fundLimit=env=>usec(env.FORTUNE_PREMIUM_OPUS_FUND_LIMIT_USD);
const credentialFundReady=(env,policy)=>typeof env.ANTHROPIC_API_KEY==="string"&&Boolean(env.ANTHROPIC_API_KEY.trim())&&(billingAdvisory(policy)||Number.isSafeInteger(fundLimit(env))&&fundLimit(env)>=premiumOpusOrderReserve);
export const premiumOpusConfigured=(env=process.env)=>premiumOpusRequested(env)&&credentialFundReady(env);
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
function pendingPaidOpus(sales,ledger){
 const funded=new Set(Object.values(ledger.entries??{}).filter(e=>e.scope===premiumOpusFundScope).map(e=>e.orderId));
 return (sales??[]).filter(x=>x.productKey==="premium"&&x.reportModelAtPayment===premiumOpusModel&&x.premiumPolicyAtPayment===premiumOpusPolicy&&!x.refund&&!x.cancellation&&!funded.has(x.orderId)).length;
}
export function reserveStaffPremiumOpus(ledger,sales,work){
 if(pendingPaidOpus(sales,ledger)>0)throw budgetError("ai_budget_exceeded");
 return work(ledger);
}
export function premiumOpusPaymentReady({ledger,sales,policy},env=process.env){
 if(!premiumOpusRequested(env))return true;
 if(!credentialFundReady(env,policy)||!ledger||ledger.frozen||ledger.premiumOpusFrozen||!safeInt(policy?.attemptLimit)||policy.attemptLimit<1||!billingAdvisory(policy)&&(!safeInt(policy?.orderLimit)||policy.orderLimit<premiumOpusOrderReserve))return false;
 const used=ledger.scopes?.[premiumOpusFundScope]?.used??0;if(!safeInt(used))return false;
 const pending=pendingPaidOpus(sales,ledger);
 return billingAdvisory(policy)||used+(pending+1)*premiumOpusOrderReserve<=fundLimit(env);
}
export function premiumOpusAtPayment(product,env=process.env,policy){return product==="premium"&&premiumOpusRequested(env)&&credentialFundReady(env,policy)?{reportModelAtPayment:premiumOpusModel,premiumPolicyAtPayment:premiumOpusPolicy}:null;}
export function premiumOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation=false},env=process.env){
 if(kind!=="premium"||mode!=="live")return false;
 if(rehearsal){if(!staffValidation||!premiumOpusRequested(env))return false;if(!credentialFundReady(env))throw budgetError("ai_key_missing");if(resume)throw budgetError("ai_attempt_limit");return true;}
 if(sale?.reportModelAtPayment!==premiumOpusModel&&sale?.premiumPolicyAtPayment!==premiumOpusPolicy)return false;
 if(sale.reportModelAtPayment!==premiumOpusModel||sale.premiumPolicyAtPayment!==premiumOpusPolicy)throw budgetError("report_evidence_missing");
 if(!credentialFundReady(env,paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,rehearsal,env}))))throw budgetError("ai_key_missing");
 if(resume)throw budgetError("ai_attempt_limit");
 return true;
}
function meter(receipt,spec,outcome,actual){
 const input=receipt?.input,output=receipt?.output;
 return {model:premiumOpusModel,provider:"anthropic",modelPolicy:premiumOpusPolicy,elapsedMs:outcome?.totalMs??0,firstChapterMs:outcome?.firstOpeningMs??null,providerFirstDeltaMs:receipt?.firstDeltaMs??null,input:input??0,output:output??0,cached:0,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(input*4+output*20)/1e6,attempts:[{model:premiumOpusModel,provider:"anthropic",requestId:receipt?.requestId??null,messageId:receipt?.messageId??null,input:input??null,output:output??null,cached:0,outputLimit:spec.outputBound,reserveMicroUsd:spec.reserveMicroUsd,code:actual===null?"provider_usage_unverified":null}]};
}
export async function createOpusPremiumReport({prepared,trial17,transaction,reserveTransaction=transaction,policy,transport,signal,onOpening,env=process.env}){
 if(prepared.kind!=="premium"||typeof transaction!=="function"||!credentialFundReady(env,policy)||policy?.scope)throw budgetError("ai_budget_unconfigured");
 const specs=premiumClaudeSpecs(prepared);let spec=specs[0],pick;
 if(specs.length!==1||spec.model!==premiumOpusModel||spec.inputBound>premiumOpusMaxInput||spec.outputBound>premiumOpusMaxOutput||!safeInt(spec.reserveMicroUsd)||spec.reserveMicroUsd<1||!billingAdvisory(policy)&&spec.reserveMicroUsd>premiumOpusOrderReserve)throw budgetError("ai_input_limit");
 if(!safeInt(policy.attemptLimit)||policy.attemptLimit<1||!billingAdvisory(policy)&&(!safeInt(policy.orderLimit)||policy.orderLimit<premiumOpusOrderReserve))throw budgetError("ai_budget_unconfigured");
 const reservation=randomUUID();
 await reserveTransaction(ledger=>{if(ledger.premiumOpusFrozen)throw budgetError("ai_price_unverified");
  if(trial17)pick=render17(trial17,prepared,spec,ledger,policy,premiumOpusFundScope,fundLimit(env));
  if(pick)spec=pick.spec;
  return reserveBudget(ledger,{...policy,scope:premiumOpusFundScope,scopeLimit:fundLimit(env),orderLimit:billingAdvisory(policy)?policy.orderLimit:Math.min(policy.orderLimit,premiumOpusOrderReserve),attemptLimit:1,id:reservation,amount:spec.reserveMicroUsd});});
 const exactTransport=transport??premiumClaudeTransport(env.ANTHROPIC_API_KEY.trim());let outcome=null,receipt=null,actual=null;
 try{
  outcome=await validatePremiumClaudeStreams({prepared,renderKey:pick?.key,transport:pick?dispatch17(pick.key,exactTransport):exactTransport,approveMicroUsd:spec.reserveMicroUsd,signal,onOpening});receipt=outcome.raw?.[0]?.receipt;
  if(receipt?.validBilling===true&&receipt.model===premiumOpusModel&&safeInt(receipt.input)&&safeInt(receipt.output)&&receipt.input<=spec.inputBound&&receipt.output<=spec.outputBound)actual=Math.ceil(1.1*(receipt.input*4+receipt.output*20));
  await transaction(ledger=>{if(receipt&&(receipt.returnedModel&&receipt.returnedModel!==premiumOpusModel||safeInt(receipt.input)&&receipt.input>spec.inputBound||safeInt(receipt.output)&&receipt.output>spec.outputBound||receipt.cacheRead!==0||receipt.cacheWrite!==0))ledger.premiumOpusFrozen=true;settleBudget(ledger,reservation,actual);});
 }catch(e){await transaction(ledger=>settleBudget(ledger,reservation,null));throw Object.assign(budgetError(providerFailureClass(e)??"provider_response_failed"),{reportUsage:meter(receipt,spec,outcome,null)});}
 const usage=meter(receipt,spec,outcome,actual);
 if(!outcome.complete&&outcome.failureDiagnostic){try{console.warn("[PREMIUM VALIDATION]",outcome.failureDiagnostic)}catch{}}
 if(!outcome.complete||actual===null||!outcome.report)throw Object.assign(budgetError(outcome.issues?.at(-1)?.reason??"report_evidence_missing"),{reportUsage:usage});
 return {...outcome.report,filmEdition:"highlights-5m-v1",usage:{...usage,...(outcome.report.lengthWarnings?.length?{lengthWarnings:outcome.report.lengthWarnings}:{})}};
}
