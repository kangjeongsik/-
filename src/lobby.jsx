import {awaitLobbyStart,checkLobbyStart} from "./lobby-ready.js";
import {warmGroups,onStatusPaint,waitForOrbit} from "./orbit-preparation.js";
import {stageLobby,primeLobby} from "./stage-lobby.js";
import React, {useEffect, useRef, useState} from "react";
import { FortuneOrbit, officialDeckBack } from "./fortune-orbit.jsx";
import {lobbyCanAnimate, lobbyMedia} from "./lobby-media";
import {photoDesign} from "./photo-design.js";
import {photoPoster} from "./photo-film.js";
import {lobbyProductNames} from "./kiosk-catalog.js";
import "./lobby.css";

export const lobbyTransitionMs = 610;
const attractLines = [
  "당신의 운명이 기다리고 있습니다.",
  "오늘, 나에게 어떤 운명이 찾아올까요?",
  "나에게 다가올 인연이 궁금하신가요?",
  "세 장의 카드가 전하는 나만의 이야기."
];
const productDetails = {
  saju: "오늘의 흐름과 나에게 맞는 선택을 살펴보세요",
  premium: "프리미엄 사주로 타고난 기운과 앞으로의 흐름을 살펴보세요",
  tarot: "마음이 가는 세 장의 카드에서 답을 찾아보세요",
  couple: "두 사람의 인연과 서로를 이해하는 방법을 살펴보세요"
};


export function AttractScreen({greetingRef,source,touchBank,warming=false,holding=false,start, posterOnly, languageMenu=false}) {
  const [line, setLine] = useState(0);
  const [animate] = useState(lobbyCanAnimate);
  const [playing,setPlaying] = useState(false);
  const [failed,setFailed] = useState(false);
  const video = useRef(null);
  const [ready,setReady]=useState(null);
  const [attempt,retry]=useState(0);
  const prepared=ready?.ok&&ready.source===source&&ready.touchBank===touchBank;
  const unavailable=ready?.ok===false;
  const accepted=useRef(false);
  const [posterReady,setPosterReady]=useState(false);
  const [step,setStep]=useState(0);
  const work=warming?warmGroups[step]:undefined;
  const preparing=warming&&(!prepared||Boolean(work));
  const label=useRef(null);
  React.useLayoutEffect(()=>{
    if(work&&!holding)return onStatusPaint(label.current,()=>setStep(i=>i+1));
  },[work,holding,attempt]);
  const attract=useRef(null);
  const currentMenu=()=>attract.current?.parentElement?.querySelector(".lobby-menu");
  useEffect(()=>{
    if(!warming||holding)return;
    setReady(null);
    if(!posterReady||work){
      // Poster/raster warm-up is decoration, not a service availability gate.
      const timer=window.setTimeout(()=>{setPosterReady(true);setStep(warmGroups.length);},2500);
      return ()=>window.clearTimeout(timer);
    }
    const menu=currentMenu();
    const touch=touchBank?.touchPlayer();
    if(attempt){
      for(const player of [source&&greetingRef?.current?.player,touch])if(player&&(player.error||player.readyState<3))player.load();
      for(const img of menu?.querySelectorAll(".fortune-orbit-object img")||[])if(!img.naturalWidth)img.src=img.src;
      primeLobby(menu);
    }
    return awaitLobbyStart(menu,()=>greetingRef?.current,source,touch,(ok,degraded)=>setReady({ok,degraded,source,touchBank}));
  },[warming,holding,posterReady,work,source,touchBank,attempt]);
  function activate(event){
    if(holding||accepted.current)return;
    if(!warming){start(event);return;}
    if(unavailable){
      setReady(null);retry(n=>n+1);
      if(!posterReady){const poster=attract.current.querySelector(".lobby-attract-poster");poster.src=poster.src;}
      return;
    }
    if(preparing)return;
    if(!checkLobbyStart(currentMenu(),greetingRef?.current,source,touchBank?.touchPlayer(),document,ready?.degraded===true)){
      setReady(null);retry(n=>n+1);return;
    }
    accepted.current=true;
    start(event);
  }
  const useVideo = (!warming||posterReady&&!work) && animate && !posterOnly && !failed && (!holding||playing);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setLine(index => (index+1)%attractLines.length);
    }, 4900);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const element = video.current;
    if(!element) return;
    function sync(){
      if(document.hidden) element.pause();
      else void element.play().catch(error=>{if(error.name!=="AbortError")setFailed(true);});
    }
    sync();
    document.addEventListener("visibilitychange",sync);
    return () => {
      document.removeEventListener("visibilitychange",sync);
      element.pause();
    };
  }, [useVideo]);
  return <main ref={attract} data-work={holding?undefined:work} className="lobby-attract" data-holding={holding?"true":undefined} inert={holding?"":undefined} style={warming||holding?{position:"fixed",inset:0,zIndex:holding?100:1,opacity:.9999,willChange:"opacity"}:undefined} data-still={!useVideo}>
    <img decoding="async" className="lobby-attract-poster" onLoad={()=>setPosterReady(true)} onError={()=>setPosterReady(true)} src={`${lobbyMedia}/attract.webp`} alt="" fetchpriority="high"/>
    {useVideo && <video ref={video} className="lobby-attract-film" data-playing={playing}
      src={`${lobbyMedia}/attract.mp4`} autoPlay muted loop playsInline disablePictureInPicture
      aria-hidden="true" onPlaying={()=>setPlaying(true)} onError={()=>setFailed(true)}/>}
    <div className="lobby-attract-shade" aria-hidden="true"/>
    <div className="lobby-attract-copy">
      <p className="lobby-brand">FORTUNE</p>
      <p className="lobby-attract-subbrand">운명의 문 <span>·</span> 사주 · 타로 · 애정궁합</p>
      <h1 key={line} className="lobby-attract-line">{attractLines[line]}</h1>
    </div>
    <button type="button" key={holding?"holding":unavailable?"retry":preparing?"pending":"ready"} className="lobby-start" disabled={holding||preparing&&!unavailable} aria-busy={preparing&&!unavailable} onClick={activate}>
      <span key={String(holding)+(work||"ready")} ref={label} elementtiming={holding?"lobby-accepted":work?"lobby-status-"+work:undefined}>{holding?"터치를 접수했습니다":unavailable?"준비 실패 · 다시 시도":preparing?"준비 중":"운명의 문을 열어보세요"}</span>
      <small>{languageMenu?"시작 · Tap to start · タップして開始 · 点击开始":holding?"상담 화면을 열고 있습니다":preparing?"":"화면을 터치하여 시작"}</small>
    </button>
  </main>;
}

export function HomeScreen({priming=false,entering=false,greeting,onReady,products,price,choose,effects,recoverable,recoveryUnlocked,unlockRecovery,available,saleStatusKnown,preview=false,onHome,onLanguage,returnSlot=false}) {
  const headingId=React.useId();
  const committed=useRef(false);
  const [locked,setLocked]=useState(false);
  const entries=products.map(product=>{
    const [key,,,offer]=product;const photo=Object.hasOwn(photoDesign,key);
    const saleStopped=Boolean(available&&!available.has(key));
    const disabled=recoverable?(!recoveryUnlocked||recoverable.kind!==key):saleStopped;
    const label=(key==="annual"&&offer?.name?offer.name:(lobbyProductNames[key]??product[1]))+(offer?.recommended?" · 추천":"");
    const art=(photo?photoPoster(key):null)||offer?.image||(key==="tarot"?officialDeckBack:lobbyMedia+"/"+key+".webp");
    const note=(!photo&&saleStopped&&saleStatusKnown===false)?"판매 확인 불가":(photo&&preview||saleStopped)?"판매 중지":photo?"촬영 원본 저장 없음":undefined;
    return {key,product,label,art,price:price(product),description:offer?.description??productDetails[key],disabled,note};
  });
  const covered=priming||entering;
  const staged=useRef(covered),menu=useRef(null),release=useRef(onReady);
  release.current=onReady;
  const [finishStep,setFinishStep]=useState(0);
  const finish=staged.current&&["core","shell","rim","dial","binding","pages","spine","shading","glow"][finishStep]||undefined;
  React.useLayoutEffect(()=>{
    if(!finish||entering||priming)return;
    // The real, actionable core must paint before the expensive finish.
    const node=menu.current;
    const first=finish==="core"?node.querySelector(".lobby-menu-heading h1"):null;
    return onStatusPaint(first||node,()=>setFinishStep(i=>i+1));
  },[finish,entering,priming]);
  const covers=JSON.stringify(entries.map(e=>[e.key,e.art]));
  React.useLayoutEffect(()=>{
    if(staged.current)primeLobby(menu.current);
  },[priming,covers]);
  React.useLayoutEffect(()=>{
    if(entering)return waitForOrbit(menu.current,()=>stageLobby(menu.current,greeting&&!greeting.error&&greeting.readyState>=3?greeting:null,ok=>release.current(ok)));
  },[entering,greeting,covers]);
  function confirm(entry){if(covered||committed.current||entry.disabled)return;committed.current=true;setLocked(true);choose(entry.product,effects);}
  const annualRecovery=recoverable?.kind==="annual";
  return <main ref={menu} data-progressive={staged.current&&entries.length?"covers":undefined} data-finish={finish} data-staged={staged.current?"true":undefined} inert={covered?"":undefined} className="lobby-menu fortune-orbit-lobby" data-offer-count={products.length} data-picking={locked}>
    <div className="lobby-menu-heading"><p className="lobby-brand">FORTUNE <span className="lobby-menu-tag">운명의 문</span></p>
      <h1 style={covered?{visibility:"hidden"}:undefined} key={covered?"stage":"live"} elementtiming={covered?undefined:`fortune-lobby-title-${headingId}`}>나의 운명을 만나는 곳</h1><p className="lobby-subtitle">운명서를 좌우로 돌려 원하는 상담을 골라보세요.</p>
      {saleStatusKnown===false&&!recoverable&&<p role="status" className="sale-notice">판매 정보를 다시 불러오는 중입니다. 잠시만 기다려 주세요.</p>}
      {recoverable&&<p role="status">{annualRecovery
        ?(recoveryUnlocked?"신년운세를 선택하면 이전 접수의 결제 상태를 확인합니다.":"이전 신년운세 접수는 운영자 확인 후 이어갈 수 있어요. 결제를 다시 하지 마세요.")
        :(recoveryUnlocked?"이전 접수의 상품을 골라 상담을 이어갈 수 있습니다.":"이전 접수를 확인하려면 직원을 불러 주세요.")}
        {!recoveryUnlocked&&<button className="secondary" type="button" onClick={unlockRecovery}>{annualRecovery?"운영자용 결제 확인":"직원 확인"}</button>}</p>}
    </div>
    {entries.length?<FortuneOrbit items={entries} kind="book" label="운명서 선택" confirmText="이 운명서 열기" onConfirm={confirm} locked={locked}/>:saleStatusKnown!==false?<p role="status">현재 판매 중인 상담이 없습니다.</p>:null}
    {returnSlot&&<nav className="lobby-return-nav" aria-label="이전 단계" aria-hidden={covered||locked||(!onHome&&!onLanguage)||undefined} style={covered||locked||(!onHome&&!onLanguage)?{visibility:"hidden"}:undefined}><button type="button" disabled={covered||locked||!onHome} onClick={onHome}>⌂ 처음으로</button><button type="button" disabled={covered||locked||!onLanguage} onClick={onLanguage}>← 언어 선택</button></nav>}
    <small className="lobby-orbit-legal">본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</small>
  </main>;
}
