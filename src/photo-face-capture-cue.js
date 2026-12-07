export const faceCapturePrompt="촬영을 시작합니다.";
const numbers={3:"삼",2:"이",1:"일"};

export function createFaceCaptureCue(getVolume){
  let current=null,engine=null;
  function stop(){
    if(!current)return;
    current=null;
    try{engine?.cancel();}catch{}
  }
  function play(step){
    stop();
    const volume=getVolume();
    if(!volume)return;
    try{
      engine=window.speechSynthesis;
      const voice=engine?.getVoices().find(v=>v.localService&&/^ko(?:-|$)/i.test(v.lang));
      if(!voice)return;
      const utterance=new SpeechSynthesisUtterance(numbers[step]??faceCapturePrompt);
      utterance.lang=voice.lang;
      utterance.voice=voice;
      utterance.rate=1.06;
      utterance.volume=volume;
      utterance.onend=utterance.onerror=()=>{if(current===utterance)current=null;};
      current=utterance;
      engine.resume();
      engine.speak(utterance);
    }catch{current=null;}
  }
  return {play,stop};
}

// Check the live frame during the announcement and every digit.
// Elapsed time is measured per step so a temporarily busy UI never skips a number.
export function startFaceCaptureCountdown({isStable,onStep,onCancel,onCapture,prepareMs=2200,now=()=>performance.now()}){
  let step="prepare",deadline=now()+prepareMs,active=true,timer;
  function stop(){
    if(!active)return;
    active=false;
    clearInterval(timer);
  }
  onStep(step);
  timer=setInterval(()=>{
    if(!active)return;
    let stable=false;
    try{stable=isStable();}catch{}
    if(!stable){stop();onCancel();return;}
    if(now()<deadline)return;
    if(step===1){stop();onCapture();return;}
    step=step==="prepare"?3:step-1;
    deadline=now()+1000;
    onStep(step);
  },200);
  return stop;
}
