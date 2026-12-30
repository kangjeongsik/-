import {StageClock,Remaining} from "./stage-clock.jsx";
import {armPremiumLongWait,pendingPremiumVoice,premiumLongWaitPresentation} from "./premium-long-wait.mjs";
import {premiumBranchHandoff, premiumBranchVoiceLoading, PREMIUM_BRANCH_STATUS_DELAY_MS} from "./premium-branch-handoff.js";
import {filmVoiceDeadline,filmVoiceGate,filmVoiceStartDeadlineMs} from "./film-voice-lifecycle.js";
import {filmCaptionDisplay,filmCaptionEligible,filmCaptionHoldMs,filmCaptionIndex,filmCaptionPages} from "./film-caption-pacing.js";
import {AnalysisWaitLoop} from "./analysis-wait-loop.jsx";
import {FilmBackdrop} from "./film-backdrop.jsx";
import {scenePresentation,withFirstCaption,sampleWhileVisible} from "./scene-output-clock.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import {artwork,TarotFace} from "./kiosk-design";
import {ReportQrDialog,ReportQrCode} from "./report-qr";
import {consultationScenes,premiumFilmSceneMs,sceneDuration,sceneNarrationText} from "./consultation-scenes";
import {isTarotPriorityScene,tarotNarrationText,TAROT_VOICE_START_DELAY_MS} from "./tarot-voice.js";
import {Certificate} from "./couple-result";
import packageInfo from "../package.json";
import {crossroadsArt,journeyBrand,journeyDoors,journeyDoorsForStage} from "./journey-world";
import {photoFilm} from "./photo-film.js";
import {vettedJourneyScene,nextJourneyScene,isTimedFilmScene} from "./journey-continuity.js";
import {TarotDoors,tarotDoorVista} from "./tarot-doors.jsx";
import {CONSULTATION_CHOICE_HINT,CONSULTATION_CHOICE_MS,PREMIUM_CHOICE_MS,PREMIUM_QR_VIEW_MS,PREMIUM_DEFAULT_DOOR,PREMIUM_CHOICE_HINT,PREMIUM_QR_SPOKEN} from "./consultation-playback-timing.js";
import {ConsultationSkip,NarrationMute} from "./consultation-playback-controls.jsx";
import "./journey-choice.css";
import "./consultation-film.css";
import "./cinema-video-fullbleed.css";

const videoSource=name=>name==="connection"?"/fortune-art/couple/connection.mp4":`/premium-media/${name}.mp4`;
const colors={목:"#80cda1",화:"#f88b83",토:"#d8b677",금:"#ecded0",수:"#86bee9"};
const roomCues={summary:"pillars",strength:"elements",turning:"reveal",closing:"book"};
const adventureCues=new Set(["footsteps","forest","treasure","clock-stop"]);

function playFilmCue(cue,volume){
  const player=new Audio(adventureCues.has(cue)?`/premium-media/journey/${cue}.mp3`:`/premium-media/${cue}-sfx.mp3`);
  player.volume=Math.min(volume*.65,.13);
  void player.play().catch(()=>{});
  return ()=>{player.pause();player.removeAttribute("src");player.load();};
}
const keepsakes={premium:"운명서",saju:"하루 운세서",tarot:"타로 상담서",couple:"인연 증서",annual:"올해의 운세서"};

export function ContinueReading({narration,cue,proceed,exit}){
  const [phase,setPhase]=useState("idle"),[seconds,setSeconds]=useState(15);
  const actions=useRef(null),started=useRef(false),mounted=useRef(false),stopAt=useRef(0);
  const verify=narration.readingAccess?.(cue);
  actions.current={verify,proceed,exit};
  const leave=()=>{if(mounted.current){mounted.current=false;actions.current.exit?.(true);}};
  async function begin(){
    if(!mounted.current||started.current)return;
    started.current=true;
    if(!actions.current.verify||document.hidden){leave();return;}
    stopAt.current=Date.now()+10500;
    setPhase("checking");
    let accepted=false;
    try{await actions.current.verify(()=>{if(mounted.current&&!document.hidden&&Date.now()<stopAt.current){mounted.current=false;actions.current.proceed();accepted=true;}});}catch{}
    if(!accepted)leave();
  }
  useEffect(()=>{
    mounted.current=true;
    let deadline=Date.now()+15000;
    const input=()=>{if(!started.current&&Date.now()<deadline){deadline=Date.now()+15000;setSeconds(15);}};
    const tick=()=>{
      if(started.current){if(Date.now()>=stopAt.current)leave();return;}
      const left=Math.ceil((deadline-Date.now())/1000);
      if(left<=0)void begin();else setSeconds(left);
    };
    const hidden=()=>{if(document.hidden)leave();};
    const timer=setInterval(tick,200);
    document.addEventListener("visibilitychange",hidden);
    document.addEventListener("pointerdown",input,true);
    document.addEventListener("keydown",input,true);
    return ()=>{mounted.current=false;clearInterval(timer);document.removeEventListener("visibilitychange",hidden);
      document.removeEventListener("pointerdown",input,true);document.removeEventListener("keydown",input,true);};
  },[cue]);
  return <div role="group" aria-label="음성 미완료">
    <p role="timer">{phase==="checking"?"접수 확인 중":<>{verify?"접수를 확인하고 직접 읽기로 전환":"접수를 보존하고 처음으로"} · <strong style={{fontSize:seconds<=5?"1.4em":"1em"}}>{seconds}초</strong></>}</p>
    {verify&&<button className="voice-read-on" type="button" disabled={phase!=="idle"} onClick={begin}>음성 없이 이어 읽기</button>}
    <button type="button" onClick={leave}>접수 보존하고 상담 종료</button>
  </div>;
}
export function ConsultationOpening({kind,narration,voice,onVoiceChange,onReadOnly,onAbort,firstIssue,finish,review=false}){
  const keepsake=keepsakes[kind];
  const title=kind==="annual"?"시간의 극장이 열립니다.":"지금부터 당신의 이야기가 시작됩니다.";
  const keepsakeLine=review?"지금은 예시 풀이입니다. 이 예시에서는 QR이 제공되지 않아요.":`상담이 끝나면 QR코드로 당신만의 ${keepsake}를 받아보실 수 있습니다.`;
  const lines=["모든 이야기를 기억하려 애쓰지 않으셔도 됩니다.",
    keepsakeLine,
    "지금은 오롯이 당신의 이야기에 집중해 주세요."];
  const [read,setRead]=useState(false);
  const [openingFinished,setOpeningFinished]=useState(null);
  const [enabled,setEnabled]=useState(voice);
  const enabledRef=useRef(enabled);
  enabledRef.current=enabled;
  const [opening,setOpening]=useState(false);
  const [gateReady,setGateReady]=useState(false);
  const gate=useRef(null);
  const gateDone=useRef(false);
  const finishGate=useRef(finish);
  finishGate.current=finish;
  const premium=kind==="premium";
  const liveTarotOpening=kind==="tarot"&&!review;
  const openingId="opening:"+kind;
  const openingCue=narration.sceneId===openingId;
  const expectsOpeningVoice=enabled&&liveTarotOpening;
  const openingFailed=expectsOpeningVoice&&(!narration.enabled||openingCue&&["unavailable","blocked","failed"].includes(narration.state));
  const openingReady=!enabled||openingCue&&narration.state==="playing"||openingFinished===openingId;
  const callbacks=useRef(narration);
  callbacks.current=narration;
  const playOpening=()=>void callbacks.current.playTarotOpening({
    sceneId:openingId,onFinished:()=>setOpeningFinished(openingId)
  });
  useEffect(()=>{
    if(opening||!expectsOpeningVoice||!narration.enabled)return;
    setOpeningFinished(null);
    const speak=setTimeout(()=>{
      if(!enabled)return;
      playOpening();
    },300);
    return ()=>{clearTimeout(speak);callbacks.current.stop();};
  },[kind,expectsOpeningVoice,opening,review,narration.enabled]);
  useEffect(()=>{
    const planned=liveTarotOpening?Math.max(6500,[title,...lines].join("").length/13*1000):1100;
    const timer=setTimeout(()=>setRead(true),planned);
    return ()=>clearTimeout(timer);
  },[kind,review,liveTarotOpening]);
  const proceed=()=>{
    if(opening||gateDone.current)return;
    if(!premium)gateDone.current=true;
    callbacks.current.stop();
    if(premium)setOpening(true);else finish(enabled);
  };
  useEffect(()=>{
    if(!opening&&(!expectsOpeningVoice&&read||expectsOpeningVoice&&openingFinished===openingId))proceed();
  },[read,opening,expectsOpeningVoice,openingFinished,openingId]);
  useEffect(()=>{
    if(!premium||!opening)return;
    const player=gate.current;
    if(player?.error){closeGate();return;}
    void player?.play().catch(()=>{});
    return ()=>player?.pause();
  },[premium,opening]);
  const closeGate=()=>{
    if(gateDone.current)return;
    gateDone.current=true;
    finishGate.current(enabledRef.current);
  };
  useEffect(()=>{
    if(!opening)return;
    const timeout=setTimeout(closeGate,8500);
    return ()=>clearTimeout(timeout);
  },[opening]);
  return <main className="consultation-opening" data-premium={premium||undefined} data-cinema-video-visible={premium&&gateReady||undefined} aria-label="상담 시작 안내">
    {!gateReady&&<div className="consultation-opening-art"/>}
    {premium&&<video data-cinema-fit="cover" className={gateReady?"journey-gate opening":"journey-gate"} preload="auto" src="/premium-media/journey/gate.mp4"
      muted playsInline ref={gate} onPlaying={()=>setGateReady(true)}
      onEnded={closeGate} onError={()=>{if(opening)closeGate();}}/>}
    {!openingFailed&&<NarrationMute voice={enabled} onMute={()=>{enabledRef.current=false;callbacks.current.stop();setEnabled(false);onVoiceChange?.(false);}} onEnable={onVoiceChange?()=>{enabledRef.current=true;onVoiceChange(true);setEnabled(true);}:undefined}/>}
    <div className="consultation-opening-copy" data-opening={gateReady||undefined}><span>FORTUNE · {premium?journeyBrand:"운명의 문"} <small>V{packageInfo.version}</small></span>
      <h1>{premium?"당신의 운명 여행이 시작됩니다.":title}</h1>
      {!liveTarotOpening?<p role="status">첫 상담 장면을 준비하고 있어요.</p>:openingReady?lines.map(line=><p key={line}>{line}</p>):<p role="status">{openingFailed?"시작 음성을 재생하지 못했어요. 접수 상태와 풀이를 확인합니다.":"상담 시작 음성을 준비하고 있어요."}</p>}
    </div>
    {openingFailed&&onReadOnly&&narration.readingReady&&firstIssue!=="waiting"&&<ContinueReading exit={onAbort} narration={narration} cue={firstIssue&&!narration.readingAccess?.(openingId)?"denied":firstIssue?"first:tarot":openingId} proceed={()=>{enabledRef.current=false;setEnabled(false);onReadOnly();}}/>}
    {!openingFailed&&<div className="consultation-opening-skip"><ConsultationSkip onClick={opening?closeGate:proceed}/></div>}
  </main>;
}

function SceneFacts({facts,kind}){
  return <dl className={kind??""}>{facts.map(([label,value],i)=><div key={label} data-current={label==="현재"||undefined}
    style={{"--fact-color":colors[label],"--fact-order":i}}>
    <dt>{label}</dt><dd>{value}</dd>
  </div>)}</dl>;
}

function BirthDiagram({pillars,elements}){
  if(pillars)return <div className="adventure-pillars" aria-label="사주 원국 · 천간과 지지">
    {pillars.map((pair,index)=><div key={index} style={{"--arrival-order":index}}>
      <small>{["년주","월주","일주","시주"][index]}</small>
      {pair?<><strong>{pair[0]}</strong><strong>{pair[1]}</strong></>:<strong className="adventure-unknown">미상</strong>}
    </div>)}
  </div>;
  return <div className="adventure-elements" aria-label="오행 구성">
    {Object.entries(elements).map(([name,value],index)=><div key={name} style={{"--element-color":colors[name],"--arrival-order":index}}>
      <strong>{name}</strong><span>{value}</span>
    </div>)}
  </div>;
}

function JourneyRouteTransition({scene,direction,title,controls}){
  const label={left:"왼쪽",center:"가운데",right:"오른쪽"}[direction];
  return <main className="consultation-film journey-route-transition" data-phase="route-transition" data-scene={scene.key}
    data-direction={direction} style={{"--route-art":`url("${scene.poster??crossroadsArt}")`,"--route-color":scene.color}}>
    {controls}
    <div className="journey-route-lantern" aria-hidden="true"/>
    <div className="journey-route-title" role="status"><small>{label} 길을 선택했습니다</small><h1>{title??scene.title}</h1></div>
  </main>;
}

function Arrival({scene,complete,music,volume,premium,outgoing,controls}){
  const [mediaState,setMediaState]=useState("loading");
  const [finished,setFinished]=useState(false);
  const [started,setStarted]=useState(false);
  const player=useRef(null);
  const callback=useRef(complete);
  const done=useRef(false);
  callback.current=complete;
  function finish(){
    if(done.current)return;
    done.current=true;
    setFinished(true);
    callback.current();
  }
  useEffect(()=>{
    if(finished||mediaState==="playing")return;
    const timer=setTimeout(()=>mediaState==="error"?finish():setMediaState("error"),mediaState==="error"?1800:7000);
    return ()=>clearTimeout(timer);
  },[mediaState,finished]);
  useEffect(()=>{
    const bound=setTimeout(finish,scene.previewLimitMs?scene.previewLimitMs+3000:45000);
    return ()=>clearTimeout(bound);
  },[]);
  useEffect(()=>{
    const video=player.current;
    return ()=>{if(video){video.pause();video.removeAttribute("src");video.load();}};
  },[]);
  useEffect(()=>{
    if(started&&music&&scene.cue)return playFilmCue(scene.cue,volume);
  },[started,music,scene.cue,volume]);
  const videoVisible=started&&mediaState!=="error";
  useEffect(()=>{if(!videoVisible||!scene.previewLimitMs)return;const timer=setTimeout(finish,scene.previewLimitMs);return ()=>clearTimeout(timer);},[videoVisible,scene.previewLimitMs]);
  const poster=scene.poster??(scene.art?"/fortune-art/"+scene.art:outgoing);
  if(mediaState==="error"&&scene.fallbackDirection)
    return <JourneyRouteTransition scene={scene} direction={scene.fallbackDirection} controls={controls}/>;
  return <main className="consultation-film adventure-arrival" data-premium={premium||undefined} data-cinema-video-visible={videoVisible||undefined} data-phase={mediaState==="error"?"fallback":finished?"transition":scene.phase??"arrival"} aria-label={scene.title+" 진입"}>
    {controls}
    {(!videoVisible||premium)&&poster&&<div className="adventure-poster" style={{backgroundImage:`url("${poster}")`}}/>}
    {mediaState!=="error"&&<video data-cinema-fit="cover" ref={player} src={scene.source??videoSource(scene.clip)} poster={poster} autoPlay playsInline muted preload="auto"
      data-ready={videoVisible}
      onPlaying={()=>{setMediaState("playing");setStarted(true);}} onWaiting={()=>{if(!finished)setMediaState("loading");}}
      onStalled={()=>{if(!finished&&player.current?.readyState<3)setMediaState("loading");}}
      onEnded={finish} onError={()=>setMediaState("error")}/>}
  </main>;
}

export function ConsultationFilm({result,foreign=false,incomplete=false,settings,allowLan,finish,retry,music,volume,soundOn,narration,onVoiceChange,onPreviewTarotDoor,onTarotDoorChoice}){
  const premium=result.type==="premium";
  const tarotLive=result.type==="tarot"&&result.report?.editorialVersion==="card-answers-v3-live";
  const tarotV3=tarotLive||result.type==="tarot"&&result.report?.editorialVersion==="card-answers-v3-preview";
  const tarotChoiceLock=useRef(null);
  const [tarotSeconds,setTarotSeconds]=useState(CONSULTATION_CHOICE_MS/1000);
  const [outgoing,setOutgoing]=useState(null);
  const [firstDoor,setFirstDoor]=useState(null);
  const [visited,setVisited]=useState([]);
  const scenes=useMemo(()=>{
    const reading=consultationScenes(result,firstDoor).map(vettedJourneyScene);
    const source=result.partial?null:photoFilm(result.type,"reveal");
    return source?[{key:"photo-reveal",clip:"photo-reveal",source,poster:artwork(result.type),
      phase:"discovery",title:result.title},...reading]:reading;
  },[result,firstDoor]);
  const tarotDoorId=result.id??result;
  const selectionScope=result.type==="tarot"?tarotDoorId:null;
  const [position,setPosition]=useState(null);
  const selection=position?.scope===selectionScope?position.key:null;
  const select=key=>setPosition({key,scope:selectionScope});
  const current=Math.max(0,scenes.findIndex(scene=>scene.key===selection));
  const scene=scenes[current];
  const nextScene=nextJourneyScene(scenes,current,firstDoor);
  const [doorVisit,setDoorVisit]=useState(null);
  const tarotChoices=result.type==="tarot"&&result.report?.tarotEndings?.length===3?result.report.tarotEndings:[];
  const tarotDoors=Boolean(scene?.tarotDoors&&tarotChoices.length===3);
  const activeDoorVisit=doorVisit?.result===tarotDoorId?doorVisit:null;
  const tarotEnding=tarotChoices.find(({id})=>id===activeDoorVisit?.choice);
  const next=nextScene?.tarotNoChoice&&tarotEnding?scenes[current+2]:nextScene;
  const tarotOpening=Boolean(tarotDoors&&tarotEnding&&!activeDoorVisit.revealed);
  const tarotDoorChoice=tarotDoors&&!activeDoorVisit?.revealed;
  const tarotDoorReady=Boolean(tarotDoors&&tarotEnding&&activeDoorVisit.revealed);
  const tarotEndingText=tarotDoorReady?tarotEnding.body:null;
  const routeSelectionPending=Boolean(scene?.fork&&firstDoor&&!visited.length);
  const choiceLock=useRef(false);
  const movedFrom=useRef(null);
  const [qr,setQr]=useState(false);
  const share=Boolean(/^[a-f0-9]{48}$/u.test(result.viewToken??"")||result.previewUrl);
  const waitingForChoice=(tarotDoors&&!tarotEnding)||(scene?.fork&&!firstDoor);
  const [voiceOverride,setVoiceOverride]=useState(null);
  const [readingOnly,setReadingOnly]=useState(incomplete);
  const voice=!readingOnly&&(voiceOverride??soundOn??false);
  const [elapsed,setElapsed]=useState(0);
  const [forkSeconds,setForkSeconds]=useState(PREMIUM_CHOICE_MS/1000);
  const premiumEnd=Boolean(premium&&scene?.finale&&!result.partial);
  // Optional products are not for sale. Never delay the purchased report QR with the separate preview.
  const premiumQrActive=premiumEnd;
  const tarotEnd=Boolean(tarotLive&&scene?.finale&&!result.partial);
  const coupleEnd=result.type==="couple"&&scene?.finale&&!result.partial;
  const [qrScannable,setQrScannable]=useState(false);
  const [qrSeconds,setQrSeconds]=useState(PREMIUM_QR_VIEW_MS/1000);
  const endSession=useRef(finish);
  endSession.current=finish;
  useEffect(()=>{
    if(!premiumQrActive&&!tarotEnd&&!coupleEnd)return;
    if(share&&!qrScannable){
      // Do not leave a cabinet stuck indefinitely if QR generation itself fails.
      const failSafe=setTimeout(()=>endSession.current(true),PREMIUM_QR_VIEW_MS+15000);
      return ()=>clearTimeout(failSafe);
    }
    const deadline=performance.now()+PREMIUM_QR_VIEW_MS;
    setQrSeconds(PREMIUM_QR_VIEW_MS/1000);
    const tick=setInterval(()=>setQrSeconds(Math.max(0,Math.ceil((deadline-performance.now())/1000))),200);
    const finishTimer=setTimeout(()=>endSession.current(!share),PREMIUM_QR_VIEW_MS);
    return ()=>{clearInterval(tick);clearTimeout(finishTimer);};
  },[premiumQrActive,tarotEnd,coupleEnd,share,qrScannable,result.id]);
  const [delayed,setDelayed]=useState(false);
  const reachedAt=useRef(performance.now());
  const stalledAt=useRef(null);
  const track=useRef(null);
  const counts=result.charts?.[0]?.counts;
  const strongest=Object.entries(counts??{}).sort((a,b)=>b[1]-a[1])[0];
  const callbacks=useRef(narration);
  callbacks.current=narration;
  const script=premiumQrActive&&share&&qrScannable?PREMIUM_QR_SPOKEN:tarotDoors?tarotEndingText:["premium","saju","annual","couple"].includes(result.type)?sceneNarrationText(scene):tarotNarrationText(scene);
  const tarotPriority=result.type==="tarot"&&(isTarotPriorityScene(scene)||scene?.tarotExpandedBeat===true||tarotDoors);
  const normalDuration=scene?.branchDirection?1800:scene?.fiveMinute?premiumFilmSceneMs(scene,script,{speed:settings.filmSpeed,voice}):sceneDuration({...scene,text:script},settings.filmSpeed)+(voice&&script?(scene?.clock?5000:2500):0);
  const duration=readingOnly&&script&&isTimedFilmScene(scene)?Math.max(normalDuration,15000,2000+Array.from(script).length*200):normalDuration;
  const playing=!qr;
  const filmRoot=useRef(null);
  const canNarrate=useRef(playing);
  canNarrate.current=playing;
  const waiting=result.partial&&!next&&!scene?.finale&&(!scene?.fork||routeSelectionPending||result.failed);
  const chapterStill=premiumBranchHandoff({premium,firstDoor,prior:scenes[current-1],scene});
  const upcomingStill=premiumBranchHandoff({premium,firstDoor,prior:scene,scene:next});
  const preparedStill=useRef(null);
  useEffect(()=>{
    if(!upcomingStill||preparedStill.current?.src===upcomingStill)return;
    const image=new Image();
    image.src=upcomingStill;
    // Keep the identical chapter artwork warm across the last film and its narration.
    preparedStill.current={src:upcomingStill,image};
    void image.decode?.().catch(()=>{});
  },[upcomingStill]);
  const [arrived,setArrived]=useState(null);
  const [finishedVoiceCue,setFinishedVoiceCue]=useState(null);
  const [voiceStartExpiredCue,setVoiceStartExpiredCue]=useState(null);
  const [coupleVoiceRetry,setCoupleVoiceRetry]=useState(0);
 const voiceRun=useRef(0);
  const voiceCue=scene?.key?"film:"+result.type+":"+scene.key+(tarotDoorReady?":"+tarotEnding.id:""):null;
  const expectsVoice=Boolean(voice&&script&&!scene?.clip&&!scene?.fork&&!scene?.finale&&(!tarotDoors||tarotDoorReady));
  const {speaking,failed:voiceFailed,finished:voiceFinished,reveal:revealReading}=filmVoiceGate({
    expectsVoice,voiceCue,sceneId:narration.sceneId,enabled:narration.enabled,state:narration.state,
    finishedCue:finishedVoiceCue,expiredCue:voiceStartExpiredCue
  });
  const captionMode=filmCaptionEligible({kind:result.type,scene,script,voice,brandScene:narration.brandScene,clockAvailable:typeof narration.captionProgress==="function",tarotDoorReady});
  const captionPages=useMemo(()=>captionMode?filmCaptionPages(script,result.type):[],[captionMode,script,result.type]);
  const captionActive=captionPages.length>0;
  const tarotTopic=result.type==="tarot"&&captionActive&&expectsVoice&&!tarotDoors;
  const tarotFirstLayout=result.type==="tarot"&&scene?.key==="summary-0"&&captionActive&&expectsVoice&&!tarotDoors;
  const premiumOpening=premium&&scene?.key==="summary-0"&&captionActive&&expectsVoice&&!tarotDoors;
  const [captionState,setCaptionState]=useState({cue:null,script:null,page:0,started:false,voice:false});
  const priorCaption=captionState.cue===voiceCue&&captionState.script===script&&(!readingOnly||!captionState.voice)?captionState:{page:0,started:false};
  const [firstCue,setFirstCue]=useState(null);
  const firstId=firstCue&&firstCue.run===voiceRun.current&&firstCue.cue===voiceCue&&firstCue.script===script&&!voiceFailed?firstCue.id:undefined;
  // Prepaint the couple opening band before the first live glyph, as for premium and tarot.
  const coupleFirstLayout=result.type==="couple"&&scene?.key==="summary-0"&&captionActive&&expectsVoice&&!tarotDoors;
  const stageFirstLayout=premiumOpening||tarotFirstLayout||coupleFirstLayout;
  // Present the existing backing before mounting live text. No empty band during audio fetch.
  const [panelId,setPanelId]=useState(null);
  useEffect(()=>{
    if(!stageFirstLayout||!firstId)return;
    const panel=scenePresentation(filmRoot.current,".film-caption-band",undefined,undefined,false,(tarotFirstLayout||premiumOpening)?narration.firstTrace:null,tarotFirstLayout||premiumOpening);
    let active=true;
    panel.ready.then(ok=>{if(active&&ok&&panel.valid())setPanelId(firstId)});
    return ()=>{active=false;panel.cancel()};
  },[stageFirstLayout,firstId]);
  const [readyTitle,setReadyTitle]=useState(null);
  const premiumBody=premium&&captionActive&&expectsVoice&&!premiumOpening;
  const captionStarted=captionActive&&(Boolean(firstId&&(!stageFirstLayout||panelId===firstId))||!expectsVoice||(speaking&&!premiumBody)||voiceFinished||priorCaption.started&&priorCaption.voice===true);
  const captionIndex=filmCaptionIndex({pages:captionPages,previous:priorCaption.page,voiceExpected:expectsVoice,finished:voiceFinished,
    elapsed,duration,visible:!document.hidden});
  const currentCaptionPage=captionIndex>=0?filmCaptionDisplay(captionPages[captionIndex].trim()):"";
  useEffect(()=>{
    if(!captionActive||!voiceCue)return;
    if(!expectsVoice){
      setCaptionState(previous=>{
        const same=previous.cue===voiceCue&&previous.script===script&&(!readingOnly||!previous.voice);
        const page=filmCaptionIndex({pages:captionPages,previous:same?previous.page:0,voiceExpected:false,elapsed,duration,visible:!document.hidden});
        return same&&previous.page===page&&previous.started&&previous.voice===expectsVoice?previous:{cue:voiceCue,script,page,started:true,voice:expectsVoice};
      });
      return;
    }
    if(!speaking&&!voiceFinished)return;
    function tick(){
      if(document.hidden)return;
      const progress=speaking?callbacks.current.captionProgress?.(voiceCue,premiumBody):null;
      // The first playing event can precede decoder output during a stall.
      if(premiumBody&&!voiceFinished&&!(progress>0))return;
      setCaptionState(previous=>{
        const same=previous.cue===voiceCue&&previous.script===script;
        const page=filmCaptionIndex({pages:captionPages,previous:same?previous.page:0,voiceExpected:true,finished:voiceFinished,progress});
        return same&&previous.page===page&&previous.started&&previous.voice===expectsVoice?previous:{cue:voiceCue,script,page,started:true,voice:expectsVoice};
      });
    }
    if(voiceFinished){tick();return;}
    return sampleWhileVisible(tick);
  },[captionActive,voiceCue,script,captionPages,expectsVoice,speaking,voiceFinished,elapsed,duration,premiumBody]);
  const captionComplete=captionActive&&(expectsVoice?voiceFinished:elapsed>=duration);
  const [captionSettled,setCaptionSettled]=useState(null);
  useEffect(()=>{
    if(!captionComplete||!voiceCue)return;
    let timer=null;
    function hold(){
      clearTimeout(timer);
      if(!document.hidden)timer=setTimeout(()=>setCaptionSettled({cue:voiceCue,script,voice:expectsVoice}),filmCaptionHoldMs);
    }
    hold();document.addEventListener("visibilitychange",hold);
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",hold);};
  },[captionComplete,voiceCue,script,expectsVoice]);
  useEffect(()=>{
    if(!premium||!playing||!expectsVoice||!voiceCue||speaking||voiceFinished||voiceFailed)return;
    const timer=setTimeout(()=>{
      if(document.hidden)return;
      const now=callbacks.current;
      const deadline=filmVoiceDeadline({sceneId:now.sceneId,state:now.state,voiceCue});
      if(!deadline)return;
      setVoiceStartExpiredCue(voiceCue);
      if(deadline.stop)now.stop();
      console.info("[FORTUNE FILM]",{product:result.type,stage:"voice-start-deadline",sameCue:now.sceneId===voiceCue});
    },filmVoiceStartDeadlineMs);
    return ()=>clearTimeout(timer);
  },[premium,playing,expectsVoice,voiceCue,speaking,voiceFinished,voiceFailed]);
  const branchVoiceLoading=premiumBranchVoiceLoading({chapterStill,expectsVoice,voiceCue,
    sceneId:narration.sceneId,state:narration.state,failed:voiceFailed,revealed:revealReading});
  const [branchStatusCue,setBranchStatusCue]=useState(null);
  useEffect(()=>{
    if(!branchVoiceLoading){setBranchStatusCue(null);return;}
    const timer=setTimeout(()=>setBranchStatusCue(voiceCue),PREMIUM_BRANCH_STATUS_DELAY_MS);
    return ()=>clearTimeout(timer);
  },[branchVoiceLoading,voiceCue]);
  const showBranchStatus=branchVoiceLoading&&branchStatusCue===voiceCue;
  // A status cue is local to its current scene. It never starts, stops, or advances narration.
  const canSkipScene=!voiceFailed&&next&&!(premium&&result.partial)&&!routeSelectionPending&&(!scene?.fork||firstDoor)&&(!tarotDoors||tarotEnding);
  const premiumVoiceWaiting=pendingPremiumVoice({premium,playing,expectsVoice,voiceCue,voiceFailed,revealReading});
  const [longVoiceWaitCue,setLongVoiceWaitCue]=useState(null);
  useEffect(()=>armPremiumLongWait({pending:premiumVoiceWaiting,voiceCue,setCue:setLongVoiceWaitCue}),[premiumVoiceWaiting,voiceCue]);
  const {longVoiceWait,voicePrepLabel}=premiumLongWaitPresentation({pending:premiumVoiceWaiting,voiceCue,longVoiceWaitCue,canSkipScene});
  const unresolvedFork=firstDoor?-1:scenes.findIndex(item=>item.fork);
  const upcoming=(unresolvedFork>=current?scenes.slice(current+1,unresolvedFork):scenes.slice(current+1)).find(item=>item.clip);
  const upcomingClip=upcoming&&(upcoming.source??videoSource(upcoming.clip));
  const finishedReading=(expectsVoice?voiceFinished:elapsed>=duration)&&(!captionActive||captionSettled?.cue===voiceCue&&captionSettled?.script===script&&captionSettled?.voice===expectsVoice);
  const atBoundary=waiting&&(routeSelectionPending||finishedReading);
  const bridge=atBoundary&&!scene?.fork&&!result.failed&&playing&&result.type==="premium"&&!scene?.clip;
  const activePeriod=result.timing?.periods?.find(period=>period.key===result.timing.current);
  const bridgeTimeline=bridge&&scene?.chapter>=3&&activePeriod?[["현재 대운",`${activePeriod.startYear}–${activePeriod.endYear}년 · ${activePeriod.ganZhi}`]]:null;
  const bridgeElements=bridge&&Object.entries(result.charts?.[0]?.counts??{}).map(([label,count])=>[label,count+"개"]);
  useEffect(()=>{
    if(!atBoundary||result.failed){setDelayed(false);return;}
    stalledAt.current??=performance.now();
    const timer=setTimeout(()=>setDelayed(true),20000);
    return ()=>clearTimeout(timer);
  },[atBoundary,result.failed]);
  useEffect(()=>{
    if(!scene)return;
    if(scene.theme&&journeyDoors.some(door=>door.id===scene.theme)){
      setVisited(prior=>prior.includes(scene.theme)?prior:[...prior,scene.theme]);
    }
    const now=performance.now();
    console.info("[FORTUNE FILM]",{product:result.type,scene:scene.key,
      sinceFirstSceneMs:Math.round(now-reachedAt.current),waitingMs:stalledAt.current===null?0:Math.round(now-stalledAt.current)});
    stalledAt.current=null;
  },[scene?.key,result.type]);
  useEffect(()=>{
    if(!selection&&scene)select(scene.key);
  },[selection,scene?.key]);
  useEffect(()=>{
    if(!next?.art)return;
    const image=new Image();image.src="/fortune-art/"+next.art;
  },[next?.art]);
  useEffect(()=>{
    if(!upcomingClip)return;
    const link=document.createElement("link");
    link.rel="prefetch";link.href=upcomingClip;
    document.head.append(link);
    return ()=>link.remove();
  },[upcomingClip]);
  useEffect(()=>{
    if(!scene)return;
    setElapsed(0);
    setFinishedVoiceCue(null);
  },[scene?.key,tarotDoorReady]);
  useEffect(()=>{
    if(!playing||expectsVoice||(tarotDoors&&!tarotDoorReady)||!isTimedFilmScene(scene))return;
    let prior=performance.now();
    const timer=setInterval(()=>{
      const now=performance.now();
      const delta=Math.min(250,now-prior);
      prior=now;
      if(!document.hidden)setElapsed(value=>Math.min(duration,value+delta));
    },150);
    return ()=>clearInterval(timer);
  },[playing,scene?.key,duration,expectsVoice,tarotDoors,tarotDoorReady]);
  useEffect(()=>{
    if(!playing||!next||(tarotDoors&&!tarotDoorReady))return;
    if(scene?.fork){if(routeSelectionPending)move(next);return;}
    if(scene?.clip?arrived===scene.key:finishedReading)move(next);
  },[playing,finishedReading,next?.key,arrived,scene?.key,routeSelectionPending,tarotDoors,tarotDoorReady]);
  useEffect(()=>{
    if(!playing||!waitingForChoice)return;
    const defaultPremiumPath=premium&&scene?.fork;
    const countdownTarot=tarotV3&&tarotDoors;
    const deadline=performance.now()+(defaultPremiumPath?PREMIUM_CHOICE_MS:CONSULTATION_CHOICE_MS);
    if(!defaultPremiumPath)setTarotSeconds(CONSULTATION_CHOICE_MS/1000);
    const ticking=!defaultPremiumPath?setInterval(()=>setTarotSeconds(Math.max(0,Math.ceil((deadline-performance.now())/1000))),175):null;
    if(defaultPremiumPath)setForkSeconds(PREMIUM_CHOICE_MS/1000);
    const countdown=defaultPremiumPath?setInterval(()=>setForkSeconds(Math.max(0,Math.ceil((deadline-performance.now())/1000))),175):null;
    const timer=setTimeout(()=>{
      if(defaultPremiumPath){chooseDoor(PREMIUM_DEFAULT_DOOR);return;}
      if(countdownTarot){
        if(tarotChoiceLock.current===tarotDoorId)return;
        tarotChoiceLock.current=tarotDoorId;
      }
      const ending=tarotDoors?next:scenes.find(item=>item.finale);
      if(ending)move(ending,true);
      else if(share)setQr(true);
      else finish(Boolean(result.partial));
    },defaultPremiumPath?PREMIUM_CHOICE_MS:CONSULTATION_CHOICE_MS);
    return ()=>{clearTimeout(timer);clearInterval(countdown);clearInterval(ticking);};
  },[playing,waitingForChoice,scene?.key,tarotDoors,next?.key,share,result.partial,premium,tarotV3,selectionScope]);
  useEffect(()=>{
    if(!playing||!expectsVoice||!narration.enabled||!voiceCue||finishedVoiceCue===voiceCue)return;
    const run=++voiceRun.current;
    let presentation,hidden=document.hidden;
    const play=()=>{
      if(document.hidden||!canNarrate.current||movedFrom.current===scene.key||run!==voiceRun.current)return;
      presentation?.cancel();
      presentation=undefined;
      if(result.type==="couple"||premiumOpening||(premiumBody&&!bridge)){
        presentation=scenePresentation(filmRoot.current,".film-scene .film-copy h1",undefined,undefined,false,premiumOpening&&narration.firstTrace?(stage,fields)=>narration.firstTrace("heading-"+stage,fields):null);
      }
      if(premiumBody&&!bridge){
        // Keep the measured heading box mounted while the backdrop paints.
        // A short clip presents the real title before play. For a long silent
        // lead the title follows the same advancing media clock as the caption.
        presentation=withFirstCaption(presentation,filmRoot.current,id=>setReadyTitle({id,cue:voiceCue,script,run}));
        presentation.premiumTopic=true;
      }
      if(tarotTopic||(scene.key==="summary-0"&&captionActive&&!tarotDoors&&!bridge&&["couple","premium"].includes(result.type))){
        presentation=withFirstCaption(presentation,filmRoot.current,id=>setFirstCue({id,cue:voiceCue,script,run}),undefined,undefined,(tarotFirstLayout||premiumOpening)?narration.firstTrace:null);
      }
      callbacks.current.playScene(script,{presentation,sceneId:voiceCue,readyOnly:false,onFinished:()=>{
        if(run===voiceRun.current)setFinishedVoiceCue(voiceCue);
      }});
    };
    const timer=result.type==="couple"?null:setTimeout(play,tarotDoors?0:scene.clock?3250:tarotPriority?TAROT_VOICE_START_DELAY_MS:900);
    if(result.type==="couple")play();
    function resume(){
      clearTimeout(timer);
      if(document.hidden){hidden=true;return;}
      if(!hidden)return;
      hidden=false;
      if(callbacks.current.state==="idle")play();
    }
    document.addEventListener("visibilitychange",resume);
    return ()=>{
      clearTimeout(timer);presentation?.cancel();
      document.removeEventListener("visibilitychange",resume);
      voiceRun.current++;
      callbacks.current.stop();
    };
  },[voiceCue,script,expectsVoice,playing,narration.enabled,coupleVoiceRetry]);
  useEffect(()=>{
    if((voiceFailed&&!foreign&&!result.localized&&!result.foreignQaLocale&&(premium||tarotLive))||!playing||!voice||!narration.enabled||!scene||scene.fork||scene.tarotDoors||scene.finale)return;
    // Tarot: wait for actual playback before warming just the next scene.
    if(result.type==="tarot"&&!speaking)return;
    // Warm narration even while a connecting clip is playing. Do not synthesize
    // anything past a branch the customer has not chosen.
    let count=0;
    for(const ahead of scenes.slice(current+1)){
      if(ahead.fork||ahead.finale||ahead.tarotDoors)break;
      if(ahead.clip||ahead.branchDirection)continue;
      const text=result.type==="tarot"?tarotNarrationText(ahead):sceneNarrationText(ahead);
      if(text){void callbacks.current.prepareScene?.(text);if(++count===(premium||result.type==="tarot"?1:2))break;}
    }
  },[current,scene?.key,playing,voice,narration.enabled,result.partial,selectionScope,result.type==="tarot"&&speaking]);
  const spokeQrFor=useRef(null);
  useEffect(()=>{
    if(!premiumQrActive||!share||!qrScannable||!voice||!narration.enabled)return;
    const receipt=result.id??result.viewToken;
    if(!receipt||spokeQrFor.current===receipt)return;
    const timer=setTimeout(()=>{
      if(document.hidden)return;
      spokeQrFor.current=receipt;
      callbacks.current.playScene(PREMIUM_QR_SPOKEN,{readyOnly:true});
    },300);
    return ()=>{clearTimeout(timer);callbacks.current.stop();};
  },[premiumQrActive,share,qrScannable,result.id,result.viewToken,voice,narration.enabled]);
  useEffect(()=>{
    if(!music)return;
    const audioTracks={saju:"/fortune-art/lobby/music.mp3",tarot:"/fortune-art/cinematic/music.mp3"};
    const player=new Audio(audioTracks[result.type]??"/premium-media/music.mp3");
    player.loop=true;player.volume=0;track.current=player;
    void player.play().catch(()=>{});
    return ()=>{
      track.current=null;
      const fade=setInterval(()=>{
        player.volume=Math.max(0,player.volume-.025);
        if(player.volume>0&&!player.paused)return;
        clearInterval(fade);
        player.pause();player.removeAttribute("src");
      },35);
    };
  },[music]);
  useEffect(()=>{
    if(!track.current)return;
    const player=track.current;
    const timer=setInterval(()=>{
      const target=volume*(speaking?.27:scene?.clip?1.16:1);
      player.volume=Math.max(0,Math.min(1,player.volume+(target-player.volume)*.15));
    },50);
    return ()=>clearInterval(timer);
  },[volume,speaking,music,scene?.clip]);
  useEffect(()=>{
    const cue=scene?.clock?"clock-stop":roomCues[scene?.theme];
    if(!scene?.clip&&music&&cue)return playFilmCue(cue,volume);
  },[scene?.theme,scene?.clip,Boolean(scene?.clock),music,volume]);
  function move(target,skipChoice=false){
    if(!target||target.key===scene?.key||(tarotDoors&&target===next&&!tarotDoorReady&&!skipChoice)||tarotOpening)return;
    if(movedFrom.current===scene?.key)return;
    movedFrom.current=scene?.key;
    if(premium)setOutgoing(scene?.still??scene?.poster??(scene?.art?"/fortune-art/"+scene.art:null));
    callbacks.current.stop();
    setElapsed(0);setFinishedVoiceCue(null);setArrived(null);select(target.key);
  }
  function chooseTarotDoor(id){
    if(!tarotDoors||!tarotChoices.some(choice=>choice.id===id))return;
    if(tarotV3){
      if(activeDoorVisit||tarotChoiceLock.current===tarotDoorId||movedFrom.current===scene.key)return;
      tarotChoiceLock.current=tarotDoorId;
      onTarotDoorChoice?.(id);
    }
    onPreviewTarotDoor?.(id);
    setDoorVisit(previous=>previous?.result===tarotDoorId?previous:{result:tarotDoorId,choice:id,revealed:false});
  }
  function revealTarotDoor(id){
    setDoorVisit(previous=>previous?.result===tarotDoorId&&previous.choice===id&&!previous.revealed?
      {...previous,revealed:true}:previous);
  }
  function chooseDoor(id){
    if(!scene?.fork||choiceLock.current||!journeyDoors.some(door=>door.id===id))return;
    choiceLock.current=true;
    setFirstDoor(id);
  }
  const mute=()=>{callbacks.current.stop();setVoiceOverride(false);onVoiceChange?.(false);};
  const canRetryCoupleVoice=result.type==="couple"&&voiceFailed&&narration.enabled;
  const narrationControl=readingOnly?<small>음성 미완료 · 직접 읽기{script&&isTimedFilmScene(scene)&&<span role="timer"> · {Math.ceil(Math.max(0,duration-elapsed)/1000)}초</span>}</small>:voiceFailed?null:<NarrationMute voice={voice} onMute={mute} onEnable={onVoiceChange?()=>{onVoiceChange(true);setVoiceOverride(true);}:undefined}/>;
  const transitionControls=<div className="consultation-transition-controls">{narrationControl}{next&&!(premium&&result.partial)&&<ConsultationSkip onClick={()=>move(next)}/>}</div>;
  if(voiceFailed&&!foreign&&!result.localized&&!result.foreignQaLocale&&(premium||tarotLive)&&!result.partial&&!result.failed)return <main className="box center" aria-label="상담 음성 중단">
    <h2>음성 미완료</h2>
    <ContinueReading key={voiceCue} cue={voiceCue} exit={finish} narration={narration} proceed={()=>{callbacks.current.stop();setElapsed(0);setReadingOnly(true);}}/>
  </main>;
  if(scene?.branchDirection){
    const door=journeyDoorsForStage(result.lifeStage).find(item=>item.id===scene.theme);
    return <JourneyRouteTransition scene={scene} direction={scene.branchDirection} title={door?.name} controls={transitionControls}/>;
  }
  if(scene?.clip&&(arrived!==scene.key||next))return <Arrival key={scene.key} scene={scene} music={music} volume={volume} premium={premium} outgoing={outgoing} complete={()=>setArrived(scene.key)} controls={transitionControls}/>;
  const visualization=Boolean(scene?.pillars||scene?.elements||scene?.clock||scene?.year||bridge);
  const phase=scene?.fork?"choice":visualization?"visualization":"consultation";
  const endingVista=scene?.finale&&activeDoorVisit?.revealed?tarotDoorVista(tarotEnding):null;
  const background=endingVista||(!visualization&&!scene?.fork&&(scene?.still??(result.type!=="premium"&&scene?.art?"/fortune-art/"+scene.art:null)));
  const titleId=readyTitle?.run===voiceRun.current&&readyTitle.cue===voiceCue&&readyTitle.script===script&&!voiceFailed?readyTitle.id:undefined;
  // Reveal each narrated tarot heading with its own first caption. Only the opening needs a separate backing pass.
  // Mount the measured heading box before audio without publishing the next topic.
  const waitForTopic=(result.type==="couple"||premiumOpening)&&expectsVoice&&!voiceFailed&&
    !captionStarted&&!speaking&&!voiceFinished;
  const deferTopic=waitForTopic||(premiumBody&&!bridge&&!voiceFailed&&!captionStarted&&!titleId)||
    (tarotTopic&&!voiceFailed&&!captionStarted);
  // Keep the calendar and clock rolling. Reveal their reading labels with this cue's copy.
  const timeLabelStyle=premium&&(scene?.timeReading||scene?.clock)&&expectsVoice&&!revealReading&&!voiceFailed
    ?{visibility:"hidden"}:undefined;
  const showFilmCaption=captionActive&&!bridge;
  const doorCaption=showFilmCaption&&tarotDoors&&tarotDoorReady;
  // Visual chronology only: no additional prediction, timing or report content.
  const currentPeriodDates=scene?.key==="current-daeun"&&typeof scene?.period?.range==="string"?scene.period.range.match(/^(\d{4}-\d{2}-\d{2}) ~ (\d{4}-\d{2}-\d{2})$/u):null;
  const currentPeriodProgress=scene?.key==="current-daeun"&&Number.isFinite(scene?.period?.progress)?Math.max(0,Math.min(1,scene.period.progress)):null;
  const doorDisplay=doorCaption?tarotChoices.map(choice=>({...choice,body:choice.id===tarotEnding.id&&captionStarted?currentCaptionPage:""})):(revealReading?tarotChoices:tarotChoices.map(choice=>({...choice,body:""})));
  return <main ref={filmRoot} data-reading-end={scene?.finale&&finishedReading||undefined} data-reading-scene={scene?.key} className="consultation-film continuity-film" data-film-product={result.type} data-film-caption={showFilmCaption||undefined} data-film-caption-door={doorCaption||undefined} data-film-caption-card={showFilmCaption&&Boolean(scene?.card)||undefined} data-tarot-v3={tarotV3||undefined} data-premium={premium||undefined} data-phase={phase} data-tarot-door-choice={tarotDoorChoice||undefined} data-speaking={speaking||undefined} style={{"--film-accent":scene?.color,"--element-light":strongest?.[1]>0?colors[strongest[0]]:undefined}}>
    {waitingForChoice&&playing&&<Remaining seconds={premium&&scene?.fork?forkSeconds:tarotSeconds}/>}
    {(premiumEnd||tarotEnd||coupleEnd)&&!qrScannable&&<Remaining key={result.id+":"+Boolean(share)} seconds={PREMIUM_QR_VIEW_MS/1000+(share?15:0)} kind={4} quiet/>}
    {(premiumEnd||tarotEnd||coupleEnd)&&qrScannable&&<Remaining seconds={qrSeconds} kind={4}/>}
    {result.type==="couple"&&voiceFailed&&playing&&!result.partial&&!result.failed&&!result.failureRecoveryRequired&&result.report?.sections?.length>0&&<StageClock key={voiceCue} kind={6} onElapsed={mute}/>}
    <div className="film-world" aria-hidden="true" style={stageFirstLayout?{willChange:"transform"}:undefined}>
      {bridge&&<AnalysisWaitLoop kind="premium-bridge"/>}
      {tarotDoorChoice&&<div className="tarot-door-bleed"/>}
      {background&&(premium?<div key={background} className="film-art" style={{backgroundImage:`url("${background}")`}}/>:<FilmBackdrop source={background}/>)}
      {!!background&&<div className="continuity-vignette"/>}
      {outgoing&&<div key={scene?.key} className="premium-outgoing" style={{backgroundImage:`url("${outgoing}")`}}/>}
      {!scene?.fork&&<div className="film-dust"/>}
    </div>
    <header className="film-header"><span>FORTUNE · 운명의 문 <small>{result.report.editorialVersion==="card-answers-v3-preview"?"타로 테스트판":"V"+packageInfo.version}</small></span><span>{result.report.mode==="demo"?"개발 예시 · AI 해석 없음":(result.type==="couple"&&Array.isArray(result.certificate?.names)&&result.certificate.names.length===2&&result.certificate.names.every(name=>typeof name==="string")?<span className="film-couple-names">{result.certificate.names.map((name,index)=><span className="film-couple-name" key={index}>{index>0&&<span className="film-couple-name-divider" aria-hidden="true"> · </span>}{name}</span>)}</span>:result.certificate?.names?.join(" · "))??(result.displayName&&result.displayName+" 님")}</span>{(readingOnly||!premiumEnd&&!tarotEnd)&&narrationControl}{!foreign&&!scene?.finale&&(tarotDoors||scene?.fork)&&<details key={scene?.key||"tarot-choice"} className="kiosk-return-control film-return-control"><summary>⌂ 처음으로</summary><div role="group" aria-label="상담 종료 확인"><p>상담을 중단하고 처음 화면으로 돌아갈까요? 결제된 접수는 유지됩니다.</p><button type="button" onClick={()=>finish(true)}>처음으로 이동</button><button type="button" onClick={event=>{event.currentTarget.closest("details").open=false;}}>계속 상담하기</button></div></details>}</header>
    <div className={scene?.fork?"film-stage adventure-crossroads":"film-stage"}>
      {tarotDoors?<TarotDoors cinematic={tarotV3} secondsLeft={tarotV3&&waitingForChoice?tarotSeconds:undefined} choices={doorDisplay} question={result.report.tarotQuestion?.title} selectedId={tarotEnding?.id} revealed={tarotDoorReady} playbackActive={playing}
        onSelect={chooseTarotDoor} onReveal={revealTarotDoor}/>:bridge&&(bridgeTimeline?.length||bridgeElements?.length)?<section className="film-scene film-bridge" aria-label="명리 계산 보기">
        <div className="film-copy">
          <h1>{bridgeTimeline?.length?"인생을 잇는 흐름":"태어난 날의 오행"}</h1>
          <SceneFacts facts={bridgeTimeline??bridgeElements} kind={bridgeTimeline?"film-timeline":"film-elements"}/>
        </div>
      </section>:scene?<section className={scene.fork?"film-scene adventure-fork":"film-scene"} key={scene.key} data-scene={scene.key} data-theme={scene.theme} data-timed={Boolean(scene.timeReading||scene.period||scene.clock)||undefined}>
        {result.localPhoto&&result.photoGeometry&&scene.key===scenes.find(item=>!item.clip&&!item.finale)?.key&&<figure className="photo-observation">
          <div><img src={result.localPhoto} alt="촬영한 이미지"/>
            <PhotoGeometry geometry={result.photoGeometry}/></div>
          <figcaption>{result.type==="palm"?"손 위치 확인 · 손금은 텍스트로 안내":"촬영에서 확인한 얼굴 윤곽과 주요 위치"}</figcaption>
        </figure>}
        {scene.card&&<div className="film-card"><small>당신이 선택한 카드</small><TarotFace card={scene.card} className={scene.card.reversed?"film-reversed":undefined}/><strong className="film-card-name">{scene.card.name}</strong><small>{scene.card.reversed?"역방향":"정방향"}</small></div>}
        <div className="film-copy" data-branch-handoff={Boolean(chapterStill)||undefined}>
          <h1 style={timeLabelStyle} elementtiming={deferTopic?undefined:"film-title-"+scene.key} data-first-cue={titleId}>{deferTopic?<span aria-hidden="true" style={{visibility:"hidden"}}>{scene.title}</span>:tarotV3&&scene.finale?(share?"나의 타로 상담서":"타로 상담이 끝났습니다"):scene.title}</h1>
          {scene.category&&<p className="film-category" style={timeLabelStyle}>{scene.category}</p>}
          {chapterStill&&expectsVoice&&<div className="premium-branch-voice-prep" role="status">{showBranchStatus||longVoiceWait?voicePrepLabel:null}</div>}
          {revealReading&&!showFilmCaption&&scene.bridge&&<p className="premium-scene-link">{scene.bridge}</p>}
          {scene.year&&<p className="adventure-year">{scene.year}년</p>}
          {scene.boundary&&<p className="premium-time-boundary" style={timeLabelStyle}>새로운 대운 시작 · {scene.boundary}</p>}
          {revealReading&&!(showFilmCaption&&scene.spokenPremiumHeadline)&&!(tarotV3&&scene.finale)&&scene.heading&&scene.heading!==scene.title&&!(scene.finale&&result.type==="premium")&&<h2>{scene.heading}</h2>}
          {(scene.pillars||scene.elements)&&<BirthDiagram pillars={scene.pillars} elements={scene.elements}/>}
          {scene.period&&<div className="premium-period">
            {currentPeriodDates?<div className="premium-period-endpoints" aria-label={scene.period.range}><div><small>시작</small><strong>{currentPeriodDates[1]}</strong></div><span className="premium-period-connector" aria-hidden="true"/><div><small>전환</small><strong>{currentPeriodDates[2]}</strong></div></div>:<strong>{scene.period.range}</strong>}
            {scene.key==="current-daeun"&&currentPeriodProgress!==null&&<div className="premium-period-axis" aria-hidden="true">{!currentPeriodDates&&<span>시작</span>}<span className="premium-period-current" style={{"--period-position":String(currentPeriodProgress*100)+"%"}}>현재</span>{!currentPeriodDates&&<span>전환</span>}</div>}
            {scene.period.progress!==null&&<progress value={scene.period.progress} max={1} aria-label={`${scene.year}년, 현재 대운의 위치`}/>}
            <small>남은 대운 · {scene.period.remaining} 교체 시각까지</small>
          </div>}
          {revealReading&&!showFilmCaption&&scene.text&&!scene.clock&&!scene.timeReading&&<p className="film-reading" data-long={scene.text.length>210||undefined}>{scene.text}</p>}
          {revealReading&&scene.facts?.length>0&&<SceneFacts facts={scene.facts} kind={scene.theme==="seasons"||scene.key==="eras"?"film-timeline film-past-dates":scene.theme==="strength"?"film-elements":undefined}/>}
          {scene.clock&&<div className="journey-clock">
            <div className="journey-clock-ring" aria-hidden="true"/>
            <div><span style={timeLabelStyle}>{scene.clock.plainLanguage?"다음 시기의 시작":"다음 대운 시작"}</span><strong>{scene.clock.year}년</strong>
              {scene.clock.age!=null&&<b>만 {scene.clock.age}세</b>}
              {!scene.clock.plainLanguage&&<small>{scene.clock.current?`현재 ${scene.clock.current} · `:""}다음 {scene.clock.next}</small>}
              {scene.clock.range&&<small>{scene.clock.range}</small>}
            </div>
          </div>}
          {revealReading&&scene.timeReading&&<div className="premium-time-reading">
            {scene.timeReading.topic&&<h2>{scene.timeReading.topic}</h2>}
            {scene.timeReading.flow&&<p>{scene.timeReading.flow}</p>}
            {scene.timeReading.advice&&<div className="premium-preparation"><h3>준비할 방향</h3><p>{scene.timeReading.advice}</p></div>}
          </div>}
          {scene.fork&&<div className="journey-doors adventure-paths" style={{"--crossroads-art":`url("${scene.poster??crossroadsArt}")`}}>{journeyDoorsForStage(result.lifeStage).map(door=><button key={door.id} type="button"
            aria-pressed={firstDoor===door.id} disabled={Boolean(firstDoor)} onClick={()=>chooseDoor(door.id)}>
            <strong>{door.name}</strong><small>{door.topic}</small>
          </button>)}</div>}
          {scene.finale&&<div className="film-finale">
            {result.type==="premium"&&<div className="journey-book" aria-label="개인 운명서 표지">
              <small>FORTUNE · JOURNEY OF DESTINY</small><strong>{scene.heading}</strong><span>운명의 서</span>
            </div>}
            {result.certificate&&<Certificate certificate={result.certificate}/>}
            {share&&<div className="film-keepsake">
              {!tarotV3&&<strong>{keepsakes[result.type]} 받기</strong>}
              <ReportQrCode result={result} allowLan={allowLan} requireHttps={location.protocol==="https:"} openLabel={premiumEnd||tarotEnd?undefined:result.certificate?"증서 열기":"전체 풀이 열기"} onImageReady={premiumEnd||tarotEnd||coupleEnd?setQrScannable:undefined}/>
              {result.detailToken&&<button type="button" onClick={()=>setQr("detail")}>개인 상담 전문 QR</button>}
              <small>{tarotV3&&!tarotLive?"테스트 기기에서 전체 풀이를 열어 보세요.":premiumEnd?PREMIUM_QR_SPOKEN:"휴대전화 카메라로 QR코드를 스캔해 주세요."}</small>
              {result.type==="premium"&&<small>{result.partial?"상세 운명서를 작성 중입니다. 같은 QR에서 완성 상태와 월별 운세를 확인하세요.":"월별 운세와 전체 상세 풀이가 담겨 있습니다."}</small>}
            </div>}
            {result.partial&&result.failed&&!result.failureRecoveryRequired&&<button type="button" onClick={retry}>같은 접수의 상담 이어가기</button>}
            {tarotEnd&&(!share||qrScannable)&&<small role="timer" aria-label="처음 화면까지 남은 시간">{qrSeconds}초 후 처음 화면으로 돌아갑니다.</small>}
            {premiumEnd?(!share||qrScannable)&&<><p className="premium-qr-countdown" role="timer" aria-label="처음 화면까지 남은 시간"><strong>{qrSeconds}초</strong> 후 처음 화면으로 돌아갑니다.</p><button className="kiosk-final-home" type="button" onClick={()=>finish(Boolean(result.partial))}>⌂ 처음으로</button></>:<button className="kiosk-final-home" type="button" onClick={()=>finish(Boolean(result.partial)||Boolean((tarotEnd||coupleEnd)&&share&&!qrScannable))}>⌂ 처음으로</button>}
          </div>}
        </div>
      </section>:<p role="status">첫 장면을 준비하고 있습니다.</p>}
      {showFilmCaption&&!doorCaption&&<div className="film-caption-band" style={stageFirstLayout?{willChange:"transform, opacity",contain:"layout",opacity:firstId||captionStarted?1:0,visibility:voiceFailed?undefined:"visible"}:undefined} data-caption-visible={captionStarted?"true":"false"} aria-live={expectsVoice?"off":"polite"} aria-hidden={!captionStarted||undefined}>
        {/* Reserve the exact first line breaks before the audio is ready. No live cue until reveal. */}
        {stageFirstLayout&&!captionStarted?<p key="layout" aria-hidden="true" style={{visibility:"hidden"}}>{currentCaptionPage}</p>:<p key={firstId} data-first-cue={firstId} elementtiming={"film-caption-"+voiceCue+(firstId?"-"+firstId:"")} data-caption-page={captionIndex+1} data-caption-total={captionPages.length}>{captionStarted?currentCaptionPage:""}</p>}
      </div>}
    </div>
    <footer className="film-controls">
      {!scene?.fork&&!tarotDoors&&<div className="film-progress" role="progressbar" aria-label="현재 장면 읽기 진행" aria-valuenow={scene?.finale?100:Math.floor(Math.min(1,elapsed/duration)*100)}><span style={{transform:`scaleX(${scene?.finale?1:Math.min(1,elapsed/duration)})`}}/></div>}
      {waiting&&<div className="film-status" role="status">{result.failed?<><span>{result.failureMessage||"다음 장면을 완성하지 못했습니다."}</span>{result.failureRecoveryRequired?<button type="button" onClick={()=>finish(true)}>접수 보존하고 상담 종료</button>:<button type="button" onClick={retry}>이어서 생성</button>}{share&&<button type="button" onClick={()=>setQr(true)}>QR로 이어보기</button>}</>:
        <span>{delayed?(share?"작성에 시간이 걸리고 있습니다. QR을 저장하면 휴대폰에서 완료 상태를 확인할 수 있습니다.":"작성에 시간이 걸리고 있습니다."):routeSelectionPending?"선택하신 길의 이야기를 작성하고 있습니다.":"다음 장면을 작성하고 있습니다."}</span>}</div>}
      {narration.brandScene&&voice&&narration.state==="playing"&&<small className="film-voice-source" aria-label="풀이 낭독 음성">봄이소리 낭독 중</small>}
      {expectsVoice&&!revealReading&&(!chapterStill||voiceFailed)&&<div className="film-status" role="status">
        {voiceFailed?(canRetryCoupleVoice?"상담 음성이 멈췄어요. 이 장면 음성을 다시 연결하거나 접수를 보존하고 종료할 수 있어요. 다시 결제하지 마세요.":result.type==="couple"?"상담 음성을 다시 연결할 수 없어요. 종료해도 접수는 보존됩니다. 이어서 보려면 운영자에게 문의해 주세요. 다시 결제하지 마세요.":"상담 음성을 불러오지 못했어요. 접수와 이 장면은 그대로 유지됩니다. 직원에게 알려 주세요."):voicePrepLabel}
        {voiceFailed&&result.type==="tarot"&&narration.tarotBusy&&<button type="button" onClick={()=>{
          if(!narration.releaseBusyPage())return;
          void narration.unlock?.();setCoupleVoiceRetry(count=>count+1);
        }}>음성 준비가 혼잡해요. 이 장면 다시 연결</button>}
        {voiceFailed&&!result.partial&&(result.type==="saju"||result.type==="tarot")&&<button type="button" onClick={()=>finish(true)}>결제 내역을 보존하고 처음으로</button>}
        {premium&&voiceFailed&&<button type="button" onClick={()=>finish(true)}>접수 보존하고 상담 종료</button>}
        {result.type==="couple"&&voiceFailed&&<div className="couple-voice-recovery">{canRetryCoupleVoice&&<button type="button" onClick={()=>{void narration.unlock?.();setCoupleVoiceRetry(count=>count+1);}}>같은 장면 음성 다시 듣기</button>}{!result.partial&&!result.failed&&!result.failureRecoveryRequired&&result.report?.sections?.length>0&&<button className="voice-read-on" type="button" onClick={mute}>음성 없이 이어 읽기</button>}<button type="button" onClick={()=>finish(true)}>접수를 보관하고 시작 화면으로</button></div>}
      </div>}
      {canSkipScene&&<nav className="consultation-bottom-action" aria-label="장면 이동">
        <ConsultationSkip onClick={()=>tarotOpening?revealTarotDoor(tarotEnding.id):move(next)}/>
      </nav>}
      {waitingForChoice&&!tarotV3&&(premium&&scene?.fork?<div className="premium-fork-countdown"><strong role="timer" aria-label="선택까지 남은 시간">{forkSeconds}<span>초</span></strong><p>{PREMIUM_CHOICE_HINT}</p></div>:<p className="consultation-choice-timing">{CONSULTATION_CHOICE_HINT}</p>)}
      {!tarotV3&&<small>{scene?.finale?"운명은 당신의 선택과 함께 만들어집니다.":tarotDoors&&!tarotDoorReady?"세 가지 문 중 하나를 골라 주세요.":scene?.fork&&!firstDoor?"세 가지 길 중 하나를 골라 주세요.":share?(result.certificate?"상담 종료 후 QR코드로 인연 증서를 받아보실 수 있습니다.":"상담 종료 후 QR코드로 전체 상담 내용을 받아보실 수 있습니다."):"미리 넘기기로 다음 이야기를 볼 수 있습니다."}</small>}
    </footer>
    {qr&&share&&<ReportQrDialog result={qr==="detail"?{...result,viewToken:result.detailToken}:result} allowLan={allowLan}
      privateDetail={qr==="detail"} close={()=>setQr(false)} leave={()=>finish(true)}/>}
  </main>;
}
import {PhotoGeometry} from "./photo-capture";
