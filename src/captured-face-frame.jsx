import React,{useId} from "react";
import {faceDisplayCrop,highlightCapturedFace} from "./face-analysis-media.js";
import {smoothFacePath} from "./face-scan-mesh.js";
import "./captured-face-frame.css";

const surfacesByRegion={outline:["forehead","cheekL","cheekR","chin"],forehead:["forehead"],browCenter:["forehead"],
  cheeks:["cheekL","cheekR"],nose:["nose"],noseTip:["nose"],noseWings:["nose"],chin:["chin"]};
const emittedZones=["forehead","cheekL","cheekR","nose","chin"];
const ridgeKeys=new Set(emittedZones);
const isLoop=name=>["outline","eyeL","eyeR","lips"].includes(name);
export function FaceScan({geometry,phase,regions=[],visibleSideOnly=false,liveSweep=false}){
  const id=useId().replace(/[^A-Za-z0-9_-]/g,"");
  const face=geometry?.paths?.[0];
  const outline=smoothFacePath(face,true);
  // A far-side mesh still carries points even when that contour is behind the face.
  // In guided capture show only the camera-facing outer cheek and jaw on oblique views.
  const side=visibleSideOnly&&face?.length===37&&Math.abs(geometry.turn)>=.10;
  const visibleOutline=side?smoothFacePath(geometry.turn<0?face.slice(7,19):face.slice(18,30),false):outline;
  if(!outline||geometry.error||["idle","seek","review"].includes(phase))return null;
  const reading=phase==="reading", layout=geometry.faceScan?.surfaces??{};
  const focus=new Set(regions.flatMap(region=>surfacesByRegion[region]??[]));
  const accents=highlightCapturedFace(geometry,regions).filter(({name})=>name!=="outline"&&(!ridgeKeys.has(name)||!layout[name]));
  return <svg aria-hidden="true" className="face-scan-svg" data-scan={phase} data-live-sweep={liveSweep||undefined} viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <defs>
      <clipPath id={id+"-face"}><path d={outline}/></clipPath>
      <radialGradient id={id+"-sky"} cx="50%" cy="40%" r="71%">
        <stop offset="0" stopColor="#d9faff" stopOpacity=".62"/>
        <stop offset=".56" stopColor="#82ddec" stopOpacity=".38"/>
        <stop offset="1" stopColor="#5ebadb" stopOpacity=".07"/>
      </radialGradient>
      <linearGradient id={id+"-beam"} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#70d8e3" stopOpacity="0"/>
        <stop offset=".72" stopColor="#70d8e3" stopOpacity=".09"/>
        <stop offset=".96" stopColor="#e9fffc" stopOpacity=".23"/>
        <stop offset="1" stopColor="#7ce9ed" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g clipPath={"url(#"+id+"-face)"}>
      {emittedZones.map(name=>{
        const shape=smoothFacePath(layout[name],true);
        const active=focus.has(name);
        return shape&&(!reading||active)?<path className="face-scan-surface" d={shape} style={{fill:"url(#"+id+"-sky)"}} data-active={active} key={name}/>:null;
      })}
      <g className="face-scan-beam"><rect x="0" y="300" width="1000" height="150" fill={"url(#"+id+"-beam)"}/>{liveSweep&&<><line className="face-live-scan-glow" x1="0" x2="1000" y1="446" y2="446"/><line className="face-live-scan-line" x1="0" x2="1000" y1="446" y2="446"/></>}</g>
    </g>
    <path className="face-scan-outline" data-visible-side={side||undefined} d={visibleOutline}/>
    {accents.length>0&&<g className="face-scan-emphasis" data-regions={regions.join(" ")} key={regions.join(" ")}>
      {accents.map(({name,points})=><path key={name} d={smoothFacePath(points,isLoop(name))}/>)}
    </g>}
  </svg>;
}

export function CapturedFaceFrame({photo,regions=[],analysis=false}){
  const source=photo?.image;
  // In print dialogs and browser saving, retaining pixels in the DOM is not needed.
  if(!source)return null;
  const crop=faceDisplayCrop(photo.aspect,photo.geometry?.bounds,analysis?1.36:1.02);
  const plane={width:100/crop.w+"%",height:100/crop.h+"%",left:-100*crop.x/crop.w+"%",top:-100*crop.y/crop.h+"%"};
  return <div className="captured-face-frame" data-analysis={analysis||undefined} style={{aspectRatio:crop.aspect}}>
    <div className="captured-face-plane" style={plane}>
      <img src={source} alt="이번 관상 분석에 사용한 촬영 사진" draggable="false"/>
      <FaceScan geometry={photo.geometry} phase={analysis?"analysis":"reading"} regions={regions}/>
    </div>
    <span className="captured-face-corners" aria-hidden="true"/>
  </div>;
}
