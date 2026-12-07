import React,{useEffect,useRef,useState} from "react";
import {createLocalNarration} from "./result-narration-local.js";

export function useResultNarration({order,result,premium,enabled,volume,rate,onActive,beforePlay}){
  const [state,setState]=useState("idle");
  const [fallback,setFallback]=useState(false);
  const audio=useRef(null);
  const objectUrl=useRef(null);
  const request=useRef(null);
  const local=useRef(null);
  const currentMode=useRef(null);
  const token=useRef(0);
  const stop=()=>{
    token.current++;
    request.current?.abort();
    request.current=null;
    local.current?.stop();
    local.current=null;
    currentMode.current=null;
    audio.current?.pause();
    if(audio.current)audio.current.currentTime=0;
    onActive(false);
    setState("idle");
  };
  useEffect(()=>()=>{
    stop();
    audio.current?.removeAttribute("src");
    if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);
    objectUrl.current=null;
    audio.current=null;
    setFallback(false);
  },[order?.id??result?.id]);
  useEffect(()=>{
    if(!enabled)stop();
  },[enabled]);
  useEffect(()=>{
    const hide=()=>{if(document.hidden)stop();};
    document.addEventListener("visibilitychange",hide);
    return ()=>document.removeEventListener("visibilitychange",hide);
  },[]);

  function localSpeech(id,sceneText){
    const report=result?.report;
    const summary=sceneText||report?.overview?.hook||report?.sections?.[0]?.body;
    const names=result?.certificate?.names;
    const text=!sceneText&&summary&&names?.length&&!names.some(name=>summary.includes(name))?`${names.join(" 님과 ")} 님의 인연 이야기입니다. ${summary}`:summary;
    currentMode.current="local";
    const session=createLocalNarration({text,kind:result?.type,rate,volume,
      synth:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,
      onState:next=>{if(id===token.current)setState(next);},
      onActive:active=>{if(id===token.current)onActive(active);}});
    local.current=session;
    session.start();
  }
  async function play(){
    if(!enabled||state==="loading")return;
    if(state==="paused"){
      if(currentMode.current==="remote"&&audio.current){
        const id=token.current;
        void audio.current.play().catch(()=>{if(id===token.current){onActive(false);setState("unavailable");}});
      }else if(currentMode.current==="local")local.current?.resume();
      return;
    }
    stop();
    beforePlay();
    const id=token.current;
    if(!objectUrl.current&&premium&&order?.proof&&!fallback){
      const controller=new AbortController();
      request.current=controller;
      setState("loading");
      try{
        const response=await fetch("/api/report-narration",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({orderId:order.id,reportProof:order.proof}),
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(49000)])});
        if(!response.ok)throw new Error("narration_unavailable");
        const blob=await response.blob();
        if(id!==token.current)return;
        objectUrl.current=URL.createObjectURL(blob);
      }catch{
        if(id===token.current){setFallback(true);localSpeech(id);}
        return;
      }finally{
        if(request.current===controller)request.current=null;
      }
    }
    if(!objectUrl.current){localSpeech(id);return;}
    const player=audio.current??new Audio(objectUrl.current);
    audio.current=player;
    currentMode.current="remote";
    player.volume=volume;
    player.playbackRate=rate;
    player.onplaying=()=>{if(id===token.current){onActive(true);setState("playing");}};
    player.onended=()=>{if(id===token.current){onActive(false);setState("ended");}};
    try{await player.play();}catch{if(id===token.current){onActive(false);setState("unavailable");}}
  }
  function pause(){
    if(currentMode.current==="local"){local.current?.pause();return;}
    if(currentMode.current!=="remote"||!audio.current)return;
    audio.current.pause();
    onActive(false);
    setState("paused");
  }
  function playScene(text){
    if(!enabled||!text)return;
    stop();beforePlay();localSpeech(token.current,text);
  }
  return {state,enabled,play,pause,stop,playScene,fallback};
}

export function ResultNarrationControls({narration}){
  if(!narration?.enabled)return null;
  const {state,play,pause,stop,fallback}=narration;
  const active=["loading","playing","paused"].includes(state);
  return <div className="result-narration">
    {state==="playing"?<button type="button" className="secondary" onClick={pause}>일시정지</button>:
      <button type="button" className="secondary" disabled={state==="loading"} onClick={play}>
        {state==="loading"?"음성 준비 중…":state==="paused"?"계속 듣기":state==="ended"?"다시 듣기":"요약 음성 듣기"}
      </button>}
    {active&&<button type="button" className="secondary" onClick={stop}>음성 멈춤</button>}
    {state==="unavailable"?<small role="status">지금은 음성을 재생할 수 없습니다. 상담 내용은 화면에서 읽으실 수 있습니다.</small>:
      fallback&&<small role="status">기기의 한국어 음성으로 안내합니다.</small>}
  </div>;
}
