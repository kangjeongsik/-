import React from "react";

const domains = [
  ["money","재물운","◈"], ["business","사업운","✧"], ["work","직장운","✦"], ["love","애정운","♡"],
  ["people","인간관계운","◎"], ["life","건강·생활운","☀"]
];
const luck = [["color","색상"],["number","숫자"],["hour","시간"],["direction","방향"],["item","아이템"]];

export function ReportOverview({type,overview,onChoose,part,sectionLabels}){
  if(!overview)return null;
  const daily=type==="saju";
  const show=key=>!part||part===key||(part==="tarot-opening"&&(key==="lead"||key==="pair"));
  const Domain=onChoose?"button":"div";
  const available=domains.filter(([key])=>overview.domains?.[key]);
  const domainSet=part?.startsWith("domains-")?available.slice(Number(part.slice(8))*2,Number(part.slice(8))*2+2):available;
  return <div className="fortune-overview">
    {show("lead")&&<div className="fortune-overview-lead">
      <h2>{daily?"오늘의 핵심 운세":"세 카드가 건네는 대답"}</h2>
      {!daily&&overview.verdict&&<strong>{overview.verdict}</strong>}
      <p>{overview.hook}</p>
      {daily&&<ul className="fortune-keywords" aria-label="오늘의 운세 키워드">{overview.keywords.map(word=><li key={word}>{word}</li>)}</ul>}
    </div>}
    {daily&&show("time")&&overview.timeFlow&&<section className="fortune-day-flow" aria-label="오늘의 시간대별 흐름">
      <h3>오늘 하루의 흐름</h3>
      <div>{[["오전","morning","🌅"],["오후","afternoon","☀"],["저녁","evening","🌙"]].map(([label,key,icon])=><article key={key}><small>{icon} {label}</small><p>{overview.timeFlow[key]}</p></article>)}</div>
    </section>}
    {daily&&(!part||part.startsWith("domains-"))&&<div className="fortune-domain-grid" aria-label="운세 분야별 요약">
      {domainSet.map(([key,label,icon])=>{
        const {line}=overview.domains[key];
        return <Domain key={key} className={`fortune-domain fortune-domain-${key}`} onClick={onChoose?()=>onChoose(key):undefined}>
          <strong><span aria-hidden="true">{icon} </span>{sectionLabels?.[key]??label}</strong>
          <span>{line}</span>
        </Domain>;
      })}
    </div>}
    {show("pair")&&<div className="fortune-overview-pair">
      <section><h3>{daily?"기대해 볼 흐름":"카드가 여는 가능성"}</h3><p>{overview.opportunity}</p></section>
      <section><h3>조심하면 좋은 부분</h3><p>{overview.caution}</p></section>
    </div>}
    {daily&&show("luck")&&<section className="fortune-luck">
      <h3>오늘의 행운 표식</h3>
      <dl>{luck.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{overview[key]}</dd></div>)}</dl>
      <small>별과 행운 표식은 전통 해석을 활용한 오락용 표현입니다.</small>
    </section>}
    {(!daily&&!part||show("closing")&&part==="closing")&&<blockquote><small>{daily?"오늘 나에게 전하는 한마디":"마지막 한마디"}</small><p>{overview.closing}</p></blockquote>}
  </div>;
}
