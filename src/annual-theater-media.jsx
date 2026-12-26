import React,{useEffect,useRef,useState} from "react";
import {theaterMediaFor} from "./annual-theater.js";
import {annualWaitingClips} from "./annual-theater-wait.js";

const root="/annual-theater-media";
const stallDeadline=10000;
const loopFadeMs=750;

export function AnnualMedia({scene,month,waiting=false,onClosingMediaSettled}){
  const id=theaterMediaFor(scene,month);
  if(waiting)return <WaitingMedia/>;
  return id?<Clip key={id} id={id} onSettled={id==="closing"?onClosingMediaSettled:undefined}/>:null;
}
// Play the prologue once; continue with silent scenic footage while the result is pending.
function waitingClipAt(sequence){
  return annualWaitingClips[sequence===0?0:1+(sequence-1)%(annualWaitingClips.length-1)];
}
function WaitingMedia(){
  const [{sequence,failures},setCursor]=useState({sequence:0,failures:0});
  const clip=waitingClipAt(sequence);
  if(sequence>=annualWaitingClips.length&&failures>=annualWaitingClips.length-1)return <div className="time-film-layer" data-wait-media data-phase="fallback" aria-hidden="true"><img alt="" src={root+"/posters/waiting-story.jpg"}/></div>;
  return <Clip key={sequence} id={clip.id} file={clip.file} waiting next={waitingClipAt(sequence+1).file}
    onSettled={ok=>setCursor(previous=>previous.sequence===sequence
      ?{sequence:sequence+1,failures:ok?0:previous.failures+1}:previous)}/>;
}
function Clip({id,file=id,waiting=false,next,onSettled}){
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [phase,setPhase]=useState("loading");
  const [loopFrame,setLoopFrame]=useState(false);
  const videoRef=useRef(null),heldRef=useRef(null),stall=useRef(null),hasPlayed=useRef(false),settled=useRef(false),loopTimer=useRef(null),loopActive=useRef(false);
  const repeat=!waiting&&id!=="closing";
  function clearStall(){
    clearTimeout(stall.current);
    stall.current=null;
  }
  function waitForMedia(){
    if(stall.current!==null)return;
    stall.current=setTimeout(()=>{stall.current=null;fallback();},waiting&&id!=="waiting-story"?4000:stallDeadline);
  }
  function advance(ok){
    if(!onSettled||settled.current)return false;
    settled.current=true;
    onSettled(ok);return true;
  }
  function fallback(){
    clearStall(); clearTimeout(loopTimer.current); loopActive.current=false; setLoopFrame(false);
    const advanced=advance(false);
    if(!waiting||!advanced)setPhase("still");
  }
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=event=>{
      clearStall(); clearTimeout(loopTimer.current); loopActive.current=false; setLoopFrame(false);
      hasPlayed.current=false;
      setPhase("loading");
      setReduced(event.matches);
    };
    media.addEventListener("change",update);
    return ()=>{clearStall();clearTimeout(loopTimer.current);media.removeEventListener("change",update);};
  },[]);
  useEffect(()=>{
    if(!reduced)waitForMedia();
    else if(!waiting)advance(false);
    return clearStall;
  },[reduced]);
  useEffect(()=>{
    if(!next||reduced||phase!=="playing")return;
    const prefetch=document.createElement("link");
    prefetch.rel="prefetch";prefetch.href=root+"/"+next+".mp4";
    document.head.append(prefetch);
    return ()=>prefetch.remove();
  },[next,reduced,phase]);
  function replay(){
    const video=videoRef.current,canvas=heldRef.current;
    if(!video||!canvas||!hasPlayed.current||!video.videoWidth||video.readyState<2){fallback();return;}
    try{
      canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext("2d").drawImage(video,0,0);
      loopActive.current=true;setLoopFrame(true);setPhase("looping");video.currentTime=0;waitForMedia();
      void video.play().catch(fallback);
    }catch{fallback();}
  }
  function hold(){
    clearStall();
    if(waiting&&advance(true))return;
    if(id==="closing"){setPhase("ended");advance(true);return;}
    if(repeat){replay();return;}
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
  return <div className="time-film-layer" data-media-id={id} data-wait-media={waiting||undefined} data-phase={reduced?"still":phase} data-loop-frame={loopFrame||undefined} aria-hidden="true">
    {(reduced||repeat||phase==="loading"||phase==="still")&&<img alt="" src={root+"/posters/"+id+".jpg"} fetchPriority="high" onError={event=>{event.currentTarget.hidden=true;}}/>}
    {!reduced&&<canvas ref={heldRef} hidden={phase!=="held"&&!loopFrame}/>}
    {!reduced&&!["still","held","ended"].includes(phase)&&<video ref={videoRef} playsInline autoPlay muted preload={waiting?"auto":"metadata"} src={root+"/"+file+".mp4"}
      onPlaying={()=>{clearStall();hasPlayed.current=true;setPhase("playing");if(loopActive.current){clearTimeout(loopTimer.current);loopTimer.current=setTimeout(()=>{loopActive.current=false;setLoopFrame(false);},loopFadeMs);}}}
      onWaiting={waitForMedia}
      onError={fallback}
      onEnded={hold}/>}
  </div>;
}
