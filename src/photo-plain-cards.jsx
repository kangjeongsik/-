import React from "react";
import {photoPlainReading} from "./photo-plain-reading.js";
import {palmLineNarratives} from "./palm-line-story.js";
import {faceDigestForReport} from "./face-stage-reading.js";
import "./photo-plain-cards.css";

export function PhotoPlainCards({kind,sections,palmReading,livePalm=false,faceReport}){
  if(kind==="face"){
    const {headline,cards}=faceDigestForReport(faceReport??{sections});
    if(!cards.length)return null;
    const observationFirst=faceReport?.faceDigest?.flow==="observation-first-v2";
    const structured=observationFirst||faceReport?.faceDigest?.flow==="symbol-first-v1";
    return <section className="photo-plain-cards fortune-face-reading" aria-label="한눈에 보는 관상 풀이">
      <h2>한눈에 보는 관상 풀이</h2>
      <p><strong>오늘의 한 줄</strong> · {headline}</p>
      {cards.map(({id,category,title,basis,interpretation,practice,meaning})=><article key={id}>
        <h3>{title}</h3>
        {structured&&meaning&&<>{!observationFirst&&<p>{meaning}</p>}
          <p className="fortune-face-basis"><b>사진에서 보이는 모습</b> {basis}</p>
          {observationFirst&&<p>{meaning}</p>}</>}
        {(interpretation??"").split(/\n\n/u).map((line,i)=><p className="fortune-face-answer" key={i}>{line}</p>)}
        {practice&&<p className="fortune-face-practice"><b>생활에 옮기면</b> {practice}</p>}
        {basis&&!(structured&&meaning)&&<p className="fortune-face-basis"><b>풀이에 참고한 부위</b> {basis}</p>}
      </article>)}
    </section>;
  }
  const palm=kind==="palm"&&livePalm?palmLineNarratives(sections,palmReading):null;
  if(palm){
    const unknown=palm.detail.filter(d=>!d.feature);
    const lineNames={life:"생명선 · 생활",head:"두뇌선 · 판단",heart:"감정선 · 인연",fate:"운명선 · 일"};
    return <section className="photo-plain-cards" aria-label="한눈에 보는 손금 풀이">
      <h2>한눈에 보는 손금 풀이</h2>
      {palm.detail.filter(d=>d.feature).map(({key,feature,application,evidence})=><article key={key}>
        <h3>{lineNames[key]}</h3>
        <p><strong>{feature.answer}</strong></p>
        <p>{feature.why} {feature.contrast}</p>
        <p>{application}</p>
        <p><small>풀이에 참고한 모습 · {evidence}</small></p>
      </article>)}
      {unknown.length>0&&<p>사진에서 확인되지 않아 풀이하지 않은 선 · {unknown.map(({key})=>lineNames[key].split(" · ")[0]).join(", ")}</p>}
      {palm.synthesis&&<article><h3>두 선을 함께 보면</h3><p>{palm.synthesis.meaning}</p>
        {palm.synthesis.question&&<p>{palm.synthesis.question}</p>}</article>}
    </section>;
  }
  const reading=photoPlainReading(kind,sections);
  return <section className="photo-plain-cards" aria-label="한눈에 보는 풀이">
    <h2>한눈에 보는 풀이</h2>
    <p>사진에서 보인 모양과 옛 풀이가 들려주는 이야기를 나눠 담았습니다.</p>
    {reading.length?reading.map(topic=><article key={topic.label}>
      <h3>{topic.label}</h3>
      <p><b>사진에서 본 모습</b> {topic.evidence.map(item=>item.text).join(" ")}</p>
      <p><b>옛 풀이로 보면</b> {topic.symbol} {topic.answer}</p>
      <p><b>내 생활에 빗대면</b> {topic.example}</p>
    </article>):<p>사진에서 뚜렷하게 확인된 부분이 적어, 보이지 않는 모양까지 짐작해 풀이하지 않았어요.</p>}
  </section>;
}
