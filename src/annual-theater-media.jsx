import React,{useEffect,useState} from "react";
import {theaterMediaFor} from "./annual-theater.js";

const root="/annual-theater-media";
export function AnnualMedia({scene,month}){
  const id=theaterMediaFor(scene,month);
  if(!id)return null;
  return <Clip key={id} id={id}/>;
}
function Clip({id}){
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase,setPhase]=useState("loading");
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=e=>{setPhase("loading");setReduced(e.matches);};
    media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if(reduced||phase!=="loading")return;
    const timer=setTimeout(()=>setPhase(v=>v==="loading"?"still":v),2600);
    return ()=>clearTimeout(timer);
  },[phase,reduced]);
  const still=root+"/posters/"+id+".jpg";
  const cut=id==="closing"?null:id==="opening"?4.82:4.42;
  return <div className="time-film-layer" data-media-id={id} data-phase={phase} aria-hidden="true">
    {phase!=="ended"&&<img alt="" src={still} onError={e=>{e.currentTarget.hidden=true;}}/>}
    {!reduced&&phase!=="still"&&<video playsInline autoPlay muted preload="metadata" src={root+"/"+id+".mp4"}
      onPlaying={()=>setPhase("playing")}
      onError={()=>setPhase("still")}
      onEnded={()=>setPhase(id==="closing"?"ended":"held")}
      onTimeUpdate={e=>{
        const video=e.currentTarget;
        if(cut!==null&&video.currentTime>=cut){video.pause();setPhase("held");}
      }}/>}
  </div>;
}
