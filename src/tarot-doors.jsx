import React,{useEffect,useRef,useState} from "react";
import {tarotDoorMedia,tarotDoorsByLane} from "./tarot-door-media.js";
import "./tarot-doors.css";

const base="/premium-media/journey/continuity/";
const finale="/tarot-finale/";
const paths={
  summit:{vista:"clouds-hold.jpg",mark:"☀",name:"새벽이 열리는 길"},
  garden:{vista:"garden-anchor.jpg",mark:"✧",name:"초록이 피어나는 길"},
  lake:{vista:"lake-hold.jpg",mark:"☾",name:"고요가 머무는 길"}
};
export const tarotDoorVista=choice=>{
 const lane=tarotDoorMedia(choice);
 return lane?finale+lane+".webp":null;
};
const backdrop=choice=>{
 const lane=tarotDoorMedia(choice);
 return lane?"url("+tarotDoorVista(choice)+"),url("+base+paths[lane].vista+")":undefined;
};
export const tarotDoorAnswerCue=4.3;
const tarotDoorPovCue={summit:5.9,garden:5.9,lake:5.9};
const clipWaitMs=3200;
const maxRevealMs=8800;
const prefersStill=()=>Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

export function TarotDoors({choices,question,selectedId,revealed,playbackActive=true,onSelect,onReveal}) {
  const selected=choices.find(({id})=>id===selectedId);
  const lane=tarotDoorMedia(selected);
  const answerCue=tarotDoorPovCue[lane]??tarotDoorAnswerCue;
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
  const useVideo=Boolean(lane&&!fallback&&media!=="ended"&&(!revealed||visibleVideo));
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
    const resume=()=>{
      if(document.hidden||!playbackActive){element.pause();return;}
      if(!element.ended)void element.play().catch(error=>{
        if(!obsolete&&!document.hidden&&error?.name!=="AbortError")setMedia("fallback");
      });
    };
    resume();
    document.addEventListener("visibilitychange",resume);
    return ()=>{obsolete=true;element.pause();document.removeEventListener("visibilitychange",resume);};
  },[useVideo,lane,playbackActive]);
  useEffect(()=>{
    if(phase!=="opening"||!playbackActive)return;
    if(fallback){
      const timer=setTimeout(reveal,reduced?30:1650);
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
    data-phase={phase} data-choice={selected?.id} data-media-lane={lane??undefined}
    data-media-state={fallback?"fallback":media} data-static-opening={phase==="opening"&&fallback||undefined}
    aria-busy={phase==="opening"} aria-labelledby="tarot-door-heading">
    <div className="tarot-door-chamber" aria-hidden="true" />
    {useVideo&&<video ref={video} className="tarot-door-video" data-tarot-video={lane}
      data-video-visible={visibleVideo||undefined} aria-hidden="true" muted playsInline disablePictureInPicture
      preload="auto" src={finale+lane+".mp4"} onPlaying={()=>setMedia("playing")}
      onError={()=>setMedia("fallback")} onEnded={event=>{
        if(event.currentTarget.currentTime>=answerCue){reveal();setMedia("ended");}
        else setMedia("fallback");
      }}/>}
    {phase!=="vista"?<>
      <header className="tarot-door-header">
        <small>운명의 문 · 마지막 장면</small>
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>선택의 갈림길</h1>
        {phase==="choose"&&question&&<p className="tarot-door-question" data-tarot-question>{question}</p>}
        <p>{phase==="opening"?"선택한 문이 열립니다.":"지금 가장 마음이 가는 길의 문을 열어 보세요."}</p>
      </header>
      <div className="tarot-door-grid" aria-label="운명의 문 세 가지">
        {tarotDoorsByLane(choices).map((choice,i)=>{
          const {id,title}=choice;
          const visual=tarotDoorMedia(choice);
          const path=paths[visual];
          if(!path)return null;
          const active=selected?.id===id;
          return <button key={id} type="button" className="tarot-door" data-tarot-door={id}
            data-door-lane={visual}
            data-active={active||undefined} aria-label={title+" 문 열기"} disabled={Boolean(selected)}
            onClick={()=>onSelect(id)}>
            <span className="tarot-door-arch" aria-hidden="true">
              <span className="tarot-door-under" />
              {active&&fallback&&<span className="tarot-door-glimpse" style={{backgroundImage:backdrop(choice)}} />}
              <span className="tarot-door-wing tarot-door-west" />
              <span className="tarot-door-wing tarot-door-east" />
              <span className="tarot-door-mark">{path.mark}</span>
            </span>
            <span className="tarot-door-label">
              <small aria-hidden="true">{["I","II","III"][i]}</small><strong>{title}</strong>
            </span>
          </button>;
        })}
      </div>
      <div className="tarot-door-glow" aria-hidden="true" />
    </>:<>
      <div className="tarot-door-vista" data-tarot-vista={selected.id} aria-hidden="true"
        style={{backgroundImage:backdrop(selected)}} />
      <div className="tarot-door-ending">
        <small>{paths[lane].name}</small>
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>{selected.title}</h1>
        <p data-tarot-ending={selected.id}>{selected.body}</p>
      </div>
    </>}
  </section>;
}
