import {prepareTimedBatches} from "./fixed-voice-timed-batches.mjs";
export const fixedVoiceProfiles=Object.freeze({
 en:Object.freeze({name:"Abigail",id:"B5QSQFV9Yu7xHDMZJbWb",languageCode:"en"}),
 ja:Object.freeze({name:"Hiyori",id:"AP6mVmGgRkbG5mCR7fCS",languageCode:"ja"}),
 "zh-CN":Object.freeze({name:"Bobo",id:"s2LjOZIlsH2Yu4p6MtAK",languageCode:"zh"})
});

export const fixedChapterCues=(sections,locale)=>sections.map(({title,body})=>
  title.replace(/[.!?\u3002\uFF01\uFF1F]+$/u,"")+(locale==="en"?". ":"\u3002")+body);
// Owned AudioContext, unlocked from a user gesture before calling start.
// Each entry is an authenticated same-order asset already matched to its exact subtitle.
export async function prepareFixedVoice({sections,load,context,locale,signal}) {
 const profile=fixedVoiceProfiles[locale];
 if(!profile||!Array.isArray(sections)||!sections.length||sections.length>100)throw Error("invalid_voice_plan");
 if(typeof load.batches==="function")return prepareTimedBatches({sections,load,context,locale,signal,profile});
 const clips=[];
 for(let i=0;i<sections.length;i+=3){
  signal?.throwIfAborted();
  const batch=await Promise.all(sections.slice(i,i+3).map(async(section,index)=>{
   const order=i+index;
   const asset=await load({order,locale,signal});
   if(!asset||asset.order!==order||asset.locale!==locale||asset.voice!==profile.name||asset.text!==section.text||
      !(asset.bytes instanceof ArrayBuffer)||asset.bytes.byteLength<512||asset.bytes.byteLength>4*1024*1024){
    throw Error("voice_asset_mismatch");
   }
   const buffer=await context.decodeAudioData(asset.bytes);
   if(!Number.isFinite(buffer.duration)||buffer.duration<.15||buffer.duration>110)throw Error("invalid_voice_duration");
   // Do not show a caption during leading digital silence. Also reject silence-only data.
   const samples=buffer.getChannelData(0);
   let first=0;
   for(;first<samples.length;first++)if(Math.abs(samples[first])>=.008)break;
   if(first>=samples.length||first/buffer.sampleRate>.8)throw Error("silent_voice");
   return {buffer,text:section.text,onset:first/buffer.sampleRate,order};
  }));
  clips.push(...batch);
 }
 signal?.throwIfAborted();
 return clips;
}

export function createFixedVoicePlayback({context,clips,onCaption,onDone,onFault,frame=requestAnimationFrame,cancelFrame=cancelAnimationFrame}) {
 let running=false,stopped=false,ticket,previous=-1,heard=false;
 const tracks=[],captions=[],seen=new Set();
 // Only an advancing output timestamp counts. A suspended context may resume once.
 let watchdog,deadline,lastClock=-1,resumed=false;
 function arm(){
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>{
   if(stopped)return;
   if(!resumed&&context.state==="suspended"&&context.resume){
    resumed=true;
    arm();
    try{Promise.resolve(context.resume()).catch(fault);}catch{fault();}
   }else fault();
  },3000);
 }
 const stop=()=>{
  if(stopped)return;
  stopped=true;running=false;clearTimeout(watchdog);clearTimeout(deadline);
  if(ticket!=null)cancelFrame(ticket);
  context.removeEventListener?.("statechange",stateChanged);
  for(const {source} of tracks){source.onended=null;try{source.stop();}catch{}try{source.disconnect();}catch{}}
  onCaption(null);
 };
 const fault=()=>{if(!stopped){stop();onFault?.();}};
 function stateChanged(){
  if(context.state==="closed"){fault();return;}
  if(context.state!=="running"&&!stopped){onCaption(null);previous=-1;}
 }
 function poll(){
  if(stopped)return;
  // getOutputTimestamp follows the output device's playhead, not decoding, download or a wall timer.
  // Browsers often return {0,0} until real playback has reached the output.
  let stamp;try{stamp=context.getOutputTimestamp?.();}catch{fault();return;}
  if(context.state==="running"&&stamp&&stamp.performanceTime>0&&Number.isFinite(stamp.contextTime)){
   const clock=stamp.contextTime;
   if(clock>lastClock){lastClock=clock;arm();}
   const match=captions.findIndex(t=>clock>=t.starts+t.onset&&clock<t.ends);
   if(match!==previous){
    previous=match;
    const t=captions[match];
    if(t&&!seen.has(t.order)&&match!==seen.size){fault();return;}
    if(t){heard=true;seen.add(t.order);}
    onCaption(t?{order:t.order,text:t.text}:null);
   }
   if(clock>=tracks.at(-1).ends){
    if(!heard||seen.size!==captions.length){fault();return;}
    stop();onDone?.();return;
   }
  }
  ticket=frame(poll);
 }
 return {start(){
  if(running||stopped)return false;
  if(context.state!=="running"||typeof context.getOutputTimestamp!=="function"||!clips.length){fault();return false;}
  // Decode all clips before entering here; a slow tail never starves an in-progress reading.
  let cursor=context.currentTime+.12;
  try{
   for(const clip of clips){
    const source=context.createBufferSource();
    const starts=cursor;
    cursor+=clip.buffer.duration;
    tracks.push({...clip,source,starts,ends:cursor});
    if(Array.isArray(clip.windows))captions.push(...clip.windows.map(w=>({...w,starts,ends:starts+w.end})));
    else captions.push({...clip,starts,ends:cursor});
    source.buffer=clip.buffer;source.connect(context.destination);source.start(starts);
   }
  }catch{fault();return false;}
  running=true;context.addEventListener?.("statechange",stateChanged);
  arm();
  deadline=setTimeout(fault,Math.ceil((cursor-context.currentTime)*1000)+12000);
  ticket=frame(poll);return true;
 },stop};
}
