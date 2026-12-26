import {editConfig,editPrompt} from "./face-transform-provider.js";
export const oneEditScope="face-edit:staff-opus-recording-20261226-1";
export const oneEditConsentVersion="openai-api-abuse-monitoring-30d-v1";
export function singleFaceEditConfig(env=process.env){
 if(env.FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE!=="1"||env.FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE_IMAGE!=="1"||env.FORTUNE_FACE_EDIT_MODE!=="staff-continuing"||env.FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED!=="1")return null;
 const cfg=editConfig({...env,FORTUNE_FACE_EDIT_MODE:"rehearsal"},true);
 return cfg&&cfg.ceiling<=650000?cfg:null;
}
export function singleFaceEditReady(config,rate,ledger){
 return Boolean(config&&Number.isFinite(rate)&&rate>0&&rate<=10000&&config.ceiling*rate*1.15/1e6<=1000&&ledger&&typeof ledger==="object"&&!Array.isArray(ledger)&&!ledger.frozen&&!ledger.faceEditFrozen&&["orders","entries","scopes"].every(k=>!Object.hasOwn(ledger,k)||ledger[k]&&typeof ledger[k]==="object"&&!Array.isArray(ledger[k])&&Object.keys(ledger[k]).length===0));
}
export function singleFaceEditChoice(x){
 if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).sort().join(",")!=="adult,consent,retention,share,style"||x.adult!==true||x.consent!==true||x.retention!==oneEditConsentVersion||typeof x.share!=="boolean"||!editPrompt(x.style))return null;
 return {style:x.style,share:x.share};
}
