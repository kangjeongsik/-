import React from "react";
import {createRoot} from "react-dom/client";
import QRCode from "qrcode";
import {AnnualTheater} from "../src/annual-theater.jsx";
import {annualExampleSections} from "../src/annual-theater-preview.jsx";
const mode=new URLSearchParams(location.search).get("mode")??"sample";
const sample=mode==="sample"||mode==="encode-error";
const sections=annualExampleSections("a");
const init=QRCode.toDataURL;
window.qaQrInputs=[];
QRCode.toDataURL=(url,...args)=>{
 window.qaQrInputs.push(url);
 return mode==="encode-error"?Promise.reject(Error("mock canvas unavailable")):init(url,...args);
};
const nativeFetch=window.fetch;
window.fetch=(url,...args)=>url==="/api/settings"?Promise.resolve(Response.json({shareOrigin:mode==="http"?"http://mock.invalid":"https://mock.invalid"})):nativeFetch(url,...args);
const result={type:"annual",annualYear:2027,readingDate:"2026-12-08",report:{mode:sample?"demo":"ai",sections},
 ...(sample?{previewReportUrl:"https://saju-tarot-kiosk.onrender.com/kiosk-demo?case=a&report=1"}:{}),
 ...(!sample&&mode!=="missing"?{viewToken:"a".repeat(48)}:{})};
window.qaVoice={plays:0,stops:0};
const stalledNarration=(mode==="voice-hangs"||mode==="voice-optin"||mode==="voice-completion")?{enabled:true,state:mode==="voice-completion"?"playing":"loading",prepareScene(){},playScene(text,options){window.qaVoice.plays++;if(document.querySelector('[data-annual-cue="closing"]'))window.qaVoice.finish=options.onFinished;},stop(){window.qaVoice.stops++;}}:undefined;
function Fixture(){
 const optIn=mode==="voice-optin";
 const [voice,setVoice]=React.useState(!optIn);
 return <AnnualTheater result={result} finish={()=>{}} soundOn={voice} onVoiceChange={optIn?setVoice:undefined} narration={stalledNarration}/>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
