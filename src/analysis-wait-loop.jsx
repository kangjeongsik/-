import React,{useEffect,useRef,useState} from "react";
import {waitClip} from "./analysis-wait-sequences.js";
import "./analysis-wait-loop.css";

export function AnalysisWaitLoop({kind,enabled=true}){
  const [motion,setMotion]=useState(false);
  const [{index,misses},setCursor]=useState({index:0,misses:0});
  const src=waitClip(kind,index);
  useEffect(()=>{
    if(!enabled||typeof matchMedia!=="function")return;
    const query=matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>setMotion(!query.matches&&!document.hidden);
    sync();
    query.addEventListener?.("change",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{query.removeEventListener?.("change",sync);document.removeEventListener("visibilitychange",sync);};
  },[enabled]);
  if(!enabled||!motion||!src||misses>=3)return null;
  return <WaitShot key={src+index} kind={kind} src={src} next={waitClip(kind,index+1)}
    advance={ok=>setCursor(current=>current.index===index?{index:index+1,misses:ok?0:current.misses+1}:current)}/>;
}
function WaitShot({kind,src,next,advance}){
  const [playing,setPlaying]=useState(false),[nearEnd,setNearEnd]=useState(false);
  const player=useRef(null),timer=useRef(null),finished=useRef(false),step=useRef(advance);
  step.current=advance;
  const settle=ok=>{
    if(finished.current)return;
    finished.current=true;clearTimeout(timer.current);step.current(ok);
  };
  const wait=()=>{clearTimeout(timer.current);timer.current=setTimeout(()=>settle(false),5000);};
  useEffect(()=>{
    let mounted=true;
    const video=player.current;
    video.defaultMuted=true;video.muted=true;
    wait();
    void video.play()?.catch(()=>{if(mounted)settle(false);});
    return ()=>{mounted=false;clearTimeout(timer.current);video.pause();};
  },[src]);
  useEffect(()=>{
    if(!playing||!nearEnd||!next)return;
    const link=document.createElement("link");
    link.rel="prefetch";link.href=next;
    document.head.append(link);
    return ()=>link.remove();
  },[playing,nearEnd,next]);
  return <video ref={player} data-wait-video={kind} data-playing={playing?"true":undefined}
    className="analysis-wait-loop" aria-hidden="true" autoPlay muted playsInline preload="metadata" src={src}
    onPlaying={()=>{clearTimeout(timer.current);setPlaying(true);}}
    onTimeUpdate={event=>{const v=event.currentTarget;if(v.duration-v.currentTime<=4)setNearEnd(true);}}
    onWaiting={()=>{setPlaying(false);wait();}}
    onError={()=>settle(false)} onEnded={()=>settle(true)}/>;
}
