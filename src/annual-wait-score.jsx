import React,{useEffect,useState} from "react";
import {useAnnualScore} from "./use-annual-score.jsx";
function RunningWaitScore({active,music,volume,audioContext,narrationState}){
 const [running,setRunning]=useState(()=>audioContext.state==="running");
 useEffect(()=>{
  const sync=()=>setRunning(audioContext.state==="running");
  sync();audioContext.addEventListener("statechange",sync);
  return()=>audioContext.removeEventListener("statechange",sync);
 },[audioContext]);
 const audible=Boolean(active&&music&&Number(volume)>0&&running&&audioContext.state==="running");
 useAnnualScore({id:audible?"m01":null,music:audible,volume,audioContext,narrationState});
 return null;
}
export default function AnnualWaitScore(props){
 // Do not create a second AudioContext when the gesture-owned shared context is absent.
 return props.audioContext?<RunningWaitScore {...props}/>:null;
}
