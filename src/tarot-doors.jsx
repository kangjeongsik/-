import React,{useEffect,useRef} from "react";
import "./tarot-doors.css";

const base="/premium-media/journey/continuity/";
const paths={
  advance:{vista:"clouds-hold.jpg",mark:"☀",name:"새벽이 열리는 길"},
  refine:{vista:"garden-anchor.jpg",mark:"✧",name:"등불이 비추는 길"},
  pause:{vista:"lake-hold.jpg",mark:"☾",name:"고요가 머무는 길"}
};
export const tarotDoorVista=id=>Object.hasOwn(paths,id)?base+paths[id].vista:null;

export function TarotDoors({choices,question,selectedId,revealed,onSelect,onReveal}) {
  const selected=choices.find(({id})=>id===selectedId);
  const phase=!selected?"choose":revealed?"vista":"opening";
  const callback=useRef(onReveal);
  const heading=useRef(null);
  callback.current=onReveal;
  useEffect(()=>{
    if(phase!=="opening")return;
    const reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const timer=setTimeout(()=>callback.current(selectedId),reduced?30:1650);
    return ()=>clearTimeout(timer);
  },[phase,selectedId]);
  useEffect(()=>{
    if(phase!=="opening")heading.current?.focus({preventScroll:true});
  },[phase]);
  return <section className="tarot-door-stage" data-scene="tarot-doors" data-tarot-doors
    data-phase={phase} data-choice={selected?.id} aria-busy={phase==="opening"} aria-labelledby="tarot-door-heading">
    <div className="tarot-door-chamber" aria-hidden="true" />
    {phase!=="vista"?<>
      <header className="tarot-door-header">
        <small>운명의 문 · 마지막 장면</small>
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>선택의 갈림길</h1>
        {phase==="choose"&&question&&<p className="tarot-door-question" data-tarot-question>{question}</p>}
        <p>{phase==="opening"?"선택한 문이 열립니다.":"지금 가장 마음이 가는 길의 문을 열어 보세요."}</p>
      </header>
      <div className="tarot-door-grid" aria-label="운명의 문 세 가지">
        {choices.map(({id,title},i)=>{
          const path=paths[id];
          if(!path)return null;
          const active=selected?.id===id;
          return <button key={id} type="button" className="tarot-door" data-tarot-door={id}
            data-active={active||undefined} aria-label={title+" 문 열기"} disabled={Boolean(selected)}
            onClick={()=>onSelect(id)}>
            <span className="tarot-door-arch" aria-hidden="true">
              <span className="tarot-door-under" />
              {active&&<span className="tarot-door-glimpse" style={{backgroundImage:"url("+tarotDoorVista(id)+")"}} />}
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
        style={{backgroundImage:"url("+tarotDoorVista(selected.id)+")"}} />
      <div className="tarot-door-ending">
        <small>{paths[selected.id].name}</small>
        <h1 id="tarot-door-heading" ref={heading} tabIndex={-1}>{selected.title}</h1>
        <p data-tarot-ending={selected.id}>{selected.body}</p>
      </div>
    </>}
  </section>;
}
