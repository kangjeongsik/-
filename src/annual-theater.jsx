import {StageClock,Remaining} from "./stage-clock.jsx";
import {scenePresentation,withFirstCaption,sampleWhileVisible} from "./scene-output-clock.js";
import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech,seasons,theaterMediaFor} from "./annual-theater.js";
import {ReportQrCode} from "./report-qr";
import "./annual-theater.css";
import {ConsultationSkip,NarrationMute} from "./consultation-playback-controls.jsx";
import {annualCaptionAt,annualCaptionPages,annualCaptionDisplay} from './annual-caption-pacing.js';
import {annualReadLimit,CONSULTATION_CHOICE_MS} from "./consultation-playback-timing.js";
import {AnnualMedia} from "./annual-theater-media.jsx";
import {useAnnualScore} from "./use-annual-score.jsx";
import AnnualWaitScore from "./annual-wait-score.jsx";
import {annualWaitBeat,annualWaitBeatTimes} from "./annual-theater-wait.js";

const sceneryLeadMs=1100;
const qrHoldMs=60000;
const closingFilmDeadlineMs=16000;

function Set({season="prologue",scene,month,waiting=false,onClosingMediaSettled}){
  return <div className="time-set" data-season={season} aria-hidden="true">
    <div className="time-matte"/>
    <div className="time-stage"><div className="time-orbit"/><div className="time-scenery"><div className="time-moon"/></div>
      {[0,1,2].map(i=><div className="time-arch" style={{"--ring":i}} key={i}/>)}
    </div>
    <AnnualMedia scene={scene} month={month} waiting={waiting} onClosingMediaSettled={onClosingMediaSettled}/>
  </div>;
}

export function AnnualWaiting({ready,result,allowEarlyPreview=false,narration,onReady,onCancel,onRetry,music=false,volume=.42,audioContext,narrationState}){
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
  const early=allowEarlyPreview&&!ready&&!failed&&result?.report?.mode==="ai"&&Array.isArray(result.report.sections)&&
    ["summary","month1","month2"].every(key=>result.report.sections.some(s=>s?.key===key&&typeof s.body==="string"&&s.body.trim()));
  const beat=annualWaitBeat(year,line,opening,failed,early,early&&!result.partial);
  return <main className="time-theater time-wait" data-wait-beat={line} data-wait-failed={failed||undefined}>
    <Set scene={{id:"summary"}} waiting={!failed}/>
    <AnnualWaitScore active={!ready&&!failed} music={music} volume={volume} audioContext={audioContext} narrationState={narrationState}/>
    <section className="time-copy"><p className="time-kicker">FORTUNE · 시간의 극장</p>
      <div key={failed?"failed":early&&opening?"verified-preview":line} className="time-wait-beat">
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
export function AnnualTheater({result,allowLan,finish,narration,soundOn,onVoiceChange,music=false,volume=.78,demoExit,legacy,onQrReady}){
  const {program,timeline}=useMemo(()=>{
    const program=annualTheaterProgram(result);
    return {program,timeline:annualHighlightTimeline(program,result)};
  },[result]);
  const choiceIndex=timeline.length-2,closingIndex=timeline.length-1;
  const [index,setIndex]=useState(0),[door,setDoor]=useState(null);
  const [choiceSeconds,setChoiceSeconds]=useState(CONSULTATION_CHOICE_MS/1000);
  const [qrVisible,setQrVisible]=useState(false);
  const [qrSeconds,setQrSeconds]=useState(qrHoldMs/1000);
  const [closingReady,setClosingReady]=useState(false);
  const [closingMediaReady,setClosingMediaReady]=useState(false);
  const [closingSkipped,setClosingSkipped]=useState(false);
  const voiceRun=useRef(0),exited=useRef(false),exitRef=useRef(null);
  exitRef.current=demoExit??finish;
  function exit(keepOrder=false){
    if(exited.current)return;
    exited.current=true;voiceRun.current++;voiceApi.current?.stop();
    if(keepOrder===true&&!demoExit)exitRef.current?.(true);
    else exitRef.current?.();
  }
  const [voice,setVoice]=useState(Boolean(narration&&soundOn===true));
  const [readKey,setReadKey]=useState(null),[visible,setVisible]=useState(()=>!document.hidden);
  const theater=useRef(null), heading=useRef(null), safeExitButton=useRef(null), voiceApi=useRef(narration);
  const [failedVoiceCue,setFailedVoiceCue]=useState(null);
  voiceApi.current=narration;
  const scene=index===choiceIndex?program?.branches.find(x=>x.id===door):timeline[index];
  const nextScene=timeline[index+1];
  const month=scene?.month??null;
  const speech=annualCinematicSpeech(result,scene);
  const key=scene?.cue??scene?.id;
  const voiceCue=key?"annual:"+key:null;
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
    if(!safeExitButton.current)heading.current?.focus({preventScroll:true});
  },[index,door]);
  const [firstCue,setFirstCue]=useState(null);
  const start=(presentation)=>{
    if(!speech||!key)return;
    setReadKey(null);
    const token=++voiceRun.current;
    voiceApi.current?.playScene(speech,{presentation,sceneId:voiceCue,readyOnly:false,onFinished:()=>{if(token===voiceRun.current)setReadKey(key);}});
  };
  useEffect(()=>{
    if(!visible||!voice||!speech||closingReady||!narration?.enabled)return;
    const title=scenePresentation(theater.current,".time-copy h1");
    const presentation=key==="opening"?withFirstCaption(title,theater.current,id=>setFirstCue({id,key,speech,run:voiceRun.current})):title;
    start(presentation);
    return()=>{presentation.cancel();voiceRun.current++;if(document.hidden&&voiceApi.current?.suspendScene)voiceApi.current.suspendScene();else voiceApi.current?.stop();};
  },[key,speech,voice,visible,scenicIntro,closingReady,narration?.enabled]);
  useEffect(()=>{
    if(!voice||!narration?.enabled||result.partial)return;
    for(const upcoming of timeline.slice(index+1,Math.min(choiceIndex,index+3))){
      const text=annualCinematicSpeech(result,upcoming);
      if(text)void voiceApi.current?.prepareScene(text);
    }
  },[index,timeline,choiceIndex,voice,result,narration?.enabled]);
  const voiced=Boolean(voice&&speech);
  const closing=index===closingIndex;
  const closingComplete=closing&&(closingSkipped||closingReady&&(!scenic||closingMediaReady));
  // Optional products are not for sale. The completed consultation QR is the first and only mandatory ending.
  const showQr=closingComplete;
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
  const sameVoiceCue=Boolean(voiceCue&&narration?.sceneId===voiceCue);
  const voiceFailed=Boolean(voiced&&voiceCue&&!showQr&&(failedVoiceCue===voiceCue||
    sameVoiceCue&&["unavailable","blocked","failed"].includes(narration?.state)||!narration?.enabled&&readKey!==key));
  const [inPlaceRecoveryCue,setInPlaceRecoveryCue]=useState(null);
  const canRetryCurrentVoice=Boolean(voiceFailed&&!demoExit&&narration?.canRetryAnnualClip?.(voiceCue));
  const finished=voiced&&!voiceFailed&&readKey===key;
  const [captionStarted,setCaptionStarted]=useState(null);
  useEffect(()=>setCaptionStarted(null),[key,speech]);
  useEffect(()=>{if(sameVoiceCue&&narration?.state==="playing")setCaptionStarted(key);},[key,sameVoiceCue,narration?.state]);
  const firstId=firstCue&&firstCue.run===voiceRun.current&&firstCue.key===key&&firstCue.speech===speech?firstCue.id:undefined;
  const revealReading=!voiceFailed&&(firstId||!voiced||finished||captionStarted===key||sameVoiceCue&&narration?.state==="playing");
  const captionPages=useMemo(()=>annualCaptionPages(speech),[speech]);
  const [caption,setCaption]=useState({cue:null,page:0});
  const captionPage=caption.cue===key?caption.page:0;
  const textWindow=Math.max(annualReadLimit({body:speech||scene?.body}),captionPages.length*3500);
  useEffect(()=>{setCaption({cue:key,page:0});},[key,speech,voice]);
  useEffect(()=>{
    if(!key||!captionPages.length||!visible||voiceFailed)return;
    if(voiced&&finished){setCaption({cue:key,page:captionPages.length-1});return;}
    if(voiced&&(!sameVoiceCue||narration?.state!=="playing"))return;
    const started=performance.now();
    const sync=()=>{
      if(document.hidden)return;
      const progress=voiced?voiceApi.current?.annualCaptionProgress?.(voiceCue):Math.min(1,(performance.now()-started)/textWindow);
      if(progress==null)return;
      const page=annualCaptionAt(captionPages,progress);if(page>=0)setCaption(prior=>prior.cue===key&&prior.page===page?prior:{cue:key,page});
    };
    if(voiced)return sampleWhileVisible(sync);
    sync();const timer=setInterval(sync,100);return()=>clearInterval(timer);
  },[key,voiceCue,captionPages,visible,voiceFailed,voiced,finished,sameVoiceCue,narration?.state,textWindow]);
  const rawCaption=captionPages[captionPage]??speech??"";
  const monthLead=month&&captionPage===0?scene.title+String.fromCharCode(46,32):null;
  const captionText=monthLead&&rawCaption.startsWith(monthLead)&&rawCaption.length>monthLead.length?rawCaption.slice(monthLead.length):rawCaption;
  useLayoutEffect(()=>{
    if(!voiceFailed||failedVoiceCue===voiceCue)return;
    // Freeze this cue before stale completion callbacks can reveal a caption or QR.
    voiceRun.current++;
    setFailedVoiceCue(voiceCue);

    const active=document.activeElement;
    if(!active||active===document.body||active===heading.current||!active.isConnected)
      safeExitButton.current?.focus({preventScroll:true});
  },[voiceFailed,voiceCue,failedVoiceCue]);
  useEffect(()=>{
    if(!visible||(!canAdvance&&!closing)||closingReady||voiced&&!finished)return;
    const delay=finished?1000:textWindow+(scenicIntro?sceneryLeadMs:250);
    const timer=setTimeout(()=>{
      if(closing)setClosingReady(true);else go(index+1);
    },delay);
    return()=>clearTimeout(timer);
  },[visible,canAdvance,closing,closingReady,voiced,finished,speech,key,index,scenicIntro,textWindow]);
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
    if(!qrVisible){const failSafe=setTimeout(()=>exit(true),qrHoldMs+15000);return()=>clearTimeout(failSafe);}
    const deadline=Date.now()+qrHoldMs;
    const ticker=setInterval(()=>setQrSeconds(Math.max(0,Math.ceil((deadline-Date.now())/1000))),1000);
    const timer=setTimeout(exit,qrHoldMs);
    return()=>{clearTimeout(timer);clearInterval(ticker);};
  },[showQr,program?.sample,qrVisible]);
  if(!program)return legacy??null;
  let sampleQr;
  if(program.sample&&(result.previewReportUrl||result.previewUrl)){
    try{sampleQr=new URL(result.previewReportUrl??result.previewUrl,location.href).href;}catch{}
  }
  const title=scene?.title??(index===choiceIndex?"가장 궁금한 질문 하나를 골라주세요":program.year+"년, 이야기를 이어가고 있어요");
  const season=month?month<3?"winter":month<6?"spring":month<9?"summer":month<12?"autumn":"winter":scene?.id;
  return <main ref={theater} className="time-theater time-consultation" data-annual-cue={key} data-annual-remembrance={remembrance||undefined} data-annual-result-qr={showQr||undefined}
    data-annual-scenery={scenic||undefined} data-annual-intro={scenicIntro||undefined} style={scenicIntro?{"--annual-intro-ms":sceneryLeadMs+"ms"}:undefined}>
    {showQr&&!qrVisible&&!program?.sample&&exitRef.current&&<Remaining key={result.id} seconds={qrHoldMs/1000+15} kind={4} quiet/>}
    {showQr&&qrVisible&&<Remaining seconds={qrSeconds} kind={4}/>}
    {waitingForChoice&&visible&&<Remaining seconds={choiceSeconds}/>}
    {voiceFailed&&visible&&!result.partial&&!result.failed&&!result.failureRecoveryRequired&&result.report?.sections?.length>0&&<StageClock kind={6} key={voiceCue} onElapsed={()=>{voiceRun.current++;voiceApi.current?.stop();setFailedVoiceCue(null);setInPlaceRecoveryCue(null);setVoice(false);onVoiceChange?.(false);}}/>}
    <Set season={season} scene={closingSkipped?null:scene} month={month} onClosingMediaSettled={closing?()=>setClosingMediaReady(true):undefined}/>
    <header className="time-header"><span>FORTUNE <b>시간의 극장</b></span>{program.sample&&<span className="time-sample">예시 풀이</span>}
      {narration&&!voiceFailed&&<NarrationMute voice={voice} onMute={()=>{voiceApi.current.stop();setVoice(false);onVoiceChange?.(false);}} onEnable={onVoiceChange?()=>{onVoiceChange(true);setVoice(true);}:undefined}/>}
      {voiced&&!revealReading&&<p role="status">{voiceFailed?(canRetryCurrentVoice?"상담 음성이 멈췄어요. 아래 버튼을 누르면 이 장면부터 다시 들을 수 있어요. 다시 결제할 필요는 없어요.":"상담 음성을 불러오지 못했어요. 종료해도 접수는 보존됩니다. 다시 진행하려면 운영자에게 확인해 주세요. 결제를 다시 하지 마세요."):"상담 음성을 준비하고 있어요."}</p>}
    </header>
    <section key={key??"topic"} className="time-copy" data-caption-active={Boolean(scene&&!remembrance&&captionPages.length)||undefined} data-caption-first={captionPage===0||undefined} aria-label="신년운세 이야기">
      <p className="time-kicker">{month?scene.phase:scene?.label??"한 해 돌아보기"}</p>
      <h1 key={visible?"shown":"hidden"} elementtiming={"annual-title-"+key} ref={heading} tabIndex={-1}>{voiced&&!revealReading&&!voiceFailed&&!showQr?<span aria-hidden="true" style={{visibility:"hidden"}}>{title}</span>:title}</h1>
      {door&&index===choiceIndex&&<p className="time-selection">선택한 이야기 · {scene?.label}</p>}
      {revealReading&&(remembrance?<ul className="time-remember-cards" aria-label="기억할 달과 장면">
        {scene.cards.map(card=><li key={card.month}><strong>{card.month}월</strong><p>{card.text}</p></li>)}
      </ul>:scene&&<div className="time-reading">
        <p key={firstId} data-first-cue={firstId} elementtiming={"annual-caption-"+key+(firstId?"-"+firstId:"")} data-caption-page={captionPage+1} data-caption-total={captionPages.length}>{annualCaptionDisplay(captionText.trim())}</p>
      </div>)}
      {index===choiceIndex&&!door&&<details key="annual-choice-home" className="kiosk-return-control"><summary>⌂ 처음으로</summary><div role="group" aria-label="상담 종료 확인"><p>상담을 중단하고 처음 화면으로 돌아갈까요? 결제된 접수는 유지됩니다.</p><button type="button" onClick={()=>exit(true)}>처음으로 이동</button><button type="button" onClick={event=>{event.currentTarget.closest("details").open=false;}}>계속 상담하기</button></div></details>}
       {index===choiceIndex&&!door&&<div className="time-doors" aria-label="관심 분야">
        {program.branches.map(x=><button key={x.id} type="button" onClick={()=>{setReadKey(null);setDoor(selected=>selected??x.id);}}><span>{x.mark} · {x.label}</span><strong>{x.title}</strong></button>)}
      </div>}
      {voiceFailed&&<div className="time-actions">{canRetryCurrentVoice&&<button type="button" className="time-primary annual-retry-cached" onClick={()=>{const owned=++voiceRun.current;if(voiceApi.current?.retryAnnualClip?.(voiceCue,()=>{if(owned===voiceRun.current)setReadKey(key);})){setReadKey(null);setFailedVoiceCue(null);setInPlaceRecoveryCue(voiceCue);}}}>이 장면 음성 다시 연결</button>}{!result.partial&&!result.failed&&!result.failureRecoveryRequired&&result.report?.sections?.length>0&&<button className="time-primary voice-read-on" type="button" onClick={()=>{voiceRun.current++;voiceApi.current?.stop();setFailedVoiceCue(null);setInPlaceRecoveryCue(null);setVoice(false);onVoiceChange?.(false);}}>음성 없이 이어 읽기</button>}<button ref={safeExitButton} type="button" className="time-primary annual-safe-exit" onClick={()=>exit(true)}>접수 보존하고 상담 종료</button></div>}
      {waitingForChoice&&<p className="time-foot"><strong>{choiceSeconds}초</strong> 안에 선택하지 않으면 마지막 핵심 조언으로 넘어갑니다. QR로 12개월 전체 풀이를 볼 수 있어요.</p>}
    </section>
    {showQr&&<aside className="time-qr" aria-label={program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}>
      <h2 ref={qrHeading} tabIndex={-1}>{program.sample?"예시 전체 풀이 받기":"휴대전화로 전체 풀이 받기"}</h2>
      <p>{program.sample?"예시 리포트입니다. 개인 상담 결과는 포함하지 않아요.":"QR을 스캔하거나 링크를 누르면 다른 질문의 답과 12개월 풀이를 볼 수 있어요."}</p>
      <ReportQrCode result={program.sample?{previewUrl:sampleQr}:{viewToken:result.viewToken}} allowLan={allowLan} requireHttps onImageReady={program.sample?undefined:()=>{setQrVisible(true);onQrReady?.(result.id);}}
        openLabel={program.sample?"예시 전체 풀이 열기":"전체 풀이 열기"}/>
    </aside>}
    {showQr&&<nav className="time-actions time-exit" aria-label="체험 종료"><button type="button" className="time-primary" onClick={()=>exit(!program.sample&&!qrVisible)}>처음으로</button>{!program.sample&&qrVisible&&<p className="time-foot">남은 시간 {qrSeconds}초 · 시간 종료 후 첫 화면으로 돌아갑니다.</p>}</nav>}
    <footer className="time-timeline" aria-label="계절별 상담 진행">
      {seasons.map((x,i)=><span key={x.id} aria-current={season===x.id?"step":undefined} data-visited={Boolean(month&&month>[5,8,11,12][i]||index>=choiceIndex)||undefined}><small>{x.mark}</small> {x.label}</span>)}
      {!voiceFailed&&!(inPlaceRecoveryCue===voiceCue&&!finished)&&(canAdvance||closing&&!showQr)&&<ConsultationSkip onClick={closing?skipClosing:()=>go(index+1)}/>}
    </footer>
  </main>;
}
