import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import assets from "./fortune-art.json";
import "./kiosk-design.css";
import { tarotMedia } from "./tarot-media";
import { tarotCategories, tarotPositions, tarotTopics } from "./tarot-topics";

export const artwork = key => `/fortune-art/${(assets[key]??assets.premium).file}`;

export const serviceDesign = {
  face:{name:"관상의 신전",label:"THE TEMPLE OF FACES",reading:"관상의 신전 · 촬영 특징과 전통 해설"},
  palm:{name:"손금의 회랑",label:"THE HALL OF PALMS",reading:"손금의 회랑 · 촬영 특징과 전통 해설"},
  annual:{name:"사계절의 운명",label:"THE FOUR SEASONS OF DESTINY",description:"한 해의 계절과 열두 달을 담은 운명서",input:"당신의 한 해를 만나보세요",reading:"당신을 위한 사계절의 이야기"},
  saju: { name: "오늘의 사주", label: "SAJU", description: "나의 하루와 운세를 알아보세요", input: "당신의 사주를 만나보세요", reading: "당신을 위한 운명의 메시지" },
  tarot: { name: "운명의 타로", label: "TAROT", description: "카드가 전하는 나만의 메시지", input: "마음속 질문을 떠올려 보세요", reading: "당신을 위한 운명의 메시지" },
  couple: { name: "애정궁합", label: "LOVE MATCH", description: "우리 두 사람의 인연 이야기", input: "두 사람의 인연 이야기", reading: "두 사람이 만들어가는 인연" },
  premium: { name: "프리미엄 종합운세", label: "PREMIUM", description: "타고난 사주와 오행, 삶의 흐름을 한 권의 운명서로 만나보세요.", input: "당신의 삶을 깊이 들여다보세요", reading: "당신만의 프리미엄 종합운세" }
};

export function Stage({ className = "", label, title, subtitle, step, children }) {
  return <main className={`fortune-stage ${className}`}>
    <div className="fortune-brand">FORTUNE{label && ` / ${label}`}</div>
    {step && <div className="fortune-step">{step} / 03</div>}
    {title && <h1 className="fortune-title">{title}</h1>}
    {subtitle && <p className="fortune-subtitle">{subtitle}</p>}
    {children}
    <small className="fortune-disclaimer">본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</small>
  </main>;
}

const tarotBack = "/fortune-art/deck/back.webp";
export const tarotRevealArt = card => `/fortune-art/reveal/${card.artKey.slice("cards/".length)}.webp`;

export function TarotFace({card, className}) {
  return <img className={className} src={tarotRevealArt(card)} alt={card.name} draggable="false"
    onError={event => {
      const original = artwork(card.artKey);
      if (!event.currentTarget.src.endsWith(original)) event.currentTarget.src = original;
    }}/>;
}

export function TarotTopics({ choose, back, cue, effects }) {
  const [active, setActive] = useState(null);
  const pending = useRef(null);
  useEffect(() => () => clearTimeout(pending.current), []);
  function chooseTopic(key) {
    if (pending.current !== null) return;
    setActive(key);
    cue("topic");
    pending.current = setTimeout(() => choose(key), effects ? 440 : 0);
  }
  return <Stage className={`tarot-topics-screen${active ? " tarot-topics-leaving" : ""}`} label="운명의 타로" title="어떤 운세가 궁금하신가요?" subtitle="관심 있는 분야를 하나 선택해 주세요.">
    <div className="tarot-topic-tiles" aria-label="타로 관심 분야">
      {Object.entries(tarotTopics).map(([key,label]) => <button key={key} type="button"
        className="tarot-topic-tile" data-topic={key} data-active={active===key} aria-disabled={Boolean(active)} onClick={() => chooseTopic(key)}>
        <img src={key==="crush"?"/fortune-art/reveal/cups-1.webp":`/fortune-art/topics/${key}.webp`} alt=""/>
        <span><strong>{label}</strong><small>{tarotCategories[key]?.description??"다가갈 타이밍과 마음 표현"}</small></span>
      </button>)}
    </div>
    <button type="button" className="secondary tarot-topics-back" disabled={Boolean(active)} onClick={back}>처음으로</button>
  </Stage>;
}
export function CardBack() {
  return <img className="fortune-card-back" src={tarotBack} alt="" draggable="false" />;
}

function TarotChamber({ effects }) {
  return <div className="tarot-chamber" aria-hidden="true">
    {effects && <video autoPlay muted playsInline loop disablePictureInPicture
      poster={`${tarotMedia}/chamber.jpg`} src={`${tarotMedia}/chamber.mp4`}/>}
  </div>;
}

const loadTarotDeck = () => import("./tarot-deck.jsx");
const TarotDeck = lazy(loadTarotDeck);
export function prepareTarotDeck() {
  void loadTarotDeck().then(module => module.preloadTarotBack(tarotBack)).catch(() => {});
}

export function TarotSpread({ cards, topic, select, selected, shuffling, shuffleStarted, startShuffle, shuffleRendererReady, shuffleFallback, effects, cue }) {
  return <Stage className={`fortune-spread tarot-cinematic${shuffling ? " tarot-shuffling" : ""}`} label="운명의 타로" title={topic}
    subtitle={shuffling?"당신을 위한 카드를 섞고 있어요":selected.length===3?"세 장의 카드가 모였습니다":`${tarotPositions[selected.length]} 카드 선택 · 좌우로 밀어 카드를 살펴보세요`} step={shuffling?"01":"02"}>
    <TarotChamber effects={effects}/>
    <Suspense fallback={<div className="tarot-deck-loading" role="status">카드를 펼치는 중…</div>}>
      <TarotDeck cards={cards} selected={selected} select={select} back={tarotBack} {...{ effects, shuffling, shuffleStarted, startShuffle, shuffleRendererReady, shuffleFallback, cue }}/>
    </Suspense>
  </Stage>;
}

function RevealedCard({card, index, effects}) {
  const [finished, setFinished] = useState(false);
  return <section>
    <small>{tarotPositions[index]}</small>
    <div className={`fortune-flip ${card.reversed?"fortune-reversed":""}`} data-still={finished||!effects}
      style={{"--reveal-delay":`${index*180}ms`}}>
      <div className="fortune-flip-inner" onAnimationEnd={event => {
        if(event.target===event.currentTarget&&event.animationName==="tarot-cinematic-flip")setFinished(true);
      }}>
        <div className="fortune-flip-back"><CardBack/></div>
        <div className="fortune-flip-front"><TarotFace card={card}/></div>
      </div>
      {effects && <div className="tarot-reveal-sparks" aria-hidden="true">
        {Array.from({length:16}, (_, spark) => {
          const angle = spark*2.39996;
          const distance = 90+spark%5*17;
          return <i key={spark} style={{
            "--x":`${Math.cos(angle)*distance}%`,
            "--y":`${Math.sin(angle)*distance}%`,
            "--spark-delay":`${spark%4*33}ms`
          }}/>;
        })}
      </div>}
    </div>
    <h2>{card.name}</h2><p>{card.english}</p><small>{card.reversed?"역방향":"정방향"}</small>
  </section>;
}

export function TarotReveal({ cards, topic, read, demo, effects }) {
  return <Stage className="fortune-reveal tarot-cinematic" label="운명의 타로" title={topic} subtitle="당신이 선택한 세 장의 카드" step="03">
    <TarotChamber effects={effects}/>
    {effects && <video className="tarot-reveal-light" aria-hidden="true"
      autoPlay muted playsInline disablePictureInPicture src={`${tarotMedia}/reveal-light.mp4`}/>}
    <div className="fortune-three-reveal">
      {cards.map((card,i)=><RevealedCard key={card.id} card={card} index={i} effects={effects}/>)}
    </div>
    <div className="fortune-reveal-actions">
      <button className="primary" onClick={read}>{demo?"타로 결과 예시 보기 →":"나의 타로 결과 확인하기 →"}</button>
    </div>
  </Stage>;
}
