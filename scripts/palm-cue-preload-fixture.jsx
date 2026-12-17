import React from "react";import {createRoot} from "react-dom/client";
import {PhotoCapture} from "../src/photo-capture.jsx";
const muted=new URLSearchParams(location.search).has("off"), q=window.captureQA={files:[],buffers:[],camera:0};
Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{q.camera++;throw new DOMException("No camera required for preflight","NotAllowedError")}});
Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[],cancel(){},resume(){},speak(){throw Error("No installed Korean voice");}}});
const native=window.fetch.bind(window);window.fetch=(u,o)=>{if(String(u).startsWith("/face-capture-audio/"))q.files.push(String(u).split("/").at(-1));return native(u,o)};
const decode=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=async function(arr){const buf=await decode.call(this,arr);const d=buf.getChannelData(0);let square=0;for(const v of d)square+=v*v;q.buffers.push({duration:buf.duration,rms:Math.sqrt(square/d.length)});return buf;};
createRoot(document.getElementById("root")).render(<PhotoCapture kind="palm" captureVoiceVolume={muted?0:.45} onBack={()=>{}} onSubmit={()=>{throw Error("unexpected photo");}}/>);
