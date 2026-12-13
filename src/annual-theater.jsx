import React,{useEffect,useMemo,useRef,useState} from "react";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech,seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrCode} from "./report-qr";
import "./annual-theater.css";
import {ConsultationSkip,NarrationMute} from "./consultation-playback-controls.jsx";
import {annualReadLimit,CONSULTATION_CHOICE_MS} from "./consultation-playback-timing.js";
import {AnnualMedia} from "./annual-theater-media.jsx";
import {useAnnualScore} from "./use-annual-score.jsx";
import {annualWaitBeat,annualWaitBeatTimes} from "./annual-theater-wait.js";

const sceneryLeadMs=1100;
const voiceStartupMs=11000;
const qrHoldMs=60000;
const closingFilmDeadlineMs=16000;
const closingVoiceStartupMs=25000;
const closingVoiceWatchdogMs=120000;
const closingRecoveryMs=60000;

function Set({season="prologue",scene,month,waiting=false,onClosingMediaSettled}){
  return <div className="time-set" data-season={season} aria-hidden="true">
    <div className="time-matte"/>
    <div className="time-stage"><div className="time-orbit"/><div className="time-scenery"><div className="time-moon"/></div>
      {[0,1,2].map(i=><div className="time-arch" style={{"--ring":i}} key={i}/>)}
    </div>
    <AnnualMedia scene={scene} month={month} waiting={waiting} onClosingMediaSettled={onClosingMediaSettled}/>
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
  const canPrepare=Boolean(narration);
  useEffect(()=>{if(canPrepare&&opening&&!failed)void voiceApi.current?.prepareScene?.(opening);},[opening,failed,canPrepare]);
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
export function AnnualTheater({result,allowLan,finish,narration,soundOn,onVoiceChange,music=false,volume=.78,demoExit,legacy}){
  const {program,timeline}=useMemo(()=>{
    const program=annualTheaterProgram(result);
    return {program,timeline:annualHighlightTimeline(program,result)};
  },[result]);
  const choiceIndex=timeline.length-2,closingIndex=timeline.length-1;
  const [index,setIndex]=useState(0),[door,setDoor]=useState(null);
  const [choiceSeconds,setChoiceSeconds]=useState(CONSULTATION_CHOICE_MS/1000);
  const [qrSeconds,setQrSeconds]=useState(qrHoldMs/1000);
  const [closingReady,setClosingReady]=useState(false);
  const [closingMediaReady,setClosingMediaReady]=useState(false);
  const [closingSkipped,setClosingSkipped]=useState(false);
  const [closingVoiceStalled,setClosingVoiceStalled]=useState(false);
  const [closingCaptionOnly,setClosingCaptionOnly]=useState(false);
  const voiceRun=useRef(0),exited=useRef(false),exitRef=useRef(null);
  exitRef.current=demoExit??finish;
  function exit(){if(exited.current)return;exited.current=true;voiceRun.current++;voiceApi.current?.stop();exitRef.current?.();}
  const [voice,setVoice]=useState(Boolean(narration&&soundOn===true));
  const [readKey,setReadKey]=useState(null),[visible,setVisible]=useState(()=>!document.hidden);
  const theater=useRef(null), heading=useRef(null), voiceApi=useRef(narration);
  voiceApi.current=narration;
  const scene=index===choiceIndex?program?.branches.find(x=>x.id===door):timeline[index];
  const nextScene=timeline[index+1];
  const month=scene?.month??null;
  const speech=annualCinematicSpeech(result,scene);
  const key=scene?.cue??scene?.id;
  const scenic=Boolean(theaterMediaFor(scene,month));
  const scenicIntro=scenic&&index<choiceIndex;
  const score=month?theaterMediaFor(scene,month):scene?.id==="summary"?"opening":scene?.id==="closing"?"closing":null;
  useAnnualScore({id:score,music,volume,narrationState:narration?.state,audioContext:narration?.audioContext?.()});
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
  const canAdvance=index>=0&&(index<choiceIndex||(index===choiceIndex&&Boolean(door)));
  const waitingForChoice=index===choiceIndex&&!door;
  const remembrance=scene?.id==="remember";
  function go(n){voiceRun.current++;voiceApi.current?.stop();setReadKey(null);setIndex(n);}
  useEffect(()=>{
    if(theater.current?.getBoundingClientRect().top<-16)theater.current.scrollIntoView({block:"start",behavior:"instant"});
    heading.current?.focus({preventScroll:true});
  },[index,door]);
  const start=()=>{
    if(!speech||!key)return;
    setReadKey(null);
    const token=++voiceRun.current;
    voiceApi.current?.playScene(speech,{onFinished:()=>{if(token===voiceRun.current)setReadKey(key);}});
  };
  useEffect(()=>{
    if(!visible||!voice||!speech||closingReady||closingCaptionOnly)return;
    const scenicLead=scenicIntro&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer=setTimeout(start,scenicLead?sceneryLeadMs:250);
    return()=>{clearTimeout(timer);voiceRun.current++;voiceApi.current?.stop();};
  },[key,speech,voice,visible,scenicIntro,closingReady,closingCaptionOnly]);
  useEffect(()=>{
    const upcoming=annualCinematicSpeech(result,nextScene);
    if(voice&&upcoming)voiceApi.current?.prepareScene(upcoming);
  },[key,nextScene?.body,voice,result.partial]);
  const voiced=Boolean(narration?.enabled&&voice&&speech&&!closingCaptionOnly);
  const closing=index===closingIndex;
  const showQr=closing&&(closingSkipped||closingReady&&(!scenic||closingMediaReady));
  useEffect(()=>{
    if(!visible||!closing||!scenic||closingMediaReady||closingSkipped)return;
    const timer=setTimeout(()=>setClosingMediaReady(true),closingFilmDeadlineMs);
    return()=>clearTimeout(timer);
  },[visible,closing,scenic,closingMediaReady,closingSkipped]);
  const qrHeading=useRef(null);
  useEffect(()=>{if(showQr){qrHeading.current?.focus({preventScroll:true});qrHeading.current?.scrollIntoView({block:"nearest",behavior:"instant"});}},[showQr]);
  function skipClosing(){
    voiceRun.current++;voiceApi.current?.stop();setClosingReady(true);setClosingSkipped(true);
  }
  const voiceState=narration?.state;
  const finished=voiced&&readKey===key;
  // A kiosk with a player stuck in its active state must offer recovery, not expose QR.
  useEffect(()=>{
    if(!visible||!closing||closingReady||closingVoiceStalled||!voiced||voiceState!=="playing"||finished)return;
    const timer=setTimeout(()=>{voiceRun.current++;voiceApi.current?.stop();setClosingVoiceStalled(true);},closingVoiceWatchdogMs);
    return()=>clearTimeout(timer);
  },[visible,closing,closingReady,closingVoiceStalled,voiced,voiceState,finished]);
  useEffect(()=>{
    if(!visible||!closingVoiceStalled||showQr||!exitRef.current)return;
    const timer=setTimeout(exit,closingRecoveryMs);
    return()=>clearTimeout(timer);
  },[visible,closingVoiceStalled,showQr]);
  // Start the playback budget when narration is audible, not when its fetch starts.
  // A separate fixed deadline keeps retry/stall loops from trapping the customer.
  useEffect(()=>{
    if(!visible||(!canAdvance&&!closing)||closing&&(closingVoiceStalled||closingReady||voiced&&voiceState==="playing"&&!finished))return;
    const lead=scenicIntro?sceneryLeadMs:250;
    const settle=()=>{
      if(!closing){go(index+1);return;}
      voiceRun.current++;voiceApi.current?.stop();
      if(voiced&&!finished)setClosingVoiceStalled(true);else setClosingReady(true);
    };
    const delay=finished?(closing?0:1000):closing&&voiced
      ?(voiceState==="unavailable"?0:closingVoiceStartupMs+lead)
      :!voiced||voiceState==="unavailable"?annualReadLimit({body:speech||scene?.body})+lead
      :voiceState==="playing"?annualReadLimit({speech,voice:true}):voiceStartupMs+lead;
    const timer=setTimeout(settle,delay);
    return()=>clearTimeout(timer);
  },[visible,canAdvance,closing,closingReady,closingVoiceStalled,finished,voiced,voiceState,speech,key,index,scenicIntro]);
  useEffect(()=>{
    if(!visible||!voiced||!canAdvance||closing)return;
    const timer=setTimeout(()=>go(index+1),voiceStartupMs+sceneryLeadMs+annualReadLimit({speech,voice:true}));
    return()=>clearTimeout(timer);
  },[visible,voiced,canAdvance,closing,speech,index]);
  useEffect(()=>{
    if(!visible||!waitingForChoice)return;
    const deadline=Date.now()+CONSULTATION_CHOICE_MS;
    setChoiceSeconds(CONSULTATION_CHOICE_MS/1000);
    const ticker=setInterval(()=>setChoiceSeconds(Math.max(0,Math.ceil((deadline-Date.now())/1000))),1000);
    const timer=setTimeout(()=>go(closingIndex),CONSULTATION_CHOICE_MS);
    return()=>{clearTimeout(timer);clearInterval(ticker);};
  },[visible,waitingForChoice,closingIndex]);
  useEffect(()=>{
    if(!showQr||program?.sample||!exitRef.current)return;
    const deadline=Date.now()+qrHoldMs;
    const ticker=setInterval(()=>setQrSeconds(Math.max(0,Math.ceil((deadline-Date.now())/1000))),1000);
    const timer=setTimeout(exit,qrHoldMs);
    return()=>{clearTimeout(timer);clearInterval(ticker);};
  },[showQr,program?.sample]);
  if(!program)return legacy??null;
  let sampleQr;
  if(program.sample&&(result.previewReportUrl||result.previewUrl)){
    try{sampleQr=new URL(result.previewReportUrl??result.previewUrl,location.href).href;}catch{}
  }
  const title=scene?.title??(index===choiceIndex?"가장 궁금한 질문 하나를 골라주세요":program.year+"년, 이야기를 이어가고 있어요");
  const season=month?month<3?"winter":month<6?"spring":month<9?"summer":month<12?"autumn":"winter":scene?.id;
  return <main ref={theater} className="time-theater time-consultation" data-annual-cue={key} data-annual-remembrance={remembrance||undefined} data-annual-result-qr={showQr||undefined}
    data-annual-scenery={scenic||undefined} data-annual-intro={scenicIntro||undefined} style={scenicIntro?{"--annual-intro-ms":sceneryLeadMs+"ms"}:undefined}>
    <Set season={season} scene={closingSkipped?null:scene} month={month} onClosingMediaSettled={closing?()=>setClosingMediaReady(true):undefined}/>
    <header className="time-header"><span>FORTUNE <b>시간의 극장</b></span>{program.sample&&<span className="time-sample">예시 풀이</span>}
      {narration&&<NarrationMute voice={voice&&!closingCaptionOnly} onMute={()=>{voiceApi.current.stop();setClosingVoiceStalled(false);setVoice(false);onVoiceChange?.(false);}} onEnable={onVoiceChange&&!closingCaptionOnly?()=>{onVoiceChange(true);setVoice(true);}:undefined}/>}
      {closingVoiceStalled&&!showQr&&<div className="time-closing-recovery" role="status"><p>마지막 음성을 끝까지 재생하지 못했어요.</p><button type="button" onClick={()=>{setClosingVoiceStalled(false);void voiceApi.current?.unlock?.();start();}}>음성 다시 재생</button><button type="button" onClick={()=>{setClosingCaptionOnly(true);setClosingVoiceStalled(false);}}>자막으로 마무리</button></div>}
      {!closing&&!closingReady&&narration?.state==="unavailable"&&voice&&speech&&<span role="status">음성을 재생하지 못했어요. 자막으로 계속 진행됩니다. <button type="button" onClick={()=>{void voiceApi.current.unlock?.();start();}}>음성 다시 재생</button></span>}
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
      {waitingForChoice&&<p className="time-foot"><strong>{choiceSeconds}초</strong> 안에 선택하지 않으면 마지막 핵심 조언으로 넘어갑니다. QR로 12개월 전체 풀이를 볼 수 있어요.</p>}
    </section>
    {showQr&&<aside className="time-qr" aria-label={program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}>
      <h2 ref={qrHeading} tabIndex={-1}>{program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}</h2>
      <p>{program.sample?"예시 리포트입니다. 개인 상담 결과는 포함하지 않아요.":"QR을 스캔하거나 링크를 누르면 다른 질문의 답과 12개월 풀이를 볼 수 있어요."}</p>
      <ReportQrCode result={program.sample?{previewUrl:sampleQr}:{viewToken:result.viewToken}} allowLan={allowLan} requireHttps
        openLabel={program.sample?"예시 전체 풀이 열기":"전체 풀이 열기"}/>
    </aside>}
    {showQr&&<nav className="time-actions time-exit" aria-label="체험 종료"><button type="button" className="time-primary" onClick={exit}>처음으로</button>{!program.sample&&<p className="time-foot">남은 시간 {qrSeconds}초 · 시간 종료 후 첫 화면으로 돌아갑니다.</p>}</nav>}
    <footer className="time-timeline" aria-label="계절별 상담 진행">
      {seasons.map((x,i)=><span key={x.id} aria-current={season===x.id?"step":undefined} data-visited={Boolean(month&&month>[5,8,11,12][i]||index>=choiceIndex)||undefined}><small>{x.mark}</small> {x.label}</span>)}
      {(canAdvance||closing&&!showQr)&&<ConsultationSkip onClick={closing?skipClosing:()=>go(index+1)}/>}
    </footer>
  </main>;
}
