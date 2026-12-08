import React,{useEffect,useId,useRef,useState} from "react";
import {annualTheaterProgram, annualNarrationText, seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrDialog} from "./report-qr";
import "./annual-theater.css";
import {AnnualMedia} from "./annual-theater-media.jsx";
import {useAnnualScore} from "./use-annual-score.jsx";

function Set({season="prologue",scene,month,waiting=false}) {
  const colors=[0,1,2];
  return <div className="time-set" data-season={season} aria-hidden="true">
    <div className="time-matte"/>
    <div className="time-stage">
      <div className="time-orbit"/>
      <div className="time-scenery">
        <div className="time-moon"/>
        <svg viewBox="0 0 640 520" preserveAspectRatio="xMidYMid slice">
          <path className="time-hill time-far" d="M0 324 87 226l64 48 84-100 85 82 72-57 103 111 60-80 85 66v224H0Z"/>
          <path className="time-hill time-mid" d="M0 375q77-123 182-30t166 5q120-111 292-33v203H0Z"/>
          <path className="time-hill time-near" d="M0 415q103-56 205 3t202-6q106-73 233-37v145H0Z"/>
          <path className="time-water" d="M0 425q123-63 260 3t380-43M76 463q106-39 172 0t266-29"/>
        </svg>
        {Array.from({length:16},(_,i)=><i key={i} style={{"--x":((i*37+9)%90)+"%","--y":((i*29+12)%81)+"%","--delay":(-i*.79)+"s","--dot":(i%3+2)+"px"}}/>)}
      </div>
      {colors.map(i=><div className="time-arch" style={{"--ring":i}} key={i}/>)}
      <div className="time-plinth"/>
    </div>
    <AnnualMedia scene={scene} month={month} waiting={waiting}/>
  </div>;
}

export function AnnualWaiting({ready,onReady}) {
  const done=useRef(onReady);
  done.current=onReady;
  useEffect(()=>{if(ready){const timer=setTimeout(()=>done.current(),550);return ()=>clearTimeout(timer);}},[ready]);
  return <main className="time-theater time-wait">
    <Set scene={{id:"summary"}} waiting/><section className="time-copy"><p className="time-kicker">FORTUNE · 시간의 극장</p>
      <h1>새해의 무대를<br/>준비하고 있어요.</h1>
      <p role="status">{ready?"준비가 끝났어요.":"첫 번째 이야기를 작성하고 있어요. 준비된 풀이부터 보여드릴게요."}</p>
    </section>
  </main>;
}

export function AnnualTheater({result,allowLan,finish,narration,soundOn,music=false,volume=.78,demoExit,legacy}) {
  const program=annualTheaterProgram(result);
  const [step,setStep]=useState(0),[door,setDoor]=useState(null),[qr,setQr]=useState(false),[voice,setVoice]=useState(Boolean(soundOn)),[detail,setDetail]=useState(null);
  const heading=useRef(null), monthHeading=useRef(null), monthId=useId(), detailId=useId(), voiceApi=useRef(narration);
  const [musicOff,setMusicOff]=useState(false),lastScore=useRef(null),manualSpeech=useRef(null);
  voiceApi.current=narration;
  const scene=step===5 ? program?.branches.find(x=>x.id===door) : program?.script[step===6?5:step];
  const detailKey=scene?.id??"choice";
  const current=detail?.key===detailKey?detail:{key:detailKey,more:false,month:null,focus:"scene"};
  const {more,month}=current;
  const nextReady=step<4?Boolean(program?.script[step+1]):!program?.partial;
  const selectedMonth=scene?.months.find(item=>item.id===month);
  const speech=annualNarrationText(scene,current.focus,month);
  const score=theaterMediaFor(scene,month);
  if(score)lastScore.current=score;
  useAnnualScore({id:program?(score??lastScore.current):null,music:music&&!musicOff,volume,narrationState:narration?.state});
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[step,door]);
  useEffect(()=>{
    if(month!==null)monthHeading.current?.focus({preventScroll:true});
  },[month]);
  useEffect(()=>{
    const api=voiceApi.current;
    if(manualSpeech.current===speech){manualSpeech.current=null;return;}
    if(!voice||!speech||qr||!api)return;
    const timer=setTimeout(()=>api.playScene(speech),360);
    return ()=>{clearTimeout(timer);api.stop();};
  },[detailKey,current.focus,month,speech,voice,qr,result.partial]);
  if(!program)return legacy??null;
  const next=()=>{setDetail(null);setStep(n=>Math.min(6,n+1));};
  const previous=()=>{setDetail(null);setStep(n=>Math.max(0,n-1));};
  const sceneTitle=selectedMonth?.title??scene?.title??"어느 문을 열어볼까요?";
  return <main className="time-theater">
    <Set season={scene?.id??"choice"} scene={scene} month={month}/>
    <header className="time-header"><span>FORTUNE <b>시간의 극장</b></span>{program.sample&&<span className="time-sample">개발용 예시 · 실제 풀이 아님</span>}
      {music&&<button className="time-quiet" type="button" aria-pressed={!musicOff} onClick={()=>setMusicOff(v=>!v)}>배경음 {!musicOff?"켜짐":"꺼짐"}</button>}
      {narration&&speech&&<button className="time-quiet" type="button" disabled={narration.state==="loading"} onClick={()=>{
        if(narration.state==="playing"){setVoice(false);narration.stop();return;}
        if(!voice)manualSpeech.current=speech;
        setVoice(true);narration.playScene(speech);
      }}>{narration.state==="playing"?"음성 끄기":narration.state==="loading"?"음성 준비 중":narration.state==="ended"?"다시 듣기":"음성 듣기"}</button>}
      {narration?.state==="unavailable"&&<span role="status">음성이 재생되지 않았어요. 음성 듣기를 다시 눌러 주세요.</span>}
    </header>
    <section className="time-copy" aria-label="신년운세 이야기">
      <p className="time-kicker">{selectedMonth?selectedMonth.phase:step===0?program.year+"년 · 1~2월부터 시작":step===5?"지금 가장 궁금한 것":step===6?"당신의 한 해에 남길 이야기":scene?.label+" · "+(["","3~5월","6~8월","9~11월","12월"][step]??scene?.mark)}</p>
      <h1 ref={heading} tabIndex={-1}>{sceneTitle}</h1>
      {scene&&!selectedMonth&&<div className="time-reading">
        {scene.headline&&<h2>{scene.headline}</h2>}
        <p id={detailId}>{more?scene.full:scene.body}</p>
        {scene.full!==scene.body&&<button type="button" className="time-quiet" aria-expanded={more} aria-controls={detailId} onClick={()=>setDetail({...current,more:!more,focus:more?(month===null?"scene":"month"):"more"})}>{more?"접기":"이 장의 풀이 더 보기"}</button>}
      </div>}
      {Boolean(scene?.months.length)&&<div className="time-months" aria-label="눈여겨볼 달">
        {scene.months.map(x=><button key={x.id} className="time-quiet" type="button" aria-expanded={month===x.id} aria-controls={monthId} onClick={()=>setDetail({...current,month:month===x.id?null:x.id,focus:month===x.id?(more?"more":"scene"):"month"})}>{x.id}월 풀이</button>)}
        <div id={monthId} className="time-month-copy" hidden={!selectedMonth} ref={monthHeading} tabIndex={-1} aria-label={selectedMonth?selectedMonth.title+" 풀이":undefined}>{selectedMonth?.body}</div>
      </div>}
      {step===5&&!door&&<div className="time-doors" aria-label="궁금한 주제 하나 고르기">
        {program.branches.map(x=><button key={x.id} type="button" onClick={()=>{setDetail(null);setDoor(x.id);}}><span>{x.mark} · {x.label}</span><strong>{x.title}</strong></button>)}
      </div>}
      {step===6&&<p className="time-foot">열두 달 풀이와 다른 주제의 답은 결과 리포트에 담았어요. 전통 명리의 관점에서 보는 참고용 체험입니다.</p>}
      <nav className="time-actions" aria-label="체험 이동">
        {step>0&&<button type="button" className="time-quiet" onClick={step===5&&door?()=>{setDetail(null);setDoor(null);}:previous}>{step===5&&door?"다른 문 고르기":"이전"}</button>}
        {step<5&&<button type="button" className="time-primary" disabled={!nextReady} onClick={next}>{step===0?"첫 번째 막 열기":step===4?"궁금한 분야 고르기":"다음 막"}</button>}
        {step===5&&door&&<button type="button" className="time-primary" onClick={next}>{program.year}년의 메시지 받기</button>}
        {step===6&&<>{(result.viewToken||result.previewUrl)&&<button type="button" className="time-primary" onClick={()=>setQr(true)}>휴대폰으로 리포트 받기</button>}
          {result.previewReportUrl&&<a className="time-primary" href={result.previewReportUrl}>예시 리포트 보기</a>}
          <button type="button" className="time-quiet" onClick={demoExit??finish}>체험 마치기</button></>}
      </nav>
      {program.partial&&!nextReady&&<p role="status">이어서 볼 이야기를 작성하고 있어요.</p>}
    </section>
    <footer className="time-timeline" aria-label="사계절 진행 상태">
      {seasons.map((x,i)=><span key={x.id} aria-current={step===i+1?"step":undefined} data-visited={step>i+1||undefined}><small>{x.mark}</small> {x.label}</span>)}
    </footer>
    {qr&&<ReportQrDialog result={result} allowLan={allowLan} close={()=>setQr(false)}/>}
  </main>;
}
