import {budgetError,usec} from "./ai-budget.js";
import {staffFaceContinuingConfig,staffFaceContinuingRequested,staffFaceLedgerObject} from "./staff-face-continuing.js";
import {pilotRequested,pilotVisionAmount,singleFacePilotConfig} from "./staff-face-single-pilot.js";

const orderLimit=pilotVisionAmount;
const maxInput=64000;
const maxOutput=6500;
const maxOrders=3;
const campaignEnds=Date.parse("2026-12-18T12:30:00Z");
const scope="staff-face-verified-20261218";
const continuingScope="staff-face-verified-continuing-v1";
export function staffFaceConfig(env){
  if(staffFaceContinuingRequested(env)){
    const cfg=staffFaceContinuingConfig(env);
    return cfg?{...cfg,endsAt:Infinity,limit:cfg.visionLimit}:null;
  }
  if(pilotRequested(env)){
    const pilot=singleFacePilotConfig(env);
    return pilot?{pilot:true,startsAt:pilot.startsAt,endsAt:pilot.endsAt,limit:1500000+orderLimit}:null;
  }
  const limit=usec(env.FORTUNE_STAFF_FACE_QA_USD);
  const raw=env.FORTUNE_STAFF_FACE_QA_UNTIL??"";
  const endsAt=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw)?Date.parse(raw):NaN;
  return env.FORTUNE_STAFF_FACE_QA==="1"&&limit>=orderLimit&&limit<=1500000&&Number.isFinite(endsAt)&&endsAt<=campaignEnds?{limit,endsAt}:null;
}
export const staffFaceActive=(config,vision,now=Date.now())=>Boolean(config&&now>=(config.startsAt??0)&&now<config.endsAt&&
  vision?.model==="gpt-5.2"&&Number.isSafeInteger(vision.maxImageTokens)&&vision.maxImageTokens>0&&vision.maxImageTokens<maxInput);
export function staffFacePolicy(orderId,config,vision){
  return {orderId,scope:config.continuing?continuingScope:scope,scopeLimit:config.limit,orderLimit,attemptLimit:1,maxInput,maxOutput,
    verifiedImage:{model:"gpt-5.2",maxImageTokens:vision.maxImageTokens}};
}
export function staffFaceHasCapacity(ledger,config){
  if(config.continuing){
    if(!staffFaceLedgerObject(ledger)||ledger.frozen||["orders","scopes","entries"].some(key=>Object.hasOwn(ledger,key)&&!staffFaceLedgerObject(ledger[key])))return false;
    const batch=ledger.scopes?.[continuingScope];
    if(batch===undefined)return !["orders","entries","scopes"].some(k=>Object.keys(ledger[k]??{}).length)&&orderLimit<=config.limit;
    if(!staffFaceLedgerObject(batch)||!Number.isSafeInteger(batch.used)||batch.used<0)return false;
    const debit=Object.values(ledger.entries??{}).reduce((total,item)=>{
      if(item?.scope!==continuingScope||!Number.isSafeInteger(item.amount)||item.amount<=0||
        !["reserved","uncertain","settled"].includes(item.status))return NaN;
      const amount=item.status==="settled"?item.actual:item.amount;
      return Number.isSafeInteger(amount)&&amount>=0&&amount<=item.amount?total+amount:NaN;
    },0);
    if(debit!==batch.used)return false;
    return (batch?.used??0)+orderLimit<=config.limit;
  }
  const orders=Object.keys(ledger.orders??{}).length;
  const used=ledger.scopes?.[scope]?.used??0;
  return !ledger.frozen&&(config.pilot?!Object.hasOwn(ledger,"singleFacePilotOrder")&&orders<=maxOrders&&
    Number.isSafeInteger(used)&&used>=0&&used<=1500000:orders<maxOrders)&&used+orderLimit<=config.limit;
}
export function admitStaffFace(ledger,{orderId,config,vision},now=Date.now()){
  if(!staffFaceActive(config,vision,now))throw budgetError("ai_budget_unconfigured");
  if(config.continuing&&!staffFaceLedgerObject(ledger))throw budgetError("ai_budget_unconfigured");
  if(Object.hasOwn(ledger.orders??{},orderId))throw budgetError("ai_attempt_limit");
  if(!staffFaceHasCapacity(ledger,config))throw budgetError("ai_budget_exceeded");
  if(config.pilot)ledger.singleFacePilotOrder=orderId;
}
