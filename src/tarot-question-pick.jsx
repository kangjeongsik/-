import React,{useEffect,useRef} from "react";
import {Stage} from "./kiosk-design";
import "./tarot-question-pick.css";
import {OrbitCard,topicArt} from "./fortune-orbit.jsx";

export function TarotQuestionPick({topic,topicKey,questions,picked,onPick,onBack,homeControl}){
  const focus=useRef(null);
  useEffect(()=>{
    window.scrollTo(0,0);
    focus.current?.focus({preventScroll:true});
  },[topic]);
  return <Stage className="tarot-question-stage tarot-question-orbit" label={`운명의 타로 · ${topic}`}
    title="지금 가장 궁금한 질문을 골라 주세요"
    subtitle="이 한 가지 질문으로 세 장의 카드와 마지막 선택의 문이 이어집니다.">
    <div className="fortune-question-layout">
      <div className="fortune-question-chosen" aria-hidden="true">
        <OrbitCard item={{key:topicKey,label:topic,art:topicArt(topicKey)}}/>
        {!picked&&<video src="/fortune-orbit/topic-glow.webm" autoPlay muted playsInline disablePictureInPicture aria-hidden="true"/>}
      </div>
    <div className="tarot-question-picker" aria-label={`${topic} 질문`}>
      {questions.map(({id,title},i)=>
        <button key={id} type="button" ref={i===(picked?questions.findIndex(q=>q.id===picked):0)?focus:null}
          className="tarot-question-option" data-question-id={id} data-current={picked===id||undefined}
          onClick={()=>onPick(id)}>
          <span aria-hidden="true" className="tarot-question-number">{String(i+1).padStart(2,"0")}</span>
          <strong>{title}</strong>
          <span aria-hidden="true" className="tarot-question-arrow">→</span>
        </button>)}
      {questions.length===0&&<p className="tarot-question-unavailable" role="status">질문을 찾을 수 없어요. 관심 분야를 다시 골라 주세요.</p>}
    </div>
    </div>
    <nav className="tarot-stage-nav" aria-label="이전 단계">{homeControl}<button type="button" className="secondary tarot-question-back" onClick={onBack}>운세 다시 고르기</button></nav>
  </Stage>;
}
