import React, {useEffect, useRef, useState} from "react";
import {gsap} from "gsap";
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
const back = "/fortune-art/deck/back.webp";

export function AttractScreen({start, posterOnly}) {
  const [line, setLine] = useState(0);
  const [animate] = useState(lobbyCanAnimate);
  const [playing,setPlaying] = useState(false);
  const [failed,setFailed] = useState(false);
  const video = useRef(null);
  const useVideo = animate && !posterOnly && !failed;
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
  return <main className="lobby-attract" data-still={!useVideo}>
    <img className="lobby-attract-poster" src={`${lobbyMedia}/attract.webp`} alt="" fetchpriority="high"/>
    {useVideo && <video ref={video} className="lobby-attract-film" data-playing={playing}
      src={`${lobbyMedia}/attract.mp4`} autoPlay muted loop playsInline disablePictureInPicture
      aria-hidden="true" onPlaying={()=>setPlaying(true)} onError={()=>setFailed(true)}/>}
    <div className="lobby-attract-shade" aria-hidden="true"/>
    <div className="lobby-attract-copy">
      <p className="lobby-brand">FORTUNE</p>
      <p className="lobby-attract-subbrand">운명의 문 <span>·</span> 사주 · 타로 · 애정궁합</p>
      <h1 key={line} className="lobby-attract-line">{attractLines[line]}</h1>
    </div>
    <button type="button" className="lobby-start" onClick={start}>
      <span>운명의 문을 열어보세요</span>
      <small>화면을 터치하여 시작</small>
    </button>
  </main>;
}

function TarotMenuArt() {
  return <div className="lobby-tarot-art" aria-hidden="true">
    <span className="lobby-tarot-orbit"/>
    {[-1,0,1].map(side=><img src={back} alt="" key={side} style={{"--side":side}} draggable="false"/>)}
  </div>;
}

const sparks = Array.from({length:12}, (_,i) => ({angle:i*137.5,radius:60+i%4*23}));

export function HomeScreen({products, price, choose, effects, recoverable, recoveryUnlocked, unlockRecovery, available, saleStatusKnown, preview=false}) {
  const [selected, setSelected] = useState(null);
  const active = useRef(false);
  const mounted = useRef(false);
  const surface = useRef(null);
  const styles = useRef(null);
  const motion = useRef(null);
  const cleanup = useRef(null);
  const renderer = useRef(null);
  const renderFrame = useRef(null);
  useEffect(()=>{
    mounted.current=true;
    if(effects)void import("./lobby-burst").then(module=>{
      if(mounted.current)renderer.current=module.playLobbyBurst;
    }).catch(()=>{});
    return()=>{
      mounted.current=false;
      cancelAnimationFrame(renderFrame.current);
      motion.current?.revert();
      cleanup.current?.();
    };
  },[effects]);
  function select(event,product) {
    if(active.current)return;
    active.current=true;
    const tile=event.currentTarget;
    const {clientX,clientY,detail}=event;
    const canvas=surface.current;
    const bounds=styles.current.getBoundingClientRect();
    const button=tile.getBoundingClientRect();
    const x=(detail?clientX:button.left+button.width/2)-bounds.left;
    const y=(detail?clientY:button.top+button.height/2)-bounds.top;
    styles.current.style.setProperty("--burst-x",`${x}px`);
    styles.current.style.setProperty("--burst-y",`${y}px`);
    setSelected({key:product[0],fallback:!renderer.current});
    if(effects)motion.current=gsap.context(()=>{
      gsap.to(tile.querySelector(".lobby-product-visual"),{scale:1.11,duration:.6,ease:"power2.out"});
      gsap.to(tile.querySelector(".lobby-product-light"),{opacity:1,duration:.42,ease:"power2.out"});
      gsap.to(Array.from(styles.current.querySelectorAll(".lobby-product")).filter(element=>element!==tile),
        {opacity:.52,y:4,duration:.46,ease:"power2.out"});
    },styles.current);
    if(effects&&renderer.current)renderFrame.current=requestAnimationFrame(()=>{
      cleanup.current=renderer.current(canvas);
      if(!cleanup.current)setSelected({key:product[0],fallback:true});
    });
    choose(product,effects);
  }
  return <main ref={styles} className="lobby-menu" data-picking={Boolean(selected)} data-full-catalog={products.length===7} data-offer-count={products.length}>
    <div className="lobby-menu-heading">
      <p className="lobby-brand">FORTUNE <span className="lobby-menu-tag">운명의 문</span></p>
      <h1>나의 운명을 만나는 곳</h1>
      <p className="lobby-subtitle">원하는 운세를 선택해 주세요.</p>
      {saleStatusKnown===false&&!recoverable&&<p role="status">현재 판매 상태를 확인할 수 없습니다.</p>}
      {recoverable&&<p role="status">{recoveryUnlocked?"이전 접수의 상품을 선택해 상담을 이어갈 수 있습니다.":"이전 접수의 상태를 확인하려면 직원을 불러 주세요."}
        {!recoveryUnlocked&&<button className="secondary" type="button" onClick={unlockRecovery}>직원 확인</button>}</p>}
    </div>
    <div className="lobby-products" style={{"--offer-columns":Math.max(1,Math.min(5,products.length))}}>
      {!products.length&&<p role="status">현재 판매 중인 상담이 없습니다.</p>}
      {products.map(product=>{
        const [key,,,offer]=product;
        const photo=Object.hasOwn(photoDesign,key);
        const photoArt=photo?photoPoster(key):null;
        const saleStopped=Boolean(available&&!available.has(key));
        return <button type="button" key={key} className={`lobby-product lobby-product-${key}`}
          disabled={recoverable?(!recoveryUnlocked||recoverable.kind!==key):saleStopped}
          data-active={selected?.key===key} aria-disabled={Boolean(selected)} onClick={event=>select(event,product)}>
          <div className="lobby-product-visual">
            {key==="tarot"&&!offer?.image?<TarotMenuArt/>:
              photo&&!photoArt?<div className="lobby-pending-art" aria-hidden="true"/>:
              <img src={photo?photoArt:offer?.image||`${lobbyMedia}/${key}.webp`} alt="" draggable="false"/>}
          </div>
          <span className="lobby-product-light" aria-hidden="true"/>
          <div className="lobby-product-caption">
            <div><strong>{key==="annual"&&offer?.name?offer.name:(lobbyProductNames[key]??product[1])}{offer?.recommended&&" · 추천"}</strong><span>{offer?.description??productDetails[key]}</span>
              {photo&&<small className="lobby-product-availability">촬영 원본 저장 없음</small>}
              {(photo&&preview||saleStopped)&&<small className="lobby-product-availability">{!photo&&saleStatusKnown===false?"판매 확인 불가":"판매 중지"}</small>}</div>
            <b>{price(product)}원</b>
          </div>
        </button>;
      })}
    </div>
    <small className="lobby-notice">본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</small>
    <canvas className="lobby-burst" ref={surface} aria-hidden="true"/>
    {effects&&selected?.fallback&&<div className="lobby-sparks" aria-hidden="true">
      {sparks.map(({angle,radius},i)=><i key={i} style={{"--angle":`${angle}deg`,"--distance":`${radius}px`,"--delay":`${i%4*20}ms`}}/>)}
    </div>}
  </main>;
}
