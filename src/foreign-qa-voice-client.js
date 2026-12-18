import {isForeignLocale,localizedSections} from "./foreign-report-local.js";
import {fixedChapterCues,fixedVoiceProfiles} from "./fixed-language-voice.mjs";

export async function fetchFixedVoicePack(url,{orderId,locale,signal,fetcher=fetch}){
 const ready=new URL(url,location.origin);
 if(ready.origin!==location.origin||ready.pathname!=="/api/rehearsal/foreign-narration"||ready.search||ready.hash||
    !isForeignLocale(locale)||!/^TEST-K[0-9]{8,24}$/u.test(orderId))throw Error("foreign_qa_audio_unavailable");
 const timeout=AbortSignal.timeout(180000);
 const active=signal?AbortSignal.any([signal,timeout]):timeout;
 const response=await fetcher(ready,{method:"POST",cache:"no-store",credentials:"same-origin",redirect:"error",signal:active,
   headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,locale})});
 if(!response.ok||!response.headers.get("content-type")?.includes("application/json")||!response.body)throw Error("foreign_qa_audio_unavailable");
 let bytes=0, body="";
 const limit=24*1024*1024;
 for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
  bytes+=chunk.length;
  if(bytes>limit)throw Error("foreign_voice_pack_oversized");
  body+=chunk;
 }
 const data=JSON.parse(body);
 const sections=localizedSections({reportLocale:data.locale,localized:data.localized},locale);
 const texts=fixedChapterCues(sections,locale);
 if(!sections.length||!texts.length||texts.length>40)throw Error("foreign_qa_audio_unavailable");
 const exact=(c,i)=>c?.order===i&&c.locale===locale&&c.voice===fixedVoiceProfiles[locale].name&&c.text===texts[i];
 const isBase64=(text,limit)=>typeof text==="string"&&text.length<=limit&&/^[A-Za-z0-9+/]+={0,2}$/u.test(text);
 const toBytes=text=>Uint8Array.from(atob(text),a=>a.charCodeAt(0)).buffer;
 if(Object.hasOwn(data,"batches")){
  if(Object.hasOwn(data,"clips")||!Array.isArray(data.batches)||!data.batches.length||data.batches.length>10||
    data.batches.some(b=>!isBase64(b?.base64,4200000)||!Array.isArray(b?.cues)||!b.cues.length||b.cues.length>10))
    throw Error("foreign_qa_audio_unavailable");
  const cues=data.batches.flatMap(b=>b.cues);
  if(cues.length!==texts.length||!cues.every(exact))throw Error("foreign_qa_audio_unavailable");
  const load=async()=>{throw Error("foreign_qa_batch_only");};
  load.batches=async({locale:requested,signal})=>{
    signal?.throwIfAborted();
    if(requested!==locale)throw Error("foreign_qa_audio_unavailable");
    return data.batches.map(({base64,cues})=>({bytes:toBytes(base64),cues}));
  };
  return {localized:data.localized,load};
 }
 if(!Array.isArray(data.clips)||!texts.length||texts.length!==data.clips.length||texts.length>40||
  !data.clips.every((c,i)=>c?.order===i&&c.locale===locale&&c.voice===fixedVoiceProfiles[locale].name&&c.text===texts[i]&&
    typeof c.base64==="string"&&c.base64.length<1400000&&/^[A-Za-z0-9+/]+={0,2}$/u.test(c.base64)))
   throw Error("foreign_qa_audio_unavailable");
 return {localized:data.localized,load:async({order,locale:requested,signal})=>{
   signal?.throwIfAborted();
   const c=data.clips[order];
   if(!c||requested!==locale)throw Error("foreign_qa_audio_unavailable");
   const {base64,...cue}=c;
   const bytes=Uint8Array.from(atob(base64),a=>a.charCodeAt(0)).buffer;
   return {...cue,bytes};
 }};
}
