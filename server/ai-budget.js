import {randomUUID} from "node:crypto";
import {billingAdvisory} from "./paid-billing-policy.js";

const asOf="2026-11-30";
const source="https://developers.openai.com/api/docs/pricing";
// USD per million tokens is numerically equal to micro-USD per token.
export const aiPrices={
  "gpt-6.3-astra":{input:8,cached:.4,output:40,maxInputRate:20,asOf:"2026-12-12",
    source:"https://developers.openai.com/api/docs/models/gpt-6.3-astra"},
  "gpt-6.2-astra":{input:8,cached:.4,output:40,maxInputRate:20,asOf,source},
  "gpt-6.2-sol":{input:2,cached:.1,output:10,maxInputRate:5,asOf,source}
};
export const visionPrices={...aiPrices,
  "gpt-5.2":{input:1.75,cached:.175,output:14,maxInputRate:4.375,asOf:"2026-12-01",
    source:"https://developers.openai.com/api/docs/models/gpt-5.2"}
};
export const verifiedVisionModel=(requested,returned)=>returned===requested||
  requested==="gpt-5.2"&&returned==="gpt-5.2-2025-12-11";

export const budgetError=code=>Object.assign(Error(code),{code});
const positive=value=>Number.isSafeInteger(value)&&value>0;
const nonnegative=value=>Number.isSafeInteger(value)&&value>=0;
const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
const ledgerShape=ledger=>record(ledger)&&["orders","scopes","entries"].every(k=>ledger[k]===undefined||record(ledger[k]));
export function usec(text){
  if(!/^(?:0|[1-9]\d*)(?:\.\d{1,6})?$/u.test(String(text)))return null;
  const [whole,fraction=""]=String(text).split(".");
  const unit=Number(whole)*1000000+Number(fraction.padEnd(6,"0"));
  return positive(unit)?unit:null;
}

// Internal capability only. Never supplied by JSON or stored in the ledger.
export const staffScopeCheck=Symbol("staffScopeCheck");
export function reserveBudget(ledger,policy){
  const {id,orderId,scope,amount,orderLimit,scopeLimit,attemptLimit}=policy,advisory=billingAdvisory(policy);
  if(!ledgerShape(ledger)||typeof id!=="string"||!id||typeof orderId!=="string"||!orderId||[id,orderId,scope].some(x=>["__proto__","constructor","prototype"].includes(x)))throw budgetError("ai_budget_unconfigured");
  if(ledger.frozen)throw budgetError("ai_price_unverified");
  if(![amount,attemptLimit].every(positive)||!advisory&&(!positive(orderLimit)||scope&&!positive(scopeLimit)))throw budgetError("ai_budget_unconfigured");
  ledger.orders??={};ledger.scopes??={};ledger.entries??={};
  const order=ledger.orders[orderId]??{used:0,attempts:0};
  const batch=scope?ledger.scopes[scope]??{used:0}:null;
  if(!record(order)||batch&&!record(batch)||!Number.isSafeInteger(order.used)||order.used<0||!Number.isSafeInteger(order.attempts)||order.attempts<0||!Number.isSafeInteger(order.used+amount)||batch&&(!Number.isSafeInteger(batch.used)||batch.used<0||!Number.isSafeInteger(batch.used+amount)))throw budgetError("ai_budget_unconfigured");
  const overOrder=positive(orderLimit)&&order.used+amount>orderLimit,overScope=Boolean(batch&&positive(scopeLimit)&&batch.used+amount>scopeLimit);
  const staffWarning=!advisory&&!overOrder&&overScope&&policy[staffScopeCheck]?.(ledger,policy)===true;
  if(!advisory&&(overOrder||(overScope&&!staffWarning)))throw budgetError("ai_budget_exceeded");
  if(order.attempts>=attemptLimit)throw budgetError("ai_attempt_limit");
  if(advisory&&Object.values(ledger.entries).some(e=>e?.orderId===orderId&&e.status==="uncertain"))throw budgetError("ai_attempt_uncertain");
  if(Object.hasOwn(ledger.entries,id))throw budgetError("ai_budget_reservation_conflict");
  ledger.orders[orderId]={used:order.used+amount,attempts:order.attempts+1};
  if(batch)ledger.scopes[scope]={used:batch.used+amount};
  ledger.entries[id]={orderId,scope,amount,status:"reserved",...(advisory?{billingPolicy:policy.billingPolicy,targetWarning:{order:overOrder,scope:overScope}}:{})};
  if(staffWarning)ledger.entries[id].staffScopeWarning={limit:scopeLimit,projected:batch.used+amount};
  return id;
}

export function settleBudget(ledger,id,actual){
  if(!ledgerShape(ledger))throw budgetError("ai_budget_unconfigured");
  const entry=ledger.entries?.[id];
  if(entry?.status!=="reserved")return;
  if(!record(entry)||!positive(entry.amount)||!Number.isSafeInteger(actual)||actual<0||actual>entry.amount){
    entry.status="uncertain";
    return;
  }
  const unused=entry.amount-actual,order=ledger.orders?.[entry.orderId],scope=entry.scope?ledger.scopes?.[entry.scope]:null;
  if(!record(order)||!nonnegative(order.used)||order.used<unused||entry.scope&&(!record(scope)||!nonnegative(scope.used)||scope.used<unused)){entry.status="uncertain";ledger.frozen=true;return;}
  ledger.orders[entry.orderId].used-=unused;
  if(entry.scope)ledger.scopes[entry.scope].used-=unused;
  entry.status="settled";entry.actual=actual;
}

export function reconcilePhotoAlias(ledger,audit){
  const usage=audit?.usage;
  const entries=Object.entries(ledger.entries??{});
  if(!ledger.frozen||entries.length!==1||audit?.code!=="response_missing_text"||audit.kind!=="face"||
    usage?.model!=="gpt-5.2-2025-12-11"||!usage.imageAnalysis||usage.attempts?.length!==1)return false;
  const [[id,entry]]=entries;
  const [attempt]=usage.attempts;
  if(entry.status!=="uncertain"||entry.orderId!==audit.orderId||!/^req_[a-z0-9]+$/i.test(attempt.requestId??"")||
    !Number.isSafeInteger(usage.input)||usage.input<0||usage.input>64000||
    !Number.isSafeInteger(usage.output)||usage.output<0||usage.output>800||
    attempt.input!==usage.input||attempt.output!==usage.output||
    ledger.orders?.[entry.orderId]?.used!==entry.amount||ledger.orders[entry.orderId].attempts!==1||
    entry.scope!=="validation:initial"||ledger.scopes?.[entry.scope]?.used!==entry.amount)return false;
  const rates=visionPrices["gpt-5.2"];
  const actual=Math.ceil(1.1*(usage.input*rates.maxInputRate+usage.output*rates.output));
  if(actual>entry.amount)return false;
  entry.status="reserved";
  settleBudget(ledger,id,actual);
  entry.reconciliation={reason:"verified_model_snapshot",requestId:attempt.requestId,at:new Date().toISOString()};
  ledger.frozen=false;
  return true;
}

export function estimateTextRequest(body,prices=aiPrices){
  if(!Object.hasOwn(prices,body.model)||typeof body.input!=="string"||typeof body.instructions!=="string"||
    !positive(body.max_output_tokens)||body.max_output_tokens>128000||
    Object.keys(body).some(key=>!["model","store","max_output_tokens","reasoning","instructions","input","text","service_tier","prompt_cache_key"].includes(key))||
    body.prompt_cache_key!==undefined&&!["fortune-premium-editorial-v1","fortune-premium-12-v1"].includes(body.prompt_cache_key)||
    body.service_tier!==undefined&&body.service_tier!=="default")throw budgetError("ai_price_unverified");
  // Byte ceiling for byte-tokenized text plus conservative protocol/schema headroom.
  const inputBound=Buffer.byteLength(JSON.stringify(body),"utf8")+4096;
  if(inputBound>272000)throw budgetError("ai_input_limit");
  const rates=prices[body.model];
  return {inputBound,outputBound:body.max_output_tokens,
    // Reserve against extended cache writes and regional uplift, without assuming a cache hit.
    amount:Math.ceil(1.1*(inputBound*rates.maxInputRate+body.max_output_tokens*rates.output)),
    rates};
}

function estimateImageRequest(body,{model,maxImageTokens}){
  const [message]=body.input??[];
  const [text,image]=message?.content??[];
  if(body.model!==model||!positive(maxImageTokens)||body.input?.length!==1||message?.role!=="user"||
    message.content?.length!==2||text?.type!=="input_text"||typeof text.text!=="string"||
    image?.type!=="input_image"||image.detail!=="high"||typeof image.image_url!=="string"||
    image.image_url.length>85000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/u.test(image.image_url))
    throw budgetError("ai_price_unverified");
  const estimate=estimateTextRequest({...body,input:text.text,instructions:""},visionPrices);
  const inputBound=estimate.inputBound+maxImageTokens;
  if(inputBound>272000)throw budgetError("ai_input_limit");
  return {...estimate,inputBound,amount:Math.ceil(1.1*(inputBound*estimate.rates.maxInputRate+
    estimate.outputBound*estimate.rates.output))};
}

export function guardedProvider(ai,transaction,policy,admit){
  const create=async(body,options)=>{
    const {inputBound,outputBound,amount,rates}=policy.verifiedImage?
      estimateImageRequest(body,policy.verifiedImage):estimateTextRequest(body);
    if(!positive(policy.maxInput)||inputBound>policy.maxInput)throw budgetError("ai_input_limit");
    if(!positive(policy.maxOutput)||outputBound>policy.maxOutput)throw budgetError("ai_output_limit");
    const id=randomUUID();
    await transaction(ledger=>{
      admit?.(ledger);
      return reserveBudget(ledger,{...policy,id,amount});
    });
    let response,metadata;
    try{
      const request=ai.responses.create({...body,service_tier:"default"},{...options,maxRetries:0});
      if(typeof request.withResponse==="function"){
        metadata=await request.withResponse();response=metadata.data;
      }else response=await request;
    }catch(error){
      await transaction(ledger=>settleBudget(ledger,id,null));
      throw error;
    }
    const input=response?.usage?.input_tokens,output=response?.usage?.output_tokens;
    const modelMatches=policy.verifiedImage?verifiedVisionModel(body.model,response?.model):response?.model===body.model;
    const actual=modelMatches&&Number.isSafeInteger(input)&&input>=0&&input<=inputBound&&
      Number.isSafeInteger(output)&&output>=0&&output<=outputBound?
      Math.ceil(1.1*(input*rates.maxInputRate+output*rates.output)):null;
    await transaction(ledger=>{
      if(response?.model&&!modelMatches||Number.isSafeInteger(input)&&input>inputBound||
        Number.isSafeInteger(output)&&output>outputBound)ledger.frozen=true;
      settleBudget(ledger,id,actual);
    });
    if(billingAdvisory(policy)&&actual===null)throw budgetError("ai_price_unverified");
    return metadata??{data:response,response:{},request_id:undefined};
  };
  return {responses:{create(body,options){
    const pending=create(body,options);
    const result={withResponse:()=>pending,then:(resolve,reject)=>pending.then(value=>value.data).then(resolve,reject)};
    return result;
  }}};
}
