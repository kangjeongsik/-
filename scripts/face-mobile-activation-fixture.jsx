import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {FaceAdvisorPlayer} from "../src/face-advisor-player.jsx";
import {primeFaceVoiceOutput} from "../src/face-voice-output.js";
const q=new URLSearchParams(location.search), old=q.has("legacy"), primed=new WeakSet();
const evidence=window.evidence={allowed:0,blocked:0,errors:[],cues:[],peak:0,initial:0,ended:0,primed:0};
const real=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){
  if(this.src.startsWith("data:audio/wav")&&navigator.userActivation.isActive){primed.add(this);evidence.primed++;}
  if(this.src.startsWith("blob:")&&!primed.has(this)){evidence.blocked++;return Promise.reject(new DOMException("Per-element policy","NotAllowedError"));}
  if(this.src.startsWith("blob:"))evidence.allowed++;
  return real.call(this);
};
const consultation={scenes:[{anchor:"nose",label:"관찰",text:"첫 번째 문장입니다."},{anchor:"nose",label:"관찰",text:"두 번째 문장입니다."},{anchor:"chin",label:"정리",text:"세 번째 문장입니다."}]};
function attachMeter(el){
  // Observe the exact narrated element digitally. Gain=0 plus --mute-audio protects the user's speakers.
  const ctx=new AudioContext(), input=ctx.createMediaElementSource(el), analyser=ctx.createAnalyser(), sink=ctx.createGain();sink.gain.value=0;
  input.connect(analyser);analyser.connect(sink);sink.connect(ctx.destination);void ctx.resume();
  const values=new Float32Array(analyser.fftSize);const timer=setInterval(()=>{analyser.getFloatTimeDomainData(values);
    let square=0;for(const v of values)square+=v*v;const rms=Math.sqrt(square/values.length);
    if(el.currentSrc.startsWith("blob:"))evidence.peak=Math.max(evidence.peak,rms);
    if(document.querySelector("#done")){clearInterval(timer);void ctx.close();}
  },30);
}
const report={faceAdvisorId:"female",faceConsultationStatus:"ready",sections:[]};
function Demo(){const [ready,setReady]=useState(false),[el,setEl]=useState(null),[done,setDone]=useState(false);
 if(done)return <p id="done">끝</p>;
 if(!ready)return <button type="button" id="analyze" onClick={()=>{if(!old){const output=primeFaceVoiceOutput(null);attachMeter(output);setEl(output);}setTimeout(()=>setReady(true),100);}}>동의하고 분석 시작</button>;
 return <FaceAdvisorPlayer report={report} consultation={consultation} voiceOutput={el} request={{endpoint:"/api/qa/"+q.get("run"),orderId:"NO-PROVIDER"}} sound={true} onVoiceChange={()=>{}} volume={.4} onComplete={()=>{evidence.ended++;setDone(true);}}/>;
}
const root=document.getElementById("root");
const observer=new MutationObserver(()=>{const n=root.querySelector(".photo-story-caption[data-current] p");if(!n)return;const a=root.querySelector("audio");const m=n.textContent;if(!evidence.cues.some(v=>v.text===m))evidence.cues.push({text:m,at:a?.currentTime||0,src:a?.currentSrc?.split(":")[0]||""});});
observer.observe(root,{childList:true,subtree:true,attributes:true,characterData:true});
createRoot(root).render(<Demo/>);
