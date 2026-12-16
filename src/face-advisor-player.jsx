import React,{useEffect,useRef,useState} from "react";
import {faceAdvisors} from "./face-advisors.js";
import {decodeFaceVoice} from "./face-advisor-audio.js";
import {PhotoConsultationTheater} from "./photo-consultation-theater.jsx";
import {photoStoryCaptionSchedule} from "./photo-stage-cues.js";
import {speakPhotoNarration} from "./photo-narration-voice.js";

const playbackStartLimitMs=10000;

export function FaceAdvisorPlayer({report,consultation,request,portrait,capturedPhoto,sound,onVoiceChange,volume,advisor,onReport,onComplete=onReport,focusRef}){
  const [shown,setShown]=useState(0),[playing,setPlaying]=useState(false),[mode,setMode]=useState(request?"idle":"unavailable");
  const [reason,setReason]=useState(""),[slow,setSlow]=useState(false);
  const [captionOnly,setCaptionOnly]=useState(false),[voiceStarted,setVoiceStarted]=useState(false),[visible,setVisible]=useState(()=>!document.hidden);
  const media=useRef(null),loaded=useRef([]),pending=useRef(null),clipIndex=useRef(-1),seekTarget=useRef(null);
  const cueStart=useRef(null),deviceVoice=useRef(false),localTimer=useRef(null);
  const active=useRef(0),run=useRef(0),startup=useRef(null),wantsVoice=useRef(sound),callbacks=useRef({});
  const {scenes}=consultation,profile=faceAdvisors[report.faceAdvisorId];
  const enabled=Boolean(sound&&!captionOnly);
  const holdForVoice=enabled&&!voiceStarted;
  const voiceRequestKey=request?request.endpoint+":"+request.orderId:"";
  callbacks.current={prepare,onComplete,resume:()=>{
    if(!wantsVoice.current||mode==="blocked"||mode==="unavailable")return;
    if(deviceVoice.current)playLocal();else if(loaded.current.length)playCurrent({resume:true});else if(mode==="idle")void prepare();
  }};
  function move(index){active.current=index;setShown(index);}
  function stopAudio(){
    run.current++;clearTimeout(startup.current);startup.current=null;clearTimeout(localTimer.current);localTimer.current=null;
    if(deviceVoice.current)window.speechSynthesis?.cancel();
    media.current?.pause();setPlaying(false);
  }
  function voiceUnavailable(code="playback"){
    stopAudio();deviceVoice.current=false;setVoiceStarted(false);setReason(code);setMode("unavailable");
  }
  function playLocal(){
    if(!wantsVoice.current||document.hidden||!scenes[active.current])return;
    stopAudio();deviceVoice.current=true;setPlaying(false);setVoiceStarted(false);setMode("device-loading");
    const token=run.current, index=active.current, scene=scenes[index];
    const current=()=>token===run.current&&deviceVoice.current&&wantsVoice.current&&!document.hidden;
    const fail=()=>{if(current())voiceUnavailable("device");};
    localTimer.current=setTimeout(fail,6500);
    let started=false;
    const submitted=speakPhotoNarration(scene.text,profile?.rate??.92,()=>{
      if(!current())return;
      if(!started){fail();return;}
      clearTimeout(localTimer.current);setPlaying(false);
      if(index+1===scenes.length){deviceVoice.current=false;callbacks.current.onComplete?.();return;}
      move(index+1);localTimer.current=setTimeout(()=>{if(current())playLocal();},250);
    },Number.isFinite(volume)?volume:.9,{onStart:()=>{
      if(!current())return;
      started=true;clearTimeout(localTimer.current);setVoiceStarted(true);setPlaying(true);setMode("device");
      localTimer.current=setTimeout(fail,Math.max(14000,Array.from(scene.text).length*350));
    },onError:fail});
    if(!submitted)fail();
  }
  function useDeviceVoice(){
    pending.current?.abort();pending.current=null;
    wantsVoice.current=true;setCaptionOnly(false);onVoiceChange?.(true);playLocal();
  }
  function captionMode(){
    wantsVoice.current=false;stopAudio();
    pending.current?.abort();pending.current=null;deviceVoice.current=false;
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
    if(!el||!found||document.hidden||!wantsVoice.current)return;
    if(deviceVoice.current){stopAudio();deviceVoice.current=false;}
    const token=++run.current;
    if(!resume||clipIndex.current!==found.file){
      cueStart.current=found.point.start;setVoiceStarted(false);
      if(clipIndex.current!==found.file){
        clipIndex.current=found.file;seekTarget.current={file:found.file,time:found.point.start};
        el.src=found.clip.url;el.load();
      }else if(el.readyState===0)seekTarget.current={file:found.file,time:found.point.start};
      try{el.currentTime=found.point.start;}catch{}
    }
    el.defaultPlaybackRate=profile?.rate??.92;el.playbackRate=profile?.rate??.92;
    clearTimeout(startup.current);
    // play() can leave paused=false without resolving when the decoder/network
    // is stuck. Fall back even before the running-media watchdog can start.
    startup.current=setTimeout(()=>{
      if(token===run.current&&wantsVoice.current&&!document.hidden)voiceUnavailable();
    },playbackStartLimitMs);
    void el.play().then(()=>{
      if(token!==run.current)return;
      if(document.hidden||!wantsVoice.current){el.pause();return;}
      setPlaying(true);setMode("ready");
    }).catch(error=>{
      if(token!==run.current||document.hidden||!wantsVoice.current)return;
      clearTimeout(startup.current);startup.current=null;
      if(error?.name==="NotAllowedError"){setMode("blocked");setPlaying(false);}
      else voiceUnavailable();
    });
  }
  async function prepare(){
    if(pending.current||!wantsVoice.current||document.hidden)return;
    if(!request){setReason("missing");setMode("unavailable");return;}
    if(loaded.current.length){playCurrent();return;}
    const operation=new AbortController();
    pending.current=operation;setMode("loading");setSlow(false);
    const slowHint=setTimeout(()=>{if(pending.current===operation)setSlow(true);},12000);
    const timeout=setTimeout(()=>operation.abort(),60000);
    try{
      const {endpoint,orderId,reportProof}=request;
      const response=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({orderId,...(reportProof?{reportProof}:{})}),signal:operation.signal});
      if(!response.ok){
        const code=(await response.json().catch(()=>null))?.code;
        throw Error(typeof code==="string"&&/^face_voice_[a-z_]+$/.test(code)?code:"face_voice_http_"+response.status);
      }
      const parts=decodeFaceVoice(await response.json(),scenes.length,report.faceAdvisorId);
      if(pending.current!==operation||operation.signal.aborted||!wantsVoice.current)return;
      loaded.current=parts.map(({blob,points})=>({url:URL.createObjectURL(blob),points}));
      setMode("ready");
      playCurrent();
    }catch(error){
      if(pending.current===operation&&wantsVoice.current)voiceUnavailable(error?.message??"provider");
    }finally{
      clearTimeout(timeout);clearTimeout(slowHint);if(pending.current===operation)pending.current=null;
    }
  }
  function selectCaption(){
    captionMode();onVoiceChange?.(false);
  }
  function selectVoice(){
    if(!onVoiceChange)return;
    wantsVoice.current=true;setCaptionOnly(false);onVoiceChange(true);
    setMode(loaded.current.length?"ready":"idle");
    if(active.current>=0)void prepare();
  }
  function go(index){
    if(index<0||index>=scenes.length)return;
    move(index);
    if(wantsVoice.current&&deviceVoice.current){playLocal();return;}
    if(wantsVoice.current&&request&&mode!=="blocked"&&mode!=="unavailable"){if(loaded.current.length)playCurrent();else void prepare();}
  }
  useEffect(()=>{
    const el=media.current;
    const visibility=()=>{
      setVisible(!document.hidden);
      if(document.hidden)stopAudio();
      else callbacks.current.resume();
    };
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      clearTimeout(startup.current);clearTimeout(localTimer.current);run.current++;pending.current?.abort();pending.current=null;el?.pause();
      if(deviceVoice.current)window.speechSynthesis?.cancel();
      document.removeEventListener("visibilitychange",visibility);
      for(const clip of loaded.current)URL.revokeObjectURL(clip.url);
      loaded.current=[];
    };
  },[]);
  useEffect(()=>{
    // Wait one task so transient mounts do not generate a second voice.
    const kickoff=setTimeout(()=>{if(wantsVoice.current&&!deviceVoice.current)void callbacks.current.prepare();},0);
    return ()=>clearTimeout(kickoff);
  },[voiceRequestKey]);
  useEffect(()=>{
    if(!sound&&wantsVoice.current)captionMode();
    if(media.current)media.current.volume=Number.isFinite(volume)?Math.min(1,Math.max(0,volume)):1;
  },[sound,volume]);
  useEffect(()=>{
    // In voice mode only media cue events may advance the scene. Pending
    // generation and mobile autoplay blocks must never consume unread scenes.
    if(enabled||shown<0||playing||!visible)return;
    const scene=scenes[shown];
    if(!scene)return;
    const plan=photoStoryCaptionSchedule(scenes,consultation.readingTargetMs);
    const delay=plan?.[shown]??Math.min(45000,Math.max(3800,Array.from(scene.text).length*150));
    const t=setTimeout(()=>{
      if(document.hidden||active.current!==shown||!media.current?.paused||wantsVoice.current)return;
      if(shown+1<scenes.length)move(shown+1);
      else callbacks.current.onComplete?.();
    },delay);
    return()=>clearTimeout(t);
  },[enabled,shown,playing,visible,request,scenes,consultation.readingTargetMs]);
  useEffect(()=>{
    if(!playing||deviceVoice.current)return;
    const el=media.current;
    let prior=el?.currentTime,lastProgress=performance.now();
    const timer=setInterval(()=>{
      if(!el||document.hidden)return;
      if(el.currentTime!==prior){prior=el.currentTime;lastProgress=performance.now();}
      else if(performance.now()-lastProgress>=12000)voiceUnavailable();
    },1000);
    return()=>clearInterval(timer);
  },[playing]);
  function updateCue(){
    const el=media.current,clip=loaded.current[clipIndex.current];
    if(!el||!clip||el.paused||el.seeking||seekTarget.current||!wantsVoice.current)return;
    if(cueStart.current!==null){
      if(el.currentTime<=cueStart.current+.03)return;
      cueStart.current=null;setVoiceStarted(true);
    }
    clearTimeout(startup.current);startup.current=null;
    const point=clip.points.findLast(cue=>cue.start<=el.currentTime+.025);
    if(point&&active.current!==point.index)move(point.index);
  }
  function finish(){
    // An already-queued ended event can fire after a skip loads/seeks a
    // different cue. Advance only if the current element actually ended.
    if(!wantsVoice.current||!media.current?.ended||media.current.seeking||startup.current!==null||seekTarget.current)return;
    setPlaying(false);
    const next=loaded.current[clipIndex.current+1]?.points[0];
    if(next){move(next.index);playCurrent();}
    else onComplete?.();
  }
  const cloudRetryable=request&&!["missing","face_voice_http_403","face_voice_http_404","face_voice_daily_limit","face_voice_disabled","face_voice_already_requested","face_voice_no_script","face_voice_unusable_script","face_voice_wrong_profile"].includes(reason);
  const note=enabled&&mode==="unavailable"?(reason==="device"?"이 기기의 한국어 읽기 음성을 시작하지 못했어요. 기기 설정을 확인하거나 자막으로 이어갈 수 있어요.":
    "선택한 상담가 음성을 재생하지 못했어요. 다시 시도하거나 기기 기본 음성, 자막을 선택해 주세요."):
    enabled&&mode==="device"?"기기 기본 한국어 음성으로 읽고 있어요. 상담가 음성과는 다릅니다.":
    enabled&&mode==="loading"?(slow?"상담가 음성 준비가 길어지고 있어요. 기다리거나 기기 기본 음성으로 들을 수 있어요.":"상담가 음성을 준비 중이에요. 음성 생성에는 풀이 대본만 ElevenLabs로 전송됩니다."):
    enabled&&mode==="blocked"?"휴대폰에서 자동 재생이 멈췄어요. 아래 버튼을 누르면 이 장부터 들을 수 있어요.":
    holdForVoice?"상담 음성을 준비하고 있어요. 음성이 시작되면 첫 장면과 자막이 함께 나와요.":"";
  return <>
    <audio ref={media} preload="auto" hidden onTimeUpdate={updateCue} onEnded={finish} onPause={()=>{if(media.current?.paused)setPlaying(false);}}
      onError={()=>{if(wantsVoice.current)voiceUnavailable();}}
      onLoadedMetadata={()=>{
        const target=seekTarget.current;
        if(target&&target.file===clipIndex.current&&media.current){
          seekTarget.current=null;try{media.current.currentTime=target.time;}catch{}
        }
      }}/>
    <PhotoConsultationTheater kind="face" report={report} consultation={consultation} portrait={portrait} capturedPhoto={capturedPhoto}
      scene={holdForVoice?undefined:scenes[shown]} index={holdForVoice?-1:shown}
      holdForVoice={holdForVoice} playing={!holdForVoice&&shown>=0&&visible} audio={!holdForVoice&&playing}
      canStart={false} toggle={()=>go(0)} go={go} onReport={onReport} onComplete={onComplete} advisor={advisor} focusRef={focusRef}
      voiceEnabled={enabled} onMute={onVoiceChange?selectCaption:undefined} onEnable={onVoiceChange?selectVoice:undefined}
      voiceOptions={note||report.faceConsultationStatus==="shortened"?<div className="photo-story-voice-options">
        {report.faceConsultationStatus==="shortened"&&<small>확인된 부분만 짧게 읽어 드립니다.</small>}
        {note&&<small role="status">{note}</small>}
        {sound&&(mode==="blocked"||mode==="unavailable"&&cloudRetryable)&&<button type="button" className="photo-story-text-button" onClick={()=>{if(mode==="blocked")playCurrent();else{clipIndex.current=-1;setMode("idle");void prepare();}}}>음성 다시 재생</button>}
        {enabled&&(mode==="blocked"||mode==="unavailable"||mode==="loading"&&slow)&&<button type="button" className="photo-story-text-button" onClick={useDeviceVoice}>기기 기본 음성으로 듣기</button>}
        {enabled&&(mode==="blocked"||mode==="unavailable"||mode==="loading"&&slow)&&<button type="button" className="photo-story-text-button" onClick={selectCaption}>자막으로 계속</button>}
      </div>:null}/>
  </>;
}
