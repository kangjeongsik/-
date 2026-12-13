import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {PhotoResult} from "../src/photo-result.jsx";
import MobileReport from "../src/mobile-report.jsx";
import {useFaceTransformJob} from "../src/face-transform-session.js";
import {photoReportVersion} from "../src/photo-culture.js";
const q=new URLSearchParams(location.search);
const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8CgAAAAASUVORK5CYII=";
const viewToken="1".repeat(48);
const draft={
 type:"face",viewToken,id:"TEST-QA",report:{
  schemaVersion:photoReportVersion,mode:"ai",faceConsultationStatus:"ready",
  faceNarrationFlavor:"source-first",
  faceDigest:{edition:"mirror-v1",headline:"검증용 풀이",cards:[{id:"a",title:"눈매",interpretation:"보이는 모습의 비유",regions:["eyes"]}]},
  sections:[{key:"eyes",title:"눈",observation:"사진에서 보이는 눈",body:"전통문화 해설",visibility:"visible"}],
  consultation:{version:3,welcome:[],title:"관상 검증",scenes:[{label:"눈",anchor:"eyes",text:"관상 검증용 한 문장.",stageFocus:["eyes"]}]}
 }
};
function Fixture(){
 const [order,setOrder]=useState(draft.id);
 const state=useFaceTransformJob("",{deadlineMs:q.has("timeout")?350:6000});
 if(q.has("report"))return <MobileReport result={draft}/>;
 return <>
 <button id="nextGuest" onClick={()=>{state.clear();setOrder("TEST-NEXT");}}>다음 고객 (검증)</button>
 <PhotoResult key={order} result={{...draft,id:order}} capturedPhoto={{image}} offerFaceTransform={!q.has("noPhoto")}
  faceTransformation={state.state?.orderId===order?state.state:null}
  onFaceTransformStart={choice=>state.start({orderId:order,style:choice.concept,photo:image,consent:choice.consent,adult:choice.adult,share:choice.share})}
  onFaceTransformShare={state.shareFor} onFaceTransformDismiss={state.dismissImage}
  onFaceTransformSkip={state.clear} finish={state.clear} allowLan sound={false}/>
 </>;
}
if(q.has("report"))history.replaceState(null,"","/view/"+viewToken+location.hash);
createRoot(document.getElementById("root")).render(<Fixture/>);

