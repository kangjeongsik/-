import {randomUUID} from "node:crypto";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {tarotOpusRequest,validateTarotOpus} from "./tarot-opus-live.js";
export const tarotOpusModel="claude-opus-5-6",tarotOpusPolicy="tarot-opus56-r41-v1",tarotOpusFundScope="tarot-opus-funded-v1";
export const tarotOpusOrderReserve=310000,tarotOpusMaxInput=14300,tarotOpusMaxOutput=11200;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const fund=env=>usec(env.FORTUNE_TAROT_OPUS_FUND_LIMIT_USD);
const credentials=env=>Boolean(env.ANTHROPIC_API_KEY?.trim())&&int(fund(env))&&fund(env)>=tarotOpusOrderReserve;
export const tarotOpusRequested=(env=process.env)=>env.FORTUNE_TAROT_OPUS_ENABLED==="1";
export const tarotOpusConfigured=(env=process.env)=>tarotOpusRequested(env)&&credentials(env);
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
 if(!tarotOpusConfigured(env)||!ledger||ledger.frozen||ledger.tarotOpusFrozen||!int(policy?.orderLimit)||policy.orderLimit<tarotOpusOrderReserve||!int(policy.maxInput)||policy.maxInput<tarotOpusMaxInput||!int(policy.maxOutput)||policy.maxOutput<tarotOpusMaxOutput||!int(policy.attemptLimit)||policy.attemptLimit<1)return false;
 if(unresolvedTarotFailure(ledger,sales))return false;
 const used=ledger.scopes?.[tarotOpusFundScope]?.used??0;return int(used)&&used+(pending(sales,ledger)+1)*tarotOpusOrderReserve<=fund(env);
}
export function tarotOpusAtPayment(product,env=process.env){return product==="tarot"&&tarotOpusConfigured(env)?{reportModelAtPayment:tarotOpusModel,tarotPolicyAtPayment:tarotOpusPolicy}:null;}
export function tarotOpusForOrder({kind,mode,sale,rehearsal},env=process.env){
 if(kind!=="tarot"||mode!=="live"||rehearsal)return false;
 if(sale?.reportModelAtPayment!==tarotOpusModel&&sale?.tarotPolicyAtPayment!==tarotOpusPolicy)return false;
 if(sale.reportModelAtPayment!==tarotOpusModel||sale.tarotPolicyAtPayment!==tarotOpusPolicy)throw budgetError("report_evidence_missing");
 if(!credentials(env))throw budgetError("ai_key_missing");return true; // New-sales switch cannot downgrade paid receipts.
}
export function tarotOpusSpec(prepared){const request=tarotOpusRequest(prepared),inputBound=Buffer.byteLength(JSON.stringify(request),"utf8")+4096,outputBound=request.max_tokens,amount=Math.ceil(1.1*(inputBound*4+outputBound*20));if(inputBound>tarotOpusMaxInput||outputBound!==tarotOpusMaxOutput||amount>tarotOpusOrderReserve)throw budgetError("ai_input_limit");return {request,inputBound,outputBound,amount};}
async function transportDefault(request,signal,key){
 const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",redirect:"error",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify(request),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(110000)]):AbortSignal.timeout(110000)});
 if(!r.ok||!r.body||Number(r.headers.get("content-length"))>1024*1024)throw budgetError("provider_response_failed");const reader=r.body.getReader(),chunks=[];let length=0;
 try{for(;;){const v=await reader.read();if(v.done)break;length+=v.value.length;if(length>1024*1024)throw budgetError("provider_response_failed");chunks.push(v.value);}}finally{await reader.cancel().catch(()=>{});}return {payload:JSON.parse(Buffer.concat(chunks).toString("utf8")),requestId:r.headers.get("request-id")};
}
export async function createOpusTarotReport({prepared,transaction,policy,transport,signal,env=process.env}){
 if(!credentials(env)||typeof transaction!=="function"||!int(policy?.orderLimit)||policy.orderLimit<tarotOpusOrderReserve||!int(policy.attemptLimit)||policy.attemptLimit<1||!int(policy.maxInput)||!int(policy.maxOutput)||policy.scope)throw budgetError("ai_budget_unconfigured");
 const spec=tarotOpusSpec(prepared);if(spec.inputBound>policy.maxInput||spec.outputBound>policy.maxOutput)throw budgetError("ai_input_limit");const id=randomUUID();
 await transaction(ledger=>{if(ledger.tarotOpusFrozen)throw budgetError("ai_price_unverified");if((ledger.orders?.[policy.orderId]?.attempts??0)>=1)throw budgetError("ai_attempt_limit");const reservation=reserveBudget(ledger,{...policy,scope:tarotOpusFundScope,scopeLimit:fund(env),orderLimit:Math.min(policy.orderLimit,tarotOpusOrderReserve),attemptLimit:1,id,amount:spec.amount});ledger.entries[id].startedAt=new Date().toISOString();return reservation;});
 let raw,requestId,actual=null;const start=performance.now();
 const meter=()=>({model:tarotOpusModel,provider:"anthropic",modelPolicy:tarotOpusPolicy,elapsedMs:Math.round(performance.now()-start),input:raw?.usage?.input_tokens??0,output:raw?.usage?.output_tokens??0,cached:0,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(raw.usage.input_tokens*4+raw.usage.output_tokens*20)/1e6,attempts:[{model:tarotOpusModel,provider:"anthropic",requestId,messageId:raw?.id??null,input:raw?.usage?.input_tokens??null,output:raw?.usage?.output_tokens??null,outputLimit:spec.outputBound,reserveMicroUsd:spec.amount,stop:raw?.stop_reason??null}]});
 try{({payload:raw,requestId}=await (transport??((body,abort)=>transportDefault(body,abort,env.ANTHROPIC_API_KEY.trim())))(spec.request,signal));
  const u=raw?.usage,good=raw?.model===tarotOpusModel&&int(u?.input_tokens)&&int(u?.output_tokens)&&u.input_tokens<=spec.inputBound&&u.output_tokens<=spec.outputBound&&(u.cache_creation_input_tokens??0)===0&&(u.cache_read_input_tokens??0)===0;
  if(good)actual=Math.ceil(1.1*(u.input_tokens*4+u.output_tokens*20));await transaction(ledger=>{if(!good){ledger.tarotOpusFrozen=true;noteFailure(ledger,policy.orderId,id,"provider_usage_unverified");}settleBudget(ledger,id,actual);});
 }catch(e){actual=null;await transaction(ledger=>{ledger.tarotOpusFrozen=true;noteFailure(ledger,policy.orderId,id,"provider_transport_or_billing_unverified");settleBudget(ledger,id,null);});throw Object.assign(budgetError("provider_response_failed"),{reportUsage:meter()});}
 try{if(actual===null||raw.stop_reason!=="end_turn")throw budgetError(raw?.stop_reason==="max_tokens"?"response_token_limit":"report_evidence_missing");const visible=raw.content?.filter(x=>x.type==="text");if(!visible?.length)throw budgetError("report_evidence_missing");const parsed=JSON.parse(visible.map(x=>x.text).join(""));const report=validateTarotOpus(prepared,parsed);await transaction(ledger=>{const entry=ledger.entries?.[id];if(entry?.status!=="settled")throw budgetError("report_evidence_missing");entry.reportValidatedAt=new Date().toISOString();});return {...report,usage:{...meter(),qualityWarnings:report.qualityWarnings}};}catch(e){await transaction(ledger=>noteFailure(ledger,policy.orderId,id,e.code??e.message??"report_evidence_missing"));throw Object.assign(e,{reportUsage:meter()});}
}