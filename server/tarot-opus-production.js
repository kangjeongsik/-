import {randomUUID} from "node:crypto";
import {reserveBudget,settleBudget,budgetError,usec,staffScopeCheck} from "./ai-budget.js";
import {tarotOpusRequest,validateTarotOpus} from "./tarot-opus-live.js";
import {billingAdvisory,providerFailureClass} from "./paid-billing-policy.js";
export const tarotOpusModel="claude-opus-5-6",tarotOpusPolicy="tarot-opus56-r41-v1",tarotOpusFundScope="tarot-opus-funded-v1";
export const tarotOpusOrderReserve=310000,tarotOpusMaxInput=14300,tarotOpusMaxOutput=11200;
export const tarotStaffOrderReserve=424000,tarotStaffMaxOutput=16384;
const verifiedStaff=policy=>!billingAdvisory(policy)&&typeof policy[staffScopeCheck]==="function";
// Separate request sanity envelope for production. Not a token-price authorization.
export const tarotOpusProductionMaxInput=65536;
const maxTechnicalReserve=Math.ceil(1.1*(tarotOpusProductionMaxInput*4+tarotOpusMaxOutput*20));
const int=n=>Number.isSafeInteger(n)&&n>=0;
const fund=env=>usec(env.FORTUNE_TAROT_OPUS_FUND_LIMIT_USD);
// Explicit opt-in for real tariff Opus receipts. The provider's existing billing is
// external: this mode does not call/enable a billing API and never promises balance.
// This flag stays independent of the new-sales switch so previously paid Opus receipts
// keep their pinned model when new Opus sales are paused.
export const tarotOpusProductionBilling=(env=process.env)=>env.FORTUNE_TAROT_OPUS_PRODUCTION_BILLING==="1";
const tariffProduction=(env,policy)=>tarotOpusProductionBilling(env)&&billingAdvisory(policy);
const credentials=(env,policy)=>typeof env.ANTHROPIC_API_KEY==="string"&&Boolean(env.ANTHROPIC_API_KEY.trim())&&(tariffProduction(env,policy)||int(fund(env))&&fund(env)>=(verifiedStaff(policy)?tarotStaffOrderReserve:tarotOpusOrderReserve));
const scopeLimit=(env,policy)=>tariffProduction(env,policy)?Number.MAX_SAFE_INTEGER:fund(env);
const obj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
// MAX_SAFE_INTEGER is a numeric integrity boundary, not an operating spend ceiling.
// Retain the same ledger/scope in both modes so switching never resets usage.
function trackedScope(ledger){
 if(!obj(ledger)||[ledger.entries,ledger.scopes,ledger.orders].some(x=>x!==undefined&&!obj(x)))return null;
 const row=ledger.scopes?.[tarotOpusFundScope];if(row!==undefined&&!obj(row))return null;
 const used=row===undefined?0:row.used;if(!int(used))return null;
 let total=0;const orders=new Set();
 for(const e of Object.values(ledger.entries??{})){
  if(!obj(e))return null;
  if(e.scope!==tarotOpusFundScope)continue;
  if(typeof e.orderId!=="string"||!e.orderId||orders.has(e.orderId)||!int(e.amount)||e.amount<1||!["reserved","settled","uncertain"].includes(e.status))return null;
  orders.add(e.orderId);const o=ledger.orders?.[e.orderId];if(!obj(o)||o.attempts!==1||!int(o.used))return null;
  const charge=e.status==="settled"?e.actual:e.amount;if(!int(charge)||charge>e.amount||o.used!==charge||!int(total+charge))return null;total+=charge;
 }
 return total===used?used:null;
}
export const tarotOpusRequested=(env=process.env)=>env.FORTUNE_TAROT_OPUS_ENABLED==="1";
export const tarotStaffConfigured=(env=process.env)=>tarotOpusRequested(env)&&Boolean(env.ANTHROPIC_API_KEY?.trim())&&fund(env)>=tarotStaffOrderReserve;
export const tarotOpusConfigured=(env=process.env,policy={})=>tarotOpusRequested(env)&&credentials(env,policy);
function pending(sales,ledger){const funded=new Set(Object.values(ledger.entries??{}).filter(e=>e.scope===tarotOpusFundScope).map(e=>e.orderId));return (sales??[]).filter(s=>s.productKey==="tarot"&&s.reportModelAtPayment===tarotOpusModel&&s.tarotPolicyAtPayment===tarotOpusPolicy&&!s.refund&&!s.cancellation&&!funded.has(s.orderId)).length;}
const fullRecordedRefund=s=>Number.isSafeInteger(s?.amount)&&s.amount>0&&s?.refund?.amount===s.amount&&typeof s.refund.reference==="string"&&s.refund.reference.trim().length>0&&Number.isFinite(Date.parse(s.refund.at));
const recordedCancellation=s=>typeof s?.cancellation?.reference==="string"&&s.cancellation.reference.trim().length>0&&Number.isFinite(Date.parse(s.cancellation.at));
const resolved=s=>fullRecordedRefund(s)||recordedCancellation(s);
const opusSale=s=>s?.productKey==="tarot"&&s.reportModelAtPayment===tarotOpusModel&&s.tarotPolicyAtPayment===tarotOpusPolicy;
function unresolvedTarotFailure(ledger,sales,now=Date.now()){
 const rows=(sales??[]).filter(opusSale);
 if(rows.some(s=>s.lastReportFailure&&!resolved(s)&&!(s.reportAttempts??[]).some(a=>a.code===null&&a.usage)))return true;
 if(Object.keys(ledger.tarotOpusFailures??{}).some(id=>!resolved(rows.find(s=>s.orderId===id))))return true;
 return Object.values(ledger.entries??{}).some(e=>e.scope===tarotOpusFundScope&&(e.status==="uncertain"||(!e.deliveredAt&&!resolved(rows.find(s=>s.orderId===e.orderId))&&(!Number.isFinite(Date.parse(e.startedAt))||now-Date.parse(e.startedAt)>120000))));
}
function noteFailure(ledger,orderId,reservationId,code){ledger.tarotOpusFailures??={};ledger.tarotOpusFailures[orderId]??={reservationId,code,at:new Date().toISOString()};}
export function markTarotOpusDelivered(ledger,orderId){const entries=Object.values(ledger.entries??{}).filter(e=>e.scope===tarotOpusFundScope&&e.orderId===orderId);const e=entries[0];if(entries.length!==1||e.status!=="settled"||!e.reportValidatedAt||ledger.tarotOpusFailures?.[orderId])throw budgetError("report_evidence_missing");e.deliveredAt??=new Date().toISOString();}
export function tarotOpusPaymentReady({ledger,sales,policy},env=process.env){
 if(!tarotOpusRequested(env))return true;
 const production=tariffProduction(env,policy);
 if(!tarotOpusConfigured(env,policy)||!obj(ledger)||ledger.frozen||ledger.tarotOpusFrozen||!obj(policy))return false;
 if(!production&&(!int(policy.orderLimit)||policy.orderLimit<tarotOpusOrderReserve||!int(policy.maxInput)||policy.maxInput<tarotOpusMaxInput||!int(policy.maxOutput)||policy.maxOutput<tarotOpusMaxOutput||!int(policy.attemptLimit)||policy.attemptLimit<1))return false;
 const used=production?trackedScope(ledger):ledger.scopes?.[tarotOpusFundScope]?.used??0;
 if(!int(used)||!int(used+(production?maxTechnicalReserve:tarotOpusOrderReserve)))return false;
 if(unresolvedTarotFailure(ledger,sales))return false;
 return production||used+(pending(sales,ledger)+1)*tarotOpusOrderReserve<=fund(env);
}
export function tarotOpusAtPayment(product,env=process.env,policy={}){return product==="tarot"&&tarotOpusConfigured(env,policy)?{reportModelAtPayment:tarotOpusModel,tarotPolicyAtPayment:tarotOpusPolicy}:null;}
export function tarotOpusForOrder({kind,mode,sale,rehearsal,policy={},staffValidation=false},env=process.env){
 if(kind!=="tarot"||mode!=="live")return false;
 if(rehearsal){
  if(!staffValidation||!tarotOpusRequested(env))return false;
  if(!credentials(env,{}))throw budgetError("ai_key_missing");
  return true;
 }
 if(sale?.reportModelAtPayment!==tarotOpusModel&&sale?.tarotPolicyAtPayment!==tarotOpusPolicy)return false;
 if(sale.reportModelAtPayment!==tarotOpusModel||sale.tarotPolicyAtPayment!==tarotOpusPolicy)throw budgetError("report_evidence_missing");
 if(!credentials(env,policy))throw budgetError("ai_key_missing");return true; // New-sales switch cannot downgrade paid receipts.
}
export function tarotOpusSpec(prepared,env={},policy={}){const production=tariffProduction(env,policy),staff=verifiedStaff(policy),maxOutput=staff?tarotStaffMaxOutput:tarotOpusMaxOutput,orderReserve=staff?tarotStaffOrderReserve:tarotOpusOrderReserve,request=tarotOpusRequest(prepared,maxOutput),inputBound=Buffer.byteLength(JSON.stringify(request),"utf8")+4096,outputBound=request.max_tokens,amount=Math.ceil(1.1*(inputBound*4+outputBound*20));
 if(inputBound>(production?tarotOpusProductionMaxInput:tarotOpusMaxInput)||outputBound!==maxOutput||!int(amount)||amount<1||!production&&amount>orderReserve)throw budgetError("ai_input_limit");return {request,inputBound,outputBound,amount};}
async function transportDefault(request,signal,key){
 const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",redirect:"error",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify(request),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(110000)]):AbortSignal.timeout(110000)});
 if(!r.ok)throw Object.assign(budgetError(providerFailureClass({status:r.status})??"provider_response_failed"),{status:r.status});if(!r.body||Number(r.headers.get("content-length"))>1024*1024)throw budgetError("provider_response_failed");const reader=r.body.getReader(),chunks=[];let length=0;
 try{for(;;){const v=await reader.read();if(v.done)break;length+=v.value.length;if(length>1024*1024)throw budgetError("provider_response_failed");chunks.push(v.value);}}finally{await reader.cancel().catch(()=>{});}return {payload:JSON.parse(Buffer.concat(chunks).toString("utf8")),requestId:r.headers.get("request-id")};
}
export async function createOpusTarotReport({prepared,transaction,policy,transport,signal,env=process.env}){
 const production=tariffProduction(env,policy);
 if(!credentials(env,policy)||typeof transaction!=="function"||typeof policy?.orderId!=="string"||!policy.orderId||policy.scope)throw budgetError("ai_budget_unconfigured");
 if(!production&&(!int(policy.orderLimit)||policy.orderLimit<(verifiedStaff(policy)?tarotStaffOrderReserve:tarotOpusOrderReserve)||!int(policy.attemptLimit)||policy.attemptLimit<1||!int(policy.maxInput)||!int(policy.maxOutput)))throw budgetError("ai_budget_unconfigured");
 const spec=tarotOpusSpec(prepared,env,policy);if(!production&&(spec.inputBound>policy.maxInput||spec.outputBound>policy.maxOutput||spec.amount>policy.orderLimit))throw budgetError("ai_input_limit");const id=randomUUID();
 await transaction(ledger=>{if(!obj(ledger))throw budgetError("ai_budget_unconfigured");if(ledger.tarotOpusFrozen)throw budgetError("ai_price_unverified");if(production){
 const used=trackedScope(ledger),prior=ledger?.orders?.[policy.orderId];
 if(!int(used)||!int(used+spec.amount)||prior!==undefined&&(!obj(prior)||!int(prior.used)||!int(prior.attempts)))throw budgetError("ai_budget_unconfigured");
 }if((ledger.orders?.[policy.orderId]?.attempts??0)>=1)throw budgetError("ai_attempt_limit");const reservation=reserveBudget(ledger,{...policy,billingPolicy:production?policy.billingPolicy:undefined,scope:tarotOpusFundScope,scopeLimit:scopeLimit(env,policy),orderLimit:production?Number.MAX_SAFE_INTEGER:Math.min(policy.orderLimit,verifiedStaff(policy)?tarotStaffOrderReserve:tarotOpusOrderReserve),attemptLimit:1,id,amount:spec.amount});ledger.entries[id].startedAt=new Date().toISOString();return reservation;});
 let raw,requestId,actual=null;const start=performance.now();
 const meter=()=>({model:tarotOpusModel,provider:"anthropic",modelPolicy:tarotOpusPolicy,elapsedMs:Math.round(performance.now()-start),input:raw?.usage?.input_tokens??0,output:raw?.usage?.output_tokens??0,cached:0,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(raw.usage.input_tokens*4+raw.usage.output_tokens*20)/1e6,attempts:[{model:tarotOpusModel,provider:"anthropic",requestId,messageId:raw?.id??null,input:raw?.usage?.input_tokens??null,output:raw?.usage?.output_tokens??null,outputLimit:spec.outputBound,reserveMicroUsd:spec.amount,stop:raw?.stop_reason??null}]});
 try{({payload:raw,requestId}=await (transport??((body,abort)=>transportDefault(body,abort,env.ANTHROPIC_API_KEY.trim())))(spec.request,signal));
  const u=raw?.usage,good=raw?.model===tarotOpusModel&&int(u?.input_tokens)&&int(u?.output_tokens)&&u.input_tokens<=spec.inputBound&&u.output_tokens<=spec.outputBound&&(u.cache_creation_input_tokens??0)===0&&(u.cache_read_input_tokens??0)===0;
  if(good)actual=Math.ceil(1.1*(u.input_tokens*4+u.output_tokens*20));await transaction(ledger=>{if(!good){ledger.tarotOpusFrozen=true;noteFailure(ledger,policy.orderId,id,"provider_usage_unverified");}settleBudget(ledger,id,actual);});
 }catch(e){actual=null;await transaction(ledger=>{ledger.tarotOpusFrozen=true;noteFailure(ledger,policy.orderId,id,"provider_transport_or_billing_unverified");settleBudget(ledger,id,null);});throw Object.assign(budgetError(providerFailureClass(e)??"provider_response_failed"),{reportUsage:meter()});}
 try{const capped=raw?.stop_reason==="max_tokens";
 if(capped&&!verifiedStaff(policy))throw budgetError("response_token_limit");
 if(actual===null||(!capped&&raw.stop_reason!=="end_turn"))throw budgetError("report_evidence_missing");
 const visible=raw.content?.filter(x=>x.type==="text");
 if(!visible?.length)throw budgetError(capped?"response_token_limit":"report_evidence_missing");
 let report;
 try{report=validateTarotOpus(prepared,JSON.parse(visible.map(x=>x.text).join("")));}
 catch(error){if(capped)throw budgetError("response_token_limit");throw error;}await transaction(ledger=>{const entry=ledger.entries?.[id];if(entry?.status!=="settled")throw budgetError("report_evidence_missing");entry.reportValidatedAt=new Date().toISOString();});return {...report,usage:{...meter(),qualityWarnings:report.qualityWarnings}};}catch(e){await transaction(ledger=>noteFailure(ledger,policy.orderId,id,e.code??e.message??"report_evidence_missing"));throw Object.assign(e,{reportUsage:meter()});}
}