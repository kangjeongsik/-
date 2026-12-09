import React,{useEffect,useMemo,useRef,useState} from "react";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech,seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrCode} from "./report-qr";
import "./annual-theater.css";
import {AnnualMedia} from "./annual-theater-media.jsx";
import {useAnnualScore} from "./use-annual-score.jsx";
import {annualWaitBeat,annualWaitBeatTimes} from "./annual-theater-wait.js";

const sceneryLeadMs=1100;

function Set({season="prologue",scene,month,waiting=false}){
  return <div className="time-set" data-season={season} aria-hidden="true">
    <div className="time-matte"/>
    <div className="time-stage"><div className="time-orbit"/><div className="time-scenery"><div className="time-moon"/></div>
      {[0,1,2].map(i=><div className="time-arch" style={{"--ring":i}} key={i}/>)}
    </div>
    <AnnualMedia scene={scene} month={month} waiting={waiting}/>
  </div>;
}

export function AnnualWaiting({ready,result,narration,onReady,onCancel,onRetry}){
  const [line,setLine]=useState(0),voiceApi=useRef(narration),done=useRef(onReady),released=useRef(false);
  voiceApi.current=narration;done.current=onReady;
  const failed=Boolean(result?.failed);
  const summary=annualTheaterProgram(result)?.script[0];
  const opening=annualCinematicSpeech(result,summary);
  useEffect(()=>{
    const timers=annualWaitBeatTimes.slice(1).map((ms,i)=>setTimeout(()=>setLine(i+1),ms));
    return()=>timers.forEach(clearTimeout);
  },[]);
  useEffect(()=>{if(opening&&!failed)void voiceApi.current?.prepareScene?.(opening);},[opening,failed]);
  // A ready report always wins over the video and over voice preparation.
  useEffect(()=>{
    if(!ready||failed||released.current)return;
    released.current=true;
    done.current();
  },[ready,failed]);
  const year=result?.annualYear??2027;
  const beat=annualWaitBeat(year,line,opening,failed);
  return <main className="time-theater time-wait" data-wait-beat={line} data-wait-failed={failed||undefined}>
    <Set scene={{id:"summary"}} waiting={!failed}/>
    <section className="time-copy"><p className="time-kicker">FORTUNE · 시간의 극장</p>
      <div key={failed?"failed":line} className="time-wait-beat">
        <small>{beat.tag}</small><h1>{beat.title}</h1>
        {beat.preview&&<div className="time-reading"><p>{beat.preview}</p></div>}
        <p className="time-wait-detail">{beat.detail}</p>
      </div>
      <p role={failed?"alert":"status"} className="time-foot">{failed?"신년운세 분석이 중단되었습니다.":"분석이 끝나면 자동으로 다음 장면이 열립니다."}</p>
      {(failed&&onRetry||line>=5&&onCancel)&&<nav className="time-actions" aria-label="신년운세 분석">
        {failed&&onRetry&&<button type="button" className="time-primary" onClick={onRetry}>같은 접수에서 다시 시도</button>}
        {onCancel&&<button type="button" className="time-quiet" onClick={onCancel}>대기 중단</button>}
      </nav>}
    </section>
  </main>;
}
export function AnnualTheater({result,allowLan,finish,narration,soundOn,music=false,volume=.78,demoExit,legacy}){
  const {program,timeline}=useMemo(()=>{
    const program=annualTheaterProgram(result);
    return {program,timeline:annualHighlightTimeline(program,result)};
  },[result]);
  const choiceIndex=timeline.length-2,closingIndex=timeline.length-1;
  const [index,setIndex]=useState(0),[door,setDoor]=useState(null);
  const [voice,setVoice]=useState(Boolean(soundOn)),[auto,setAuto]=useState(true),[scoreOff,setScoreOff]=useState(false);
  const [readKey,setReadKey]=useState(null),[visible,setVisible]=useState(()=>!document.hidden);
  const theater=useRef(null), heading=useRef(null), voiceApi=useRef(narration),requested=useRef(null);
  voiceApi.current=narration;
  const scene=index===choiceIndex?program?.branches.find(x=>x.id===door):timeline[index];
  const nextScene=timeline[index+1];
  const month=scene?.month??null;
  const speech=annualCinematicSpeech(result,scene);
  const key=scene?.cue??scene?.id;
  const scenic=Boolean(theaterMediaFor(scene,month));
  const scenicIntro=scenic&&index<choiceIndex;
  const score=month?theaterMediaFor(scene,month):scene?.id==="summary"?"opening":scene?.id==="closing"?"closing":null;
  useAnnualScore({id:score,music:music&&!scoreOff,volume,narrationState:narration?.state,audioContext:narration?.audioContext?.()});
  useEffect(()=>{
    const changed=()=>setVisible(!document.hidden);
    document.addEventListener("visibilitychange",changed);
    return()=>document.removeEventListener("visibilitychange",changed);
  },[]);
  const upcomingMedia=theaterMediaFor(nextScene,nextScene?.month);
  useEffect(()=>{
    if(!upcomingMedia)return;
    const image=new Image();
    image.src="/annual-theater-media/posters/"+upcomingMedia+".jpg";
  },[upcomingMedia]);
  const canAdvance=index>=0&&index<choiceIndex;
  const remembrance=scene?.id==="remember";
  function go(n){setReadKey(null);setIndex(n);}
  useEffect(()=>{
    if(theater.current?.getBoundingClientRect().top<-16)theater.current.scrollIntoView({block:"start",behavior:"instant"});
    heading.current?.focus({preventScroll:true});
  },[index,door]);
  const start=()=>{
    if(!speech||!key)return;
    setReadKey(null);
    voiceApi.current?.playScene(speech,{onFinished:()=>setReadKey(key)});
  };
  useEffect(()=>{
    if(!visible||!voice||!speech)return;
    if(requested.current===key){requested.current=null;return()=>voiceApi.current?.stop();}
    const scenicLead=scenicIntro&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer=setTimeout(start,scenicLead?sceneryLeadMs:250);
    return()=>{clearTimeout(timer);voiceApi.current?.stop();};
  },[key,speech,voice,visible,scenicIntro]);
  useEffect(()=>{
    const upcoming=annualCinematicSpeech(result,nextScene);
    if(voice&&upcoming)voiceApi.current?.prepareScene(upcoming);
  },[key,nextScene?.body,voice,result.partial]);
  useEffect(()=>{
    if(!visible||!auto||!canAdvance)return;
    const silent=!narration?.enabled||!voice||!speech||narration?.state==="unavailable";
    if(!silent&&readKey!==key)return;
    const delay=silent?Math.min(20000,Math.max(7000,Array.from(scene?.body??"").length*100)):1000;
    const timer=setTimeout(()=>go(index+1),delay);
    return()=>clearTimeout(timer);
  },[visible,auto,canAdvance,voice,narration?.enabled,narration?.state,speech,readKey,key,index]);
  if(!program)return legacy??null;
  const showQr=index===closingIndex||index===choiceIndex&&Boolean(door);
  let sampleQr;
  if(program.sample&&(result.previewReportUrl||result.previewUrl)){
    try{sampleQr=new URL(result.previewReportUrl??result.previewUrl,location.href).href;}catch{}
  }
  const title=scene?.title??(index===choiceIndex?"가장 궁금한 질문 하나를 골라주세요":program.year+"년, 이야기를 이어가고 있어요");
  const season=month?month<3?"winter":month<6?"spring":month<9?"summer":month<12?"autumn":"winter":scene?.id;
  return <main ref={theater} className="time-theater time-consultation" data-annual-cue={key} data-annual-remembrance={remembrance||undefined} data-annual-result-qr={showQr||undefined}
    data-annual-scenery={scenic||undefined} data-annual-intro={scenicIntro||undefined} style={scenicIntro?{"--annual-intro-ms":sceneryLeadMs+"ms"}:undefined}>
    <Set season={season} scene={scene} month={month}/>
    <header className="time-header"><span>FORTUNE <b>시간의 극장</b></span>{program.sample&&<span className="time-sample">예시 풀이</span>}
      {music&&<button className="time-quiet" type="button" aria-pressed={!scoreOff} onClick={()=>setScoreOff(v=>!v)}>배경음 {!scoreOff?"켜짐":"꺼짐"}</button>}
      {narration&&speech&&<button className="time-quiet" type="button" aria-pressed={voice} onClick={()=>{
        if(["playing","loading"].includes(narration.state)){setVoice(false);narration.stop();return;}
        void narration.unlock?.();if(!voice)requested.current=key;setVoice(true);start();
      }}>{narration.state==="playing"?"음성 끄기":narration.state==="loading"?"음성 준비 중 · 끄기":"음성 듣기"}</button>}
      {narration?.state==="unavailable"&&voice&&<span role="status">음성을 재생하지 못했어요. ‘음성 듣기’로 다시 시도하거나 자막으로 보실 수 있어요.</span>}
    </header>
    <section key={key??"topic"} className="time-copy" aria-label="신년운세 이야기">
      <p className="time-kicker">{month?scene.phase:scene?.label??"한 해 돌아보기"}</p>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {remembrance?<ul className="time-remember-cards" aria-label="기억할 달과 장면">
        {scene.cards.map(card=><li key={card.month}><strong>{card.month}월</strong><p>{card.text}</p></li>)}
      </ul>:scene&&<div className="time-reading">
        <p>{month?speech.slice(scene.title.length+2)||scene.body:speech||scene.body}</p>
      </div>}
      {index===choiceIndex&&!door&&<div className="time-doors" aria-label="관심 분야">
        {program.branches.map(x=><button key={x.id} type="button" onClick={()=>{setReadKey(null);setDoor(selected=>selected??x.id);}}><span>{x.mark} · {x.label}</span><strong>{x.title}</strong></button>)}
      </div>}
      <nav className="time-actions" aria-label="상담 화면 이동">
        {index>0&&<button type="button" className="time-quiet" onClick={()=>{setAuto(false);go(index-1);}}>이전</button>}
        {index<choiceIndex&&<button type="button" className="time-quiet" aria-pressed={!auto} onClick={()=>setAuto(v=>!v)}>{auto?"자동 전환 멈춤":"자동 전환 켜기"}</button>}
        {canAdvance&&<button type="button" className="time-quiet" onClick={()=>go(index+1)}>{index===choiceIndex-1?"관심 분야 보기":nextScene?.id==="remember"?"기억할 장면 보기":"다음"}</button>}
        {index===choiceIndex&&door&&<button type="button" className="time-primary" onClick={()=>go(closingIndex)}>마지막 이야기 듣기</button>}
      </nav>
      {index===choiceIndex&&!door&&<p className="time-foot">질문에 답을 들은 뒤 12개월 전체 풀이를 받을 수 있어요.</p>}
    </section>
    {showQr&&<aside className="time-qr" aria-label={program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}>
      <h2>{program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}</h2>
      <p>{program.sample?"예시 리포트입니다. 개인 상담 결과는 포함하지 않아요.":"QR을 스캔하거나 링크를 누르면 다른 질문의 답과 12개월 풀이를 볼 수 있어요."}</p>
      <ReportQrCode result={program.sample?{previewUrl:sampleQr}:{viewToken:result.viewToken}} allowLan={allowLan} requireHttps
        openLabel={program.sample?"예시 전체 풀이 열기":"전체 풀이 열기"}/>
    </aside>}
    {index===closingIndex&&<nav className="time-actions time-exit" aria-label="체험 종료"><button type="button" className="time-primary" onClick={demoExit??finish}>체험 종료</button></nav>}
    <footer className="time-timeline" aria-label="계절별 상담 진행">
      {seasons.map((x,i)=><span key={x.id} aria-current={season===x.id?"step":undefined} data-visited={Boolean(month&&month>[5,8,11,12][i]||index>=choiceIndex)||undefined}><small>{x.mark}</small> {x.label}</span>)}
    </footer>
  </main>;
}
