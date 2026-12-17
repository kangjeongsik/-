import React,{useEffect,useState} from "react";
import {photoDesign} from "./photo-design.js";
import {photoFilm,photoPoster} from "./photo-film.js";
import {PhotoPrivacy} from "./photo-privacy";
import {CapturedPalmFrame} from "./captured-palm-frame.jsx";
import {FaceAnalysisWait} from "./face-analysis-wait.jsx";
import "./photo-stage.css";
import {AnalysisWaitLoop} from "./analysis-wait-loop.jsx";
import "./palm-capture-view.css";

export function PhotoStage({kind,phase="capture",onFilmDone,filmEnded=false,showFilm=true,quietFaceWait=false,quietPalmWait=false,captureFocus=false,children}){
  const quiet=quietFaceWait||quietPalmWait;
  const poster=quiet?null:photoPoster(kind);
  const clip=showFilm&&(phase==="intro"||phase==="reveal")?photoFilm(kind,phase==="intro"?"entry":"reveal"):null;
  const [failed,setFailed]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [posterReady,setPosterReady]=useState(false);
  return <main className="photo-cinema" data-kind={kind} data-phase={phase}
    data-face-wait={quietFaceWait||undefined} data-palm-wait={quietPalmWait||undefined} data-capture-focus={captureFocus||undefined} data-poster-copy={posterReady&&!playing||undefined}>
    {!quiet&&<div className="photo-cinema-backdrop" aria-hidden="true">
      {poster&&<img src={poster} alt="" onLoad={()=>setPosterReady(true)} onError={()=>setPosterReady(false)}/>}
      {clip&&!failed&&<video src={clip} muted autoPlay playsInline preload="auto" onEnded={onFilmDone}
        data-playing={playing} onPlaying={()=>setPlaying(true)} onWaiting={()=>setPlaying(false)}
        onError={()=>{setPlaying(false);setFailed(true);onFilmDone?.();}}
        ref={element=>{if(element&&filmEnded)element.pause();}}/>}
      <div className="photo-cinema-sweep"/>
    </div>}
    <header className="photo-cinema-brand"><b>FORTUNE</b><span>운명의 문</span></header>
    {children}
  </main>;
}

export function PhotoEntry({kind,enter,back,entryLabel,alternateEntry}){
  const d=photoDesign[kind];
  return <PhotoStage kind={kind} phase="entry" captureFocus={kind==="palm"}>
    <div className="photo-entry-copy">
      <p className="photo-kicker">{d.english}</p>
      <h1>{d.title}</h1>
      <p>{d.subtitle}</p>
      <PhotoPrivacy/>
      <div className="photo-actions"><button type="button" className="photo-primary" onClick={enter}>{entryLabel??d.name+" 입장"}</button>
        {alternateEntry&&<a className="photo-secondary" href={alternateEntry.href}>{alternateEntry.label}</a>}
        <button type="button" className="photo-secondary" onClick={back}>상품 선택으로</button></div>
    </div>
  </PhotoStage>;
}

function FaceReveal({ready,onComplete,onCancel,photo}){
  useEffect(()=>{if(ready)onComplete();},[ready,onComplete]);
  return <PhotoStage kind="face" phase="reveal" showFilm={false} quietFaceWait><div className="photo-wait-film" data-kind="face" aria-hidden="true"><AnalysisWaitLoop kind="face"/></div><FaceAnalysisWait photo={photo} ready={ready} onCancel={ready?undefined:onCancel}/></PhotoStage>;
}

export function PhotoInterlude(props){
  if(props.kind==="face"&&props.phase==="reveal")return <FaceReveal {...props}/>;
  if(props.kind==="palm"&&props.phase==="reveal")return <PalmReveal {...props}/>;
  return <ClassicPhotoInterlude {...props}/>;
}
function ClassicPhotoInterlude({kind,phase,ready,onComplete,onCancel}){
  const [ended,setEnded]=useState(()=>!photoFilm(kind,phase==="intro"?"entry":"reveal"));
  useEffect(()=>{
    if(ended)return;
    const timer=setTimeout(()=>setEnded(true),16000);
    return()=>clearTimeout(timer);
  },[ended]);
  useEffect(()=>{if(ended&&ready)onComplete();},[ended,ready,onComplete]);
  return <PhotoStage kind={kind} phase={phase} captureFocus={kind==="palm"} filmEnded={ended} onFilmDone={()=>setEnded(true)}>
    <div className="photo-entry-copy">
      <h1>{photoDesign[kind].title}</h1>
      {phase==="reveal"&&<p role="status">{ready?"문화 해설을 준비했습니다.":"촬영한 사진을 살펴보고 있습니다."}</p>}
      {phase==="reveal"&&!ready&&onCancel&&<button type="button" className="photo-secondary" onClick={onCancel}>분석 취소</button>}
      {phase==="intro"&&!ended&&<button type="button" className="photo-secondary" onClick={()=>setEnded(true)}>촬영 안내로</button>}
    </div>
  </PhotoStage>;
}


const palmNotes=[
  ["엄지 밑을 감싸는 선","생명선이라는 이름은 옛 비유예요. 선의 길이로 수명을 알 수는 없어요."],
  ["손바닥 가운데를 지나는 선","옛 손금 그림은 이 주름에 생각과 선택에 관한 이야기를 붙였어요."],
  ["손가락 바로 아래의 선","손금에서는 이 자리를 감정과 관계의 이야기로 빗대곤 했어요."]
];
function PalmReveal({ready,onComplete,onCancel,photo}){
  const [note,setNote]=useState(0);
  useEffect(()=>{if(ready)onComplete();},[ready,onComplete]);
  useEffect(()=>{
    if(ready||note>=palmNotes.length)return;
    const timer=setTimeout(()=>setNote(note+1),6500);
    return()=>clearTimeout(timer);
  },[note,ready]);
  const [title,copy]=palmNotes[note]??["상담을 준비하고 있어요","사진에서 구분할 수 있는 손금을 살펴보고 있어요. 준비가 끝나면 상담이 시작됩니다."];
  return <PhotoStage kind="palm" phase="reveal" captureFocus quietPalmWait showFilm={false}>
    <div className="photo-wait-film" data-kind="palm" aria-hidden="true"><AnalysisWaitLoop kind="palm"/></div>
    <section className="face-capture-desk palm-analysis" aria-labelledby="palm-wait-title">
      <div className="face-capture-title">
        <p className="photo-kicker">손금 상담 준비 중</p>
        <h1 id="palm-wait-title" role="status">촬영한 손바닥을 살펴보고 있습니다</h1>
        <p>금빛이 사진 속 주름을 먼저 따라갑니다. 어떤 선인지 구분된 경로는 상담에서 다시 보여드려요.</p>
      </div>
      <div className="face-capture-grid">
        <figure className="palm-analysis-frame">
          {photo?.kind==="palm"?<CapturedPalmFrame photo={photo} scan/>:
            <span className="palm-wait-symbol" aria-hidden="true">FORTUNE</span>}
          <span className="face-capture-corners" aria-hidden="true"/>
        </figure>
        <aside className="face-capture-info">
          <div className="face-capture-steps">
            <p className="photo-kicker">{note<palmNotes.length?"전통 손금 이야기":"분석 대기"}</p>
            <h2>{title}</h2><p>{copy}</p>
            {note<palmNotes.length&&<p className="palm-wait-note">기다리는 동안 보는 일반 안내이며 개인 분석 결과는 아닙니다.</p>}
          </div>
          <div className="face-capture-actions">
            {!ready&&onCancel&&<button type="button" className="photo-secondary" onClick={onCancel}>분석 취소</button>}
          </div>
        </aside>
      </div>
    </section>
  </PhotoStage>;
}
