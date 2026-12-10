import React,{useEffect,useRef,useState} from "react";
import {faceAdvisors} from "./face-advisors.js";
import {decodeFaceVoice} from "./face-advisor-audio.js";
import {PhotoConsultationPlayer} from "./photo-consultation-player.jsx";
import {PhotoConsultationTheater} from "./photo-consultation-theater.jsx";

const statusText={
  loading:"선택한 상담가의 음성을 준비하고 있습니다.",
  ready:"음성이 준비되었습니다. 상담 시작을 누르면 이어집니다.",
  unavailable:"같은 목소리의 음성을 준비하지 못했습니다. 다른 목소리로 바꾸지 않고 자막으로 읽을 수 있어요."
};

export function FaceAdvisorPlayer({report,consultation,request,portrait,capturedPhoto,sound,onVoiceChange,volume,advisor,onReport,focusRef}){
  const [mode,setMode]=useState(request?"idle":"unavailable"),[shown,setShown]=useState(-1),[playing,setPlaying]=useState(false);
  const [captions,setCaptions]=useState(false);
  const [muted,setMuted]=useState(false);
  const loaded=useRef(null),pending=useRef(null),player=useRef(null),activeClip=useRef(-1),seekOnLoad=useRef(null);
  const current=useRef(0),attempt=useRef(0),resume=useRef(false);
  const profile=faceAdvisors[report.faceAdvisorId];

  useEffect(()=>{
    const media=player.current;
    const pauseHidden=()=>{
      if(document.hidden&&media&&!media.paused){resume.current=true;media.pause();setPlaying(false);}
      else if(!document.hidden&&resume.current)start(current.current,true);
    };
    document.addEventListener("visibilitychange",pauseHidden);
    return ()=>{
      ++attempt.current;pending.current?.abort();
      media?.pause();
      document.removeEventListener("visibilitychange",pauseHidden);
      for(const clip of loaded.current??[])URL.revokeObjectURL(clip.url);
      loaded.current=null;
    };
  },[]);
  useEffect(()=>{
    if(!sound&&playing)useCaptions();
    if(player.current)player.current.volume=Number.isFinite(volume)?Math.min(1,Math.max(0,volume)):1;
  },[sound,volume,playing]);

  function useCaptions(){
    player.current?.pause();pending.current?.abort();++attempt.current;
    activeClip.current=-1;seekOnLoad.current=null;
    resume.current=false;
    setPlaying(false);setMuted(true);setCaptions(true);
  }
  function setVoicePreference(value){
    if(!value){onVoiceChange?.(false);useCaptions();return;}
    if(!request||!onVoiceChange)return;
    onVoiceChange(true);setMuted(false);setCaptions(false);
    setMode(loaded.current?"ready":"idle");
  }
  function locate(index){
    const clips=loaded.current??[];
    for(let file=0;file<clips.length;file++){
      const point=clips[file].points.find(item=>item.index===index);
      if(point)return {file,clip:clips[file],point};
    }
    return null;
  }
  function seek(file,clip,time){
    const media=player.current;
    if(!media)return;
    if(activeClip.current!==file){
      activeClip.current=file;
      seekOnLoad.current={file,time};
      media.src=clip.url;
      media.load();
    }
    media.defaultPlaybackRate=profile.rate;
    media.playbackRate=profile.rate;
    try{media.currentTime=time;}catch{}
  }
  function start(index,resuming=false){
    const found=locate(index),media=player.current;
    if(!found||!media)return;
    if(!resuming||activeClip.current!==found.file)seek(found.file,found.clip,found.point.start);
    current.current=index;resume.current=false;setShown(index);
    if(document.hidden){setMode("ready");return;}
    void media.play().then(()=>{setPlaying(true);setMode("ready");}).catch(()=>useCaptions());
  }
  async function prepare(){
    if(pending.current||mode==="unavailable")return;
    const signal=new AbortController(),token=++attempt.current;
    pending.current=signal;setMode("loading");
    try{
      const {endpoint,orderId,reportProof}=request;
      const response=await fetch(endpoint,{
        method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({orderId,...(reportProof?{reportProof}:{})}),
        signal:AbortSignal.any([signal.signal,AbortSignal.timeout(60000)])
      });
      if(!response.ok)throw Error("face_voice_unavailable");
      const clips=decodeFaceVoice(await response.json(),consultation.scenes.length,report.faceAdvisorId);
      if(token!==attempt.current||signal.signal.aborted)return;
      loaded.current=clips.map(({blob,points})=>({url:URL.createObjectURL(blob),points}));
      setMode("ready");
      start(current.current);
    }catch{
      if(token===attempt.current&&!signal.signal.aborted)useCaptions();
    }finally{if(pending.current===signal)pending.current=null;}
  }
  function updateCue(){
    const media=player.current,clip=loaded.current?.[activeClip.current];
    if(!media||!clip||media.paused||seekOnLoad.current)return;
    const point=clip.points.findLast(cue=>cue.start<=media.currentTime+.025);
    if(point&&current.current!==point.index){current.current=point.index;setShown(point.index);}
  }
  function manualGo(index){
    if(index<0||index>=consultation.scenes.length)return;
    current.current=index;resume.current=false;
    setShown(index);
    if(loaded.current)start(index);
  }
  function toggle(){
    if(!sound){useCaptions();return;}
    if(loaded.current){start(current.current,resume.current);return;}
    if(mode==="idle")void prepare();
    else if(mode==="unavailable")useCaptions();
  }
  function finish(){
    setPlaying(false);
    const next=loaded.current?.[activeClip.current+1]?.points[0];
    if(next)start(next.index);
    else onReport?.();
  }
  useEffect(()=>{
    if(!playing)return;
    const media=player.current;
    let prior=media?.currentTime,lastProgress=performance.now();
    const timer=setInterval(()=>{
      if(!media||document.hidden){lastProgress=performance.now();return;}
      if(media.currentTime!==prior){prior=media.currentTime;lastProgress=performance.now();}
      else if(performance.now()-lastProgress>=12000)useCaptions();
    },1000);
    return()=>clearInterval(timer);
  },[playing]);
  if(captions)return <PhotoConsultationPlayer kind="face" report={report} consultation={{...consultation,welcome:[]}} portrait={portrait}
    capturedPhoto={capturedPhoto} theater sound={false} onVoiceChange={request&&onVoiceChange?setVoicePreference:undefined} onSceneChange={i=>{current.current=i;}} autoStart startIndex={current.current} advisor={advisor} onReport={onReport} focusRef={focusRef}/>;

  return <>
    <audio ref={player} preload="auto" hidden onTimeUpdate={updateCue} onEnded={finish}
      onLoadedMetadata={()=>{
        const next=seekOnLoad.current;
        if(next&&next.file===activeClip.current&&player.current){
          seekOnLoad.current=null;
          try{player.current.currentTime=next.time;}catch{}
        }
      }}
      onPause={()=>setPlaying(false)}
      onError={()=>useCaptions()}/>
    <PhotoConsultationTheater kind="face" report={report} consultation={consultation} portrait={portrait} capturedPhoto={capturedPhoto}
      scene={consultation.scenes[shown]} index={shown} playing={playing} audio={playing}
      toggle={toggle} go={manualGo} onReport={onReport} advisor={advisor} focusRef={focusRef} voiceEnabled={sound&&!muted} onMute={()=>setVoicePreference(false)} onEnable={request&&onVoiceChange?()=>setVoicePreference(true):undefined}
      voiceOptions={<div className="photo-story-voice-options">
        {report.faceConsultationStatus==="shortened"&&<small role="status">{'\ud655\uc778\ub41c \ubd80\ubd84\ub9cc \uc9e7\uac8c \uc77d\uc5b4 \ub4dc\ub9bd\ub2c8\ub2e4.'}</small>}
        {mode==="idle"||mode==="ready"&&!playing?<small>{sound?advisor+"의 목소리로 읽습니다. 상담을 시작하면 이미 완성된 대본만 ElevenLabs에 전달됩니다.": "음향이 꺼져 있어 자막으로 읽을 수 있습니다."}</small>:
          <small role="status">{(!playing||mode!=="ready")&&statusText[mode]}</small>}
        {!playing&&<button type="button" className="photo-story-text-button" onClick={useCaptions}>자막으로 보기</button>}
      </div>}/>
  </>;
}
