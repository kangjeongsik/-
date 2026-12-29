import {StageClock} from "./stage-clock.jsx";
import React,{useEffect,useRef,useState} from "react";
import {createFixedVoicePlayback,prepareFixedVoice} from "./fixed-language-voice.mjs";

export default function ForeignFixedNarration({numberedLines,locale,voicePack,words,onComplete,onStart,onSkip,onFailure}){
 const [state,setState]=useState("idle");
 const [caption,setCaption]=useState(null);
 const [fault,setFault]=useState(null);
 const [delta,setDelta]=useState(null);
 function failed(code,e){setFault(code);setDelta(Number.isSafeInteger(e?.deltaMs)&&Math.abs(e.deltaMs)<180000?e.deltaMs:null);setState("failed");onFailure?.();}
 const failureCode=e=>typeof e?.message==="string"&&/^(?:voice_batch_[a-z_]{1,32}|silent_voice|invalid_voice_duration|invalid_voice_plan|voice_asset_mismatch)$/u.test(e.message)?e.message:"voice_playback_unavailable";
 const owner=useRef(null);
 const start=async()=>{
  if(owner.current||!numberedLines?.length)return;
  let context;
  try{context=new AudioContext();}catch{failed("voice_context_unavailable");return;}
  const session={context,abort:new AbortController(),play:null};
  owner.current=session;
  setState("preparing");
  session.timer=setTimeout(()=>{
   if(owner.current!==session)return;
   release(session);failed("voice_prepare_timeout");
  },15000);
  try{
   // Resume in the click handler before awaiting the network.
   await context.resume();
   if(owner.current!==session)return;
   const clips=await prepareFixedVoice({sections:numberedLines,load:voicePack,locale,context,signal:session.abort.signal});
   if(owner.current!==session)return;
   clearTimeout(session.timer);
   session.play=createFixedVoicePlayback({
    context,clips,
    onCaption:next=>{
     if(owner.current!==session)return;
     setCaption(next);
     if(next&&!session.started){session.started=true;setState("playing");onStart?.();}
    },
    onDone:()=>{if(owner.current!==session)return;release(session);setState("done");onComplete?.();},
    onFault:()=>{if(owner.current!==session)return;release(session);failed("voice_output_stopped");}
   });
   session.play.start();
  }catch(e){
   if(owner.current!==session)return;
   release(session);setCaption(null);failed(failureCode(e),e);
  }
 };
 function release(session){
  if(owner.current===session)owner.current=null;
  clearTimeout(session.timer);session.abort.abort();session.play?.stop();void session.context.close().catch(()=>{});
 }
 useEffect(()=>{
  const stop=()=>{if(document.hidden&&owner.current){release(owner.current);setCaption(null);failed("voice_view_hidden");}};
  document.addEventListener("visibilitychange",stop);
  return ()=>{document.removeEventListener("visibilitychange",stop);if(owner.current)release(owner.current);};
 },[locale,numberedLines,voicePack]);
 return <div className="foreign-voice" data-fixed-foreign-voice={state} data-voice-fault={fault??undefined} data-voice-delta-ms={delta??undefined}>
  {state==="idle"&&<StageClock locale={locale} kind={6} onElapsed={()=>{if(!owner.current)onSkip?.();}}/>}
  {state==="idle"&&<button type="button" className="primary" onClick={start}>{words.start}</button>}
  {state==="preparing"&&<p role="status">{words.ready}</p>}
  {caption&&state==="playing"&&<p className="foreign-caption" data-cue={caption.order} aria-live="off">{caption.text}</p>}
  {state==="failed"&&<p role="alert">{words.unavailable}</p>}
 </div>;
}
