import React,{useEffect,useRef,useState} from "react";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech,seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrCode} from "./report-qr";
import "./annual-theater.css";
import {AnnualMedia} from "./annual-theater-media.jsx";
import {useAnnualScore} from "./use-annual-score.jsx";

function Set({season="prologue",scene,month,waiting=false}){
  return <div className="time-set" data-season={season} aria-hidden="true">
    <div className="time-matte"/>
    <div className="time-stage"><div className="time-orbit"/><div className="time-scenery"><div className="time-moon"/></div>
      {[0,1,2].map(i=><div className="time-arch" style={{"--ring":i}} key={i}/>)}
    </div>
    <AnnualMedia scene={scene} month={month} waiting={waiting}/>
  </div>;
}

export function AnnualWaiting({ready,result,narration,onReady}){
  const [line,setLine]=useState(0),voiceApi=useRef(narration),done=useRef(onReady);
  voiceApi.current=narration;done.current=onReady;
  const summary=annualTheaterProgram(result)?.script[0];
  const opening=annualCinematicSpeech(result,summary);
  useEffect(()=>{
    const timers=[setTimeout(()=>setLine(1),8500),setTimeout(()=>setLine(2),20000),setTimeout(()=>setLine(3),35000)];
    return()=>timers.forEach(clearTimeout);
  },[]);
  useEffect(()=>{if(opening)void voiceApi.current?.prepareScene(opening);},[opening]);
  // Text is ready independently of audio. Never delay the first reading to
  // buffer every highlight and the epilogue.
  useEffect(()=>{if(ready)done.current();},[ready]);
  const year=result?.annualYear??2027;
  const lines=["시간의 극장이 열립니다.",year+"년, 당신의 흐름이 달라지는 달을 살펴보고 있어요.","기회가 열리는 때와 한 번 더 생각해 볼 때를 살펴보고 있어요.","계절별 풀이를 이어서 준비하고 있어요."];
  return <main className="time-theater time-wait"><Set scene={{id:"summary"}} waiting/>
    <section className="time-copy" aria-live="polite"><p className="time-kicker">FORTUNE · 시간의 극장</p>
      <h1 key={opening?"opening":line}>{opening?year+"년, 먼저 보는 한 해의 흐름":lines[line]}</h1>
      {opening&&<div className="time-reading"><p>{opening}</p></div>}
      {(line===3||opening)&&<p className="time-foot">풀이가 준비되면 자동으로 다음 화면으로 넘어갑니다.</p>}
    </section>
  </main>;
}
export function AnnualTheater({result,allowLan,finish,narration,soundOn,music=false,volume=.78,demoExit,legacy}){
  const program=annualTheaterProgram(result), timeline=annualHighlightTimeline(program,result);
  const choiceIndex=timeline.length-2,closingIndex=timeline.length-1;
  const [index,setIndex]=useState(0),[door,setDoor]=useState(null);
  const [voice,setVoice]=useState(Boolean(soundOn)),[auto,setAuto]=useState(true),[scoreOff,setScoreOff]=useState(false);
  const [readKey,setReadKey]=useState(null),[visible,setVisible]=useState(()=>!document.hidden);
  const heading=useRef(null), voiceApi=useRef(narration),requested=useRef(null);
  voiceApi.current=narration;
  const scene=index===choiceIndex?program?.branches.find(x=>x.id===door):timeline[index];
  const nextScene=timeline[index+1];
  const month=scene?.month??null;
  const speech=annualCinematicSpeech(result,scene);
  const key=scene?.cue??scene?.id;
  const score=month?theaterMediaFor(scene,month):scene?.id==="summary"?"opening":scene?.id==="closing"?"closing":null;
  useAnnualScore({id:score,music:music&&!scoreOff,volume,narrationState:narration?.state,audioContext:narration?.audioContext?.()});
  useEffect(()=>{
    const changed=()=>setVisible(!document.hidden);
    document.addEventListener("visibilitychange",changed);
    return()=>document.removeEventListener("visibilitychange",changed);
  },[]);
  useEffect(()=>{
    if(!nextScene?.cue)return;
    const image=new Image();
    image.src="/annual-theater-media/posters/"+nextScene.cue+".jpg";
  },[nextScene?.cue]);
  const canAdvance=index>=0&&index<choiceIndex;
  function go(n){setReadKey(null);setIndex(n);}
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[index,door]);
  const start=()=>{
    if(!speech||!key)return;
    setReadKey(null);
    voiceApi.current?.playScene(speech,{onFinished:()=>setReadKey(key)});
  };
  useEffect(()=>{
    if(!visible||!voice||!speech)return;
    if(requested.current===key){requested.current=null;return()=>voiceApi.current?.stop();}
    const timer=setTimeout(start,250);
    return()=>{clearTimeout(timer);voiceApi.current?.stop();};
  },[key,speech,voice,visible]);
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
  const sampleQr=result.previewReportUrl?new URL(result.previewReportUrl,location.href).href:undefined;
  const hasQr=Boolean(result.viewToken||result.previewUrl||sampleQr);
  const title=scene?.title??(index===choiceIndex?"가장 궁금한 질문 하나를 골라주세요":program.year+"년, 이야기를 이어가고 있어요");
  const season=month?month<3?"winter":month<6?"spring":month<9?"summer":month<12?"autumn":"winter":scene?.id;
  return <main className="time-theater" data-annual-cue={key}>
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
      {scene&&<div className="time-reading">
        <p>{month?speech.slice(scene.title.length+2)||scene.body:speech||scene.body}</p>
      </div>}
      {index===choiceIndex&&!door&&<div className="time-doors" aria-label="관심 분야">
        {program.branches.map(x=><button key={x.id} type="button" onClick={()=>{setReadKey(null);setDoor(selected=>selected??x.id);}}><span>{x.mark} · {x.label}</span><strong>{x.title}</strong></button>)}
      </div>}
      <nav className="time-actions" aria-label="상담 화면 이동">
        {index>0&&<button type="button" className="time-quiet" onClick={()=>{setAuto(false);go(index-1);}}>이전</button>}
        {index<choiceIndex&&<button type="button" className="time-quiet" aria-pressed={!auto} onClick={()=>setAuto(v=>!v)}>{auto?"자동 전환 멈춤":"자동 전환 켜기"}</button>}
        {canAdvance&&<button type="button" className="time-quiet" onClick={()=>go(index+1)}>{index===choiceIndex-1?"관심 분야 보기":"다음"}</button>}
        {index===choiceIndex&&door&&<button type="button" className="time-primary" onClick={()=>go(closingIndex)}>{hasQr?"마무리 멘트 및 QR 보기":"마무리 멘트 보기"}</button>}
        {index===closingIndex&&result.previewReportUrl&&<a className="time-quiet" href={result.previewReportUrl}>예시 전체 풀이 읽기</a>}
      </nav>
      {index===choiceIndex&&hasQr&&<p className="time-foot">{door?"나머지 두 답과 12개월 상세 풀이는 다음 화면의 QR에서 확인할 수 있어요.":"다른 두 질문의 답은 마지막에 QR로 확인할 수 있어요."}</p>}
    </section>
    {index===closingIndex&&hasQr&&<aside className="time-qr" aria-label="휴대폰으로 전체 풀이 받기">
      <h2>휴대폰으로 전체 풀이 받기</h2>
      <p>QR을 스캔하면 나머지 두 답과 12개월 상세 풀이를 볼 수 있어요.</p>
      <ReportQrCode result={sampleQr?{...result,previewUrl:sampleQr}:result} allowLan={allowLan}/>
    </aside>}
    {index===closingIndex&&<nav className="time-actions time-exit" aria-label="체험 종료"><button type="button" className="time-primary" onClick={demoExit??finish}>체험 종료</button></nav>}
    <footer className="time-timeline" aria-label="계절별 상담 진행">
      {seasons.map((x,i)=><span key={x.id} aria-current={season===x.id?"step":undefined} data-visited={Boolean(month&&month>[5,8,11,12][i]||index>=choiceIndex)||undefined}><small>{x.mark}</small> {x.label}</span>)}
    </footer>
  </main>;
}
