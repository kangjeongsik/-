import {verifiedBomisoriAlignment} from "../src/bomisori-alignment.js";
import {PREMIUM_QR_SPOKEN} from "../src/consultation-playback-timing.js";
import {createHash} from "node:crypto";
import {annualNarrationText,annualTheaterProgram,annualTimeline,annualCinematicSpeech,annualHighlightTimeline} from "../src/annual-theater.js";
import {consultationScenes,sceneNarrationText} from "../src/consultation-scenes.js";
import {faceAdvisors} from "../src/face-advisors.js";
import {vettedJourneyScene} from "../src/journey-continuity.js";
import {bomisoriScriptPages,bomisoriSceneCharacterLimit} from "../src/bomisori-script-pages.js";

// Explicit opt-in only; unset, invalid or eleven_v4 retains the original dialogue endpoint.
const legacyModel="eleven_v4",turboModel="eleven_v4_turbo";
const configuredBomisoriModel=env=>env.FORTUNE_BOMISORI_MODEL===turboModel?turboModel:legacyModel;
const providerEvidence=headers=>{
  const raw=headers.get("character-cost"),id=headers.get("request-id");
  const cost=typeof raw==="string"&&/^\d{1,8}(?:\.\d{1,6})?$/u.test(raw)?Number(raw):null;
  return {...(cost!==null?{providerCharacterCost:cost}:{}),...(typeof id==="string"&&/^[a-zA-Z0-9_-]{1,128}$/u.test(id)?{providerRequestId:id}:{})};
};
const voiceId=faceAdvisors.female.voiceId; // Bomisori - Warm and Clear, winning audition.
const timingProducts=new Set(["annual","premium","couple","tarot"]);
const supported=new Set(["tarot","annual","premium","saju","couple"]);
export const bomisoriUsageLimits=Object.freeze({scene:bomisoriSceneCharacterLimit,order:4800,productionDay:12000,calls:18});
const maxAudio=768*1024;
const entriesLimit=24;
const err=(code,status)=>Object.assign(new Error(code),{code,status});
const digest=text=>createHash("sha256").update(text,"utf8").digest("hex");
const count=text=>Array.from(text).length;
const record=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const safePattern=/(?:https?:\/\/|data:|\[[^\]]*\]|[<>\p{Cf}]|[\x00-\x1f\x7f]|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b|\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b)/iu;
const day=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const authorizedResult=result=>supported.has(result?.type)&&result.report?.mode==="ai"&&(!result.partial||["annual","premium"].includes(result.type))&&Array.isArray(result.report.sections);
const fold=text=>String(text??"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
export function bomisoriAllowedScripts(result,{commercialPaid=false,staffPaging=false,audit=null}={}){
  const allowed=new Map();
  if(!authorizedResult(result))return allowed;
  const privateValues=[result.displayName,result.question,...(result.certificate?.names??[]),...(result.charts??[]).flatMap(chart=>[
    chart.name,chart.solarDate,chart.lunarDate,...[chart.solarDate,chart.lunarDate].flatMap(date=>{
      const m=typeof date==="string"&&date.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/u);
      return m?[m[1]+"년"+Number(m[2])+"월"+Number(m[3])+"일"]:[];
    })])].map(fold).filter(x=>x.length>=2);
  const add=(text,required=false)=>{
    if(typeof text!=="string"||!text.trim()){if(audit&&required){audit.expected++;audit.omitted++;}return;}
    if(audit)audit.expected++;
    if(safePattern.test(text.replace(/\s+/gu," "))){if(audit)audit.omitted++;return;}
    const folded=fold(text);
    if(!folded||privateValues.some(v=>folded.includes(v))){if(audit)audit.omitted++;return;}
    // Check the complete original for privacy before splitting, never arbitrary client text.
    const pages=commercialPaid===true||staffPaging===true?bomisoriScriptPages(text):count(text)<=bomisoriUsageLimits.scene?[text]:[];
    if(!pages.length){if(audit)audit.omitted++;return;}
    for(const page of pages){if(count(page)<=bomisoriUsageLimits.scene)allowed.set(digest(page),page);else if(audit)audit.omitted++;}
  };
  const annual=result.type==="annual"?annualTheaterProgram(result):null;
  if(annual){
    for(const scene of [...annualTimeline(annual),...annual.branches]){
      add(annualCinematicSpeech(result,scene),Boolean(scene));
      if(scene?.month)add(annualCinematicSpeech(result,scene,{compact:true}),true);
    }
    for(const scene of annualHighlightTimeline(annual,result))if(scene?.id==="remember"||scene?.id==="fortunes")add(annualCinematicSpeech(result,scene),Boolean(scene));
    for(const scene of [...annual.script,...annual.branches]){
      add(annualNarrationText(scene),Boolean(scene));
      add(annualNarrationText(scene,"more"));
      for(const month of scene?.months??[])add(annualNarrationText(scene,"month",month.id),true);
    }
  }else{
    const doors=result.type==="premium"?[null,"prosperity","career","bonds"]:[null];
    for(const door of doors)for(const base of consultationScenes(result,door)){
      const scene=vettedJourneyScene(base);
      if(!scene||scene.clip||scene.finale)continue;
      add(result.type==="tarot"?[scene.bridge,scene.text].filter(Boolean).join(" "):sceneNarrationText(scene),!scene.fork&&!scene.tarotDoors);
    }
  }
  if(result.type==="premium"&&!result.partial&&/^[a-f0-9]{48}$/u.test(result.viewToken??""))add(PREMIUM_QR_SPOKEN);
  const summary=result.report.overview?.hook||result.report.sections[0]?.body;
  add(summary);
  if(result.type==="tarot"&&result.report.tarotEndings?.length===3)
    for(const ending of result.report.tarotEndings)add(ending.body);
  return allowed;
}
// Staff validation uses the exact current film paths, never QR-only or retired annual player scripts.
// Each selectable spoken path must fit the same finite order cap. All possible branches are not charged as one path.
export function staffBomisoriRoutes(result){
 if(!authorizedResult(result)||result.partial)return [];
 const approved=bomisoriAllowedScripts(result,{staffPaging:true}),routes=[];
 const add=(id,scripts)=>{
   const pages=new Map();let omitted=0;
   for(const text of scripts){
     if(typeof text!=="string"||!text.trim())continue;
     const chunks=bomisoriScriptPages(text);
     if(!chunks.length){omitted++;continue;}
     for(const page of chunks){const key=digest(page);if(approved.get(key)!==page){omitted++;continue;}pages.set(key,page);}
   }
   routes.push({id,pages,omitted,characters:[...pages.values()].reduce((n,text)=>n+count(text),0),calls:pages.size-(result.type==="premium"&&pages.has(digest(PREMIUM_QR_SPOKEN))?1:0)});
 };
 if(result.type==="annual"){
   const program=annualTheaterProgram(result);
   if(!program||program.partial)return []; const branchIds=program.branches.map(b=>b.id).sort().join(','); if(!['career,love,wealth','career,health,love,wealth'].includes(branchIds))return [];
   const common=annualHighlightTimeline(program,result).filter(Boolean).map(scene=>annualCinematicSpeech(result,scene));
   add("annual:none",common);
   for(const branch of program.branches)add("annual:"+branch.id,[...common,annualCinematicSpeech(result,branch)]);
 }else if(result.type==="premium"){
   for(const door of [null,"prosperity","career","bonds"]){
     const scripts=consultationScenes(result,door).map(vettedJourneyScene).filter(s=>s&&!s.clip&&!s.fork&&!s.finale).map(sceneNarrationText);
     if(/^[a-f0-9]{48}$/u.test(result.viewToken??""))scripts.push(PREMIUM_QR_SPOKEN);
     add("premium:"+(door??"default"),scripts);
   }
 }else{
   const scenes=consultationScenes(result).map(vettedJourneyScene).filter(s=>s&&!s.clip&&!s.fork&&!s.finale&&!s.tarotDoors);
   if(result.type==="tarot"&&Array.isArray(result.report.tarotEndings)&&result.report.tarotEndings.length===3){
     const text=s=>[s.bridge,s.text].filter(Boolean).join(" ");
     const common=scenes.filter(s=>!s.tarotNoChoice).map(text);
     add("tarot:none",scenes.map(text));
     for(const ending of result.report.tarotEndings)add("tarot:"+ending.id,[...common,ending.body]);
   }else add(result.type+":main",scenes.map(s=>result.type==="tarot"?[s.bridge,s.text].filter(Boolean).join(" "):sceneNarrationText(s)));
 }
 return routes;
}
export function staffBomisoriPlan(result,routes=staffBomisoriRoutes(result)){
 const maxCalls=result?.type==="couple"?30:bomisoriUsageLimits.calls,maxCharacters=bomisoriUsageLimits.order;
 if(result?.partial||result?.report?.mode!=="ai")return {ready:false,reason:"complete_report_required",maxCalls,maxCharacters};
 const omitted=Math.max(0,...routes.map(r=>r.omitted)),characters=Math.max(0,...routes.map(r=>r.characters)),calls=Math.max(0,...routes.map(r=>r.calls));
 const ready=routes.length>0&&routes.every(r=>r.pages.size>0&&r.omitted===0&&r.characters<=maxCharacters&&r.calls<=maxCalls);
 return {ready,reason:ready?null:omitted||!routes.length?"staff_voice_plan_incomplete":"staff_voice_plan_exceeds_budget",characters,calls,omitted,maxCalls,maxCharacters};
}
export function reserveBomisori(ledger,{scope,orderId,hash,characters,product,premiumQrNudge=false,commercialPaid=false,staffPaths=null,now=Date.now(),date=day()}){
  if(!record(ledger)||ledger.bomisoriVoice!==undefined&&(!record(ledger.bomisoriVoice)||!record(ledger.bomisoriVoice.days)||!record(ledger.bomisoriVoice.orders)))return "budget_limit";
  const store=ledger.bomisoriVoice??={days:{},orders:{}};
  for(const d of Object.keys(store.days))if(d<date)delete store.days[d];
  for(const [key,value] of Object.entries(store.orders))if(now-value.when>86400000)delete store.orders[key];
  const key=digest(orderId);
  const order=store.orders[key]??={when:now,characters:0,calls:0,scenes:{}};
  const batch=store.days[date]??={characters:0};
  if(!record(order)||!record(order.scenes)||!record(batch))return "budget_limit";
  if(order.scenes[hash])return "already_requested";
  let eligible=null;
  if(staffPaths){
    if(!Array.isArray(staffPaths)||!staffPaths.length)return "staff_voice_route_hold";
    eligible=staffPaths.filter(route=>route.pages.has(hash)&&Object.keys(order.scenes).every(h=>route.pages.has(h))&&(!Array.isArray(order.staffPathIds)||order.staffPathIds.includes(route.id))).map(route=>route.id);
    if(!eligible.length)return "staff_voice_route_hold";
  }
  if(!Number.isSafeInteger(characters)||characters<1||characters>bomisoriUsageLimits.scene||![order.calls,order.characters,batch.characters,order.calls+1,order.characters+characters,batch.characters+characters].every(x=>Number.isSafeInteger(x)&&x>=0))return "budget_limit";
  const isQrNudge=premiumQrNudge&&hash===digest(PREMIUM_QR_SPOKEN);
  const overLimit=(!isQrNudge&&order.calls>=(product==="couple"?30:bomisoriUsageLimits.calls))||order.characters+characters>bomisoriUsageLimits.order||scope==="production"&&batch.characters+characters>bomisoriUsageLimits.productionDay;
  if(overLimit&&!(scope==="production"&&commercialPaid===true))return "budget_limit";
  if(overLimit)order.localTargetExceeded=true;
  if(eligible)order.staffPathIds=eligible;
  order.scenes[hash]=true;order.characters+=characters;if(!isQrNudge)order.calls++;batch.characters+=characters;
  return "ok";
}

async function readBounded(response){
  const maximum=2*1024*1024;
  if(!response.ok)throw err("bomisori_provider_"+response.status,502);
  if(!response.body||Number(response.headers.get("content-length"))>maximum)throw err("bomisori_invalid_audio",502);
  const reader=response.body.getReader(),parts=[];
  let size=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maximum)throw err("bomisori_invalid_audio",502);
      parts.push(Buffer.from(value));
    }
  }finally{await reader.cancel().catch(()=>{});}
  try{return JSON.parse(Buffer.concat(parts).toString("utf8"));}catch{throw err("bomisori_invalid_audio",502);}
}
// A magic prefix alone is not playable MPEG audio. Check Turbo's MP3 framing
// locally; this is a format sanity check, not a substitute for actual decoding.
function plausibleTurboMp3(bytes){
  let start=0;
  if(bytes.subarray(0,3).toString()==="ID3"){
    if(bytes.length<10||![2,3,4].includes(bytes[3])||bytes[4]===255||bytes.subarray(6,10).some(x=>(x&128)!==0))return false;
    start=10+((bytes[6]<<21)|(bytes[7]<<14)|(bytes[8]<<7)|bytes[9])+(bytes[3]===4&&(bytes[5]&16)?10:0);
  }
  const frameLength=at=>{
    if(at+4>bytes.length||bytes[at]!==255||(bytes[at+1]&224)!==224)return 0;
    const version=(bytes[at+1]>>3)&3,layer=(bytes[at+1]>>1)&3,rateIndex=(bytes[at+2]>>4)&15,sampleIndex=(bytes[at+2]>>2)&3;
    if(version===1||layer!==1||rateIndex===0||rateIndex===15||sampleIndex===3)return 0;
    const rates=version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
    const sample=[44100,48000,32000][sampleIndex]/(version===3?1:version===2?2:4);
    return Math.floor((version===3?144000:72000)*rates[rateIndex]/sample)+((bytes[at+2]>>1)&1);
  };
  const first=frameLength(start),second=first?frameLength(start+first):0;
  return first>4&&second>4&&start+first+second<=bytes.length;
}
export async function synthesizeBomisori({key,text,fetcher=globalThis.fetch,includeAlignment=false,includeProviderEvidence=false,model=legacyModel}){
  if(model!==legacyModel&&model!==turboModel)throw err("bomisori_unknown_model",500);
  const turbo=model===turboModel;
  const path=turbo?"/v1/text-to-speech/"+encodeURIComponent(voiceId)+"/with-timestamps":"/v1/text-to-dialogue/with-timestamps";
  const response=await fetcher("https://api.elevenlabs.io"+path+"?output_format=mp3_22050_32",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(28000),
    headers:{"xi-api-key":key,"Content-Type":"application/json",accept:"application/json"},
    body:JSON.stringify(turbo?{model_id:model,language_code:"ko",text}:{model_id:model,language_code:"ko",inputs:[{text,voice_id:voiceId}]})
  });
  const value=await readBounded(response);
  const encoded=value.audio_base64;
  if(typeof encoded!=="string"||! /^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)||
    (value.voice_id!=null&&value.voice_id!==voiceId)||
    (value.voice_segments!=null&&(!Array.isArray(value.voice_segments)||value.voice_segments.some(item=>item?.voice_id!==voiceId))))throw err("bomisori_invalid_audio",502);
  const bytes=Buffer.from(encoded,"base64");
  if(bytes.length<512||bytes.length>maxAudio||!(bytes.subarray(0,3).toString()==="ID3"||
    bytes[0]===255&&(bytes[1]&224)===224)||turbo&&!plausibleTurboMp3(bytes))throw err("bomisori_invalid_audio",502);
  const timing=includeAlignment?verifiedBomisoriAlignment(value.alignment,text):null;
  return includeProviderEvidence?{bytes,timing,providerEvidence:providerEvidence(response.headers)}:includeAlignment?{bytes,timing}:bytes;
}
export function createBomisoriVoice({scope,env=process.env,transaction,synthesize=synthesizeBomisori,fallbackVoice,onProviderAudio}){
  if(scope!=="rehearsal"&&scope!=="production")throw Error("unknown-voice-scope");
  const key=env.ELEVENLABS_API_KEY?.trim();
  const enabled=Boolean((key||typeof fallbackVoice==="function")&&typeof transaction==="function"&&
    (scope==="rehearsal"?env.FORTUNE_BOMISORI_REHEARSAL_VOICE!=="0":env.FORTUNE_BOMISORI_PAID_VOICE==="1"));
  const cache=new Map(),pending=new Map();
  const requestedModel=configuredBomisoriModel(env);
  let turboUnavailable=false;
  async function get(orderId,result,hash,expiresAt,{commercialPaid=false,withTiming=false}={}){
    const strictStaff=scope==="rehearsal"&&result?.staffVoicePaging===true;
    if(!enabled||(result?.type==="tarot"||strictStaff)&&!key)throw err("bomisori_disabled",503);
    if(!/^[a-f0-9]{64}$/u.test(hash)||!Number.isFinite(expiresAt)||expiresAt<=Date.now())throw err("bomisori_missing",404);
    const routes=strictStaff?staffBomisoriRoutes(result):null;
    if(strictStaff&&!staffBomisoriPlan(result,routes).ready)throw err("bomisori_staff_voice_plan_hold",429);
    const activeText=routes?.map(route=>route.pages.get(hash)).find(Boolean);
    if(strictStaff&&!activeText)throw err("bomisori_missing",404);
    const entryId=digest(orderId+":"+hash);
    for(const [k,v] of cache)if(v.expiresAt<=Date.now())cache.delete(k);
    const deliver=v=>withTiming&&timingProducts.has(result.type)?{bytes:v.bytes,timing:v.timing??null}:v.bytes;
    if(cache.has(entryId))return deliver(cache.get(entryId));
    if(pending.has(entryId))return deliver(await pending.get(entryId));
    if(pending.size>=3)throw err("bomisori_busy",429);
    let text=activeText;
    if(!strictStaff)try{text=bomisoriAllowedScripts(result,{commercialPaid:scope==="production"&&commercialPaid===true}).get(hash);}catch{throw err("bomisori_missing",404); }
    if(!text)throw err("bomisori_missing",404);
    const job=(async()=>{
      const outcome=await transaction(ledger=>reserveBomisori(ledger,{scope,orderId,hash,characters:count(text),product:result.type,commercialPaid:scope==="production"&&commercialPaid===true,premiumQrNudge:result.type==="premium"&&text===PREMIUM_QR_SPOKEN,staffPaths:routes}));
      if(outcome!=="ok")throw err("bomisori_"+outcome,outcome==="already_requested"?409:429);
      let bytes,timing=null,providerAudio=false,evidence={};
      // Explicit foreign-QA results retain the prior provider path; Korean Turbo must not inherit foreign authorization.
      const model=turboUnavailable||result.foreignQaLocale!=null?legacyModel:requestedModel;
      if(key){try{
        const generated=await synthesize({key,text,model,includeAlignment:timingProducts.has(result.type),includeProviderEvidence:true});
        bytes=Buffer.isBuffer(generated)?generated:generated?.bytes;
        timing=Buffer.isBuffer(generated)?null:generated?.timing??null;
        evidence=Buffer.isBuffer(generated)?{}:generated?.providerEvidence??{};
        providerAudio=Boolean(bytes);
      }catch(error){
        // Never make a second paid provider request for a reserved scene. A timeout/error
        // can still have incurred provider cost. For a later, different reservation only,
        // restore the prior same-speaker endpoint on explicit permission/unsupported errors or
        // invalid audio response; other auth/rate-limit/transient errors retain existing behavior.
        if(model===turboModel&&["bomisori_provider_400","bomisori_provider_403","bomisori_provider_404","bomisori_provider_422","bomisori_invalid_audio"].includes(error?.code)){
          turboUnavailable=true;
          console.warn("[VOICE] Turbo unavailable; future new scenes use the prior v4 endpoint");
        }
        if(result?.type==="tarot"||strictStaff||!fallbackVoice)throw error;
      }}
      if(!bytes&&!strictStaff&&fallbackVoice)bytes=await fallbackVoice(text);
      if(!bytes||bytes.length<512||bytes.length>maxAudio)throw err("bomisori_invalid_audio",502);
      while(cache.size>=entriesLimit)cache.delete(cache.keys().next().value);
      cache.set(entryId,{bytes,timing,expiresAt:Math.min(expiresAt,Date.now()+15*60000)});
      if(providerAudio&&typeof onProviderAudio==="function")void Promise.resolve()
        .then(()=>onProviderAudio(orderId,{...evidence,scene:hash,characters:count(text),provider:"ElevenLabs",model}))
        .catch(()=>console.error("[VOICE COST] audit unavailable"));
      return {bytes,timing};
    })();
    pending.set(entryId,job);
    try{return deliver(await job);}finally{pending.delete(entryId);}
  }
  return {enabled,get};
}
