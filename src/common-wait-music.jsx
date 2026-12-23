import React,{useEffect,useRef} from "react";
export function CommonWaitMusic({active,volume,duck=1}){
  const audio=useRef(null);
  const level=Number.isFinite(volume)&&Number.isFinite(duck)?Math.min(.26,Math.max(0,volume*duck)):0;
  const enabled=!!active&&level>0;
  useEffect(()=>{if(audio.current)audio.current.volume=level},[level,enabled]);
  useEffect(()=>{
    if(!enabled)return;
    const el=audio.current;if(!el)return;
    let live=true;
    const retry=()=>{if(live&&!document.hidden&&el.paused)void el.play().catch(()=>{})};
    const hide=()=>el.pause();
    const sync=()=>{if(document.hidden)hide();else retry()};
    retry();window.addEventListener("pointerdown",retry);window.addEventListener("pagehide",hide);
    document.addEventListener("visibilitychange",sync);
    return ()=>{live=false;window.removeEventListener("pointerdown",retry);window.removeEventListener("pagehide",hide);document.removeEventListener("visibilitychange",sync);el.pause();};
  },[enabled]);
  return enabled?<audio ref={audio} data-common-wait-music="true" src="/premium-media/music.mp3" loop preload="none"/>:null;
}
