import {createHash} from "node:crypto";
import {usec} from "./ai-budget.js";

const maxCutoff=Date.parse("2026-12-18T12:30:00Z");
export const staffFaceBomiBounds=Object.freeze({characters:1200,requestBytes:3600,orders:3,singleMaxMicros:360000,totalMaxMicros:1080000,
  rateMaxMicros:300,requestMs:28000,maxCueSeconds:180});
export function staffFaceBomiConfig(env){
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
 if(!campaign||now>=campaign.expires||!Number.isSafeInteger(characters)||characters<1||characters>max.characters||!Number.isSafeInteger(units)||units<characters||units>max.requestBytes)return "budget_limit";
 const amount=units*campaign.rate;
 const key=createHash("sha256").update(orderId).digest("hex");
 const used=ledger.used??0;
 const reservations=ledger.reservations??{};
 if(Object.hasOwn(reservations,key))return "already_requested";
 if(amount>max.singleMaxMicros||used+amount>campaign.limit||Object.keys(reservations).length>=max.orders)return "budget_limit";
 ledger.reservations=reservations;
 ledger.used=used+amount;
 reservations[key]={amount,characters,units};
 return "ok";
}
