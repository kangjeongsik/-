import React from "react";
import {faceDirections} from "./face-guided-capture.js";
const label={front:"정면",left:"왼쪽",right:"오른쪽"};
const guide={front:"카메라를 정면으로 보고 잠깐 멈춰 주세요.",left:"고개를 왼쪽으로 조금 돌려 잠깐 멈춰 주세요.",right:"고개를 오른쪽으로 조금 돌려 잠깐 멈춰 주세요."};
export function FaceGuidedProgress({state,onNext,onRetry,onFrontOnly,onRestart}) {
 const active=["capture","retry"].includes(state.phase), front=state.captured.includes("front");
 const complete=["done","done-front"].includes(state.phase);
 const lost=state.pending.map(k=>label[k]).join("·");
 const notice=state.phase==="retry-offer"?lost+"만 다시 찍을 수 있어요.":state.phase==="done"?"세 방향 촬영을 마쳤어요. 풀이는 정면 사진으로 진행합니다.":state.phase==="done-front"?"정면 사진만 사용해요.":active?guide[state.preferred]:state.message;
 return <div className="face-capture-steps" data-guided-status={state.phase}>
  <h2>촬영 진행 상황</h2>
  <ol>{faceDirections.map((k,i)=><li key={k}><span aria-hidden="true">{state.captured.includes(k)?"✓":String(i+1).padStart(2,"0")}</span><div><b>{label[k]}</b><p>{state.captured.includes(k)?"확보 완료":state.preferred===k&&active?"촬영 중":"미확보"}</p></div></li>)}</ol>
  {notice&&<p role="status">{notice}</p>}
  <div className="face-capture-actions">
   {state.phase==="retry-offer"&&<button type="button" className="photo-primary" onClick={onRetry}>{lost}만 다시 촬영</button>}
   {active&&front&&state.pending.length>1&&<button type="button" className="photo-secondary" onClick={onNext}>다른 방향 먼저 찍기</button>}
   {front&&!complete&&<button type="button" className="photo-secondary" onClick={onFrontOnly}>정면만으로 진행</button>}
   {state.phase==="no-front"&&<button type="button" className="photo-secondary" onClick={onRestart}>정면부터 다시 시도</button>}
  </div>
 </div>
}
