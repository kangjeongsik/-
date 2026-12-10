import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {PhotoResult} from "../src/photo-result.jsx";
import {photoReportVersion} from "../src/photo-culture.js";
import {loadEventPortraits,prepareEventPortrait,freeFaceEvent} from "../src/face-event-connected.jsx";
const c=document.createElement("canvas");c.width=c.height=2;const ctx=c.getContext("2d");ctx.fillStyle="#d29e69";ctx.fillRect(0,0,2,2);const image=c;
const read=async()=>({ratios:Array(9).fill(.6),marks:[1]});
const portraits=[{name:"배우 A",file:"a.jpg",approvedForEvent:true},{name:"배우 B",file:"b.png",approvedForEvent:true},{name:"제외",file:"z.jpg",approvedForEvent:false}];
const scenes=[{text:"첫 번째 실제 상담 문단",label:"첫째",anchor:"nose",rate:.95,pause:0},{text:"두 번째 실제 상담 문단",label:"둘째",anchor:"eyes",rate:.95,pause:0}];
const setup=async()=>{
 const refs=await loadEventPortraits({fetcher:async(url)=>({ok:url==="/api/rehearsal/face-event/catalog",json:async()=>portraits}),read,decode:async()=>image});
 const blended=await prepareEventPortrait({image:"data:image/jpeg;base64,AAAA"},Promise.resolve(refs),{read,decode:async()=>image,prepare:()=>({fixture:true,x:{c,points:[]},y:{c,points:[]},mix:()=>[],tris:[]})});
 window.proof={gallery:refs.map(t=>t.name),precomputed:blended.prepared.fixture,onlyFree:freeFaceEvent({rehearsal:true,enabled:true,order:{rehearsalLive:true},kind:"face"}),paid:freeFaceEvent({rehearsal:false,enabled:true,order:{rehearsalLive:true},kind:"face"}),demo:freeFaceEvent({rehearsal:true,enabled:true,order:{},kind:"face"})};
 return blended;
};
function Fixture(){
 const [match,setMatch]=useState(null);
 return <><button id="ready" onClick={()=>void setup().then(setMatch)}>fixture capture</button>
 <PhotoResult result={{id:"test",type:"face",report:{schemaVersion:photoReportVersion,mode:"ai",faceAdvisorId:"female",faceConsultationStatus:"ready",sections:[],consultation:{version:3,scenes}}}}
 sound={false} eventLookalike={match}
 onEventDone={()=>setMatch(null)}/></>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);