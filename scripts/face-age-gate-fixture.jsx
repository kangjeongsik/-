import React from "react";
import {createRoot} from "react-dom/client";
import {PhotoCapture} from "../src/photo-capture.jsx";
import {FaceAgeForm} from "../src/face-age-form.jsx";
window.cameraCalls=0;
Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{window.cameraCalls++;throw new DOMException("Mock blocked","NotAllowedError");}});
const root=createRoot(document.getElementById("root"));
if(new URLSearchParams(location.search).has("stageFixture")){
 window.acceptedStages=[];
 root.render(<FaceAgeForm onAdult={(...args)=>window.acceptedStages.push(args)} onBack={()=>{}}/>);
}else root.render(<PhotoCapture kind="face" onSubmit={()=>{throw Error("Unexpected submit");}} onBack={()=>{}}/>);