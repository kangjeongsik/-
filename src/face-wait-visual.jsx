import "./wait-continuity.css";
import {CinematicWaitLoop} from "./cinematic-wait-loop.jsx";
import React,{useEffect,useId,useMemo,useState} from "react";
import {faceDisplayCrop,highlightCapturedFace} from "./face-analysis-media.js";
import {smoothFacePath} from "./face-scan-mesh.js";
import {FACE_SCAN_INFO,FACE_SCAN_LABEL,FACE_SCAN_ORDER,FACE_CARD_MS,FACE_INTRO_END,faceWaitFrame} from "./face-wait-motion.js";

const phaseName={overview:"얼굴 전체 스캔",outline:"부위별 윤곽 스캔",explain:"전통 관상 안내",ready:"상담 준비 완료"};
const outlineClosed=new Set(["eyeL","eyeR","lips"]);
const threshold=(v)=>Number.isFinite(v)&&v>=0&&v<=1;
export const measuredJawTip = points => points.reduce((low,p)=>p.y>low.y?p:low,points[0]);
function anchoredRegions(geometry,crop){
 const project=p=>({x:(p.x-crop.x)/crop.w,y:(p.y-crop.y)/crop.h});
 return Object.fromEntries(FACE_SCAN_ORDER.flatMap(key=>{
  const paths=highlightCapturedFace(geometry,[key]).flatMap(({name,points})=>{
   const source=name==="forehead"?geometry?.foreheadGuide:points;
   if(!Array.isArray(source)||source.length<3)return [];
   const local=source.map(project);
   // Keep the lower silhouette on measured points; smoothing can pull the overlay inside the jaw.
   const d=name==="chin"&&local.length>=3&&local.every(p=>threshold(p.x)&&threshold(p.y))?
     local.map((p,i)=>(i?"L":"M")+Math.round(p.x*1000)+" "+Math.round(p.y*1000)).join(" "):smoothFacePath(local,outlineClosed.has(name));
   return d?[{d,name,local}]:[];
  });
  const target=paths.find(p=>key==="nose"&&p.name==="noseTip"||key==="brows"&&p.name==="browR"||key==="eyes"&&p.name==="eyeR")??paths[0];
  if(!target)return [];
  const center=key==="chin"?measuredJawTip(target.local):key==="forehead"?target.local[Math.floor(target.local.length/2)]:target.local.reduce((a,p)=>({x:a.x+p.x/target.local.length,y:a.y+p.y/target.local.length}),{x:0,y:0});
  if(!threshold(center.x)||!threshold(center.y))return [];
  return [[key,{center,paths}]];
 }));
}
export function FaceWaitVisual({photo,ready=false,allowDecorativeMedia=false}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const crop=useMemo(()=>faceDisplayCrop(photo.aspect,photo.geometry?.bounds,.84),[photo.aspect,photo.geometry]);
 const regions=useMemo(()=>anchoredRegions(photo.geometry,crop),[photo.geometry,crop]);
 const anchors=useMemo(()=>Object.fromEntries(Object.entries(regions).map(([k,v])=>[k,v.center])),[regions]);
 const [time,setTime]=useState(0);
 const [waitAtmosphere,setWaitAtmosphere]=useState(0);
 const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 useEffect(()=>{
  const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
  const change=()=>setReduced(mq.matches);
  mq.addEventListener("change",change);
  return ()=>mq.removeEventListener("change",change);
 },[]);
 useEffect(()=>{
  if(ready)return;
  const start=performance.now();let token;
  const end=(reduced?0:FACE_INTRO_END)+Object.keys(FACE_SCAN_INFO).length*FACE_CARD_MS;
  let slow;
  const step=()=>setTime(performance.now()-start);
  const tick=ts=>{const elapsed=ts-start;setTime(elapsed);if(elapsed<end)token=requestAnimationFrame(tick);else slow=setInterval(step,1000);};
  if(reduced)slow=setInterval(step,1000);
  else token=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(token);clearInterval(slow);};
 },[photo.image,ready,reduced]);
 const frame=faceWaitFrame(time,anchors,{ready,reducedMotion:reduced});
 const a=frame.focus?anchors[frame.focus]:null, info=frame.stage==="explain"?FACE_SCAN_INFO[frame.focus]:null;
 const active=frame.stage==="outline"&&frame.focus?FACE_SCAN_LABEL[frame.focus]:null;
 const awaiting=frame.stage==="explain"&&!info;
 const seconds=Math.floor(time/1000);
 const py=a?a.y*1000:0, px=a?a.x*1000:0;
 const beam=frame.scanY===null?null:frame.scanY*1000;
 const origin={width:100/crop.w+"%",height:100/crop.h+"%",left:-100*crop.x/crop.w+"%",top:-100*crop.y/crop.h+"%"};
 const pathStyle=a?{"--face-wait-focus-y":(a.y*100)+"%"}:{};
 return <>
  {awaiting&&allowDecorativeMedia&&<CinematicWaitLoop kind="face" onAtmosphere={setWaitAtmosphere}/>}
  <div className="face-wait-motion" data-wait-continues={awaiting||undefined} data-wait-phase={frame.stage} style={pathStyle}>
   <figure className="face-wait-photo" style={{aspectRatio:crop.aspect}}>
    <div className="face-wait-image-plane" style={origin}><img src={photo.image} alt="이번 관상 상담에 사용하는 촬영 사진" draggable="false"/></div>
    <svg className="face-wait-guides" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs><linearGradient id={id+"-scan"} x1="0" x2="0" y1="0" y2="1">
       <stop offset="0" stopColor="#1cdef4" stopOpacity="0"/><stop offset=".90" stopColor="#1cdef4" stopOpacity=".26"/><stop offset="1" stopColor="#1cdef4" stopOpacity=".10"/>
      </linearGradient></defs>
      {frame.keys.flatMap(key=>regions[key].paths.map(({d,name})=><path className="face-wait-trace" data-feature={name} data-active={key===frame.focus} pathLength="1" d={d} key={key+"-"+name}/>))}
      {beam!==null&&<g transform={"translate(0 "+beam+")"}><rect x="0" y="-68" width="1000" height="70" fill={"url(#"+id+"-scan)"}/><line className="face-wait-laser-glow" x1="14" x2="986" y1="0" y2="0"/><line className="face-wait-laser-core" x1="14" x2="986" y1="0" y2="0"/></g>}
      {a&&<g className="face-wait-leader" data-region={frame.focus}><path d={"M1000 "+py+"H"+px}/><circle cx={px} cy={py} r="15"/><circle className="face-wait-end" cx={px} cy={py} r="6"/></g>}
    </svg>
    <span aria-hidden="true" className="face-wait-camera-ticks"/>
    {awaiting&&<span aria-hidden="true" className="face-wait-afterglow"/>}
   </figure>
   <div className="face-wait-notes">
    <div className="face-wait-annotation" data-linked={Boolean(a)} key={frame.stage+":"+frame.focus}>
     <small>{info?"분석 대기 · 상담 시작 전":phaseName[frame.stage]}</small>
     <h2>{info?info.title:active??(frame.stage==="explain"?"상담 준비 중":frame.stage==="ready"?"결과를 열고 있어요":"먼저 전체를 살펴봐요")}</h2>
     {info&&<p>촬영한 사진에서 보이는 부분을 확인하고 있어요. 아직 개인 상담은 시작하지 않았어요.</p>}
     {awaiting&&<p>촬영은 끝났어요. 방금 찍은 사진으로 풀이를 준비하고 있어요. <span aria-hidden="true">({seconds}초 경과)</span></p>}
     {awaiting&&waitAtmosphere>0&&<p aria-hidden="true">{waitAtmosphere%2?"사진은 다시 찍지 않아도 돼요.":"준비가 끝나면 바로 상담을 시작할게요."}</p>}
     {awaiting&&seconds>=45&&waitAtmosphere===0&&<p>조금 더 걸리고 있어요. 다시 촬영하지 않아도 됩니다.</p>}
    </div>
   </div>
  </div>
  <div className="face-wait-stages" aria-label="대기 화면 안내">
   {["overview","outline","explain"].map(k=><span data-active={k===frame.stage} key={k}>{phaseName[k]}</span>)}
  </div>
  <p className="face-wait-disclaimer">전통 관상 안내이며, 실제 상담 결과는 준비되는 대로 보여 드려요.</p>
 </>;
}
