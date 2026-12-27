import {ConsultationSkip,NarrationMute} from "./consultation-playback-controls.jsx";
import {SessionFacePortrait} from "./face-portrait.jsx";
import React,{useId,useLayoutEffect,useRef,useState} from "react";
import {CapturedPalmFrame} from "./captured-palm-frame.jsx";
import {palmReadableKeys,palmNames} from "./palm-feature-reading.js";
import {palmLineKeys} from "./palm-line-evidence.js";
import {CapturedFaceFrame} from "./captured-face-frame.jsx";
import {PhotoConsultationFigure} from "./photo-consultation-figure";
import {photoStageChapters,photoStageCue} from "./photo-stage-cues";
import "./photo-consultation-theater.css";
import {faceCaptionAt} from "./face-caption-clock.js";
import {FaceWaitVisual} from "./face-wait-visual.jsx";

export function PhotoConsultationTheater({portrait,capturedPhoto,kind,report,consultation,scene,index,playing,audio,
  toggle,go,onReport,onComplete=onReport,sample,focusRef,advisor,voiceOptions,voiceEnabled,onMute,onEnable,canStart=true,holdForVoice=false,voiceUnavailable=false,stableFaceCaptions=false,captionFrame=null,faceRoot,pendingTitle=false,firstLine,waitingForSpeech=false}){
  const stable=kind==="face"&&stableFaceCaptions;
  const titleId=useId(),{regions,details}=scene?photoStageCue(kind,scene):{regions:[],details:[]};
  const [usePortrait,setUsePortrait]=useState(false);
  const useLivePhoto=kind==="face"&&!sample;
  const useLivePalm=kind==="palm"&&!sample;
  const palmCount=useLivePalm?palmReadableKeys(report.sections??[]).length:0;
  const palmWriterCount=report.palmReading?.style==="feature_application_v2"
    ?(report.palmWriter?.keys??[]).filter(key=>Object.hasOwn(palmNames,key)).length:0;
  const palmLine=regions.length===1&&[...palmLineKeys,"marriage"].includes(regions[0])?regions[0]:null;
  const portraitReady=Boolean(portrait?.aiPortrait);
  const showPortrait=portraitReady&&(usePortrait||!capturedPhoto);
  const ready=index>=0;
  const chapters=photoStageChapters(consultation.scenes);
  const current=chapters.findLastIndex(chapter=>chapter.start<=index);
  const first=chapters[current]?.start??-1;
  const lines=ready?consultation.scenes.slice(first,index+1):[];
  const transcript=useRef(null),following=useRef(true),lastChapter=useRef(first),topics=useRef(null);
  useLayoutEffect(()=>{
    const panel=transcript.current;
    if(!panel||stable)return;
    if(lastChapter.current!==first){
      lastChapter.current=first;
      following.current=true;
      panel.scrollTop=0;
    }else if(following.current){
      if(kind==="face"){
        const line=panel.querySelector("[data-current]");
        if(line&&line.offsetTop+line.offsetHeight>panel.scrollTop+panel.clientHeight)
          panel.scrollTop=Math.min(line.offsetTop,Math.max(0,line.offsetTop+line.offsetHeight-panel.clientHeight));
      }else panel.scrollTop=panel.scrollHeight;
    }
  },[first,index,kind,stable]);
  const last=index===consultation.scenes.length-1;
  const topicReady=ready&&!pendingTitle;
  const stageTitle=kind==="face"?"운명의 거울":"손금의 비밀";
  const speaker=advisor??(kind==="face"?"관상가양반":"손금 보는 명인");
  const StoryBoard=holdForVoice&&kind==="face"?"div":"figure";
  const page=ready&&stable?(captionFrame?.index===index?captionFrame:faceCaptionAt(scene?.text,{start:0,end:1},0)):null;
  const legend=<ul className="photo-story-legend" aria-label="지금 비추는 부위">
            {details.map(({key,term,part,description})=><li key={key}><span><strong>{term}</strong> <span className="photo-story-part">· {part}</span></span><small>{description}</small></li>)}
          </ul>;
  return <main ref={faceRoot} className="photo-story-theater" data-kind={kind} data-stable-face-captions={stable||undefined} aria-labelledby={titleId}>
    <header className="photo-story-header">
      <div className="photo-story-brand"><b>FORTUNE</b><h1 id={titleId} tabIndex={-1} ref={focusRef}>{stageTitle}</h1></div>
      <div className="photo-story-header-actions">
        {!holdForVoice&&<details className="photo-story-topics" ref={topics} onKeyDown={event=>{
          if(event.key==="Escape"&&event.currentTarget.open){
            event.currentTarget.open=false;
            event.currentTarget.querySelector("summary").focus();
          }
        }}>
          <summary>주제 이동</summary>
          <nav className="photo-story-topic-menu" aria-label="상담 주제">
            {chapters.map(({label,start},i)=><button type="button" key={start} aria-current={i===current?"step":undefined}
              onClick={()=>{
                topics.current.open=false;
                topics.current.querySelector("summary").focus();
                go(start);
              }}>{label}</button>)}
          </nav>
        </details>}
        {(!holdForVoice||voiceUnavailable)&&<button type="button" className="photo-story-text-button" onClick={onReport}>리포트 보기 <span aria-hidden="true">↗</span></button>}
        {onMute&&(kind==="face"&&voiceUnavailable&&voiceEnabled?<button className="consultation-narration-mute" type="button" onClick={onMute}>자막으로 보기</button>:<NarrationMute voice={voiceEnabled} onMute={onMute} onEnable={onEnable}/>)}
      </div>
    </header>
    <div className="photo-story-grid">
      {stable&&<section className="face-story-focus" aria-label="현재 상담 주제">
        <span className="face-story-focus-kicker">{topicReady?"현재 상담":"상담 준비 중"}</span>
        <h2 className="face-current-topic" key={topicReady?"topic":"preparing"}
          elementtiming={topicReady&&firstLine&&index===0?"face-topic-"+firstLine:undefined}>{topicReady?(scene?.label??"관상 상담"):"상담 준비"}</h2>
        {topicReady&&details.length>0&&legend}
      </section>}
      <StoryBoard className="photo-story-board" aria-label={holdForVoice?"상담 준비 화면":useLivePhoto?"분석에 사용한 촬영 사진과 초상":useLivePalm?"분석에 사용한 손바닥 촬영 사진":kind==="face"?"관상 부위 안내":"가상 손바닥"}>
        {holdForVoice?(kind==="face"&&capturedPhoto?.image?<FaceWaitVisual photo={capturedPhoto}/>:<div className="photo-story-photo-cleared" aria-hidden="true">FORTUNE</div>):useLivePhoto?<>
          {portraitReady&&capturedPhoto&&<div className="photo-story-media-switch" role="group" aria-label="상담 이미지 선택">
            <button type="button" aria-pressed={!showPortrait} onClick={()=>setUsePortrait(false)}>촬영 사진</button>
            <button type="button" aria-pressed={showPortrait} onClick={()=>setUsePortrait(true)}>AI 기념 초상</button>
          </div>}
          {showPortrait?<SessionFacePortrait portrait={portrait} regions={regions}/>:
            capturedPhoto?<CapturedFaceFrame photo={capturedPhoto} regions={regions}/>:
            <div className="photo-story-photo-cleared">촬영 사진 표시가 종료되었습니다.<br/>상담은 그대로 이어집니다.</div>}
          <figcaption>{showPortrait?"나의 AI 기념 초상":capturedPhoto?"분석에 사용한 실제 촬영 사진":null}</figcaption>
          {capturedPhoto&&portrait?.aiPortraitUnavailable&&<small className="photo-story-portrait-note">AI 초상은 준비되지 않아 촬영 사진으로 안내합니다.</small>}
        </>:useLivePalm?<>
          {capturedPhoto?.kind==="palm"?<CapturedPalmFrame photo={capturedPhoto} lineKey={palmLine}/>:
            <div className="photo-story-photo-cleared">촬영 사진을 볼 수 없습니다.<br/>상담은 그대로 이어집니다.</div>}
          {capturedPhoto?.kind==="palm"&&<figcaption>분석에 사용한 실제 촬영 사진</figcaption>}
        </>:<>
          {kind==="face"?<SessionFacePortrait portrait={portrait} regions={regions}/>:<PhotoConsultationFigure kind={kind} hand={report.hand} regions={regions}/>}
          <figcaption>{kind==="face"?"미리보기 · 관상 부위 위치 안내":"가상 손바닥 · 전통 해설 위치 안내"}</figcaption>
        </>}
      </StoryBoard>
      <section className="photo-story-reading">
        <div className="photo-story-current">
          {useLivePalm&&<nav className="palm-topic-strip" aria-label="네 가지 손금 바로 듣기">
            {["생명선","두뇌선","감정선","운명선"].map(label=>{
              const topic=chapters.find(chapter=>chapter.label===label);
              return <button type="button" key={label} disabled={!topic} aria-current={scene?.label===label?"step":undefined}
                onClick={()=>topic&&go(topic.start)}>{label}{!topic?" · 미확인":""}</button>;
            })}
          </nav>}
          {!stable&&legend}
          
          {voiceOptions}
          <div className="photo-story-dialogue" data-ready={ready}>
            {ready&&<div className="photo-story-speaker" key={waitingForSpeech?firstLine:"speaker"} data-face-first={waitingForSpeech?firstLine:undefined} elementtiming={waitingForSpeech?"face-scene-"+firstLine:undefined}><span aria-hidden="true">✦</span>{speaker}</div>}
            {stable?<div className="face-caption-panel" role="region" aria-label="현재 상담 자막"
              data-caption-timing={page?.timing??"unavailable"} aria-live={audio?"off":"polite"} aria-atomic="true">
              {page?.lines.map((line,i)=><span style={waitingForSpeech?{visibility:"hidden"}:undefined} key={i===0&&firstLine&&!waitingForSpeech?"first-"+firstLine:i} data-face-first={i===0&&firstLine&&!waitingForSpeech?firstLine:undefined} elementtiming={i===0&&firstLine&&!waitingForSpeech?"face-caption-"+firstLine:undefined} className="face-caption-line">{line}</span>)}
            </div>:<div className="photo-story-transcript" ref={transcript} tabIndex={ready?0:-1} role="region" aria-label={speaker+"의 이야기"}
              onScroll={event=>{
                const panel=event.currentTarget;
                following.current=panel.scrollHeight-panel.scrollTop-panel.clientHeight<24;
              }}>
              <ol className="photo-story-lines" aria-live={playing&&audio?"off":"polite"} aria-relevant="additions">
                {lines.map((line,i)=><li className="photo-story-caption" key={first+i}
                  data-current={first+i===index||undefined}><p>{line.text}</p></li>)}
              </ol>
            </div>}
          </div>
        </div>
      </section>
    </div>
    <footer className="photo-story-footer">
      <div className="photo-story-status">
        {ready&&<span>대목 <b>{String(index+1).padStart(2,"0")}</b> / {consultation.scenes.length}
          {playing&&!audio&&" · 자막 재생 중"}</span>}
        <small>{sample?"미리보기 · ":""}전통문화 기반 오락 체험</small>
        {useLivePalm&&<small data-palm-coverage={palmCount}>
          주요 선 {palmCount}/4 확인{report.palmWriter&&(palmWriterCount?" · Astra 적용 "+palmWriterCount+"개":" · Astra 미적용")}
        </small>}
      </div>
      <div className="photo-story-controls consultation-bottom-action">
        {!holdForVoice&&(!ready&&canStart?<button type="button" className="photo-story-primary" onClick={toggle}>상담 시작</button>:
          <ConsultationSkip onClick={last?onComplete:()=>go(index+1)}/>)}
      </div>
    </footer>
  </main>;
}
