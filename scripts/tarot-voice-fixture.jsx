import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {ConsultationFilm,ConsultationOpening} from "../src/consultation-film.jsx";
import {consultationScenes} from "../src/consultation-scenes.js";
import {tarotPriorityScripts} from "../src/tarot-voice.js";
import {useResultNarration} from "../src/result-narration.jsx";
import {composeTarotAnswers} from "../server/tarot-answers.js";
import {tarotDeck} from "../src/tarot-data.js";
import {tarotQuestion,tarotQuestions} from "../src/tarot-question-bank.js";
const order={id:"TEST-K177000000000012345",rehearsalLive:true};
const keys=["summary","past","present","direction","connection","caution","advice"];
const result={id:order.id,type:"tarot",report:{mode:"ai",sections:keys.map((key,i)=>({key,body:"한 가지 상황을 구체적으로 떠올려 보세요. "+i+"번째 장면의 문장입니다."}))}};
const params=new URLSearchParams(location.search);
if(params.has("depth")){
 const cards=["1-6","2-2","1-3"].map(id=>({...tarotDeck.find(card=>card.id===id),reversed:true}));
 result.cards=cards;
 const questionId=tarotQuestion("study",params.get("question"))?.id??tarotQuestions("study")[1].id;
 result.report=composeTarotAnswers({cards,evidence:{topicKey:"study",questionId},labels:Object.fromEntries(keys.map(key=>[key,key]))},{nextAction:"second"},"ai");
 result.previewUrl=location.origin+"/sample-report";
}
const delay=params.has("slow")?3000:120;
const scene=()=>document.querySelector("[data-scene]")?.dataset.scene;
window.qa={changes:[],actual:[],requests:[]};
let last;
new MutationObserver(()=>{
 const current=scene();if(current&&current!==last){window.qa.changes.push({key:current,at:performance.now()});last=current;}
}).observe(document.documentElement,{childList:true,subtree:true});
const stamp=(mode,id)=>window.qa.actual.push({key:scene(),id,mode,at:performance.now()});
const connect=()=>{};
class FakeAudioContext{
 state="suspended";
 resume(){this.state="running";return Promise.resolve();}
 close(){return Promise.resolve();}
 decodeAudioData(bytes){return Promise.resolve({id:new Uint8Array(bytes)[0]});}
 createGain(){return {gain:{},connect,disconnect:connect};}
 createBufferSource(){return {start(){stamp("prepared",this.buffer.id);},stop:connect,connect,disconnect:connect,playbackRate:{}};}
}
const RealAudioContext=window.AudioContext;
window.AudioContext=FakeAudioContext;
Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{getVoices:()=>[{lang:"ko-KR",name:"Mock Korean",localService:true}],
 speak:u=>{stamp("local",u.text);u.onstart?.();},cancel:connect}});
window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
const scenes=consultationScenes(result);
const idFor=(str)=>scenes.findIndex(s=>s.text===str)+1;
const hashes=new Map();
for(const s of scenes)if(s.text){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s.text));
 hashes.set([...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join(""),idFor(s.text));
}
for(const ending of result.report.tarotEndings??[]){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ending.body));
 hashes.set([...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join(""),40+result.report.tarotEndings.indexOf(ending));
}
const realFetch=window.fetch.bind(window);
window.qa.decodeOpening=async()=>{
 const ctx=new RealAudioContext();
 try{const r=await realFetch("/fortune-voice/bomisori/tarot-live-opening-v1.mp3");
  const b=await ctx.decodeAudioData(await r.arrayBuffer());return {duration:b.duration,rate:b.sampleRate};
 }finally{await ctx.close();}
};
window.fetch=async(url,opts)=>{
 if(url==="/fortune-voice/bomisori/tarot-live-opening-v1.mp3"){window.qa.openingRequested=true;return realFetch(url,opts);}
 if(url!=="/api/bomisori-voice")return new Response(null,{status:404});
 const hash=JSON.parse(opts.body).scriptHash,id=hashes.get(hash);
 window.qa.requests.push({id,at:performance.now()});
 await new Promise(resolve=>setTimeout(resolve,delay));
 if(params.has("offline"))return new Response(null,{status:503});
 return new Response(new Blob([Uint8Array.of(id,...new Array(512).fill(0))]),{status:200,headers:{"content-type":"audio/mpeg"}});
};
function Fixture(){
 const [show,setShow]=useState(false),[voice,setVoice]=useState(!params.has("optin"));
 const narration=useResultNarration({order,result,enabled:true,volume:.7,rate:1,sceneVoice:true,onActive:connect,beforePlay:connect});
 const changeVoice=value=>{if(value)void narration.unlock();else narration.stop();setVoice(value);};
 useEffect(()=>{if(voice)for(const text of tarotPriorityScripts(scenes))void narration.prepareTarotScene(text);},[voice]);
 return show?(params.has("opening")?<ConsultationOpening kind="tarot" narration={narration} voice={voice} onVoiceChange={params.has("optin")?changeVoice:undefined} finish={connect}/>:<ConsultationFilm result={result} settings={{}} soundOn={voice} onVoiceChange={params.has("optin")?changeVoice:undefined} narration={narration} finish={connect}/>):
  <button id="start" onClick={()=>{if(voice)void narration.unlock();setShow(true);}}>Start</button>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
