import {randomUUID} from "node:crypto";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {createRecoveredFaceReport,photoImageMetrics,photoInput} from "./face-recovery-report.js";
import {staffFaceHasCapacity} from "./staff-face-qa.js";
import {faceConsultationOutputLimit} from "./face-ai-consultation.js";
export const faceOpusModel="claude-opus-5-6",faceOpusPolicy="face-opus-source-first-v1";
export const faceOpusOrderReserve=420000,faceOpusMaxInput=60000,faceOpusMaxOutput=faceConsultationOutputLimit;
const staffScope="staff-face-verified-continuing-v1",paidScope="face-opus-funded-v1";
const inputRate=4,outputRate=20,imageBound=4096;
const fund=env=>usec(env.FORTUNE_FACE_OPUS_FUND_LIMIT_USD);
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const faceOpusRequested=(env=process.env)=>env.FORTUNE_FACE_OPUS_ENABLED==="1";
const credentials=env=>typeof env.ANTHROPIC_API_KEY==="string"&&Boolean(env.ANTHROPIC_API_KEY.trim())&&env.FORTUNE_FACE_OPUS_PRICE_VERIFIED==="1"&&int(fund(env))&&fund(env)>=faceOpusOrderReserve;
export const faceOpusConfigured=(env=process.env)=>faceOpusRequested(env)&&credentials(env);
export function faceOpusAtPayment(kind,env=process.env){return kind==="face"&&faceOpusConfigured(env)?{reportModelAtPayment:faceOpusModel,facePolicyAtPayment:faceOpusPolicy}:null;}
export function faceOpusForOrder({kind,mode,sale,rehearsal,staffValidation=false},env=process.env){
 if(kind!=="face"||mode!=="live")return false;
 if(rehearsal){if(!staffValidation)return false;if(!faceOpusRequested(env)||!credentials(env))throw budgetError("ai_key_missing");return true;}
 // Old or unpinned face receipts retain the legacy path. New pinned receipts never downgrade.
 if(sale?.facePolicyAtPayment==null)return false;
 if(sale.facePolicyAtPayment!==faceOpusPolicy||sale.reportModelAtPayment!==faceOpusModel)throw budgetError("report_evidence_missing");
 if(!credentials(env))throw budgetError("ai_key_missing");return true;
}
export const faceOpusVisionConfig=(env=process.env)=>credentials(env)?{model:faceOpusModel,maxImageTokens:imageBound,rates:[inputRate,outputRate,0]}:null;
export const faceOpusStaffActive=(campaign,env=process.env,now=Date.now())=>Boolean(faceOpusConfigured(env)&&campaign?.continuing&&now>=(campaign.startsAt??0)&&now<campaign.endsAt&&int(campaign.limit)&&campaign.limit>=faceOpusOrderReserve);
function jsonConforms(value,s){
 if(s.enum&&!s.enum.includes(value))return false;
 if(s.type==="object")return value!==null&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).every(k=>Object.hasOwn(s.properties,k))&&s.required.every(k=>Object.hasOwn(value,k))&&Object.entries(s.properties).every(([k,v])=>!Object.hasOwn(value,k)||jsonConforms(value[k],v));
 if(s.type==="array")return Array.isArray(value)&&value.every(v=>jsonConforms(v,s.items));
 if(s.type==="integer")return Number.isSafeInteger(value);
 if(s.type==="number")return typeof value==="number"&&Number.isFinite(value);
 return typeof value===s.type;
}
export function faceOpusRequest(body){
 const content=body?.input?.[0]?.content;
 const schema=body?.text?.format?.schema, text=content?.find(x=>x.type==="input_text")?.text, image=content?.find(x=>x.type==="input_image")?.image_url;
 if(body?.model!==faceOpusModel||body?.store!==false||body?.max_output_tokens!==faceOpusMaxOutput||content?.length!==2||typeof text!=="string"||!schema||typeof image!=="string"||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/u.test(image))throw budgetError("invalid_input");
 const dimensions=photoImageMetrics(image);if(!dimensions.width||!dimensions.height||Math.max(dimensions.width,dimensions.height)>960||image.length>85000)throw budgetError("invalid_input");
 const task=text+"\nReturn exactly one JSON object matching this schema; no markdown, no additional properties. The image is solely for visible-feature description and traditional cultural entertainment; do not infer actual personality, ability, health, finances, identity, or future, and do not insult appearance.\n"+JSON.stringify(schema);
 const inputBound=Buffer.byteLength(task,"utf8")+imageBound+1024;
 const amount=Math.ceil(1.1*(inputBound*inputRate+faceOpusMaxOutput*outputRate));
 if(inputBound>faceOpusMaxInput||!int(amount)||amount>faceOpusOrderReserve)throw budgetError("ai_input_limit");
 return {request:{model:faceOpusModel,max_tokens:faceOpusMaxOutput,messages:[{role:"user",content:[{type:"text",text:task},{type:"image",source:{type:"base64",media_type:"image/jpeg",data:image.split(",")[1]}}]}]},schema,inputBound,amount,dimensions};
}
async function transportDefault(request,signal,key){
 const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",redirect:"error",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify(request),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(110000)]):AbortSignal.timeout(110000)});
 if(!r.ok||!r.body||Number(r.headers.get("content-length"))>1024*1024)throw budgetError("provider_response_failed");const reader=r.body.getReader(),parts=[];let length=0;
 try{for(;;){const v=await reader.read();if(v.done)break;length+=v.value.length;if(length>1024*1024)throw budgetError("provider_response_failed");parts.push(v.value);}}finally{await reader.cancel().catch(()=>{});}
 return {payload:JSON.parse(Buffer.concat(parts).toString("utf8")),requestId:r.headers.get("request-id")};
}
export async function createOpusFaceReport({input,orderId,transaction,staffCampaign=null,env=process.env,transport,signal}){
 if(!credentials(env)||typeof transaction!=="function"||typeof orderId!=="string"||!orderId)throw budgetError("ai_budget_unconfigured");
 if(staffCampaign&&(!faceOpusStaffActive(staffCampaign,env)||!/^rehearsal:[a-f0-9]{64}:TEST-K[0-9]{8,24}$/u.test(orderId)))throw budgetError("ai_budget_unconfigured");
 if(!staffCampaign&&!/^K[0-9]{8,24}$/u.test(orderId))throw budgetError("ai_budget_unconfigured");
 photoInput(input,"face");let used=false;
 const adapter={responses:{create:body=>{const work=(async()=>{
   if(used)throw budgetError("ai_attempt_limit");used=true;const spec=faceOpusRequest(body),id=randomUUID();
   const scope=staffCampaign?staffScope:paidScope, scopeLimit=staffCampaign?Math.min(staffCampaign.limit,fund(env)):fund(env);
   await transaction(ledger=>{if(ledger.faceOpusFrozen)throw budgetError("ai_price_unverified");if(Object.hasOwn(ledger.orders??{},orderId)||staffCampaign?.singleRecording&&Object.keys(ledger.orders??{}).length)throw budgetError("ai_attempt_limit");if(staffCampaign&&!staffFaceHasCapacity(ledger,staffCampaign))throw budgetError("ai_budget_exceeded");return reserveBudget(ledger,{id,orderId,scope,amount:spec.amount,orderLimit:faceOpusOrderReserve,scopeLimit,attemptLimit:1});},"reserve");
   let raw,requestId;
   try{({payload:raw,requestId}=await (transport??((req,abort)=>transportDefault(req,abort,env.ANTHROPIC_API_KEY.trim())))(spec.request,signal));}
   catch(e){await transaction(ledger=>{ledger.faceOpusFrozen=true;settleBudget(ledger,id,null);},"settle");throw Object.assign(budgetError("provider_response_failed"),{requestID:e.requestID});}
   const u=raw?.usage,valid=raw?.model===faceOpusModel&&int(u?.input_tokens)&&int(u?.output_tokens)&&u.input_tokens<=spec.inputBound&&u.output_tokens<=faceOpusMaxOutput&&(u.cache_creation_input_tokens??0)===0&&(u.cache_read_input_tokens??0)===0;
   const actual=valid?Math.ceil(1.1*(u.input_tokens*inputRate+u.output_tokens*outputRate)):null;
   await transaction(ledger=>{if(!valid)ledger.faceOpusFrozen=true;settleBudget(ledger,id,actual);},"settle");
   if(!valid)throw budgetError("ai_price_unverified");
   const value=raw.content?.filter(x=>x.type==="text").map(x=>x.text??"").join("");
   let parsed;try{parsed=JSON.parse(value);}catch{}
   // Local strict schema check; never repair, retry or route to GPT.
   const verified=raw.stop_reason==="end_turn"&&jsonConforms(parsed,spec.schema);
   return {data:{model:raw.model,status:verified?"completed":"failed",output_text:verified?value:undefined,
    ...(raw.stop_reason==="max_tokens"?{incomplete_details:{reason:"max_output_tokens"}}:{}),usage:{input_tokens:u.input_tokens,output_tokens:u.output_tokens,input_tokens_details:{cached_tokens:0}}},request_id:requestId};
 })();return {withResponse:()=>work};}}};
 const result=await createRecoveredFaceReport(adapter,faceOpusModel,"face",input,[inputRate,outputRate,0],signal,{premium:true,faceConsultation:true,sourcedFace:true});
 if(result?.report?.mode!=="ai"||result.report.faceConsultationStatus!=="ready")throw budgetError("report_evidence_missing");
 result.report.usage={...result.report.usage,provider:"anthropic",modelPolicy:faceOpusPolicy};return result;
}

// Verify the existing scoped voice ledger has the entire approved envelope available before analysis.
// Actual voice chunks still reserve atomically in the unchanged scoped Bomi service.
export function faceOpusVoiceBudgetReady(ledger,campaign,cap){
 if(!campaign?.continuing||!int(campaign.limit)||!int(cap)||cap<1||cap>1080000||!ledger||typeof ledger!=="object"||Array.isArray(ledger)||ledger.frozen)return false;
 const rows=ledger.reservations??{},used=ledger.used??0;
 if(!int(used)||!rows||typeof rows!=="object"||Array.isArray(rows)||Object.hasOwn(ledger,"used")!==Object.hasOwn(ledger,"reservations"))return false;
 const total=Object.entries(rows).reduce((sum,[k,v])=>/^[a-f0-9]{64}$/.test(k)&&int(v?.amount)&&v.amount>0&&v.amount<=360000?sum+v.amount:NaN,0);
 return int(total)&&total===used&&used+cap<=campaign.limit;
}
