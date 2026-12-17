import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {ConsultationFilm} from "../src/consultation-film.jsx";
import {AnalysisWaitLoop} from "../src/analysis-wait-loop.jsx";
import {useResultNarration} from "../src/result-narration.jsx";
import {canReleasePremiumOpening,consultationPreludeDuration,openingVoiceScripts} from "../src/consultation-start.js";
const realFetch=window.fetch.bind(window);
const run=Number(new URLSearchParams(location.search).get("run"))||0;
const [earlyAt,finalAt,door]=[[1000,8000,0],[1000,33100,1],[1500,36500,2],[31000,37500,1],[250,3500,2]][run];
const order={id:"TEST-K177000000000012345",rehearsalLive:true};
const raw=await realFetch("/api/test-premium-result").then(r=>r.json());
const early={...raw.opening,id:order.id},full={...raw.full,id:order.id};
const clip=await realFetch("/fortune-voice/bomi/premiumResult.mp3").then(r=>r.blob());
const data=window.qa={launch:null,firstFilm:null,firstVoice:null,starts:[],ends:[],scenes:[],errors:0,earlyCaptions:0,bridge:0,finished:false,completeAt:null};
const current=()=>document.querySelector("[data-scene]")?.dataset.scene;
const NativeAudio=window.Audio;
window.Audio=function(...args){
 const a=new NativeAudio(...args),play=a.play.bind(a);
 a.play=()=>{a.playbackRate=4;return play();};
 a.addEventListener("playing",()=>{if(a.src.startsWith("blob:")){data.firstVoice??=performance.now();data.starts.push(current());}});
 a.addEventListener("ended",()=>{if(a.src.startsWith("blob:"))data.ends.push(current());});
 a.addEventListener("error",()=>data.errors++);
 return a;
};
window.fetch=async(url,options)=>{
 if(url==="/api/bomisori-voice"){await new Promise(r=>setTimeout(r,run===2?230:65));return new Response(clip,{headers:{"content-type":"audio/mpeg"}});}
 if(String(url).startsWith("/api/"))return new Response(null,{status:404});
 return realFetch(url,options);
};
const seen=new Set(),videos=new WeakSet();
const drive=setInterval(()=>{
 const stage=document.querySelector(".consultation-film"),key=current();
 if(data.launch!==null&&stage)data.firstFilm??=performance.now();
 if(document.querySelector(".film-bridge"))data.bridge++;
 if(key&&!seen.has(key)){seen.add(key);data.scenes.push(key);}
 if(key&&key!=="final"&&document.querySelector(".film-reading,.premium-time-reading")&&!data.starts.includes(key))data.earlyCaptions++;
 if(key==="fork"){const btn=document.querySelectorAll(".adventure-paths button")[door];if(btn&&!btn.disabled){data.door=btn.textContent;btn.click();}}
 const v=document.querySelector(".adventure-arrival video");
 // Story films are advanced by an end event; narration uses real media start/end.
 if(v&&!videos.has(v)){videos.add(v);setTimeout(()=>v.dispatchEvent(new Event("ended")),275);}
 if(document.querySelector(".journey-book")&&key==="final"){data.finished=true;clearInterval(drive);}
},40);
const noop=()=>{};
function Fixture(){
 const [result,setResult]=useState(null),[shown,setShown]=useState(false),[floor,setFloor]=useState(false),[warmed,setWarmed]=useState(false);
 const voice=useResultNarration({order,result,enabled:true,volume:.6,rate:1,sceneVoice:true,preferBrandVoice:true,onActive:noop,beforePlay:noop});
 const latest=useRef(voice);latest.current=voice;
 useEffect(()=>{
   if(result!==early)return;
   const parts=openingVoiceScripts(result);
   void Promise.all(parts.map(s=>latest.current.prepareScene(s))).then(v=>setWarmed(v.length>0&&v.every(Boolean)));
 },[result]);
 useEffect(()=>{if(floor&&(result===full||canReleasePremiumOpening(result,floor,warmed)))setShown(true);},[floor,result,warmed]);
 function begin(){
   if(data.launch!==null)return;
   data.launch=performance.now();void voice.unlock();
   setTimeout(()=>setFloor(true),consultationPreludeDuration("premium",true));
   setTimeout(()=>setResult(early),earlyAt);
   setTimeout(()=>{data.completeAt=performance.now();setResult(full);},finalAt);
 }
 return <><button id="qa-begin" onClick={begin}>Begin</button>{shown?<ConsultationFilm key={order.id} result={result} settings={{}} music={false} volume={.6} soundOn narration={voice} finish={noop}/>:
  <main className="premium-cinema" data-phase="preparation"><AnalysisWaitLoop kind="premium"/><p role="status">Preparing</p></main>}</>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
