import {planFixedNarration,synthesizeFixedClip} from "./fixed-narration-provider.js";
import {groupFixedCues,synthesizeFixedBatch} from "./fixed-narration-batch.js";
import {createHash} from "node:crypto";

const hash=s=>createHash("sha256").update(s).digest("hex");
export function createFixedVoicePackService({authorizeResult,reservePack,provider,batchProvider,now=Date.now,limit=4,ttlMs=10*60000}){
 if(![authorizeResult,reservePack,provider].every(x=>typeof x==="function"))throw Error("voice_pack_unconfigured");
 const active=new Map(),results=new Map();
 async function get({request,locale,orderId}){
  const authorized=await authorizeResult({request,locale,orderId});
  if(!authorized||authorized.result?.id!==orderId||authorized.ownerLocale!==locale||
      !Number.isFinite(authorized.expiresAt)||authorized.expiresAt<=now()||
      authorized.result.partial||authorized.result.reportLocale!==locale)throw Error("voice_pack_not_authorized");
  const plan=planFixedNarration({result:authorized.result,locale,privateTerms:authorized.privateTerms});
  if(plan.length>40)throw Error("voice_pack_too_long");
  const groups=batchProvider?groupFixedCues(plan,authorized.result.type==="premium"?{maxChars:1200,maxCues:6}:undefined):null;
  const key=hash(JSON.stringify([orderId,locale,plan]));
  for(const [k,v] of results)if(v.expiresAt<=now())results.delete(k);
  if(results.has(key))return results.get(key).clips;
  if(active.has(key))return active.get(key);
  // No unbounded wait queue. Reserve before external request, once per report and locale.
  if(active.size>=limit)throw Error("voice_pack_busy");
  const job=(async()=>{
   const decision=await reservePack({orderId,locale,hash:key,calls:groups?.length??plan.length,characters:plan.reduce((n,x)=>n+Array.from(x.text).length,0)});
   if(decision!=="ok")throw Error("voice_pack_budget_unavailable");
   const controller=new AbortController();
   const out=[];
   try{
    if(groups){
     for(let i=0;i<groups.length;i+=2)out.push(...await Promise.all(groups.slice(i,i+2).map(async group=>{
      const item=await batchProvider(group,controller.signal);
      if(!Buffer.isBuffer(item?.audio)||item.audio.length<512||item.audio.length>3*1024*1024||
       !Array.isArray(item?.cues)||item.cues.length!==group.length||!item.cues.every((cue,j)=>
        cue.order===group[j].order&&cue.locale===group[j].locale&&cue.voice===group[j].voice&&cue.text===group[j].text))
       throw Error("voice_batch_audio");
      return item;
     })));
    }else for(let i=0;i<plan.length;i+=3)out.push(...await Promise.all(plan.slice(i,i+3).map(async cue=>{
     const audio=await provider(cue,controller.signal);
     if(!Buffer.isBuffer(audio)||audio.length<512||audio.length>1024*1024)throw Error("voice_pack_missing_audio");
     return {...cue,audio};
    })));
   }catch(e){controller.abort();throw e;}
   if(authorized.expiresAt<=now())throw Error("voice_pack_expired");
   while(results.size>=12)results.delete(results.keys().next().value);
   results.set(key,{clips:out,expiresAt:Math.min(authorized.expiresAt,now()+ttlMs)});
   return out;
  })();
  active.set(key,job);
  try{return await job;}finally{active.delete(key);}
 }
 return {get};
}
export const elevenFixedBatchProvider=(key,onProvider)=>(cues,signal)=>synthesizeFixedBatch({cues,key,signal,onProvider});
export const elevenFixedProvider=key=>(cue,signal)=>synthesizeFixedClip({cue,key,signal});
