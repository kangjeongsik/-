import {StageClock} from "./stage-clock.jsx";
import React,{useEffect,useRef,useState} from "react";
import {primeFaceVoiceOutput,releaseFaceVoiceOutput} from "./face-voice-output.js";
import {faceAdvisors} from "./face-advisors.js";
import {decodeFaceVoice} from "./face-advisor-audio.js";
import {PhotoConsultationTheater} from "./photo-consultation-theater.jsx";
import {photoStoryCaptionSchedule} from "./photo-stage-cues.js";
import {faceCaptionAt} from "./face-caption-clock.js";
import {speakPhotoNarration} from "./photo-narration-voice.js";

import {firstSpeech,followOnset,topicDue} from "./face-onset.js";
import {faceFirstPaint} from "./face-first-paint.js";

const playbackStartLimitMs=10000;
const unexpectedPauseGraceMs=700;

export function FaceAdvisorPlayer({report,consultation,request,voiceOutput,portrait,capturedPhoto,sound,onVoiceChange,volume,advisor,onReport,onVoiceUnavailableReport=onReport,onComplete=onReport,onPlaybackComplete=onComplete,focusRef}){
  const [shown,setShown]=useState(0),[playing,setPlaying]=useState(false),[mode,setMode]=useState(request?"idle":"unavailable");
  const [captionFrame,setCaptionFrame]=useState(null);
  const [reason,setReason]=useState(""),[slow,setSlow]=useState(false);
  const [captionOnly,setCaptionOnly]=useState(false),[voiceStarted,setVoiceStarted]=useState(false),[visible,setVisible]=useState(()=>!document.hidden);
  const media=useRef(null),sharedHost=useRef(null),eventHandlers=useRef({}),loaded=useRef([]),pending=useRef(null),clipIndex=useRef(-1),seekTarget=useRef(null);
  const recoveryUsed=useRef(new Set()),recovering=useRef(false),cueStart=useRef(null),deviceVoice=useRef(false),localTimer=useRef(null);
  const active=useRef(0),run=useRef(0),startup=useRef(null),wantsVoice=useRef(sound),callbacks=useRef({});
  const confirmedRun=useRef(null), pauseRecovery=useRef(null);
  const {scenes}=consultation,profile=faceAdvisors[report.faceAdvisorId];
  const enabled=Boolean(sound&&!captionOnly);
  const voiceUnavailableMode=mode==="unavailable";
  const theater=useRef(null),firstCheck=useRef(null);
  const [firstLine,setFirstLine]=useState(null);
  const presented=enabled&&shown===firstLine?.index&&firstLine.token===run.current;
  const preview=visible&&presented&&!voiceStarted;
  const holdForVoice=enabled&&!voiceStarted&&!preview;
  const voiceRequestKey=request?request.endpoint+":"+request.orderId:"";
  callbacks.current={prepare,onComplete:onPlaybackComplete,resume:()=>{
    if(!wantsVoice.current||mode==="blocked"||mode==="unavailable")return;
    if(deviceVoice.current)playLocal();else if(loaded.current.length)playCurrent({resume:true});else if(mode==="idle")void prepare();
  }};
  function move(index){active.current=index;setShown(index);}
  function presentCaption(index,point,seconds){
    const frame=faceCaptionAt(scenes[index]?.text,point,seconds);
    if(frame)setCaptionFrame(old=>old?.index===index&&old.page===frame.page&&old.raw===frame.raw&&old.timing===frame.timing?old:{...frame,index});
  }
  useEffect(()=>{
    if(!presented||!visible||!firstLine.at||!media.current)return;
    const {token,index,at}=firstLine;
    return followOnset(media.current,at,
      ()=>!document.hidden&&wantsVoice.current&&run.current===token&&active.current===index,
      (reached,near)=>setFirstLine(prev=>{
        if(prev?.token!==token)return prev;
        const pendingTitle=prev.pendingTitle&&!near;
        return prev.waiting===reached||pendingTitle!==prev.pendingTitle?
          {...prev,waiting:!reached,pendingTitle}:prev;
      }));
  },[presented,visible,firstLine?.token]);
  function stopAudio(){
    firstCheck.current?.abort();run.current++;confirmedRun.current=null;clearTimeout(pauseRecovery.current);pauseRecovery.current=null;
    clearTimeout(startup.current);startup.current=null;clearTimeout(localTimer.current);localTimer.current=null;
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
      setVoiceStarted(false);move(index+1);localTimer.current=setTimeout(()=>{if(current())playLocal();},250);
    },Number.isFinite(volume)?volume:.9,{onStart:()=>{
      if(!current())return;
      started=true;presentCaption(index,{start:0,end:1},0);clearTimeout(localTimer.current);setVoiceStarted(true);setPlaying(true);setMode("device");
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
  function recoverCurrent(){
    if(recovering.current||document.hidden||!wantsVoice.current)return;
    const found=locate(active.current),el=media.current;
    const key="media:"+active.current;
    if(!found||!el||recoveryUsed.current.has(key)){voiceUnavailable();return;}
    recoveryUsed.current.add(key);recovering.current=true;
    const position=clipIndex.current===found.file?el.currentTime:NaN;
    const restartAt=Number.isFinite(position)&&position>=found.point.start&&position<found.point.end
      ?Math.max(found.point.start,position-.12):found.point.start;
    stopAudio();setMode("loading");setVoiceStarted(false);
    const token=run.current;clipIndex.current=-1;
    setTimeout(()=>{
      recovering.current=false;
      if(token===run.current&&wantsVoice.current&&!document.hidden)playCurrent({restartAt});
    },360);
  }
  function playCurrent({resume=false,restartAt}={}){
    const el=media.current,found=locate(active.current);
    if(!el||!found||document.hidden||!wantsVoice.current)return;
    if(deviceVoice.current){stopAudio();deviceVoice.current=false;}
    firstCheck.current?.abort();
    const token=++run.current;
    confirmedRun.current=null;clearTimeout(pauseRecovery.current);pauseRecovery.current=null;
    const index=active.current;
    const fileChange=clipIndex.current!==found.file;
    if(!resume||fileChange){
      const start=restartAt??found.point.start;cueStart.current=start;setVoiceStarted(false);
      if(clipIndex.current!==found.file){
        clipIndex.current=found.file;seekTarget.current={file:found.file,time:start};
        el.src=found.clip.url;el.load();
      }else if(el.readyState===0)seekTarget.current={file:found.file,time:start};
      try{el.currentTime=start;}catch{}
    }
    el.defaultPlaybackRate=profile?.rate??.92;el.playbackRate=profile?.rate??.92;
    clearTimeout(startup.current);
    // play() can leave paused=false without resolving when the decoder/network
    // is stuck. Fall back even before the running-media watchdog can start.
    startup.current=setTimeout(()=>{
      if(token===run.current&&wantsVoice.current&&!document.hidden)recoverCurrent();
    },playbackStartLimitMs);
    const start=async()=>{
      // Each independent clip needs its own painted caption. Continuous cues
      // within one playing file still advance exclusively from currentTime.
      if(fileChange||(index===0&&!resume)||(resume&&(cueStart.current!==null||firstLine?.waiting))){
        const check=new AbortController();
        firstCheck.current=check;
        const current=()=>token===run.current&&active.current===index&&wantsVoice.current&&media.current===el&&clipIndex.current===found.file;
        const at=await firstSpeech(found.clip,found.point,scenes[index].text);
        if(!current()||document.hidden||check.signal.aborted)return;
        const ready=await faceFirstPaint(el,theater.current,token,check.signal,current,()=>{
          presentCaption(index,found.point,el.currentTime);
          // Keep the painted stage and speaker. Defer each new clip topic
          // when the clip has a measured lead and playback is still before the topic.
          const pendingTitle=!topicDue(el.currentTime,at)&&
            !(resume&&!fileChange&&firstLine?.index===index&&!firstLine.pendingTitle);
          setFirstLine({token,index,at,waiting:el.currentTime<at,pendingTitle});
        });
        if(!current()||document.hidden||check.signal.aborted)return;
        if(!ready)throw Error("face_caption_unavailable");
      }
      return el.play();
    };
    void start().then(()=>{
      if(token!==run.current)return;
      if(document.hidden||!wantsVoice.current){el.pause();return;}
      setPlaying(true);setMode("ready");
    }).catch(error=>{
      if(token!==run.current||document.hidden||!wantsVoice.current)return;
      clearTimeout(startup.current);startup.current=null;
      if(error?.name==="NotAllowedError"&&!recoveryUsed.current.has(active.current)){
        recoveryUsed.current.add(active.current);
        setMode("loading");setPlaying(false);
        setTimeout(()=>{if(token===run.current&&wantsVoice.current&&!document.hidden)playCurrent({resume:true});},360);
      }
      else if(error?.name==="NotAllowedError")voiceUnavailable();
      else recoverCurrent();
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
      loaded.current=parts.map(({blob,points})=>({url:URL.createObjectURL(blob),points,blob}));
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
    if(!loaded.current.length&&media.current)primeFaceVoiceOutput(media.current);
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
    if(!voiceOutput)return;
    const el=voiceOutput;
    el.hidden=true;media.current=el;sharedHost.current?.append(el);
    const bindings=Object.keys(eventHandlers.current).map(type=>[type,()=>eventHandlers.current[type]?.()]);
    for(const [type,fn] of bindings)el.addEventListener(type,fn);
    return ()=>{
      for(const [type,fn] of bindings)el.removeEventListener(type,fn);
      releaseFaceVoiceOutput(el);el.remove();if(media.current===el)media.current=null;
    };
  },[voiceOutput]);
  useEffect(()=>{
    const el=media.current;
    const visibility=()=>{
      setVisible(!document.hidden);
      if(document.hidden)stopAudio();
      else callbacks.current.resume();
    };
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      firstCheck.current?.abort();clearTimeout(startup.current);clearTimeout(localTimer.current);clearTimeout(pauseRecovery.current);confirmedRun.current=null;run.current++;pending.current?.abort();pending.current=null;el?.pause();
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
    const began=performance.now();
    const tick=()=>{if(!document.hidden&&active.current===shown&&!wantsVoice.current)
      presentCaption(shown,{start:0,end:delay/1000},(performance.now()-began)/1000);};
    tick();const captions=setInterval(tick,120);
    const t=setTimeout(()=>{
      if(document.hidden||active.current!==shown||!media.current?.paused||wantsVoice.current)return;
      if(shown+1<scenes.length)move(shown+1);
      else callbacks.current.onComplete?.();
    },delay);
    return()=>{clearTimeout(t);clearInterval(captions);};
  },[enabled,shown,playing,visible,request,scenes,consultation.readingTargetMs]);
  useEffect(()=>{
    if(!playing||!deviceVoice.current||!visible)return;
    const began=performance.now(),duration=Math.max(4,Array.from(scenes[shown]?.text??"").length*.19);
    const tick=()=>{if(!document.hidden&&active.current===shown&&deviceVoice.current)
      presentCaption(shown,{start:0,end:duration},(performance.now()-began)/1000);};
    tick();const timer=setInterval(tick,120);return()=>clearInterval(timer);
  },[shown,playing,visible,mode,scenes]);
  useEffect(()=>{
    if(!playing||deviceVoice.current)return;
    const el=media.current;
    let prior=el?.currentTime,lastProgress=performance.now();
    const timer=setInterval(()=>{
      if(!el||document.hidden)return;
      if(el.currentTime!==prior){prior=el.currentTime;lastProgress=performance.now();}
      else if(performance.now()-lastProgress>=12000)recoverCurrent();
    },1000);
    return()=>clearInterval(timer);
  },[playing]);
  // Sample the media clock at onset and across the final 500 ms. A short
  // final caption may fall entirely between timeupdate and ended.
  useEffect(()=>{
    if(!playing||!visible||deviceVoice.current)return;
    const token=run.current;
    let timer;
    function poll(){
      if(token!==run.current||document.hidden)return;
      const el=media.current,clip=loaded.current[clipIndex.current];
      if(!el||el.ended||el.paused||!clip)return;
      const last=clip.points.at(-1);
      if(voiceStarted&&last?.index!==scenes.length-1)return;
      const left=last?.end-el.currentTime;
      if(cueStart.current!==null||left<=.5)updateCue();
      timer=setTimeout(poll,voiceStarted&&left>.5?Math.min(500,Math.max(32,(left-.5)*1000/Math.max(1,el.playbackRate))):32);
    }
    poll();
    return()=>clearTimeout(timer);
  },[playing,voiceStarted,visible,shown,mode]);
  function updateCue(){
    const el=media.current,clip=loaded.current[clipIndex.current];
    if(!el||!clip||el.paused||el.seeking||seekTarget.current||!wantsVoice.current)return;
    if(cueStart.current!==null){
      if(el.currentTime<=cueStart.current+.03)return;
      cueStart.current=null;setVoiceStarted(true);
    }
    clearTimeout(startup.current);startup.current=null;
    confirmedRun.current=run.current;clearTimeout(pauseRecovery.current);pauseRecovery.current=null;
    setPlaying(true);
    const point=clip.points.findLast(cue=>cue.start<=el.currentTime);
    if(point){if(active.current!==point.index)move(point.index);presentCaption(point.index,point,el.currentTime);}
  }
  function handlePause(){
    const el=media.current,token=run.current,file=clipIndex.current;
    if(!el?.paused)return;
    setPlaying(false);
    // A system pause need not dispatch an error; the running-media watchdog
    // stops after pause. Only an already advancing clip may recover here.
    if(confirmedRun.current!==token||document.hidden||!wantsVoice.current||el.ended
      ||el.seeking||seekTarget.current||recovering.current||deviceVoice.current||pauseRecovery.current!==null)return;
    pauseRecovery.current=setTimeout(()=>{
      pauseRecovery.current=null;
      if(token===run.current&&clipIndex.current===file&&media.current===el&&el.paused
        &&!el.ended&&!el.seeking&&!document.hidden&&wantsVoice.current)recoverCurrent();
    },unexpectedPauseGraceMs);
  }
  function finish(){
    // An already-queued ended event can fire after a skip loads/seeks a
    // different cue. Advance only if the current element actually ended.
    if(!loaded.current[clipIndex.current]||!wantsVoice.current||!media.current?.ended||media.current.seeking||startup.current!==null||seekTarget.current)return;
    confirmedRun.current=null;clearTimeout(pauseRecovery.current);pauseRecovery.current=null;
    setPlaying(false);
    const next=loaded.current[clipIndex.current+1]?.points[0];
    if(next){move(next.index);playCurrent();}
    else onPlaybackComplete?.();
  }
  const note=enabled&&mode==="unavailable"?"보미 음성이 시작되지 않았어요. 상담은 자막이나 리포트로 계속 볼 수 있어요.":
    enabled&&mode==="device"?"기기 기본 한국어 음성으로 읽고 있어요. 상담가 음성과는 다릅니다.":
    enabled&&mode==="loading"?(slow?"상담가 음성 준비가 길어지고 있어요. 음성이 준비되면 자동으로 시작합니다.":"상담가 음성을 준비 중이에요. 음성 생성에는 풀이 대본만 ElevenLabs로 전송됩니다."):
    enabled&&mode==="blocked"?"상담 음성을 다시 연결하고 있어요.":
    holdForVoice?"상담 음성을 준비하고 있어요. 음성이 시작되면 첫 장면과 자막이 함께 나와요.":"";
  eventHandlers.current={timeupdate:updateCue,ended:finish,pause:handlePause,
    canplay:()=>eventHandlers.current.loadedmetadata?.(),
    error:()=>{if(loaded.current[clipIndex.current]&&wantsVoice.current)recoverCurrent();},loadedmetadata:()=>{
        const target=seekTarget.current;
        if(target&&target.file===clipIndex.current&&media.current){
          seekTarget.current=null;try{media.current.currentTime=target.time;}catch{}
        }
      }};
  return <>
    {voiceUnavailableMode&&visible&&<StageClock kind={6} onElapsed={selectCaption}/>}
    {voiceOutput?<span hidden ref={sharedHost}/>:<audio ref={media} preload="auto" hidden onTimeUpdate={updateCue} onEnded={finish}
      onPause={eventHandlers.current.pause} onCanPlay={eventHandlers.current.canplay} onError={eventHandlers.current.error} onLoadedMetadata={eventHandlers.current.loadedmetadata}/>}
    <PhotoConsultationTheater faceRoot={theater} pendingTitle={presented&&firstLine.pendingTitle} firstLine={presented?firstLine.token:undefined} waitingForSpeech={presented&&firstLine.waiting} kind="face" report={report} consultation={consultation} portrait={portrait} capturedPhoto={capturedPhoto}
      scene={holdForVoice?undefined:scenes[shown]} index={holdForVoice?-1:shown}
      stableFaceCaptions captionFrame={captionFrame} holdForVoice={holdForVoice} voiceUnavailable={voiceUnavailableMode} playing={!preview&&!holdForVoice&&!voiceUnavailableMode&&shown>=0&&visible} audio={!holdForVoice&&playing}
      canStart={false} toggle={()=>go(0)} go={go} onReport={voiceUnavailableMode?onVoiceUnavailableReport:onReport} onComplete={voiceUnavailableMode?onVoiceUnavailableReport:onComplete} advisor={advisor} focusRef={focusRef}
      voiceEnabled={enabled} onMute={onVoiceChange?selectCaption:undefined} onEnable={onVoiceChange?selectVoice:undefined}
      voiceOptions={note||report.faceConsultationStatus==="shortened"?<div className="photo-story-voice-options">
        {report.faceConsultationStatus==="shortened"&&<small>확인된 부분만 짧게 읽어 드립니다.</small>}
        {note&&<small role="status">{note}</small>}
      </div>:null}/>
  </>;
}
