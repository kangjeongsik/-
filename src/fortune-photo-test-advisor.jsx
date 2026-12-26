import React,{useEffect,useRef,useState} from "react";
import "./fortune-photo-test-advisor.css";
import {customerFaceAdvisorOptions} from "./face-advisors.js";

const approvedAssets=import.meta.glob([
  "./assets/advisor-{male,female}-synced.mp4",
  "./assets/advisors/advisor-{male,female}-synced.mp4",
  "./assets/advisors/advisor-{male,female}-approved-16x9.mp4",
  "./assets/advisor-pair.webp",
  "./assets/advisors/advisor-pair.webp"
],{eager:true,import:"default",query:"?url"});
const media=name=>approvedAssets["./assets/advisors/"+name]??approvedAssets["./assets/"+name]??null;
const advisorPair=media("advisor-pair.webp");
const advisors=[
  {id:"male",name:"윤재 선생",gender:"남성 상담가",character:"중후하지만 편안하게",tone:"ink"},
  {id:"female",name:"연화 선생",gender:"여성 상담가",character:"차분하고 따뜻하게",tone:"plum"}
];
const advisorGreeting=id=>id==="female"?"어서 오세요. 편하게 앉으세요. 오늘은 어떤 이야기가 궁금하신가요?":
  "어서 오세요. 긴장 마시고, 편히 계세요. 제가 하나씩 천천히 짚어 드릴게요.";

export default function ApprovedPhotoTestIntro({onBack,onComplete,ownerPreview=false,staffRecording=false}){
  const [advisor,setAdvisor]=useState(null);
  const [voiceEnabled]=useState(()=>{
    try{return localStorage.getItem("kioskSound")!=="off";}catch{return true;}
  });
  return advisor?<SyncedAdvisorArrival key={advisor.id} advisor={advisor}
    asset={media("advisor-"+advisor.id+"-approved-16x9.mp4")??media("advisor-"+advisor.id+"-synced.mp4")} voiceEnabled={voiceEnabled} onBack={()=>setAdvisor(null)} onComplete={()=>onComplete(advisor.name)}/>:
    <AdvisorSelection options={customerFaceAdvisorOptions(advisors,ownerPreview||staffRecording)} staffRecording={staffRecording} onChoose={setAdvisor} onBack={onBack}/>;
}

function AdvisorPortrait({id}){
  if(advisorPair)return <div className="photo-test-advisor-portrait photo-test-advisor-portrait-pair" data-id={id} aria-hidden="true">
    <span style={{backgroundImage:`url("${advisorPair}")`}}/>
  </div>;
  return <div className="photo-test-advisor-portrait photo-test-advisor-portrait-placeholder" data-id={id} aria-hidden="true">
    <svg viewBox="0 0 200 200" focusable="false"><circle cx="100" cy="100" r="92"/><path d="M65 79c0-25 16-40 35-40s35 15 35 40-14 49-35 49-35-24-35-49zm-27 91c7-26 25-39 43-44m38 0c18 5 36 18 43 44m-81-44 19 20 19-20m-19 20v24"/></svg>
  </div>;
}
function AdvisorSelection({options,onChoose,onBack,staffRecording=false}){
  return <main className="photo-test-advisor-opening photo-test-advisor-selection" aria-labelledby="photo-test-advisor-heading">
    <header className="photo-test-advisor-bar"><b>FORTUNE</b><span>관상 풀이</span></header>
    <div className="photo-test-advisor-selection-heading">
      <h1 id="photo-test-advisor-heading">누구와 이야기 나눠볼까요?</h1>
      <p>{staffRecording?"직원 녹화는 연화 선생(보미 음성)으로 진행합니다.":"편하게 느껴지는 상담가를 선택하세요."}</p>
    </div>
    <div className="photo-test-advisor-cards">
      {options.map(advisor=><button type="button" key={advisor.id} data-tone={advisor.tone}
        className="photo-test-advisor-card" aria-label={advisor.gender+" "+advisor.name+" 선택"} onClick={()=>onChoose(advisor)}>
        <AdvisorPortrait id={advisor.id}/>
        <span className="photo-test-advisor-card-copy">
          <small>{advisor.gender}</small><strong>{advisor.name}</strong><span>{advisor.character}</span>
          <span className="photo-test-advisor-card-action" aria-hidden="true">선택 <span>→</span></span>
        </span>
      </button>)}
    </div>
    <footer className="photo-test-advisor-bar photo-test-advisor-bottom"><button type="button" className="photo-test-advisor-link" onClick={onBack}>← 상품 선택</button></footer>
  </main>;
}

function SyncedAdvisorArrival({advisor,asset,onComplete,onBack,voiceEnabled=true}){
  const driver=useRef(null),finished=useRef(false),failed=useRef(false);
  const [phase,setPhase]=useState(asset?"loading":"failed"),[ready,setReady]=useState(false),[started,setStarted]=useState(false);
  const muted=!voiceEnabled;
  function fail(){
    if(finished.current||failed.current)return;
    failed.current=true;
    driver.current?.pause();
    setReady(false);setStarted(false);setPhase("failed");
  }
  function play(clip){
    clip.play().catch(error=>{
      if(driver.current!==clip||finished.current||failed.current||error?.name==="AbortError")return;
      if(error?.name==="NotAllowedError"){setPhase("blocked");return;}
      fail();
    });
  }
  useEffect(()=>{
    const clip=driver.current;
    if(!clip)return;
    clip.muted=muted;
  },[muted]);
  useEffect(()=>{
    const clip=driver.current;
    if(!clip)return;
    if(!asset){setPhase("failed");return;}
    play(clip);
    return()=>clip.pause();
  },[asset]);
  useEffect(()=>{
    if(phase!=="loading")return;
    const timer=setTimeout(fail,5000);
    return()=>clearTimeout(timer);
  },[phase]);
  function complete(){
    if(finished.current)return;
    finished.current=true;
    driver.current?.pause();
    onComplete();
  }
  function toggle(){
    const clip=driver.current;
    if(!clip)return;
    if(clip.paused)play(clip);
    else clip.pause();
  }
  return <main className="photo-test-advisor-opening photo-test-advisor-arrival" data-tone={advisor.tone} data-greeting-mode="original" aria-labelledby="photo-test-advisor-arrival-heading">
    <header className="photo-test-advisor-bar"><b>FORTUNE</b><button type="button" className="photo-test-advisor-link" onClick={onBack}>상담가 다시 선택</button></header>
    <div className="photo-test-advisor-arrival-stage">
      <div className="photo-test-advisor-arrival-media" aria-hidden="true">
      <div className="photo-test-advisor-arrival-frame">
        {asset&&phase!=="failed"&&<video ref={driver} data-ready={ready} src={asset} muted={muted} playsInline preload="auto"
          onLoadedData={()=>setReady(true)} onError={()=>fail()}
          onPlaying={()=>{setReady(true);setStarted(true);setPhase("playing");}}
          onWaiting={event=>{if(!failed.current&&!event.currentTarget.paused)setPhase("loading");}}
          onPause={event=>{if(!failed.current&&!finished.current&&!event.currentTarget.ended)setPhase("paused");}}
          onEnded={complete}/>}
      </div>
      </div>
      <div className="photo-test-advisor-arrival-copy">
        <h1 id="photo-test-advisor-arrival-heading">{advisor.name}</h1>
        {started?<p className="photo-test-advisor-greeting" aria-live="polite">{advisorGreeting(advisor.id)}</p>:
          phase==="blocked"?<p role="status">재생 버튼을 눌러 인사를 듣거나 다음 단계로 이동하세요.</p>:
          phase==="failed"?<p role="status">인사 영상을 재생할 수 없습니다. 촬영 점검은 계속할 수 있습니다.</p>:
          <p role="status">상담실에 들어가는 중입니다.</p>}
      </div>
    </div>
    <footer className="photo-test-advisor-bar photo-test-advisor-bottom">
      {["playing","paused","blocked"].includes(phase)&&<button type="button" className="photo-test-advisor-link" onClick={toggle}>{phase==="playing"?"영상 일시정지":"영상 재생"}</button>}
      <button type="button" className="photo-test-advisor-link photo-test-advisor-continue" onClick={complete}>관상 체험으로 →</button>
    </footer>
  </main>;
}

