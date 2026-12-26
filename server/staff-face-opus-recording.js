import {faceOpusStaffActive,faceOpusVoiceBudgetReady,faceOpusOrderReserve} from "./face-opus-production.js";
import {staffFaceHasCapacity} from "./staff-face-qa.js";
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
export const singleOpusFaceRecordingRequested=(env=process.env)=>env.FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE==="1";
export const singleOpusFaceCampaign=c=>c?.continuing?{...c,limit:faceOpusOrderReserve,singleRecording:true}:null;
export const singleOpusBomiCampaign=c=>c?.continuing?{...c,limit:1080000,singleRecording:true}:null;
export function singleOpusFaceRecordingReady(vision,bomi,visionCampaign,voiceCampaign,cap,env=process.env){
 if(!singleOpusFaceRecordingRequested(env)||!faceOpusStaffActive(visionCampaign,env)||!object(vision)||vision.frozen||vision.faceOpusFrozen)return false;
 if(["orders","entries","scopes"].some(k=>Object.hasOwn(vision,k)&&(!object(vision[k])||Object.keys(vision[k]).length)))return false;
 return staffFaceHasCapacity(vision,visionCampaign)&&object(bomi)&&!(bomi.used??0)&&faceOpusVoiceBudgetReady(bomi,voiceCampaign,cap);
}
export function mergeRecordingLedger(historic,recording,key){return {...historic,[key]:{...(historic?.[key]??{}),...(recording?.[key]??{})}};}
const amount=n=>Number.isSafeInteger(n)&&n>=0?n:null;
export function recordingLedgerStatus(oldVision,oldVoice,newVision,newVoice){
 const summary=(v,b)=>({visionUsedMicroUsd:amount(v?.scopes?.["staff-face-verified-continuing-v1"]?.used??0),voiceReservedMicroUsd:amount(b?.used??0),visionFrozen:Boolean(v?.frozen||v?.faceOpusFrozen),voiceFrozen:Boolean(b?.frozen),attempted:object(v?.orders)&&Object.keys(v.orders).length>0});
 return {historical:summary(oldVision,oldVoice),recording:summary(newVision,newVoice)};
}
