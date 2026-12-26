import {createHash} from "node:crypto";
import {usec} from "./ai-budget.js";
import {staffFaceContinuingConfig,staffFaceContinuingRequested,staffFaceLedgerObject} from "./staff-face-continuing.js";
import {pilotRequested,singleFacePilotConfig} from "./staff-face-single-pilot.js";

const maxCutoff=Date.parse("2026-12-18T12:30:00Z");
export const staffFaceBomiBounds=Object.freeze({characters:1200,requestBytes:3600,orders:3,singleMaxMicros:360000,totalMaxMicros:1080000,
  rateMaxMicros:300,requestMs:28000,maxCueSeconds:180});
export function staffFaceBomiConfig(env){
 if(staffFaceContinuingRequested(env)){
  const cfg=staffFaceContinuingConfig(env);
  return cfg?{...cfg,expires:Infinity,limit:cfg.bomiLimit,rate:cfg.bomiRate,...staffFaceBomiBounds}:null;
 }
 if(pilotRequested(env)){
  const pilot=singleFacePilotConfig(env);
  return pilot?{pilot:true,startsAt:pilot.startsAt,expires:pilot.endsAt,limit:pilot.bomiLimit,rate:pilot.rate,...staffFaceBomiBounds}:null;
 }
 const limit=usec(env.FORTUNE_STAFF_FACE_BOMI_QA_USD);
 const rate=usec(env.FORTUNE_STAFF_FACE_BOMI_QA_VERIFIED_USD_PER_UNIT);
 const raw=env.FORTUNE_STAFF_FACE_BOMI_QA_UNTIL??"";
 const expires=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw)?Date.parse(raw):NaN;
 if(env.FORTUNE_STAFF_FACE_BOMI_QA!=="1"||!limit||limit>staffFaceBomiBounds.totalMaxMicros||
   !rate||rate>staffFaceBomiBounds.rateMaxMicros||!Number.isSafeInteger(expires)||expires>maxCutoff)return null;
 return {limit,rate,expires,...staffFaceBomiBounds};
}
export function reserveStaffFaceBomi(ledger,{campaign,orderId,characters,units,now=Date.now()}){
 const max=staffFaceBomiBounds;
 if(!campaign||now<(campaign.startsAt??0)||now>=campaign.expires||!Number.isSafeInteger(characters)||characters<1||characters>max.characters||!Number.isSafeInteger(units)||units<characters||units>max.requestBytes)return "budget_limit";
 const amount=units*campaign.rate;
 const key=createHash("sha256").update(orderId).digest("hex");
 if(campaign.continuing&&(!staffFaceLedgerObject(ledger)||ledger.frozen||
   (Object.hasOwn(ledger,"reservations")&&(!staffFaceLedgerObject(ledger.reservations)||!Object.hasOwn(ledger,"used")))||
   (Object.hasOwn(ledger,"used")&&!staffFaceLedgerObject(ledger.reservations))))return "budget_limit";
 const used=ledger.used??0;
 const reservations=ledger.reservations??{};
 if(Object.hasOwn(reservations,key))return "already_requested";
 if(amount>max.singleMaxMicros||!Number.isSafeInteger(used)||used<0)return "budget_limit";
 if(campaign.continuing){
  const debit=Object.entries(reservations).reduce((total,[key,row])=>/^[a-f0-9]{64}$/.test(key)&&
    Number.isSafeInteger(row?.amount)&&row.amount>0&&row.amount<=max.singleMaxMicros?total+row.amount:NaN,0);
  if(debit!==used||used+amount>campaign.limit)return "budget_limit";
 }else if(campaign.pilot){
  if(Object.hasOwn(ledger,"singleFacePilotOrder")||amount>campaign.limit||used>max.totalMaxMicros||
    Object.keys(reservations).length>max.orders)return "budget_limit";
  ledger.singleFacePilotOrder=key;
 }else if(used+amount>campaign.limit||Object.keys(reservations).length>=max.orders)return "budget_limit";
 ledger.reservations=reservations;
 ledger.used=used+amount;
 reservations[key]={amount,characters,units};
 return "ok";
}

// A staff recording keeps its own bounded cost: reserve $0.42 for vision and use a 15% FX/tax margin.
// This is a conservative estimate, never proof of the eventual provider/card invoice.
export function staffFaceRecordingVoiceCap(rate){
 if(typeof rate!=="number"||!Number.isFinite(rate)||rate<=0||rate>10000)return null;
 const available=Math.min(staffFaceBomiBounds.totalMaxMicros,Math.floor(2200*1e6/(rate*1.15))-420000);
 return Number.isSafeInteger(available)&&available>0?available:null;
}
// Reserve all bounded chunks together, without partially reserving a failed order.
export function reserveOwnerFaceBomiChunks(ledger,{campaign,orderId,chunks,now=Date.now(),maxOrderMicros=staffFaceBomiBounds.totalMaxMicros}){
 if(!campaign?.continuing||!staffFaceLedgerObject(ledger)||!Array.isArray(chunks)||!chunks.length||chunks.length>3)return "budget_limit";
 if(!Number.isSafeInteger(maxOrderMicros)||maxOrderMicros<=0||maxOrderMicros>staffFaceBomiBounds.totalMaxMicros)return "budget_limit";
 const next={...ledger,...(staffFaceLedgerObject(ledger.reservations)?{reservations:{...ledger.reservations}}:{})};
 let orderMicros=0;
 for(const [i,lines] of chunks.entries()){
  if(!Array.isArray(lines)||!lines.length||!lines.every(line=>typeof line==="string"))return "budget_limit";
  const size=lines.reduce((n,line)=>n+Array.from(line).length,0);
  const units=lines.reduce((n,line)=>n+Buffer.byteLength(line,"utf8"),0);
  orderMicros+=units*campaign.rate;
  if(!Number.isSafeInteger(orderMicros)||orderMicros>maxOrderMicros)return "budget_limit";
  const result=reserveStaffFaceBomi(next,{campaign,orderId:i?orderId+":chunk:"+i:orderId,characters:size,units,now});
  if(result!=="ok")return result;
 }
 ledger.reservations=next.reservations;ledger.used=next.used;return "ok";
}
