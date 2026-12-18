import {budgetError,usec} from "./ai-budget.js";
import {pilotRequested,pilotVisionAmount,singleFacePilotConfig} from "./staff-face-single-pilot.js";

const orderLimit=pilotVisionAmount;
const maxInput=64000;
const maxOutput=6500;
const maxOrders=3;
const campaignEnds=Date.parse("2026-12-18T12:30:00Z");
const scope="staff-face-verified-20261218";
export function staffFaceConfig(env){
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
  return {orderId,scope,scopeLimit:config.limit,orderLimit,attemptLimit:1,maxInput,maxOutput,
    verifiedImage:{model:"gpt-5.2",maxImageTokens:vision.maxImageTokens}};
}
export function staffFaceHasCapacity(ledger,config){
  const orders=Object.keys(ledger.orders??{}).length;
  const used=ledger.scopes?.[scope]?.used??0;
  return !ledger.frozen&&(config.pilot?!Object.hasOwn(ledger,"singleFacePilotOrder")&&orders<=maxOrders&&
    Number.isSafeInteger(used)&&used>=0&&used<=1500000:orders<maxOrders)&&used+orderLimit<=config.limit;
}
export function admitStaffFace(ledger,{orderId,config,vision},now=Date.now()){
  if(!staffFaceActive(config,vision,now))throw budgetError("ai_budget_unconfigured");
  if(Object.hasOwn(ledger.orders??{},orderId))throw budgetError("ai_attempt_limit");
  if(!staffFaceHasCapacity(ledger,config))throw budgetError("ai_budget_exceeded");
  if(config.pilot)ledger.singleFacePilotOrder=orderId;
}
