import React,{useEffect,useRef,useState} from "react";
import {theaterMediaFor} from "./annual-theater.js";
import {annualWaitingClips} from "./annual-theater-wait.js";

const root="/annual-theater-media";
const stallDeadline=10000;

export function AnnualMedia({scene,month,waiting=false}){
  const id=theaterMediaFor(scene,month);
  if(waiting)return <WaitingMedia/>;
  return id?<Clip key={id} id={id}/>:null;
}
function WaitingMedia(){
  const [index,setIndex]=useState(0);
  const clip=annualWaitingClips[index];
  const hasNext=index<annualWaitingClips.length-1;
  return <Clip key={clip.id} id={clip.id} file={clip.file} waiting next={annualWaitingClips[index+1]?.file}
    onSettled={hasNext?()=>setIndex(previous=>previous===index?previous+1:previous):undefined}/>;
}
function Clip({id,file=id,waiting=false,next,onSettled}){
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase,setPhase]=useState("loading");
  const videoRef=useRef(null),heldRef=useRef(null),stall=useRef(null),hasPlayed=useRef(false),settled=useRef(false);
  function clearStall(){
    clearTimeout(stall.current);
    stall.current=null;
  }
  function waitForMedia(){
    if(stall.current!==null)return;
    stall.current=setTimeout(()=>{stall.current=null;fallback();},waiting&&id!=="waiting-story"?4000:stallDeadline);
  }
  function advance(){
    if(!onSettled||settled.current)return false;
    settled.current=true;
    onSettled();return true;
  }
  function fallback(){
    clearStall();
    if(!advance())setPhase("still");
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
  useEffect(()=>{
    if(!next||reduced||phase!=="playing")return;
    const prefetch=document.createElement("link");
    prefetch.rel="prefetch";prefetch.href=root+"/"+next+".mp4";
    document.head.append(prefetch);
    return ()=>prefetch.remove();
  },[next,reduced,phase]);
  function hold(){
    clearStall();
    if(advance())return;
    if(id==="closing"){setPhase("ended");return;}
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
  return <div className="time-film-layer" data-media-id={id} data-wait-media={waiting||undefined} data-phase={reduced?"still":phase} aria-hidden="true">
    {(reduced||phase==="loading"||phase==="still")&&<img alt="" src={root+"/posters/"+id+".jpg"} fetchPriority="high" onError={event=>{event.currentTarget.hidden=true;}}/>}
    {!reduced&&<canvas ref={heldRef} hidden={phase!=="held"}/>}
    {!reduced&&!["still","held","ended"].includes(phase)&&<video ref={videoRef} playsInline autoPlay muted preload={waiting?"auto":"metadata"} src={root+"/"+file+".mp4"}
      onPlaying={()=>{clearStall();hasPlayed.current=true;setPhase("playing");}}
      onWaiting={waitForMedia}
      onError={fallback}
      onEnded={hold}/>}
  </div>;
}
