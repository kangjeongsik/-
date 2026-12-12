import React,{useEffect,useRef,useState} from "react";
import {tarotDoorMedia,tarotDoorsByLane} from "./tarot-door-media.js";
import "./tarot-doors.css";
import "./tarot-door-focus.css";

const base="/premium-media/journey/continuity/";
const finale="/tarot-finale/";
const paths={
  summit:{vista:"clouds-hold.jpg",name:"새벽이 열리는 길"},
  garden:{vista:"garden-anchor.jpg",name:"초록이 피어나는 길"},
  lake:{vista:"lake-hold.jpg",name:"고요가 머무는 길"}
};
export const tarotDoorVista=choice=>{
 const lane=tarotDoorMedia(choice);
 return lane?finale+lane+".webp":null;
};
const backdrop=choice=>{
 const lane=tarotDoorMedia(choice);
 return lane?"url("+tarotDoorVista(choice)+"),url("+base+paths[lane].vista+")":undefined;
};
// entrance.webp is frame zero of the three matching 1280×720 sources.
const entrance=finale+"entrance.webp";
export const tarotDoorAnswerCue=5.9;
export const tarotDoorOpeningClipStart=0;
const clipWaitMs=3600;
// The baked-in edit at 3s cuts from a wide pair to one centered hand.
// Move toward that lane before the cut, using media time so a stall pauses the move.
function trackApproach(element,lane){
  let request;
  const beam=element.parentElement.querySelector(".tarot-door-glow");
  const frame=(_,metadata)=>{
    const t=metadata.mediaTime;
    const p=Math.min(1,Math.max(0,(t-1.65)/1.35));
    const ease=p*p*(3-2*p);
    const direction=lane==="summit"?1:lane==="lake"?-1:0;
    element.style.transform=t>=3?"none":"translateX("+(direction*48*ease)+"%) scale("+(1+ease*1.15)+")";
    beam.style.opacity=String(Math.max(0,1-Math.abs(t-3)/.28)*.64);
    if(t<3.3)request=element.requestVideoFrameCallback(frame);
  };
  if(element.requestVideoFrameCallback)request=element.requestVideoFrameCallback(frame);
  return ()=>{if(request!=null)element.cancelVideoFrameCallback(request);beam.style.opacity="0";};
}
const maxRevealMs=8800;
const prefersStill=()=>Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

export function TarotDoors({choices,question,selectedId,revealed,secondsLeft,playbackActive=true,onSelect,onReveal}) {
  const selected=choices.find(({id})=>id===selectedId);
  const lane=tarotDoorMedia(selected);
  const answerCue=tarotDoorAnswerCue;
  const phase=!selected?"choose":revealed?"vista":"opening";
  const [reduced,setReduced]=useState(prefersStill);
  const [media,setMedia]=useState("loading");
  const video=useRef(null);
  const signaled=useRef(null);
  const callback=useRef(onReveal);
  const heading=useRef(null);
  callback.current=onReveal;
  const fallback=reduced||media==="fallback";
  const visibleVideo=media==="playing";
  // An early skip goes to the still vista, not an in-progress door shot.
  const useVideo=Boolean(lane&&!fallback&&media!=="ended"&&(!revealed||(visibleVideo&&video.current?.currentTime>=answerCue)));
  function reveal(){
    if(!selectedId||signaled.current===selectedId||revealed)return;
    signaled.current=selectedId;
    callback.current(selectedId);
  }
  useEffect(()=>{
    const query=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(Boolean(query?.matches));
    query?.addEventListener?.("change",update);
    return ()=>query?.removeEventListener?.("change",update);
  },[]);
  useEffect(()=>{
    if(!useVideo||!video.current)return;
    const element=video.current;
    let obsolete=false;
    const stopTracking=trackApproach(element,lane);
    const resume=()=>{
      if(document.hidden||!playbackActive){element.pause();return;}
      if(element.seeking||element.readyState<2||element.currentTime<tarotDoorOpeningClipStart)return;
      if(!element.ended)void element.play().catch(error=>{
        if(!obsolete&&!document.hidden&&error?.name!=="AbortError")setMedia("fallback");
      });
    };
    resume();
    element.addEventListener("loadeddata",resume);
    document.addEventListener("visibilitychange",resume);
    return ()=>{
      obsolete=true;stopTracking();element.pause();
      element.removeEventListener("loadeddata",resume);
      document.removeEventListener("visibilitychange",resume);
    };
  },[useVideo,lane,playbackActive]);
  useEffect(()=>{
    if(phase!=="opening"||!playbackActive)return;
    if(fallback){
      const timer=setTimeout(reveal,reduced?650:1650);
      return ()=>clearTimeout(timer);
    }
    const timer=setTimeout(()=>{
      if(video.current?.currentTime>=answerCue)reveal();
      else setMedia("fallback");
    },visibleVideo?maxRevealMs:clipWaitMs);
    const poll=setInterval(()=>{
      if(!document.hidden&&video.current?.currentTime>=answerCue)reveal();
    },80);
    return ()=>{clearInterval(poll);clearTimeout(timer);};
  },[phase,selectedId,media,fallback,reduced,playbackActive,answerCue]);
  useEffect(()=>{
    if(phase!=="opening")heading.current?.focus({preventScroll:true});
  },[phase]);
  return <section className="tarot-door-stage" data-scene="tarot-doors" data-tarot-doors
    data-preview-guidance={choices.some(c=>c.when)||undefined} data-phase={phase} data-choice={selected?.id} data-media-lane={lane??undefined}
    data-media-state={fallback?"fallback":media} data-static-opening={phase==="opening"&&fallback||undefined}
    aria-busy={phase==="opening"} aria-labelledby="tarot-door-heading">
    <div className="tarot-door-frame">
      <img className="tarot-door-chamber" src={entrance} alt="" draggable={false}/>
      {selected&&<div className="tarot-door-vista" data-tarot-vista={selected.id} aria-hidden="true"
        style={{backgroundImage:backdrop(selected)}} />}
      {useVideo&&<video key={lane} ref={video} className="tarot-door-video" data-tarot-video={lane}
        data-video-visible={visibleVideo||undefined} aria-hidden="true" muted playsInline disablePictureInPicture
        poster={entrance} preload="auto" src={finale+lane+".mp4"} onPlaying={()=>setMedia("playing")}
        onError={()=>setMedia("fallback")} onEnded={event=>{
          if(event.currentTarget.currentTime>=answerCue){reveal();setMedia("ended");}
          else setMedia("fallback");
        }}/>}
      <div className="tarot-door-glow" aria-hidden="true"/>
      {phase!=="vista"&&<div className="tarot-door-grid" role="group" aria-label="운명의 문 세 가지">
        {tarotDoorsByLane(choices).map(choice=>{
          const {id,title}=choice;
          const visual=tarotDoorMedia(choice);
          if(!paths[visual])return null;
          return <button key={id} type="button" className="tarot-door" data-tarot-door={id}
            data-door-lane={visual} data-active={selected?.id===id||undefined}
            aria-label={title+" 문 열기"} aria-describedby={choice.when?"tarot-guidance-"+id:undefined}
            disabled={Boolean(selected)} onClick={()=>onSelect(id)}>
            <span className="tarot-door-arch" aria-hidden="true" />
            <strong className="tarot-door-label">{title}</strong>
            {choice.when&&<span id={"tarot-guidance-"+id} className="tarot-door-guidance">{choice.when}</span>}
          </button>;
        })}
      </div>}
    </div>
    {phase!=="vista"?<>
      <div className="tarot-door-header">
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>선택의 갈림길</h1>
        {question&&<p className="tarot-door-question" data-tarot-question>{question}</p>}
      </div>
      <div className="tarot-door-hint">
        {phase==="choose"?<>
          <span>마음이 가는 문을 눌러 주세요.{Number.isFinite(secondsLeft)&&<small>문을 선택하지 않으면 핵심 조언 한 문장으로 넘어갑니다.</small>}</span>
          {Number.isFinite(secondsLeft)&&<strong role="timer" aria-label="남은 선택 시간">{secondsLeft}초</strong>}
        </>:<span role="status">{selected.title} · 문이 열립니다</span>}
      </div>
    </>:<>
      <div className="tarot-door-ending">
        <small>{paths[lane].name}</small>
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>{selected.title}</h1>
        <p data-tarot-ending={selected.id}>{selected.body}</p>
      </div>
    </>}
  </section>;
}
