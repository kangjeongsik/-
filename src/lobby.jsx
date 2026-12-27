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


export function AttractScreen({start, posterOnly, languageMenu=false}) {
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
      <small>{languageMenu?"시작 · Tap to start · タップして開始 · 点击开始":"화면을 터치하여 시작"}</small>
    </button>
  </main>;
}

export function HomeScreen({products,price,choose,effects,recoverable,recoveryUnlocked,unlockRecovery,available,saleStatusKnown,preview=false}) {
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
  function confirm(entry){if(committed.current||entry.disabled)return;committed.current=true;setLocked(true);choose(entry.product,effects);}
  const annualRecovery=recoverable?.kind==="annual";
  return <main className="lobby-menu fortune-orbit-lobby" data-offer-count={products.length} data-picking={locked}>
    <div className="lobby-menu-heading"><p className="lobby-brand">FORTUNE <span className="lobby-menu-tag">운명의 문</span></p>
      <h1 elementtiming="fortune-lobby-title">나의 운명을 만나는 곳</h1><p className="lobby-subtitle">운명서를 좌우로 돌려 원하는 상담을 골라보세요.</p>
      {saleStatusKnown===false&&!recoverable&&<p role="status" className="sale-notice">판매 정보를 다시 불러오는 중입니다. 잠시만 기다려 주세요.</p>}
      {recoverable&&<p role="status">{annualRecovery
        ?(recoveryUnlocked?"신년운세를 선택하면 이전 접수의 결제 상태를 확인합니다.":"이전 신년운세 접수는 운영자 확인 후 이어갈 수 있어요. 결제를 다시 하지 마세요.")
        :(recoveryUnlocked?"이전 접수의 상품을 골라 상담을 이어갈 수 있습니다.":"이전 접수를 확인하려면 직원을 불러 주세요.")}
        {!recoveryUnlocked&&<button className="secondary" type="button" onClick={unlockRecovery}>{annualRecovery?"운영자용 결제 확인":"직원 확인"}</button>}</p>}
    </div>
    {entries.length?<FortuneOrbit items={entries} kind="book" label="운명서 선택" confirmText="이 운명서 열기" onConfirm={confirm} locked={locked}/>:saleStatusKnown!==false?<p role="status">현재 판매 중인 상담이 없습니다.</p>:null}
    <small className="lobby-orbit-legal">본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</small>
  </main>;
}
