import {fixedChapterCues,fixedVoiceProfiles} from "../src/fixed-language-voice.mjs";
import {localizedSections,readSubtitleLines} from "../src/foreign-report-local.js";

const fmt="mp3_44100_128";
const endpoint="https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format="+fmt;
const privatePattern=/(?:https?:\/\/|data:|\[[^\]]*\]|[<>\p{Cf}]|[\x00-\x1f\x7f]|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b(?:\+?\d[\d .()-]{7,}\d)\b|\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b|\d{4}年\s*\d{1,2}月\s*\d{1,2}日)/iu;
export const fixedCueSafe=text=>typeof text==="string"&&Boolean(text.trim())&&!privatePattern.test(text);
const fold=s=>String(s??"").normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const isAllowed=new Set(["saju","tarot","couple","annual","premium"]);

// Call only with a read-authorized server-owned translated report, never an HTTP body.
// Authorization, quota reservation, error recovery and pack persistence live at the route.
export function planFixedNarration({result,locale,privateTerms=[]}){
 if(!isAllowed.has(result?.type)||result?.report?.mode!=="ai"||result.partial||!fixedVoiceProfiles[locale])throw Error("voice_report_ineligible");
 const sections=localizedSections(result,locale);
 if(!sections.length)throw Error("missing_localized_report");
 const secret=[...privateTerms,result.displayName,result.question,...(result.certificate?.names??[])].map(fold).filter(s=>s.length>=2);
 const body=result.foreignQaLocale===locale?fixedChapterCues(sections,locale):sections.flatMap(({title,body})=>readSubtitleLines(title+(locale==="en"?". ":"。")+body,locale));
 if(!body.length||body.length>100||body.join("").length>6500||body.some(text=>privatePattern.test(text)||secret.some(x=>fold(text).includes(x))))throw Error("voice_sensitive_or_oversized");
 return body.map((text,order)=>({text,order,locale,voice:fixedVoiceProfiles[locale].name}));
}

export async function synthesizeFixedClip({cue,key,fetcher=globalThis.fetch,signal}){
 const p=fixedVoiceProfiles[cue?.locale];
 if(!key||!p||cue.voice!==p.name||!cue.text||cue.text.length>240||privatePattern.test(cue.text))throw Error("voice_request_invalid");
 const deadline=AbortSignal.timeout(22000);
 const r=await fetcher(endpoint,{redirect:"error",method:"POST",signal:signal?AbortSignal.any([deadline,signal]):deadline,
  headers:{"xi-api-key":key,"content-type":"application/json",accept:"application/json"},
  body:JSON.stringify({model_id:"eleven_v4",language_code:p.languageCode,inputs:[{text:cue.text,voice_id:p.id}]})});
 if(!r.ok||!r.body||Number(r.headers.get("content-length"))>2_000_000)throw Error("voice_provider_unavailable");
 const reader=r.body.getReader();let size=0;const chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
  if(size>2_000_000)throw Error("voice_response_oversized");chunks.push(Buffer.from(value));
 }}finally{await reader.cancel().catch(()=>{});}
 const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(typeof data.audio_base64!=="string"||!/^[A-Za-z0-9+/]+={0,2}$/u.test(data.audio_base64)||
  (!Array.isArray(data.voice_segments)||!data.voice_segments.length||data.voice_segments.some(row=>row?.voice_id!==p.id)))throw Error("voice_response_mismatch");
 const audio=Buffer.from(data.audio_base64,"base64");
 if(audio.length<512||!(audio.subarray(0,3).toString()==="ID3"||audio[0]===255&&(audio[1]&224)===224))throw Error("voice_response_invalid");
 return audio;
}
