import React,{useEffect,useRef,useState} from "react";

export function useResultNarration({order,result,premium,enabled,volume,rate,onActive,beforePlay}){
  const [state,setState]=useState("idle");
  const [fallback,setFallback]=useState(false);
  const audio=useRef(null);
  const objectUrl=useRef(null);
  const request=useRef(null);
  const speech=useRef(null);
  const startTimer=useRef(null);
  const token=useRef(0);
  const stop=()=>{
    token.current++;
    clearTimeout(startTimer.current);
    request.current?.abort();
    request.current=null;
    audio.current?.pause();
    if(audio.current)audio.current.currentTime=0;
    if(speech.current){
      window.speechSynthesis?.cancel();
      speech.current=null;
    }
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

  function localSpeech(id,sceneText){
    const report=result?.report;
    const summary=sceneText||report?.overview?.hook||report?.sections?.[0]?.body;
    const names=result?.certificate?.names;
    const text=!sceneText&&summary&&names?.length&&!names.some(name=>summary.includes(name))?`${names.join(" 님과 ")} 님의 인연 이야기입니다. ${summary}`:summary;
    const synth=window.speechSynthesis;
    const voice=synth?.getVoices().find(item=>item.localService&&item.lang.toLowerCase().startsWith("ko"));
    if(!text||!voice){setState("unavailable");return;}
    const utterance=new SpeechSynthesisUtterance(text);
    speech.current=utterance;
    utterance.lang="ko-KR";
    utterance.voice=voice;
    utterance.volume=volume;
    utterance.rate=rate;
    utterance.pitch=.9;
    utterance.onend=()=>{if(id===token.current){clearTimeout(startTimer.current);speech.current=null;onActive(false);setState("ended");}};
    utterance.onerror=()=>{if(id===token.current){clearTimeout(startTimer.current);speech.current=null;onActive(false);setState("unavailable");}};
    utterance.onstart=()=>{if(id===token.current){clearTimeout(startTimer.current);onActive(true);setState("playing");}};
    setState("loading");
    startTimer.current=setTimeout(()=>{if(id===token.current){stop();setState("unavailable");}},4000);
    synth.speak(utterance);
  }
  async function play(){
    if(!enabled||state==="loading")return;
    if(state==="paused"){
      if(audio.current)void audio.current.play().catch(()=>setState("unavailable"));
      else {window.speechSynthesis?.resume();onActive(true);setState("playing");}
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
    player.volume=volume;
    player.playbackRate=rate;
    player.onplaying=()=>{if(id===token.current){onActive(true);setState("playing");}};
    player.onended=()=>{if(id===token.current){onActive(false);setState("ended");}};
    try{await player.play();}catch{if(id===token.current){onActive(false);setState("unavailable");}}
  }
  function pause(){
    if(audio.current)audio.current.pause();
    else window.speechSynthesis?.pause();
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
    {active&&<button type="button" className="secondary" onClick={stop}>정지</button>}
    {state==="unavailable"?<small role="status">지금은 음성을 재생할 수 없습니다. 상담 내용은 화면에서 읽으실 수 있습니다.</small>:
      fallback&&<small role="status">기기의 한국어 음성으로 안내합니다.</small>}
  </div>;
}
