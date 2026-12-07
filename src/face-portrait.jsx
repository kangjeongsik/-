import {KioskAiPortrait} from "./face-portrait-kiosk.jsx";
import React,{useId} from "react";
import {facePortraitHighlight} from "./face-portrait-geometry.js";
import "./face-portrait-v3.css";

const locations={
  forehead:[160,101],browCenter:[160,139],brows:[137,135],eyes:[137,151],
  nose:[160,179],noseTip:[160,192],cheeks:[119,195],lips:[160,221],chin:[160,251]
};

export function SessionFacePortrait({portrait,regions=[],proof="woodcut"}){
  const region=regions[0],actual=Boolean(portrait?.paths?.length);
  const hair=actual?portrait.wash:null,ink=portrait?.ink,printProof=proof==="ink";
  const active=new Set(facePortraitHighlight(region,portrait));
  const marker=locations[region],clipRoot=useId();
  if(portrait?.aiPortrait)return <KioskAiPortrait portrait={portrait} regions={regions}/>;
  return <svg className="fortune-face-lineart fortune-woodcut-portrait fortune-woodcut-d2" viewBox="0 0 320 360" role="img"
    aria-label={actual?"촬영한 얼굴과 눈매를 그린 흑백 판화 초상":"개인 사진이 아닌 관상 부위 위치 안내"}
    data-capture={actual} data-engraving={Boolean(ink)||undefined} data-proof={printProof?"ink":"woodcut"}>
    <rect className="fortune-woodcut-paper" x="8" y="8" width="304" height="344" rx={printProof?2:14}/>
    {!printProof&&<g aria-hidden="true" className="fortune-woodcut-trim">
      <path d="M30 50v-20h20m220 0h20v20M30 310v20h20m220 0h20v-20"/>
      <path d="M133 333h16m22 0h16m-31 0 4-3 4 3-4 3z"/>
    </g>}
    {actual&&ink&&<>
      <path className="fortune-d2-neck" d={ink.neck}/>
      <path className="fortune-d2-garment" d={ink.garment}/>
      {ink.edges.map(line=><path key={line.name} className="fortune-d2-stroke" data-line={line.style}
        d={line.d}/>)}
      {ink.eyes.map(eye=>{
        const id=clipRoot+"-"+eye.name;
        return <g key={eye.name} className="fortune-d2-eye">
          <defs><clipPath id={id}><path d={eye.mask}/></clipPath></defs>
          <g clipPath={`url(#${id})`}>
            <circle cx={eye.cx} cy={eye.cy} r={eye.r} className="fortune-d2-iris"/>
            <circle cx={eye.cx-eye.r*.28} cy={eye.cy-eye.r*.24} r={Math.max(.65,eye.r*.235)} className="fortune-d2-eye-light"/>
          </g>
          <path className="fortune-d2-stroke" data-line="lid-top" d={eye.upper}/>
          <path className="fortune-d2-stroke" data-line="lid-lower" d={eye.lower}/>
        </g>;
      })}
    </>}
    {hair&&<image className="fortune-woodcut-mark" href={hair} x="0" y="0" width="320" height="360"/>}
    {actual?portrait.paths.filter(line=>active.has(line.name)||!ink&&line.base||ink&&!hair&&line.name==="outline").map(line=>
      <path key={line.name} className="fortune-woodcut-line" data-active={active.has(line.name)||undefined}
        d={line.d} vectorEffect="non-scaling-stroke"/>):
      <>
        <path className="fortune-woodcut-reference" d="M160 83C116 83 96 119 96 159c0 54 23 100 64 125 41-25 64-71 64-125 0-40-20-76-64-76Z"/>
        <path className="fortune-woodcut-reference" d="M160 92v177M103 151h114m-95 70h76"/>
        {marker&&<circle className="fortune-woodcut-locator" cx={marker[0]} cy={marker[1]} r="5"/>}
      </>}
  </svg>;
}
