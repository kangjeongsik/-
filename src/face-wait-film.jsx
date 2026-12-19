import React,{useEffect,useState} from "react";
import "./face-wait-film.css";

const scenes=[
 ["윤곽","얼굴 전체의 선","옛 도감은 얼굴 안쪽을 보기 전에, 이마부터 턱까지 이어지는 선을 먼저 그렸어요."],
 ["이마","위쪽의 여백","이마는 얼굴을 위·가운데·아래로 나누어 보는 전통 도식의 첫 부분이에요."],
 ["눈","눈 주변의 균형","눈 주위는 경계와 간격을 중심으로 살펴봤어요. 사진의 조명에 따라 선이 다르게 보일 수 있어요."],
 ["코","얼굴 중앙의 기준","예전 도식에서 코는 얼굴 가운데에서 위아래 위치를 짚는 기준이었어요."]
];
const frames=["M290 83c-94 0-150 63-150 156 0 74 45 163 150 209 105-46 150-135 150-209 0-93-56-156-150-156z","M170 194q120-86 240 0M188 165q102-74 204 0","M168 231q50-43 102 0-51 43-102 0m142 0q50-43 102 0-51 43-102 0","M289 226c-9 57-43 99-28 114 12 14 42 14 57 0"];
export function FaceWaitingFilm({phase="analysis"}){
 const [chapter,setChapter]=useState(0),[failed,setFailed]=useState(false),[running,setRunning]=useState(false);
 const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 useEffect(()=>{const q=window.matchMedia("(prefers-reduced-motion: reduce)"),change=()=>setReduced(q.matches);q.addEventListener("change",change);return()=>q.removeEventListener("change",change);},[]);
 useEffect(()=>{if(reduced)return;const t=setInterval(()=>setChapter(c=>(c+1)%scenes.length),7500);return()=>clearInterval(t);},[reduced]);
 const [feature,title,copy]=scenes[chapter];
 return <section className="face-wait-film" data-phase={phase} aria-label="관상 대기 영상">
  {!reduced&&!failed&&<video className="face-wait-film-video" muted autoPlay playsInline loop preload="metadata"
    src="/wait-films/face-optical-light.mp4" data-playing={running||undefined}
    onPlaying={()=>setRunning(true)} onWaiting={()=>setRunning(false)} onError={()=>setFailed(true)} aria-hidden="true"/>}
  <svg className="face-wait-film-diagram" viewBox="0 0 580 500" aria-hidden="true">
   <circle cx="290" cy="252" r="224"/><circle cx="290" cy="252" r="191"/><path d="M290 29v446M66 252h448M131 94l318 318m0-318L131 412"/>
   {frames.map((d,i)=><path key={d} d={d} className="face-wait-film-line" data-current={i===chapter||undefined} pathLength="1"/>)}
  </svg>
  <div className="face-wait-film-text" key={chapter}><small>운명의 거울 · 관상 도감 {String(chapter+1).padStart(2,"0")}/04</small><strong>{feature} · {title}</strong><p>{copy}</p></div>
  <div className="face-wait-film-progress" aria-hidden="true">{scenes.map(([name],i)=><i key={name} data-current={i===chapter||undefined}/>)}</div>
 </section>;
}
