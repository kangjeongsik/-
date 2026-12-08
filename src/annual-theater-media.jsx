import React,{useEffect,useRef,useState} from "react";
import {theaterMediaFor} from "./annual-theater.js";

const root="/annual-theater-media";
const stallDeadline=10000;

export function AnnualMedia({scene,month,waiting=false}){
  const id=waiting?"waiting-story":theaterMediaFor(scene,month);
  return id?<Clip key={id} id={id} waiting={waiting}/>:null;
}
function Clip({id,waiting}){
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase,setPhase]=useState("loading");
  const videoRef=useRef(null),heldRef=useRef(null),stall=useRef(null),hasPlayed=useRef(false);
  function clearStall(){
    clearTimeout(stall.current);
    stall.current=null;
  }
  function waitForMedia(){
    if(stall.current!==null)return;
    stall.current=setTimeout(()=>{stall.current=null;setPhase("still");},stallDeadline);
  }
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=event=>{
      clearStall();
      hasPlayed.current=false;
      setPhase("loading");
      setReduced(event.matches);
    };
    media.addEventListener("change",update);
    return ()=>{clearStall();media.removeEventListener("change",update);};
  },[]);
  useEffect(()=>{
    if(!reduced)waitForMedia();
    return clearStall;
  },[reduced]);
  function hold(){
    clearStall();
    if(waiting||id==="closing"){setPhase("ended");return;}
    const video=videoRef.current,canvas=heldRef.current;
    if(!hasPlayed.current||!video?.videoWidth||video.readyState<2||!canvas){
      setPhase("still");
      return;
    }
    try{
      // Capture the frame presented at the film's measured natural end.
      // The poster is restored only if the device cannot capture the frame.
      canvas.width=video.videoWidth;
      canvas.height=video.videoHeight;
      canvas.getContext("2d").drawImage(video,0,0);
      setPhase("held");
    }catch{setPhase("still");}
  }
  return <div className="time-film-layer" data-media-id={id} data-phase={phase} aria-hidden="true">
    {(reduced||phase==="loading"||phase==="still")&&<img alt="" src={root+"/posters/"+id+".jpg"} fetchPriority="high" onError={event=>{event.currentTarget.hidden=true;}}/>}
    {!reduced&&<canvas ref={heldRef} hidden={phase!=="held"}/>}
    {!reduced&&!["still","held","ended"].includes(phase)&&<video ref={videoRef} playsInline autoPlay muted preload={waiting?"auto":"metadata"} src={root+"/"+(waiting?"waiting-story-long":id)+".mp4"}
      onPlaying={()=>{clearStall();hasPlayed.current=true;setPhase("playing");}}
      onWaiting={waitForMedia}
      onError={()=>{clearStall();setPhase("still");}}
      onEnded={hold}/>}
  </div>;
}
