import {fixedVoiceProfiles} from "../src/fixed-language-voice.mjs";
import {fixedCueSafe} from "./fixed-narration-provider.js";

// 2,000 documented max for reliable dialogue; preserve headroom for normalization.
export const fixedBatchChars=1800;
const maxClip=240,maxAudio=3*1024*1024;
const normalized=x=>x.normalize("NFC").replace(/\s+/gu," ").trim();
const validNumber=(x,max)=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=max;

export function groupFixedCues(cues,{maxChars=fixedBatchChars,maxCues=10}={}){
 if(!Array.isArray(cues)||!cues.length||cues.length>40)throw Error("voice_batch_invalid");
 const locale=cues[0]?.locale;
 const p=Object.hasOwn(fixedVoiceProfiles,locale)?fixedVoiceProfiles[locale]:null;
 if(!p)throw Error("voice_batch_invalid");
 let total=0,current=[],chars=0;
 const groups=[];
 for(let i=0;i<cues.length;i++){
  const cue=cues[i];
  if(cue.order!==i||cue.locale!==locale||cue.voice!==p.name||!fixedCueSafe(cue.text)||cue.text.length>maxClip)throw Error("voice_batch_invalid");
  // Count UTF-16 units conservatively, not just code points.
  const size=cue.text.length;
  if(current.length&&(chars+size>maxChars||current.length>=maxCues)){groups.push(current);current=[];chars=0;}
  current.push(cue);chars+=size;total+=size;
 }
 if(current.length)groups.push(current);
 if(total>6500)throw Error("voice_batch_invalid");
 return groups;
}
export function verifyFixedBatch(data,cues){
 const profile=fixedVoiceProfiles[cues[0]?.locale];
 const segments=data?.voice_segments;
 const {characters,character_start_times_seconds:starts,character_end_times_seconds:ends}=data?.alignment??{};
 if(!profile||!Array.isArray(segments)||segments.length!==cues.length||!Array.isArray(characters)||
  !Array.isArray(starts)||!Array.isArray(ends)||characters.length!==starts.length||characters.length!==ends.length||
  !characters.length||characters.length>2500)throw Error("voice_batch_alignment");
 let startBefore=0,endBefore=0;
 for(let i=0;i<characters.length;i++){
  if(typeof characters[i]!=="string"||!characters[i].length||characters[i].length>4||
   !validNumber(starts[i],180)||!validNumber(ends[i],180)||ends[i]<starts[i]||
   starts[i]+.005<startBefore||ends[i]+.005<endBefore)throw Error("voice_batch_alignment");
  startBefore=starts[i];endBefore=ends[i];
 }
 let prevIndex=0,prevEnd=0;
 const windows=segments.map((seg,i)=>{
  const start=seg?.start_time_seconds,end=seg?.end_time_seconds,a=seg?.character_start_index,b=seg?.character_end_index;
  if(seg?.dialogue_input_index!==i||seg.voice_id!==profile.id||!validNumber(start,180)||!validNumber(end,180)||
   end-start<.15||start<prevEnd||!Number.isInteger(a)||!Number.isInteger(b)||a<prevIndex||b<=a||b>characters.length||
   normalized(characters.slice(prevIndex,a).join(""))||normalized(characters.slice(a,b).join(""))!==normalized(cues[i].text))
   throw Error("voice_batch_alignment");
  let first=a,last=b-1;
  while(first<b&&/^[\s\p{P}]+$/u.test(characters[first]))first++;
  while(last>=first&&/^[\s\p{P}]+$/u.test(characters[last]))last--;
  if(first>last||starts[first]<start-.03||ends[last]>end+.03||Math.max(start,starts[first])>=end-.03)throw Error("voice_batch_alignment");
  prevIndex=b;prevEnd=end;
  return {...cues[i],start,end,alignedOnset:Math.max(start,starts[first])};
 });
 if(normalized(characters.slice(prevIndex).join("")))throw Error("voice_batch_alignment");
 const encoded=data.audio_base64;
 if(typeof encoded!=="string"||encoded.length>4200000||!/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded))throw Error("voice_batch_audio");
 const audio=Buffer.from(encoded,"base64");
 if(audio.length<512||audio.length>maxAudio||!(audio.subarray(0,3).toString()==="ID3"||audio[0]===255&&(audio[1]&224)===224))throw Error("voice_batch_audio");
 return {audio,cues:windows};
}
export async function synthesizeFixedBatch({cues,key,signal,fetcher=globalThis.fetch,onProvider}){
 if(!key||!Array.isArray(cues)||!cues.length)throw Error("voice_batch_invalid");
 const zeroBased=cues.map((c,i)=>({...c,order:i}));
 if(groupFixedCues(zeroBased).length!==1||!Number.isSafeInteger(cues[0].order)||cues[0].order<0||
  cues.some((c,i)=>c.order!==cues[0].order+i||c.order>=40))throw Error("voice_batch_invalid");
 const profile=fixedVoiceProfiles[cues[0].locale];
 const timer=AbortSignal.timeout(45000);
 const began=Date.now();
 const r=await fetcher("https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128",{
  method:"POST",redirect:"error",signal:signal?AbortSignal.any([signal,timer]):timer,
  headers:{"xi-api-key":key,"content-type":"application/json",accept:"application/json"},
  body:JSON.stringify({model_id:"eleven_v4",language_code:profile.languageCode,
   inputs:cues.map(({text})=>({text,voice_id:profile.id}))})
 });
 const rawCost=r.headers.get("character-cost");
 const cost=/^\d{1,7}$/u.test(rawCost??"")?Number(rawCost):null;
 if(onProvider)try{onProvider({locale:cues[0].locale,cues:cues.length,http:r.status,elapsedMs:Date.now()-began,characterCost:cost,requestIdPresent:Boolean(r.headers.get("request-id"))});}catch{}
 if(!r.ok||!r.body||Number(r.headers.get("content-length"))>4500000)throw Error("voice_batch_provider_unavailable");
 let size=0;const chunks=[];
 for await(const bytes of r.body){
  size+=bytes.byteLength;
  if(size>4500000)throw Error("voice_batch_audio");
  chunks.push(Buffer.from(bytes));
 }
 return verifyFixedBatch(JSON.parse(Buffer.concat(chunks).toString("utf8")),cues);
}
