import React,{useEffect,useRef,useState} from "react";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech,seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrDialog} from "./report-qr";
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
  const program=annualTheaterProgram(result);
  const opening=annualCinematicSpeech(result,program?.script[0]);
  const timeline=annualHighlightTimeline(program,result);
  const scripts=[...timeline.slice(0,-2),timeline.at(-1)].map(x=>annualCinematicSpeech(result,x)).filter(Boolean);
  const scriptKey=scripts.join("\u001f");
  useEffect(()=>{
    const timers=[setTimeout(()=>setLine(1),8500),setTimeout(()=>setLine(2),20000),setTimeout(()=>setLine(3),35000)];
    return()=>timers.forEach(clearTimeout);
  },[]);
  useEffect(()=>{if(opening)void voiceApi.current?.prepareScene(opening);},[opening]);
  useEffect(()=>{
    if(!ready)return;
    if(!scriptKey){done.current();return;}
    let cancelled=false,released=false;
    const release=()=>{if(cancelled||released)return;released=true;done.current();};
    const limit=setTimeout(release,24000);
    const prepare=async()=>{
      const items=scriptKey.split("\u001f").filter(Boolean);
      for(let i=0;i<items.length;i+=2){
        if(cancelled)return;
        await Promise.all(items.slice(i,i+2).map(x=>voiceApi.current?.prepareScene(x)));
      }
      release();
    };
    void prepare().catch(release);
    return()=>{cancelled=true;clearTimeout(limit);};
  },[ready,scriptKey]);
  const year=result?.annualYear??2027;
  const lines=["시간의 극장이 열립니다.",year+"년, 당신의 흐름이 달라지는 달을 살펴보고 있어요.","기회가 열리는 때와 한 번 더 생각해 볼 때를 골라 이야기로 엮고 있어요.","핵심 풀이를 장면과 목소리로 준비하고 있어요."];
  return <main className="time-theater time-wait"><Set scene={{id:"summary"}} waiting/>
    <section className="time-copy"><p className="time-kicker">FORTUNE · 시간의 극장</p><h1 key={line}>{lines[line]}</h1></section>
  </main>;
}
export function AnnualTheater({result,allowLan,finish,narration,soundOn,music=false,volume=.78,demoExit,legacy}){
  const program=annualTheaterProgram(result), timeline=annualHighlightTimeline(program,result);
  const choiceIndex=timeline.length-2,closingIndex=timeline.length-1;
  const [index,setIndex]=useState(0),[door,setDoor]=useState(null),[qr,setQr]=useState(false);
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
    if(!visible||!voice||!speech||qr)return;
    if(requested.current===key){requested.current=null;return()=>voiceApi.current?.stop();}
    const timer=setTimeout(start,250);
    return()=>{clearTimeout(timer);voiceApi.current?.stop();};
  },[key,speech,voice,qr,visible]);
  useEffect(()=>{
    const upcoming=annualCinematicSpeech(result,nextScene);
    if(voice&&upcoming&&narration?.state==="playing")voiceApi.current?.prepareScene(upcoming);
  },[key,nextScene?.body,narration?.state,voice,result.partial]);
  useEffect(()=>{
    if(!visible||!auto||!canAdvance||qr)return;
    const silent=!narration?.enabled||!voice||!speech||narration?.state==="unavailable";
    if(!silent&&readKey!==key)return;
    const delay=silent?Math.min(20000,Math.max(7000,Array.from(scene?.body??"").length*100)):1000;
    const timer=setTimeout(()=>go(index+1),delay);
    return()=>clearTimeout(timer);
  },[visible,auto,canAdvance,qr,voice,narration?.enabled,narration?.state,speech,readKey,key,index]);
  if(!program)return legacy??null;
  const title=scene?.title??(index===choiceIndex?"어느 이야기를 더 들어볼까요?":program.year+"년, 이야기를 이어가고 있어요");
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
      {index===choiceIndex&&<div className="time-doors" aria-label="관심 분야">
        {program.branches.map(x=><button key={x.id} type="button" aria-pressed={door===x.id} onClick={()=>{setReadKey(null);setDoor(x.id);}}><span>{x.mark} · {x.label}</span><strong>{x.title}</strong></button>)}
      </div>}
      <nav className="time-actions" aria-label="상담 화면 이동">
        {index>0&&<button type="button" className="time-quiet" onClick={()=>{setAuto(false);go(index-1);}}>이전</button>}
        {index<choiceIndex&&<button type="button" className="time-quiet" aria-pressed={!auto} onClick={()=>setAuto(v=>!v)}>{auto?"자동 전환 멈춤":"자동 전환 켜기"}</button>}
        {canAdvance&&<button type="button" className="time-quiet" onClick={()=>go(index+1)}>{index===choiceIndex-1?"관심 분야 보기":"다음"}</button>}
        {index===choiceIndex&&<button type="button" className="time-primary" onClick={()=>go(closingIndex)}>{program.year}년의 마지막 이야기</button>}
        {index===closingIndex&&<>{(result.viewToken||result.previewUrl)&&<button type="button" className="time-primary" onClick={()=>setQr(true)}>QR로 12개월 전체 풀이 받기</button>}
          {result.previewReportUrl&&<a className="time-primary" href={result.previewReportUrl}>12개월 전체 풀이 읽기</a>}
          <button type="button" className="time-quiet" onClick={demoExit??finish}>상담 마치기</button></>}
      </nav>

    </section>
    <footer className="time-timeline" aria-label="계절별 상담 진행">
      {seasons.map((x,i)=><span key={x.id} aria-current={season===x.id?"step":undefined} data-visited={Boolean(month&&month>[5,8,11,12][i]||index>=choiceIndex)||undefined}><small>{x.mark}</small> {x.label}</span>)}
    </footer>
    {qr&&<ReportQrDialog result={result} allowLan={allowLan} close={()=>setQr(false)}/>}
  </main>;
}
