import React,{useEffect,useMemo,useRef,useState} from "react";
import {PhotoAtlas} from "./photo-atlas";
import {PhotoConsultationTheater} from "./photo-consultation-theater";
import {photoStoryCaptionSchedule,photoStoryPause,photoStoryPlayback} from "./photo-stage-cues";
import {palmSpeech} from "./palm-speech.js";
import {localPhotoVoices} from "./photo-narration-voice.js";
import "./photo-consultation-player.css";
import {ConsultationSkip,NarrationMute} from "./consultation-playback-controls.jsx";

export function PhotoConsultationPlayer({portrait,capturedPhoto,kind,report,consultation,speak,stop,sound,onVoiceChange,onSceneChange,theater=false,onReport,onComplete,sample,focusRef,advisor,faceNotice="",autoStart=false,startIndex=0,choicePaused=false,onNaturalCue}){
  const [index,setIndex]=useState(startIndex),[playing,setPlaying]=useState(autoStart||Boolean(faceNotice)),[audio,setAudio]=useState(false);
  const [muted,setMuted]=useState(false),[voiceFailed,setVoiceFailed]=useState(false);
  const retryCurrent=useRef(null);
  const voiceEnabled=sound&&!muted;
  const mute=()=>{voice.current.stop?.();setMuted(true);onVoiceChange?.(false);};
  const enable=onVoiceChange?()=>{onVoiceChange(true);setMuted(false);}:undefined;
  const [started,setStarted]=useState(autoStart||Boolean(faceNotice)),[shown,setShown]=useState(autoStart||faceNotice?startIndex:null);
  const [voices,setVoices]=useState([]),[chosen,setChosen]=useState(undefined);
  const voice=useRef({speak,stop,onReport,onComplete});
  voice.current={speak,stop,onReport,onComplete,onNaturalCue};
  useEffect(()=>{
    if(!theater||!window.speechSynthesis)return;
    const synth=window.speechSynthesis;
    const load=()=>setVoices(localPhotoVoices(synth.getVoices()));
    load();
    synth.addEventListener("voiceschanged",load);
    return()=>synth.removeEventListener("voiceschanged",load);
  },[theater]);
  const playback=useMemo(()=>theater&&!faceNotice?photoStoryPlayback(kind,consultation):consultation,[kind,theater,consultation,faceNotice]);
  const captionSchedule=useMemo(()=>theater?photoStoryCaptionSchedule(playback.scenes,playback.readingTargetMs):null,
    [theater,playback]);
  const scene=playback.scenes[index];
  useEffect(()=>{onSceneChange?.(index);},[index,onSceneChange]);
  const last=index===playback.scenes.length-1;
  useEffect(()=>{
    if(!playing||!scene||choicePaused)return;
    let active=true,waiting,guard,submitted=false,voiceStarted=false,settled=false;
    const advance=delay=>{
      if(!active||waiting!==undefined)return;
      waiting=setTimeout(()=>{
        if(last){setPlaying(false);if(theater)(voice.current.onComplete??voice.current.onReport)?.();}
        else {voice.current.onNaturalCue?.(playback.scenes[index+1],index+1);setIndex(index+1);}
      },delay);
    };
    const opening=index===0||scene.label!==playback.scenes[index-1].label;
    const readingMs=Math.min(45000,Math.max(3200,Array.from(scene.text).length*230));
    const finishSpeech=()=>{
      if(!active||settled)return;
      if(!voiceStarted){fallback();return;}
      settled=true;
      clearTimeout(guard);
      advance(theater&&!scene.paragraph?photoStoryPause(scene,opening,true):scene.pause);
    };
    const fallback=()=>{
      if(!active||settled)return;
      settled=true;
      clearTimeout(guard);
      if(submitted)voice.current.stop?.();
      if(voiceEnabled&&chosen!=="")setVoiceFailed(true);
      setShown(index);setAudio(false);
      advance(theater?(kind==="face"?captionSchedule?.[index]:undefined)??(scene.paragraph?Math.min(45000,Math.max(7500,Array.from(scene.text).length*150)):captionSchedule?.[index]??photoStoryPause(scene,opening,false)):readingMs);
    };
    const voiceBegan=()=>{
      if(!active||settled)return;
      voiceStarted=true;
      setShown(index);setAudio(true);
      clearTimeout(guard);
      guard=setTimeout(fallback,readingMs+9000);
    };
    const attempt=()=>{
      clearTimeout(waiting);waiting=undefined;clearTimeout(guard);settled=false;voiceStarted=false;submitted=false;
      setShown(index);setAudio(false);setVoiceFailed(false);
      submitted=voiceEnabled&&Boolean(voice.current.speak?.(kind==="palm"?palmSpeech(scene.text):scene.text,scene.rate,finishSpeech,{
        ...(theater&&chosen!==undefined?{voiceURI:chosen}:{}),onStart:voiceBegan,onError:fallback
      }));
      if(!submitted)fallback();
      else if(!voiceStarted&&!settled)guard=setTimeout(fallback,3200);
    };
    retryCurrent.current=attempt;attempt();
    return()=>{
      active=false;retryCurrent.current=null;clearTimeout(waiting);clearTimeout(guard);
      if(submitted)voice.current.stop?.();
    };
  },[index,last,playing,scene,voiceEnabled,theater,playback,captionSchedule,chosen,kind,faceNotice,choicePaused]);
  const go=next=>{if(next>=playback.scenes.length){setPlaying(false);voice.current.onReport?.();return;}setStarted(true);setShown(next);setIndex(next);setPlaying(true);};
  if(theater){
    const visibleIndex=started?(shown??-1):-1;
    const options=faceNotice?<p className="photo-face-verified-note" role="status">{faceNotice}</p>:!started&&<div className="photo-story-voice-options">
      <label>본문 낭독 <select disabled={!sound} value={chosen??"automatic"} onChange={event=>setChosen(event.currentTarget.value==="automatic"?undefined:event.currentTarget.value)}>
        <option value="automatic">기존 설정</option><option value="">자막만</option>
        {voices.map(item=><option key={item.voiceURI} value={item.voiceURI}>{item.name}{/heami/i.test(item.name)?" · PC 기본 시험 음성":""}</option>)}
      </select></label>
      <small>{!sound?"음향이 꺼져 있어 자막으로 진행합니다.":voices.length?"인사 영상과 별개입니다. PC 시험 음성을 직접 고를 수 있습니다.":"이 브라우저에서 사용할 수 있는 한국어 로컬 음성이 없어 자막으로 진행합니다."}</small>
    </div>;
    const retryVoice=voiceEnabled&&voiceFailed?<div className="photo-story-voice-options"><small role="status">음성을 재생하지 못했어요. 자막으로 계속 진행됩니다.</small><button type="button" className="photo-story-text-button" onClick={()=>retryCurrent.current?.()}>음성 다시 재생</button></div>:null;
    return <PhotoConsultationTheater portrait={portrait} capturedPhoto={capturedPhoto} kind={kind} report={report} consultation={playback}
    scene={visibleIndex>=0?playback.scenes[visibleIndex]:null} index={visibleIndex} playing={playing} audio={audio}
    toggle={()=>go(index)} go={go} canStart={!started} voiceEnabled={voiceEnabled} onMute={mute} onEnable={enable} onReport={onReport} sample={sample} focusRef={focusRef} advisor={advisor} voiceOptions={retryVoice?<>{options}{retryVoice}</>:options}/>;
  }
  return <section aria-label="명인 상담" className="photo-consultation-player">
    <header><div><small>FORTUNE 명인</small><h2>{consultation.title}</h2></div>
      <span>{index+1} / {consultation.scenes.length}</span><NarrationMute voice={voiceEnabled} onMute={mute} onEnable={enable}/></header>
    <PhotoAtlas kind={kind} report={report} activeKey={scene.anchor}/>
    <div aria-live={playing?"off":"polite"} className="photo-consultation-caption">
      <small>{scene.label}{playing&&!audio?" · 자막 안내":""}</small>
      <p>{scene.text}</p>
    </div>
    <div className="photo-actions">
      {voiceEnabled&&voiceFailed&&<button type="button" className="photo-story-text-button" onClick={()=>retryCurrent.current?.()}>음성 다시 재생</button>}
      {!started&&!playing?<button type="button" className="photo-primary" onClick={()=>go(index)}>상담 시작</button>:
        !last&&<ConsultationSkip onClick={()=>go(index+1)}/>}
    </div>
  </section>;
}
