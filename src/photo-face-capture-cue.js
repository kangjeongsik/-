export const faceCapturePrompt="사진을 촬영합니다.";
const numbers={3:"삼",2:"이",1:"일"};
const cues=["prepare","3","2","1"];

export function createFaceCaptureCue(getVolume,{recordings=true}={}){
  let current=null,engine=null,context=null,source=null,gain=null,closed=false,html=null,generation=0;
  const buffers=new Map();
  const fetches=new Set();
  function prime(){
    if(!recordings||closed)return;
    try{
      const AudioEngine=window.AudioContext??window.webkitAudioContext;
      if(!AudioEngine)return;
      context??=new AudioEngine();
      if(context.state!=="running")void context.resume().catch(()=>{});
      for(const id of cues){
        if(fetches.has(id))continue;
        fetches.add(id);
        void fetch("/face-capture-audio/"+id+".wav").then(response=>{
          if(!response.ok)throw Error("capture_cue_unavailable");
          return response.arrayBuffer();
        }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
          if(!closed)buffers.set(id,buffer);
        }).catch(()=>fetches.delete(id));
      }
    }catch{}
  }
  function stop(){
    generation++;
    if(html){html.pause();html.removeAttribute("src");html=null;}
    if(source){try{source.stop();source.disconnect();gain?.disconnect();}catch{}source=null;gain=null;}
    if(current){current=null;try{engine?.cancel();}catch{}}
  }
  function play(step){
    stop();
    const volume=getVolume();
    if(!volume||closed)return;
    const buffer=buffers.get(String(step));
    if(buffer&&context?.state==="running"){
      try{
        source=context.createBufferSource();source.buffer=buffer;
        gain=context.createGain();gain.gain.value=Math.min(1,Math.max(0,volume));
        source.connect(gain).connect(context.destination);source.start();return;
      }catch{stop();}
    }
    const token=generation;
    function fallback(){
      if(token!==generation||closed)return;
    try{
      engine=window.speechSynthesis;
      const voice=engine?.getVoices().find(v=>v.localService&&/^ko(?:-|$)/i.test(v.lang));
      if(!voice)return;
      const utterance=new SpeechSynthesisUtterance(numbers[step]??faceCapturePrompt);
      utterance.lang=voice.lang;utterance.voice=voice;utterance.rate=1.06;utterance.volume=volume;
      utterance.onend=utterance.onerror=()=>{if(current===utterance)current=null;};
      current=utterance;engine.resume();engine.speak(utterance);
    }catch{current=null;}
    }
    if(recordings&&cues.includes(String(step))){
      try{
        const player=new Audio("/face-capture-audio/"+step+".wav");
        player.volume=Math.min(1,Math.max(0,volume));html=player;
        void player.play().catch(()=>{
          if(token===generation&&html===player){player.pause();html=null;fallback();}
        });
        return;
      }catch{}
    }
    fallback();
  }
  function dispose(){
    stop();closed=true;buffers.clear();
    if(context&&context.state!=="closed")void context.close().catch(()=>{});
  }
  return {prime,play,stop,dispose};
}

// Check the live frame during the announcement and every digit.
// Elapsed time is measured per step so a temporarily busy UI never skips a number.
export function startFaceCaptureCountdown({isStable,onStep,onCancel,onCapture,prepareMs=2200,now=()=>performance.now(),visibility=globalThis.document}){
  let step="prepare",deadline=now()+prepareMs,active=true,timer;
  function stop(){
    if(!active)return;
    active=false;
    clearInterval(timer);
    visibility?.removeEventListener?.("visibilitychange",onVisibility);
  }
  function cancel(){if(active){stop();onCancel();}}
  function onVisibility(){if(visibility?.hidden)cancel();}
  visibility?.addEventListener?.("visibilitychange",onVisibility);
  onStep(step);
  timer=setInterval(()=>{
    if(!active)return;
    if(visibility?.hidden){cancel();return;}
    let stable=false;
    try{stable=isStable();}catch{}
    if(!stable){cancel();return;}
    if(now()<deadline)return;
    if(step===1){stop();onCapture();return;}
    step=step==="prepare"?3:step-1;
    deadline=now()+1000;
    onStep(step);
  },200);
  return stop;
}

export function guardVisibleCapture(visibility=globalThis.document){
  let abandoned=visibility?.hidden===true;
  const changed=()=>{if(visibility?.hidden)abandoned=true;};
  visibility?.addEventListener?.("visibilitychange",changed);
  return {active:()=>!abandoned&&!visibility?.hidden,dispose:()=>visibility?.removeEventListener?.("visibilitychange",changed)};
}