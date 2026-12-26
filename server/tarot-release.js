import {randomBytes,timingSafeEqual} from "node:crypto";
export const tarotLiveEdition="card-answers-v3-live";
export const tarotLivePolicy="sol-first-tarot-v1";
export const tarotStarter="gpt-6.2-sol";
const tokenPattern=/^[a-f0-9]{48}$/u;
const ids=["advance","refine","pause"];
export function newTarotReceipt({kind,mode,prepared,sale,rehearsal,isolated,enabled=true}){
 return enabled&&kind==="tarot"&&mode==="live"&&Boolean(prepared?.curatedTarot&&prepared?.evidence?.questionId)&&
   Boolean(rehearsal||isolated||sale?.tarotPolicyAtPayment===tarotLivePolicy);
}
export function tarotShareKeys(report,generate=()=>randomBytes(24).toString("hex")){
 if(report?.editorialVersion!==tarotLiveEdition)return undefined;
 if(report.tarotEndings?.length!==3||ids.some(id=>!report.tarotEndings.some(d=>d.id===id&&typeof d.qrBody==="string")))throw Error("missing_sections");
 const keys=Object.fromEntries(ids.map(id=>[id,generate()]));
 if(new Set(Object.values(keys)).size!==3||Object.values(keys).some(key=>!tokenPattern.test(key)))throw Error("invalid_share_key");
 return keys;
}
function selectedDoor(result,key){
 if(!tokenPattern.test(key))return null;
 const match=ids.find(id=>{
    const stored=result.tarotShareKeys?.[id];
    return typeof stored==="string"&&tokenPattern.test(stored)&&timingSafeEqual(Buffer.from(stored),Buffer.from(key));
 });
 return match?result.report.tarotEndings?.find(d=>d.id===match)??null:null;
}
// Open the base QR or exactly the selected branch with a separately unguessable key.
export function projectTarotPublic(result,key=""){
 if(result.report.editorialVersion!==tarotLiveEdition)return null;
 const selected=key?selectedDoor(result,key):null;
 if(key&&!selected)return null;
 const sections=result.report.sections.map(({key,title,body,qrBody})=>({key,title,body:key==="summary"?body:qrBody||body}));
 if(selected?.qrBody)sections.push({key:"selected-door",title:"내가 선택한 길 · "+selected.title,body:selected.qrBody});
 if(result.report.qrAlternativesVersion==="all-three-v1"){
   const endings=result.report.tarotEndings;
   if(!Array.isArray(endings)||endings.length!==3||new Set(endings.map(d=>d?.id)).size!==3||ids.some(id=>!endings.some(d=>d?.id===id&&typeof d.title==="string"&&d.title.trim()&&typeof d.qrBody==="string"&&d.qrBody.trim())))return null;
   for(const id of ids){if(selected?.id===id)continue;const d=endings.find(v=>v.id===id);sections.push({key:"alternative-door-"+id,title:"다른 선택 · "+d.title,body:d.qrBody});}
 }
 return {mode:result.report.mode,editorialVersion:tarotLiveEdition,tarotQuestion:result.report.tarotQuestion,sections};
}
export function tarotReceiptLimits(base,{paid=false}={}){
 const cap=800000;
 return {...base,orderLimit:base.orderLimit==null?(paid?null:cap):Math.min(base.orderLimit,cap),
   maxInput:Math.min(base.maxInput,22000),maxOutput:Math.min(base.maxOutput,5600),attemptLimit:Math.min(base.attemptLimit,3)};
}
