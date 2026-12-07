import React from "react";
import {FaceWaitVisual} from "./face-wait-visual.jsx";
import "./face-analysis-wait.css";
import "./face-wait-visual.css";

export function FaceAnalysisWait({onCancel,photo,ready=false}){
 return <section className="face-analysis-wait" aria-labelledby="face-analysis-title">
  <div className="face-analysis-header">
   <p className="photo-kicker">관상 상담 준비 중</p>
   <h1 id="face-analysis-title">{ready?"관상 상담으로 이어집니다":"정면 사진을 분석하고 있어요"}</h1>
   <p role="status"><span className="face-analysis-dot" aria-hidden="true"/>{ready?"촬영 결과를 열고 있어요.":"분석이 끝나면 정면 사진을 바탕으로 상담이 시작돼요."}</p>
  </div>
  {photo?.image?<FaceWaitVisual photo={photo} ready={ready}/>:<div className="face-analysis-signal" aria-hidden="true">
    <div className="face-analysis-orbit"><i/><i/><i/><i/><span>FORTUNE</span></div><small>상담 준비 중</small>
   </div>}
  {onCancel&&!ready&&<button type="button" className="photo-secondary" onClick={onCancel}>분석 취소</button>}
 </section>;
}
