import React,{useEffect,useRef,useState} from "react";
import "./analysis-wait-loop.css";

export const waitingClips=Object.freeze({
  saju:"/premium-media/universe/daily.mp4",
  tarot:"/premium-media/universe/tarot.mp4",
  premium:"/premium-media/journey/gate.mp4"
});

// Text and artwork already exist beneath this decorative clip. Do not displace
// them unless a frame is playing; a media-policy or network failure is harmless.
export function AnalysisWaitLoop({kind,enabled=true}){
  const [motion,setMotion]=useState(false),[playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
  const player=useRef(null);
  useEffect(()=>{
    if(!enabled||typeof matchMedia!=="function")return;
    const query=matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>{const mayPlay=!query.matches&&!document.hidden; if(!mayPlay)setPlaying(false);setMotion(mayPlay);};
    sync();
    query.addEventListener?.("change",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{query.removeEventListener?.("change",sync);document.removeEventListener("visibilitychange",sync);};
  },[enabled]);
  useEffect(()=>{
    const video=player.current;
    if(!video)return;
    let mounted=true;
    video.defaultMuted=true;video.muted=true;
    void video.play()?.catch(()=>{if(mounted)setFailed(true);});
    return ()=>{mounted=false;video.pause();};
  },[kind,enabled,motion,failed]);
  const src=waitingClips[kind];
  if(!enabled||!motion||!src||failed)return null;
  return <video ref={player} data-wait-video={kind} data-playing={playing?"true":undefined}
    className="analysis-wait-loop" aria-hidden="true" autoPlay muted playsInline loop preload="metadata" src={src}
    onPlaying={()=>setPlaying(true)} onWaiting={()=>setPlaying(false)} onPause={()=>setPlaying(false)}
    onError={()=>{setPlaying(false);setFailed(true);}}/>;
}