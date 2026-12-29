import {render17,dispatch17} from './staff-trial17.js';
import {randomUUID} from "node:crypto";
import {billingAdvisory,paidBillingEnabled,paidBillingPolicy,verifiedPaidBilling,providerFailureClass} from "./paid-billing-policy.js";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {annualTrialDetail,annualHasText,opusAnnualGoldenRequest,streamOpusAnnualGolden,officialSonnetTransport,opusModel} from "./annual-sonnet-review.js";
import {canonicalizeFocus} from "./annual-sonnet-production.js";
import {annualHealthParts} from "../src/annual-health-parts.js";
import {normalizeAnnualFocus,stripAnnualR5CardNote} from "../src/annual-focus.js";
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
  if(sale.reportModelAtPayment!==annualOpusModel||sale.annualPolicyAtPayment!==annualOpusPolicy)throw annualFailure({rule:"policy_mismatch"});
  if(!credentials(env,paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,rehearsal,env}))))throw budgetError("ai_key_missing");
 }
 if(resume)throw budgetError("ai_attempt_limit");
 return true;
}
function meter(r,spec,amount,actual){
 const rec=r?.receipt??{},input=rec.input??null,output=rec.output??null;
 return {model:annualOpusModel,provider:"anthropic",modelPolicy:annualOpusPolicy,effort:"medium",input:input??0,output:output??0,cached:0,elapsedMs:rec.totalMs??0,providerFirstDeltaMs:rec.firstDeltaMs??null,providerFirstCandidateMs:rec.firstUsableCandidateMs??null,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(input*4+output*20)/1e6,attempts:[{model:annualOpusModel,requestId:rec.requestId??null,messageId:rec.messageId??null,input,output,cached:0,outputLimit:spec.outputBound,provider:"anthropic",reserveMicroUsd:amount,code:actual===null?"provider_usage_unverified":null}]};
}
// Only normalize the exact double-escaped separator. The service card cannot supply a missing closing.
function annualSections(r,focus,diagnosis){
 const fail=part=>{diagnosis.part=part;return null;};
 const closing=r.sections.find(s=>s.key==="closing");
 if(!closing)return fail("missing_closing");
 const raw=stripAnnualR5CardNote(closing.body);
 const body=raw.replace(/\\n\\n(?=한 해의 마무리\s*[:：])/u,"\n\n");
 const parts=annualHealthParts({...closing,body},"ai");
 // Inspect only. Never strip or rewrite characters in either approved paragraph.
 if(body.length<50)return fail("closing_short");
 if(/\\n/u.test(body))return fail("escaped_newline");
 if(!parts)return fail("paragraph_format");
 if(!annualHasText(parts.health.body))return fail("health_empty");
 if(!annualHasText(parts.closing.body))return fail("closing_empty");
 return canonicalizeFocus({...r,sections:r.sections.map(s=>s===closing?{...s,body}:s)},focus)??fail("focus_assembly");
}
const rules=new Set(["invalid_json_line","invalid_section_shape","wrong_witness","unsafe_or_length","provider_stream_error","provider_stream_incomplete","provider_receipt_invalid","section_count","body_short","body_long","body_no_text","unsafe_content"]);
// Private server-only diagnostics. Never mix these with the report, usage or customer error.
function annualFailure(diag){
 const error=budgetError("report_evidence_missing");
 diag={...diag,trace:randomUUID()};
 error.areaFailures=[{area:diag.field??"annual",code:diag.rule,...diag}];
 try{console.warn("[ANNUAL VALIDATION]",JSON.stringify(diag));}catch{}
 return error;
}
function describeFailure(r,spec,actual,focus,diagnosis){
 try{
  const issue=r.issues[0],count=r.sections.length;
  const candidate=issue?.detail??issue?.reason;
  const rule=issue?(rules.has(candidate)?candidate:"invalid_report"):actual===null?"usage_invalid":!focus?"invalid_focus":"closing_format";
  // Always identify the expected slot. Never log a provider-supplied key, witness, payload or ID.
  const key=rule==="closing_format"?"closing":rule==="section_count"&&count<spec.rows.length?spec.rows[count]?.key:issue?.key;
  const field=/^(summary|spring|summer|autumn|winter|wealth|career|love|closing|month(?:[1-9]|1[0-2]))$/.test(key)?key:null;
  const stop=["end_turn","max_tokens","refusal","stop_sequence","tool_use","pause_turn"].includes(r.receipt.stop)?r.receipt.stop:"other";
  const u=r.receipt;
  const part=["row","key","extra","witnesses","body"].includes(issue?.failureField)?issue.failureField:
    rule==="provider_receipt_invalid"?u.model!==annualOpusModel?"model":!u.done?"incomplete":stop!=="end_turn"?"stop":
    !int(u.input)||u.input>spec.inputBound?"input":!int(u.output)||u.output>spec.outputBound?"output":"cache":
    rule==="closing_format"?diagnosis.part:issue?.reason==="unsafe_or_length"?"body":null;
  const raw=r.issues.find(x=>x.reason==="section_count")?.rawLineCount??count;
  return {rule,field,part,...(rule==="unsafe_content"?{safety:/^AS(?:0[0-9]|1[0-4])$/.test(issue?.safety)?issue.safety:"AS00"}:{}),line:int(issue?.line)?issue.line:null,lines:raw,
   ...(rule==="unsafe_content"&&issue?.safety==="AS14"&&["P0","P1","P2","P3","P4"].includes(issue.group)?
    {group:issue.group,folded:issue.folded===true,spaced:issue.spaced===true}:{}),
   ...(rule==="wrong_witness"?{missing:issue.missing,unexpected:issue.unexpected}:{}),
   month:field?.startsWith("month")?Number(field.slice(5)):null,
   stop,count,expected:spec.rows.length,output:int(r.receipt.output)?r.receipt.output:null,cap:spec.outputBound};
 }catch{return {rule:"invalid_report"};} // Diagnostics must not alter the original failure or settlement.
}
export async function createOpusAnnualReport({prepared,trial17,transaction,policy,transport,signal,trialCapture,env=process.env}){
 if(prepared?.kind!=="annual"||typeof transaction!=="function"||!credentials(env,policy)||policy?.scope||!boundsReady(policy)||!billingAdvisory(policy)&&(!int(policy?.orderLimit)||policy.orderLimit<annualOpusOrderReserve))throw budgetError("ai_budget_unconfigured");
 let pick,spec=opusAnnualGoldenRequest(prepared);if(!spec)throw annualFailure({rule:"manifest_missing"});
 if(spec.inputBound>annualOpusMaxInput||spec.inputBound>policy.maxInput||spec.outputBound!==annualOpusMaxOutput||spec.outputBound>policy.maxOutput)throw budgetError("ai_input_limit");
 let amount=Math.ceil(spec.reserveMicroUsd*1.1);if(!int(amount)||amount<1||amount>annualOpusOrderReserve)throw budgetError("ai_budget_exceeded");
 const reservation=randomUUID(),exactTransport=transport??officialSonnetTransport(env.ANTHROPIC_API_KEY.trim());
 await transaction(ledger=>{if(ledger.annualOpusFrozen)throw budgetError("ai_price_unverified");if((ledger.orders?.[policy.orderId]?.attempts??0)>=1)throw budgetError("ai_attempt_limit");
 if(trial17)pick=render17(trial17,prepared,spec,ledger,policy,annualOpusFundScope,fundLimit(env));
 if(pick){spec=pick.spec;amount=pick.amount}
 return reserveBudget(ledger,{...policy,scope:annualOpusFundScope,scopeLimit:fundLimit(env),orderLimit:billingAdvisory(policy)?policy.orderLimit:Math.min(policy.orderLimit,annualOpusOrderReserve),attemptLimit:1,id:reservation,amount});});
 let r=null,actual=null;
 try{
  r=await streamOpusAnnualGolden({prepared,renderKey:pick?.key,transport:pick?dispatch17(pick.key,exactTransport):exactTransport,signal});
  const u=r.receipt,valid=u.model===annualOpusModel&&u.cacheWrite===0&&u.cacheRead===0&&u.done&&int(u.input)&&int(u.output)&&u.input<=spec.inputBound&&u.output<=spec.outputBound;
  if(valid)actual=Math.ceil(1.1*(u.input*4+u.output*20));
  await transaction(ledger=>{if(!valid)ledger.annualOpusFrozen=true;settleBudget(ledger,reservation,actual);});
 }catch(e){
  await transaction(ledger=>{ledger.annualOpusFrozen=true;settleBudget(ledger,reservation,null);});
  const code=providerFailureClass(e)??"provider_response_failed";throw Object.assign(budgetError(code),{reportUsage:meter(r,spec,amount,null)});
 }
 const diagnosis={},usage=meter(r,spec,amount,actual),focus=normalizeAnnualFocus(r.annualFocus),sections=r.complete&&focus?annualSections(r,focus,diagnosis):null;
 if(!r.complete||actual===null||!focus||!sections){
  const failure=annualFailure(describeFailure(r,spec,actual,focus,diagnosis));
  if(trialCapture)try{
   const u=r.receipt,first=failure.areaFailures[0];
   const detail=actual!==null&&u.stop==="end_turn"?annualTrialDetail(r,spec):null;
   trialCapture({trace:first.trace,primary:first.rule,field:first.field,part:first.part,line:first.line,
    detail,model:u.model===annualOpusModel?annualOpusModel:"unverified",stop:first.stop,done:u.done===true,
    input:int(u.input)?u.input:null,output:int(u.output)?u.output:null,status:actual===null?"uncertain":"settled",
    request:typeof u.requestId==="string"&&/^req_[A-Za-z0-9]{12,48}$/u.test(u.requestId)?u.requestId:null});
  }catch{} // The original failure and settled charge always win.
  throw Object.assign(failure,{reportUsage:usage});
 }
 return {mode:"ai",sections:sections.map(({witnesses,...section})=>section),annualFocus:focus,usage};
}
