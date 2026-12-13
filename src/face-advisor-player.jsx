import React,{useEffect,useRef,useState} from "react";
import {faceAdvisors} from "./face-advisors.js";
import {decodeFaceVoice} from "./face-advisor-audio.js";
import {PhotoConsultationTheater} from "./photo-consultation-theater.jsx";
import {photoStoryCaptionSchedule} from "./photo-stage-cues.js";

const playbackStartLimitMs=10000;

export function FaceAdvisorPlayer({report,consultation,request,portrait,capturedPhoto,sound,onVoiceChange,volume,advisor,onReport,onComplete=onReport,focusRef,choicePaused=false,onNaturalCue}){
  const [shown,setShown]=useState(0),[playing,setPlaying]=useState(false),[mode,setMode]=useState("idle");
  const [captionOnly,setCaptionOnly]=useState(false),[visible,setVisible]=useState(()=>!document.hidden);
  const media=useRef(null),loaded=useRef([]),pending=useRef(null),clipIndex=useRef(-1),seekTarget=useRef(null);
  const choiceBlocked=useRef(false);
  const active=useRef(0),run=useRef(0),startup=useRef(null),wantsVoice=useRef(sound),callbacks=useRef({});
  const {scenes}=consultation,profile=faceAdvisors[report.faceAdvisorId];
  const enabled=Boolean(request&&sound&&!captionOnly);
  callbacks.current={prepare,onComplete,onNaturalCue,resume:()=>{
    if(!wantsVoice.current||mode==="blocked"||choiceBlocked.current)return;
    if(loaded.current.length)playCurrent({resume:true});else if(mode==="idle")void prepare();
  }};
  function move(index){active.current=index;setShown(index);}
  function stopAudio(){
    run.current++;clearTimeout(startup.current);startup.current=null;media.current?.pause();setPlaying(false);
  }
  function natural(index){
    move(index);
    if(callbacks.current.onNaturalCue?.(scenes[index],index)){choiceBlocked.current=true;stopAudio();return true;}
    return false;
  }
  useEffect(()=>{
    if(choicePaused||!choiceBlocked.current)return;
    choiceBlocked.current=false;
    if(wantsVoice.current&&request&&mode!=="blocked"){
      if(loaded.current.length)playCurrent();else void prepare();
    }
  },[choicePaused]);
  function captionMode(unavailable=false){
    wantsVoice.current=false;stopAudio();
    pending.current?.abort();pending.current=null;
    if(unavailable)setMode("unavailable");
    setCaptionOnly(true);
  }
  function locate(index){
    for(let file=0;file<loaded.current.length;file++){
      const clip=loaded.current[file],point=clip.points.find(item=>item.index===index);
      if(point)return {file,clip,point};
    }
    return null;
  }
  function playCurrent({resume=false}={}){
    const el=media.current,found=locate(active.current);
    if(!el||!found||document.hidden||!wantsVoice.current||choiceBlocked.current)return;
    const token=++run.current;
    if(!resume||clipIndex.current!==found.file){
      if(clipIndex.current!==found.file){
        clipIndex.current=found.file;seekTarget.current={file:found.file,time:found.point.start};
        el.src=found.clip.url;el.load();
      }else if(el.readyState===0)seekTarget.current={file:found.file,time:found.point.start};
      try{el.currentTime=found.point.start;}catch{}
    }
    el.defaultPlaybackRate=profile.rate;el.playbackRate=profile.rate;
    clearTimeout(startup.current);
    // play() can leave paused=false without resolving when the decoder/network
    // is stuck. Fall back even before the running-media watchdog can start.
    startup.current=setTimeout(()=>{
      if(token===run.current&&wantsVoice.current&&!document.hidden)captionMode(true);
    },playbackStartLimitMs);
    void el.play().then(()=>{
      if(token!==run.current)return;
      clearTimeout(startup.current);startup.current=null;
      if(document.hidden||!wantsVoice.current){el.pause();return;}
      setPlaying(true);setMode("ready");
    }).catch(error=>{
      if(token!==run.current||document.hidden||!wantsVoice.current)return;
      clearTimeout(startup.current);startup.current=null;
      if(error?.name==="NotAllowedError"){setMode("blocked");setPlaying(false);}
      else captionMode(true);
    });
  }
  async function prepare(){
    if(!request||pending.current||!wantsVoice.current||document.hidden)return;
    if(loaded.current.length){playCurrent();return;}
    const operation=new AbortController();
    pending.current=operation;setMode("loading");
    const timeout=setTimeout(()=>operation.abort(),60000);
    try{
      const {endpoint,orderId,reportProof}=request;
      const response=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({orderId,...(reportProof?{reportProof}:{})}),signal:operation.signal});
      if(!response.ok)throw Error("face_voice_unavailable");
      const parts=decodeFaceVoice(await response.json(),scenes.length,report.faceAdvisorId);
      if(pending.current!==operation||operation.signal.aborted||!wantsVoice.current)return;
      loaded.current=parts.map(({blob,points})=>({url:URL.createObjectURL(blob),points}));
      setMode("ready");
      playCurrent();
    }catch{
      if(pending.current===operation&&wantsVoice.current)captionMode(true);
    }finally{
      clearTimeout(timeout);if(pending.current===operation)pending.current=null;
    }
  }
  function selectCaption(){
    captionMode();onVoiceChange?.(false);
  }
  function selectVoice(){
    if(!request||!onVoiceChange)return;
    wantsVoice.current=true;setCaptionOnly(false);onVoiceChange(true);
    setMode(loaded.current.length?"ready":"idle");
    if(active.current>=0)void prepare();
  }
  function go(index){
    if(index<0||index>=scenes.length)return;
    move(index);
    if(wantsVoice.current&&request&&mode!=="blocked"){if(loaded.current.length)playCurrent();else void prepare();}
  }
  useEffect(()=>{
    // Wait one task so a transient mount cannot make a second paid request.
    const kickoff=setTimeout(()=>{if(wantsVoice.current)void callbacks.current.prepare();},0);
    const el=media.current;
    const visibility=()=>{
      setVisible(!document.hidden);
      if(document.hidden)stopAudio();
      else callbacks.current.resume();
    };
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      clearTimeout(kickoff);clearTimeout(startup.current);run.current++;pending.current?.abort();pending.current=null;el?.pause();
      document.removeEventListener("visibilitychange",visibility);
      for(const clip of loaded.current)URL.revokeObjectURL(clip.url);
      loaded.current=[];
    };
  },[]);
  useEffect(()=>{
    if(!sound&&wantsVoice.current)captionMode();
    if(media.current)media.current.volume=Number.isFinite(volume)?Math.min(1,Math.max(0,volume)):1;
  },[sound,volume]);
  useEffect(()=>{
    if(shown<0||playing||!visible||choicePaused)return;
    const scene=scenes[shown];
    if(!scene)return;
    const plan=photoStoryCaptionSchedule(scenes,consultation.readingTargetMs);
    const delay=plan?.[shown]??Math.min(45000,Math.max(3800,Array.from(scene.text).length*150));
    const t=setTimeout(()=>{
      if(document.hidden||active.current!==shown||!media.current?.paused)return;
      if(shown+1<scenes.length)natural(shown+1);
      else callbacks.current.onComplete?.();
    },delay);
    return()=>clearTimeout(t);
  },[shown,playing,visible,captionOnly,scenes,consultation.readingTargetMs,choicePaused]);
  useEffect(()=>{
    if(!playing)return;
    const el=media.current;
    let prior=el?.currentTime,lastProgress=performance.now();
    const timer=setInterval(()=>{
      if(!el||document.hidden)return;
      if(el.currentTime!==prior){prior=el.currentTime;lastProgress=performance.now();}
      else if(performance.now()-lastProgress>=12000)captionMode(true);
    },1000);
    return()=>clearInterval(timer);
  },[playing]);
  function updateCue(){
    const el=media.current,clip=loaded.current[clipIndex.current];
    if(!el||!clip||el.paused||seekTarget.current||!wantsVoice.current)return;
    const point=clip.points.findLast(cue=>cue.start<=el.currentTime+.025);
    if(point&&active.current!==point.index)natural(point.index);
  }
  function finish(){
    // An already-queued ended event can fire after a skip loads/seeks a
    // different cue. Advance only if the current element actually ended.
    if(!wantsVoice.current||!media.current?.ended||media.current.seeking||startup.current!==null||seekTarget.current)return;
    setPlaying(false);
    const next=loaded.current[clipIndex.current+1]?.points[0];
    if(next){if(!natural(next.index))playCurrent();}
    else onComplete?.();
  }
  const note=captionOnly&&mode==="unavailable"?"상담가 음성을 재생하지 못했어요. 풀이는 자막으로 계속 이어집니다.":
    enabled&&mode==="loading"?"상담가 음성을 준비 중이에요. 음성 생성에는 풀이 대본만 ElevenLabs로 전송됩니다.":
    enabled&&mode==="blocked"?"휴대폰에서 자동 재생이 막혔어요. 아래 버튼을 누르면 현재 문단부터 들을 수 있어요.":"";
  return <>
    <audio ref={media} preload="auto" hidden onTimeUpdate={updateCue} onEnded={finish} onPause={()=>{if(media.current?.paused)setPlaying(false);}}
      onError={()=>{if(wantsVoice.current)captionMode(true);}}
      onLoadedMetadata={()=>{
        const target=seekTarget.current;
        if(target&&target.file===clipIndex.current&&media.current){
          seekTarget.current=null;try{media.current.currentTime=target.time;}catch{}
        }
      }}/>
    <PhotoConsultationTheater kind="face" report={report} consultation={consultation} portrait={portrait} capturedPhoto={capturedPhoto}
      scene={scenes[shown]} index={shown} playing={shown>=0&&visible} audio={playing}
      canStart={false} toggle={()=>go(0)} go={go} onReport={onReport} onComplete={onComplete} advisor={advisor} focusRef={focusRef}
      voiceEnabled={enabled} onMute={request&&onVoiceChange?selectCaption:undefined} onEnable={request&&onVoiceChange?selectVoice:undefined}
      voiceOptions={note||report.faceConsultationStatus==="shortened"?<div className="photo-story-voice-options">
        {report.faceConsultationStatus==="shortened"&&<small>확인된 부분만 짧게 읽어 드립니다.</small>}
        {note&&<small role="status">{note}</small>}
        {request&&sound&&(mode==="blocked"||mode==="unavailable")&&<button type="button" className="photo-story-text-button" onClick={()=>{if(mode==="blocked")playCurrent();else{clipIndex.current=-1;selectVoice();}}}>음성 다시 재생</button>}
      </div>:null}/>
  </>;
}
