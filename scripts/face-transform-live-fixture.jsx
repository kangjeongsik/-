import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {PhotoCapture} from "../src/photo-capture.jsx";
import {PhotoResult} from "../src/photo-result.jsx";
import MobileReport from "../src/mobile-report.jsx";
import {useFaceTransformJob} from "../src/face-transform-session.js";
import {faceAgeGateVersion} from "../src/face-age-gate.js";
import {photoReportVersion} from "../src/photo-culture.js";
import "../src/style.css";
import "../src/kiosk-polish.css";
import "../src/consultation-wait-mute.css";
const q=new URLSearchParams(location.search);
const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8CgAAAAASUVORK5CYII=";
const viewToken="1".repeat(48);
const draft={
 type:"face",viewToken,id:"TEST-QA",report:{
  schemaVersion:photoReportVersion,mode:"ai",faceConsultationStatus:"ready",
  faceNarrationFlavor:"source-first",...(q.has("advisor")?{faceAdvisorId:"female"}:{}),
  faceDigest:{edition:"mirror-v1",headline:"검증용 풀이",cards:[{id:"a",title:"눈매",interpretation:"보이는 모습의 비유",regions:["eyes"]}]},
  sections:[{key:"eyes",title:"눈",observation:"사진에서 보이는 눈",body:"전통문화 해설",visibility:"visible"}],
  consultation:{version:3,welcome:[],title:"관상 검증",scenes:Array.from({length:8},(_,i)=>({label:"대목 "+(i+1),anchor:"eyes",text:"관상 대목 "+(i+1)+"의 상담 검증 문장입니다. ".repeat(5),stageFocus:["eyes"],paragraph:true}))}
 }
};
function Fixture(){
 const [order,setOrder]=useState(draft.id),[screen,setScreen]=useState("capture");
 const [source,setSource]=useState(null);
 const expiresAt=React.useRef(Date.now()+120000).current;
 const state=useFaceTransformJob("",{deadlineMs:q.has("timeout")?350:30000});
 if(q.has("report"))return <MobileReport result={draft}/>;
 function analysis(input,_portrait,captured,choice){
   setSource(captured.image);setScreen("analyzing");
   const id=order;
   setTimeout(()=>{
     if(document.getElementById("qa-order")?.dataset.order!==id)return;
     if(choice)state.start({orderId:id,style:choice.concept,photo:input.image,consent:choice.consent,adult:choice.adult,share:choice.share});
     setScreen("result");
   },250);
 }
 return <>
 <button id="nextGuest" onClick={()=>{state.clear();setOrder("TEST-NEXT");setScreen("capture");setSource(null);}}>다음 고객 (검증)</button>
 <span id="qa-order" hidden data-order={order}/>
 <div className="app fortune-kiosk">
 {q.has("locked")&&<div className="fortune-utilities"><div className="audioDock"><button>음성 ON</button></div></div>}
 {screen==="capture"?<PhotoCapture key={order} kind="face" offerFaceTransform={!q.has("noPhoto")&&!q.has("locked")} transformPanel={q.has("locked")?"unavailable":null} transformReason={q.has("locked")?"limit":undefined} initialFaceCapture={{image,aspect:1,expiresAt,faceAgeGate:faceAgeGateVersion,faceAudience:q.has("neutral")?"neutral":"adult"}} onSubmit={analysis}/>:
 screen==="analyzing"?<p role="status">관상 분석 중</p>:
 <PhotoResult key={order} result={{...draft,id:order}} capturedPhoto={source?{image:source}:null}
  faceTransformation={state.state?.orderId===order?state.state:null}
  onFaceTransformShare={state.shareFor} onFaceTransformDismiss={state.dismissImage}
  onFaceTransformSkip={state.clear} finish={state.clear} allowLan sound={false}/>}
 </div>
 </>;
}
if(q.has("report"))history.replaceState(null,"","/view/"+viewToken+location.hash);
createRoot(document.getElementById("root")).render(<Fixture/>);
