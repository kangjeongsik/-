import React from "react";
import {createRoot} from "react-dom/client";
import {PhotoCapture} from "../src/photo-capture.jsx";
window.cameraCalls=0;
Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{window.cameraCalls++;throw new DOMException("Mock blocked","NotAllowedError");}});
createRoot(document.getElementById("root")).render(<PhotoCapture kind="face" onSubmit={()=>{throw Error("Unexpected submit");}} onBack={()=>{}}/>);