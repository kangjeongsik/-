import React,{useEffect,useRef,useState} from "react";
import {faceTransformConcepts,faceTransformInput} from "./face-transform-client.js";
import "./face-transform-inline.css";

export function FaceTransformInline({onApply,onSkip}){
  const [choice,select]=useState(null),[adult,setAdult]=useState(false),[edit,setEdit]=useState(false),[share,setShare]=useState(false);
  const skip=useRef(onSkip);skip.current=onSkip;
  useEffect(()=>{const timer=setTimeout(()=>skip.current(),60000);return()=>clearTimeout(timer);},[]);
  const reset=next=>{select(next);setAdult(false);setEdit(false);setShare(false);};
  const request=faceTransformInput({available:true,kind:"face",adult,edit,share,concept:choice});
  return <section className="face-transform-inline" aria-label="사진 변환 선택">
    <h2>내 사진을 다른 스타일로 볼까요?</h2>
    <p>아래는 예시 이미지예요. 선택하지 않아도 관상 풀이를 볼 수 있어요.</p>
    <div className="face-transform-inline-grid" role="group" aria-label="네 가지 스타일">
      {Object.entries(faceTransformConcepts).map(([id,{label}])=><button key={id} type="button" aria-pressed={choice===id} onClick={()=>reset(id)} data-transform-choice={id}>
        <img src={"/face-ending-examples/"+id+".jpg"} width={160} height={160} alt=""/><span>{label}</span>
      </button>)}
    </div>
    {choice&&<fieldset><legend>사진 변환 동의</legend>
      {choice==="feminine"&&<p>사진 스타일만 바뀌며 성별을 판단하지 않아요.</p>}
      <label><input type="checkbox" checked={adult} onChange={e=>{setAdult(e.target.checked);if(!e.target.checked){setEdit(false);setShare(false);}}}/> 만 19세 이상이며 사진 속 인물은 저입니다.</label>
      <p>변환에 동의하면 촬영 사진을 OpenAI 이미지 생성 서비스에 보내요. 원본은 리포트나 QR에 남기지 않아요. 변환 이미지의 QR 공유는 별도 선택이며, 공유하면 링크를 가진 사람이 최대 24시간 볼 수 있어요.</p>
      <label><input type="checkbox" checked={edit} disabled={!adult} onChange={e=>{setEdit(e.target.checked);if(!e.target.checked)setShare(false);}}/> 사진 편집 및 전송에 동의합니다.</label>
      <label><input type="checkbox" checked={share} disabled={!edit} onChange={e=>setShare(e.target.checked)}/> 변환 이미지를 내 비공개 QR 결과에 넣기 (선택)</label>
      <button type="button" className="photo-primary" disabled={!request} onClick={()=>request&&onApply(request)}>선택한 스타일로 변환하기</button>
    </fieldset>}
    <button type="button" className="photo-secondary" onClick={onSkip}>선택하지 않기</button>
  </section>;
}
