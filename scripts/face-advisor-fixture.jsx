import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {FaceAdvisorPlayer} from "../src/face-advisor-player.jsx";
const params=new URLSearchParams(location.search);

if(["blocked","alwaysBlocked"].includes(params.get("mode"))){
 const realPlay=HTMLMediaElement.prototype.play;
 let deny=true;
 HTMLMediaElement.prototype.play=function(){
   if(deny||params.get("mode")==="alwaysBlocked"){deny=false;return Promise.reject(new DOMException("Needs a gesture","NotAllowedError"));}
   return realPlay.call(this);
 };
}
const report={faceAdvisorId:"female",faceConsultationStatus:"ready",sections:[]};
const consultation={scenes:[
  {text:"첫 문단을 맨 위부터 읽습니다.",label:"지각 · 턱",anchor:"chin",rate:.94,pause:0},
  {text:"두 번째 문단이 그 아래에 이어집니다.",label:"지각 · 턱",anchor:"chin",rate:.94,pause:0},
  {text:"다음 주제로 이동합니다.",label:"마무리",anchor:"chin",rate:.94,pause:0}
]};
function Demo(){
 const [sound,setSound]=useState(false),[done,setDone]=useState(false);
 return done?<p data-finished>상담 끝</p>:<FaceAdvisorPlayer report={report} consultation={consultation} advisor="연화 선생"
  request={{endpoint:"/api/voice-test?mode="+params.get("mode"),orderId:"FIXTURE"}} sound={sound} onVoiceChange={setSound}
  volume={.2} onReport={()=>setDone(true)}/>;
}
createRoot(document.getElementById("root")).render(<Demo/>);
