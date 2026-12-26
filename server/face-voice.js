import {createHash} from "node:crypto";
import {reserveStaffFaceBomi,reserveOwnerFaceBomiChunks} from "./staff-face-bomi.js";
import {faceAdvisors,faceAdvisorId} from "../src/face-advisors.js";

const dayInSeoul=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format();
const error=(code,status)=>Object.assign(Error(code),{code,status});
const count=text=>Array.from(text).length;
const chunkLimit=1900;
const sessionLimit=2450;
const audioLimit=4*1024*1024;
const maxProviderBody=6*1024*1024;
const captionContent=text=>text.normalize("NFC").replace(/[^\p{L}\p{N}]/gu,"");

function prepare(result,allowShortened,limit=chunkLimit,maxChunks=2,maxTotal=sessionLimit,maxUnits=null){
  const id=faceAdvisorId(result?.report?.faceAdvisorId);
  const scenes=result?.report?.consultation?.scenes;
  const status=result?.report?.faceConsultationStatus;
  const shortened=allowShortened&&status==="shortened";
  if(result?.type!=="face"||result.report.mode!=="ai"||(!shortened&&status!=="ready")||
    !id||!Array.isArray(scenes)||scenes.length<(shortened?2:6)||scenes.length>(shortened?16:27))throw error("face_voice_no_script",422);
  const chunks=[];
  let total=0,active=[],size=0,activeUnits=0;
  for(const scene of scenes){
    const text=scene?.text;
    if(typeof text!=="string"||count(text)<1||count(text)>165||
      /(?:https?:\/\/|data:|\[[^\]]*\]|<[^>]*>|[\p{Cc}\p{Cf}]|\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b)/iu.test(text))
      throw error("face_voice_unusable_script",422);
    const length=count(text);
    const units=maxUnits===null?0:Buffer.byteLength(text,"utf8");
    if(maxUnits!==null&&(!Number.isSafeInteger(maxUnits)||maxUnits<1||units>maxUnits))throw error("face_voice_text_limit",422);
    if((size+length>limit||maxUnits!==null&&activeUnits+units>maxUnits)&&active.length){chunks.push(active);active=[];size=0;activeUnits=0;}
    active.push(text);size+=length;activeUnits+=units;total+=length;
  }
  if(active.length)chunks.push(active);
  if(total>maxTotal||chunks.length>maxChunks)throw error("face_voice_text_limit",422);
  return {advisor:faceAdvisors[id],chunks,total};
}

export function reserveFaceVoice(ledger,{orderId,day,limit,total}){
  const voice=ledger.faceVoice??={daily:{},orders:{}};
  for(const d of Object.keys(voice.daily))if(d<day)delete voice.daily[d];
  const now=Date.now();
  for(const [key,data] of Object.entries(voice.orders))if(now-data.when>7*86400000)delete voice.orders[key];
  const order=createHash("sha256").update(orderId).digest("hex");
  const previous=voice.orders[order];
  if(previous&&(previous.retryable!==true||previous.attempts!==1))return "already_requested";
  const batch=voice.daily[day]??={count:0,characters:0};
  if(Number.isFinite(limit)&&(batch.count>=limit||batch.characters+total>limit*sessionLimit))return "daily_limit";
  batch.count++;batch.characters+=total;voice.orders[order]={when:now,attempts:previous?2:1,retryable:false};
  return "ok";
}

function indexedCues(response,chunk,voiceId){
  if(!Array.isArray(response.voice_segments))return null;
  const byIndex=new Map();
  for(const segment of response.voice_segments){
    const {dialogue_input_index:i,start_time_seconds:start,end_time_seconds:end,voice_id:voice}=segment??{};
    if(!Number.isInteger(i)||i<0||i>=chunk.length||voice!==voiceId||
      !Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>900)return null;
    const prev=byIndex.get(i);
    byIndex.set(i,{start:Math.min(prev?.start??start,start),end:Math.max(prev?.end??end,end)});
  }
  return byIndex.size===chunk.length?chunk.map((_,i)=>byIndex.get(i)):null;
}

function alignedCues(response,chunk){
  const a=response.alignment;
  if(!Array.isArray(a?.characters)||!Array.isArray(a.character_start_times_seconds)||
    !Array.isArray(a.character_end_times_seconds)||a.characters.length>13000)return null;
  const tokens=[];
  for(const [i,c] of a.characters.entries()){
    const text=typeof c==="string"?captionContent(c):"";
    if(!text)continue;
    const start=a.character_start_times_seconds[i],end=a.character_end_times_seconds[i];
    if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<start||end>900)return null;
    for(const char of text)tokens.push({char,start,end});
  }
  if(tokens.map(x=>x.char).join("")!==chunk.map(captionContent).join(""))return null;
  let offset=0;
  return chunk.map(text=>{
    const length=count(captionContent(text));
    if(!length)return null;
    const marks=tokens.slice(offset,offset+length).map(x=>x.start);
    const cue={start:tokens[offset].start,end:tokens[offset+length-1].end,tokenStarts:marks};
    offset+=length;return cue;
  });
}

function validCues(cues){
  return Array.isArray(cues)&&cues.every((cue,i)=>cue&&cue.end>cue.start&&
    (!i||cue.start>cues[i-1].start&&cue.start+.15>=cues[i-1].end));
}
async function readJsonBounded(response){
  if(!response.ok)throw Object.assign(error("face_voice_provider_unavailable",502),{retryable:[429,502,503,504].includes(response.status)});
  const declared=Number(response.headers.get("content-length"));
  if(declared>maxProviderBody)throw error("face_voice_bad_response",502);
  if(!response.body)throw error("face_voice_bad_response",502);
  const reader=response.body.getReader();
  let size=0;const parts=[];
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxProviderBody)throw error("face_voice_bad_response",502);
      parts.push(Buffer.from(value));
    }
  }finally{await reader.cancel().catch(()=>{});}
  try{return JSON.parse(Buffer.concat(parts).toString("utf8"));}catch{throw error("face_voice_bad_response",502);}
}

async function generateChunk(fetcher,key,advisor,chunk,campaign){
  const remaining=campaign?Math.min(campaign.requestMs,campaign.expires-Date.now()):53000;
  if(remaining<1)throw error("face_voice_budget_limit",429);
  const reply=await fetcher("https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_22050_32",{
    method:"POST",headers:{"xi-api-key":key,"content-type":"application/json","accept":"application/json"},
    body:JSON.stringify({model_id:"eleven_v4",language_code:"ko",inputs:chunk.map(text=>({text,voice_id:advisor.voiceId}))}),
    signal:AbortSignal.timeout(remaining),...(campaign?{redirect:"error"}:{})
  });
  const data=await readJsonBounded(reply);
  const encoded=data.audio_base64;
  if(typeof encoded!=="string"||encoded.length<12||encoded.length>Math.ceil(audioLimit*4/3)+8||
    !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded))throw error("face_voice_bad_response",502);
  const bytes=Buffer.from(encoded,"base64");
  if(bytes.length<8||bytes.length>audioLimit||!(bytes.subarray(0,3).toString()==="ID3"||bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0))
    throw error("face_voice_bad_response",502);
  let cues=indexedCues(data,chunk,advisor.voiceId);
  const aligned=alignedCues(data,chunk);
  if(!validCues(cues)){
    // Do not use alignment to accept an explicitly reported different voice.
    if(Array.isArray(data.voice_segments)&&data.voice_segments.some(x=>x?.voice_id!==advisor.voiceId))throw error("face_voice_wrong_profile",502);
    cues=aligned;
  }
  if(!validCues(cues)||campaign&&cues.some(cue=>cue.end>campaign.maxCueSeconds))throw error("face_voice_alignment_unavailable",502);
  // Attach offsets only when the exact normalized spoken characters match the
  // submitted script and their times fall within the already accepted scene.
  // Existing indexed-only/cache responses remain valid; no extra provider call.
  const exactAlignment=Array.isArray(aligned)&&Array.isArray(data.alignment?.characters)&&
    data.alignment.characters.every(c=>typeof c==="string")&&
    data.alignment.characters.join("").normalize("NFC").replace(/\s/gu,"")===
      chunk.join("").normalize("NFC").replace(/\s/gu,"");
  cues=cues.map(({start,end},i)=>{
    const a=aligned?.[i],marks=a?.tokenStarts;
    const accepted=exactAlignment&&Array.isArray(marks)&&marks.length===count(captionContent(chunk[i]))
      &&marks.length>0&&a.start>=start&&a.end<=end&&marks.every((v,j)=>Number.isFinite(v)&&v>=start&&v<=end&&(!j||v>=marks[j-1]));
    return {start,end,...(accepted?{tokenStarts:marks}:{})};
  });
  return {audio:encoded,cues};
}

export function createFaceVoiceService({env=process.env,transaction,day=dayInSeoul,fetcher=globalThis.fetch,allowShortened=false,uncappedRehearsal=false,fullStaffValidation=false,campaign=null}={}){
  const key=env.ELEVENLABS_API_KEY?.trim();
  const dailyLimit=uncappedRehearsal?Infinity:Number(env.FORTUNE_FACE_VOICE_DAILY_LIMIT??"10");
  const enabled=Boolean(env.FORTUNE_FACE_VOICE_ENABLED==="1"&&key&&typeof transaction==="function"&&
    (uncappedRehearsal||Number.isInteger(dailyLimit)&&dailyLimit>0&&dailyLimit<=300));
  const fullOwner=Boolean(campaign?.continuing&&uncappedRehearsal);
  const entries=new Map(),pending=new Map();
  async function get(orderId,result,{commercialPaid=false}={}){
    if(!enabled)throw error("face_voice_disabled",503);
    const now=Date.now();
    for(const [id,item] of entries)if(item.expires<=now)entries.delete(id);
    if(entries.has(orderId))return entries.get(orderId).value;
    if(pending.has(orderId))return pending.get(orderId);
    if(pending.size>=4)throw error("face_voice_busy",429);
    const fullStaff=Boolean(fullStaffValidation&&campaign?.continuing&&result.staffFaceRecordingVoiceCap>0);
    if(fullStaff&&!/^rehearsal:[a-f0-9]{64}:TEST-K[0-9]{8,24}$/u.test(orderId))throw error("face_voice_unusable_script",422);
    const {advisor,chunks,total}=prepare(result,fullStaff?false:allowShortened,fullOwner||fullStaff?1000:chunkLimit,fullOwner||fullStaff||commercialPaid===true&&!campaign?3:2,fullStaff||commercialPaid===true&&!campaign?27*165:sessionLimit,fullStaff?Math.min(campaign.requestBytes,Math.floor(campaign.singleMaxMicros/campaign.rate)):null);
    if(campaign&&(result.staffFaceAnalysisOnly!==true||Boolean(result.staffFaceSinglePilot)!==Boolean(campaign.pilot)||
      Boolean(result.staffFaceContinuing)!==Boolean(campaign.continuing)||advisor!==faceAdvisors.female||(!fullOwner&&!fullStaff&&(chunks.length!==1||total>campaign.characters))||
      chunks.flat().some(text=>/(?:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b)/iu.test(text))))throw error("face_voice_unusable_script",422);
    const job=(async()=>{
      const reserve=await transaction(ledger=>fullOwner||fullStaff?reserveOwnerFaceBomiChunks(ledger,{campaign,orderId,chunks,...(fullStaff?{maxOrderMicros:result.staffFaceRecordingVoiceCap}:{})}):
        campaign?reserveStaffFaceBomi(ledger,{campaign,orderId,characters:total,units:chunks[0].reduce((bytes,text)=>bytes+Buffer.byteLength(text,"utf8"),0)}):
        reserveFaceVoice(ledger,{orderId,day:day(),limit:commercialPaid===true&&!campaign?Infinity:dailyLimit,total}));
      if(reserve!=="ok")throw error("face_voice_"+reserve,reserve==="already_requested"?409:429);
      // Wait for every submitted chunk before permitting an explicit retry.
      const outcomes=await Promise.allSettled(chunks.map(chunk=>generateChunk(fetcher,key,advisor,chunk,fullOwner||fullStaff?{...campaign,requestMs:53000}:campaign)));
      const failed=outcomes.find(outcome=>outcome.status==="rejected");
      if(failed){
        // Only a single bounded retry, and never regenerate clips that already succeeded.
        if(!campaign&&outcomes.every(outcome=>outcome.status==="rejected"&&outcome.reason?.retryable===true)){
          const hash=createHash("sha256").update(orderId).digest("hex");
          await transaction(ledger=>{
            const reservation=ledger.faceVoice?.orders?.[hash];
            if(reservation?.attempts===1)reservation.retryable=true;
          }).catch(()=>{});
        }
        throw failed.reason;
      }
      const clips=outcomes.map(outcome=>outcome.value);
      const value={advisor:faceAdvisorId(result.report.faceAdvisorId),clips};
      let expires=Date.parse(result.expiresAt);
      if(!Number.isFinite(expires))expires=now+15*60000;
      while(entries.size>=20)entries.delete(entries.keys().next().value);
      entries.set(orderId,{expires:Math.min(expires,now+15*60000),value});
      return value;
    })();
    pending.set(orderId,job);
    try{return await job;}finally{pending.delete(orderId);}
  }
  return {enabled,get};
}
export function sendFaceVoiceError(res,err){
  const knownCode=typeof err?.code==="string"&&err.code.startsWith("face_voice_");
  if(err?.name==="TimeoutError"&&!knownCode)return res.status(504).json({code:"face_voice_timeout"});
  const status=Number.isInteger(err?.status)&&err.status>=400&&err.status<=599?err.status:502;
  return res.status(status).json({code:knownCode?err.code:"face_voice_provider_unavailable"});
}
