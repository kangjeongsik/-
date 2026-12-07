import React,{useEffect,useId,useState} from "react";
import {capturedPalmTexture} from "./palm-line-scan.js";
import "./captured-palm-frame.css";

const path=points=>points.map(({x,y},i)=>[i?"L":"M",(x*1000).toFixed(1),(y*1000).toFixed(1)].join(" ")).join(" ");
const polygon=points=>points?.map(({x,y})=>`${x*1000},${y*1000}`).join(" ");
export function CapturedPalmFrame({photo,scan=false,lineKey}){
  const clipId=useId().replaceAll(":","_");
  const [texture,setTexture]=useState(null);
  useEffect(()=>{
    if(!scan)return;
    let cancelled=false;
    capturedPalmTexture(photo).then(({paths})=>{if(!cancelled)setTexture({photo,paths});});
    return()=>{cancelled=true;};
  },[photo,scan]);
  const result=texture?.photo===photo?texture:null;
  const matched=lineKey?photo.lines?.[lineKey]:null;
  const aspect=Number.isFinite(photo.aspect)&&photo.aspect>0?photo.aspect:.72;
  return <div className="captured-palm-frame" data-palm-scanning={scan||undefined}>
    <div className="captured-palm-image" style={{"--palm-image-aspect":aspect}}>
      <img src={photo.image} alt={scan?"이번 분석에 사용한 손바닥 사진":"상담에 사용한 실제 손바닥 사진"}/>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        {scan&&photo.region&&<defs><clipPath id={clipId}><polygon points={polygon(photo.region)}/></clipPath></defs>}
        {scan&&photo.region&&<g clipPath={`url(#${clipId})`}>
          <rect className="palm-scan-sweep" x="0" y="160" width="1000" height="30"/>
            {result?.paths.map(({points,major},i)=><g key={i} style={{"--palm-delay":`${(major ? .16*i:1.25+(i%11)*.18).toFixed(2)}s`}}>
            <path className="palm-linger-line" pathLength="100" d={path(points)}/>
            <path className={`palm-moving-line ${major?"palm-major-line":"palm-fine-line"}`} pathLength="100" d={path(points)}/>
          </g>)}
        </g>}
        {matched?.map((points,i)=><path key={lineKey+i} className="palm-active-line" data-palm-line={lineKey} pathLength="100" d={path(points)}/>)}
      </svg>
    </div>
    {!scan&&lineKey&&!matched?.length&&<small className="palm-unlocated">사진에서 이 주름의 경로를 다른 주름과 확실히 구분하지 못해 표시하지 않았어요.</small>}
  </div>;
}
