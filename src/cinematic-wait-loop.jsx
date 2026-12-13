import React,{useEffect,useRef,useState} from "react";
import "./wait-continuity.css";

const clips={
  face:"/wait-films/face-optical-light",
  couple:"/wait-films/couple-lanterns"
};
const portraitQuery="(max-width:600px) and (orientation:portrait)";

export function CinematicWaitLoop({kind,onActive,onAtmosphere}){
  const [motion,setMotion]=useState(false);
  const [playingAsset,setPlayingAsset]=useState("");
  const [failedAsset,setFailedAsset]=useState("");
  const [interval,setIntervalScene]=useState(false);
  const [ambientIndex,setAmbientIndex]=useState(0);
  const [portrait,setPortrait]=useState(()=>window.matchMedia(portraitQuery).matches);
  const video=useRef(null);
  const asset=kind==="couple"&&portrait?clips.couple+"-mobile":clips[kind];
  const failed=failedAsset===asset;
  useEffect(()=>{
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const layout=window.matchMedia(portraitQuery);
    const sync=()=>{
      const active=!reduce.matches&&!document.hidden;
      if(!active)setPlayingAsset("");
      setPortrait(layout.matches);
      setMotion(active);
    };
    sync();
    document.addEventListener("visibilitychange",sync);
    reduce.addEventListener("change",sync);
    layout.addEventListener("change",sync);
    return ()=>{document.removeEventListener("visibilitychange",sync);reduce.removeEventListener("change",sync);layout.removeEventListener("change",sync);};
  },[]);
  useEffect(()=>{
    const element=video.current;
    if(!element)return;
    let mounted=true,last=element.currentTime;
    const fail=()=>{if(mounted){setPlayingAsset("");setFailedAsset(asset);}};
    element.defaultMuted=true;
    element.muted=true;
    void element.play().catch(fail);
    const watchdog=setInterval(()=>{
      if(mounted&&element.currentTime===last)fail();
      last=element.currentTime;
    },8500);
    return ()=>{mounted=false;clearInterval(watchdog);element.pause();};
  },[asset,motion,failed,interval]);
  useEffect(()=>{
    if(!motion||!interval||failed)return;
    const timer=setTimeout(()=>setIntervalScene(false),6500);
    return ()=>clearTimeout(timer);
  },[motion,interval,failed]);
  const active=motion&&!failed&&!interval&&playingAsset===asset;
  useEffect(()=>{onActive?.(motion);},[motion,onActive]);
  useEffect(()=>{onAtmosphere?.(motion&&interval?ambientIndex:0);},[motion,interval,ambientIndex,onAtmosphere]);
  useEffect(()=>()=>onAtmosphere?.(0),[onAtmosphere]);
  useEffect(()=>()=>onActive?.(false),[onActive]);
  if(!motion||!asset)return null;
  return <div className={"cinematic-wait-loop cinematic-wait-loop-"+kind} data-film-playing={active||undefined}
    data-wait-atmosphere={interval||failed||undefined} aria-hidden="true">
    <div className="cinematic-wait-ambient"><i/><i/></div>
    {!interval&&!failed&&<video key={asset} ref={video} poster={asset+".jpg"} src={asset+".mp4"} muted autoPlay playsInline preload="metadata"
      onPlaying={()=>setPlayingAsset(asset)} onWaiting={()=>setPlayingAsset("")} onPause={()=>setPlayingAsset("")}
      onEnded={()=>{setPlayingAsset("");setAmbientIndex(index=>index+1);setIntervalScene(true);}}
      onError={()=>{setPlayingAsset("");setFailedAsset(asset);}}/>}
  </div>;
}