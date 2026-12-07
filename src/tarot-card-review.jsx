import React, {useState} from "react";
import {tarotDeck} from "./tarot-data";
import {tarotRevealArt} from "./kiosk-design";
import "./tarot-card-review.css";

const samples = [
  ["cards/major-0", "여행자, 개, 절벽과 산"],
  ["cards/major-9", "은둔자, 등불, 지팡이"],
  ["cards/major-18", "달, 두 탑, 두 동물과 길"],
  ["cards/cups-2", "세 인물과 세 개의 컵"],
  ["cards/swords-9", "열 자루의 검, 쓰러진 인물과 새벽"]
].map(([artKey, symbols]) => ({card:tarotDeck.find(card => card.artKey === artKey), symbols}));

export default function TarotCardReview() {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const {card,symbols} = samples[index];
  const candidate = `/fortune-art/review/${card.artKey.slice("cards/".length)}.webp`;
  return <main className="tarot-card-review">
    <div className="tarot-card-review-heading">
      <a href="/">키오스크로 돌아가기</a>
      <h1>타로 카드 품질 비교</h1>
      <p>두 이미지를 같은 크기로 비교하세요. 오른쪽 시안은 검수용입니다.</p>
    </div>
    <div className="tarot-card-review-choices" aria-label="비교할 카드">
      {samples.map(({card}, i) => <button type="button" key={card.id} aria-pressed={index === i}
        onClick={() => { setIndex(i); setZoom(1); }}>{card.name}</button>)}
    </div>
    <div className="tarot-card-review-tools">
      <p><strong>{card.name}</strong> · 비교할 상징 {symbols}</p>
      <label>같은 배율 <input type="range" min="1" max="2.5" step=".1" value={zoom} onChange={event => setZoom(Number(event.target.value))}/> {Math.round(zoom*100)}%</label>
    </div>
    <div className="tarot-card-review-pair" style={{"--review-zoom":zoom}}>
      {[[tarotRevealArt(card),"기존 공개용 2048px"],[candidate,"Runway 개선 시안"]].map(([src,label]) =>
        <figure key={label}><figcaption>{label}</figcaption>
          <div><img src={src} alt={`${card.name} · ${label}`}/></div>
        </figure>)}
    </div>
  </main>;
}
