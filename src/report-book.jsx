import { ResultNarrationControls } from "./result-narration";
import React, {useState} from "react";
import {ReportArt} from "./report-art";
import {ReportOverview} from "./report-overview";
import {ReportQrDialog} from "./report-qr";
import "./report-book.css";

const dailyDomains=[
  ["money","금전운","◈"],["business","사업운","✧"],["work","직장·학업운","✦"],
  ["love","애정운","♡"],["people","인간관계운","◎"],["life","생활 리듬","☀"]
];
function DailySajuPage({page,result,chapters}){
  const {overview={}}=result.report;
  const chapter=key=>chapters.find(section=>section.key===key);
  if(page==="opening")return <div className="fortune-daily-page fortune-daily-opening">
    <ReportOverview type="saju" overview={overview} part="lead"/>
    {chapter("summary")&&<section className="fortune-page-section"><h2>오늘의 종합 해석</h2><p>{chapter("summary").body}</p></section>}
    {chapter("today")&&<section className="fortune-page-section fortune-daily-focus"><h2>오늘 나를 움직이는 기운</h2><p>{chapter("today").body}</p></section>}
    <ReportOverview type="saju" overview={overview} part="pair"/>
  </div>;
  if(page==="domains")return <div className="fortune-daily-page fortune-daily-domains">
    <header><h2>오늘의 분야별 흐름</h2></header>
    <div className="fortune-daily-domain-grid">{dailyDomains.map(([key,title,icon])=>{
      const domain=overview.domains?.[key],detail=chapter(key);
      return <section className="fortune-daily-domain" key={key}>
        <header><h3><span aria-hidden="true">{icon}</span> {title}</h3></header>
        {domain&&<p className="fortune-domain-pulse">{domain.line}</p>}{detail&&<p>{detail.body}</p>}
      </section>;
    })}</div>
  </div>;
  return <div className="fortune-daily-page fortune-daily-guidance">
    <ReportOverview type="saju" overview={overview} part="time"/>
    {chapter("personality")&&<section className="fortune-page-section"><h2>나답게 움직이는 방식</h2><p>{chapter("personality").body}</p></section>}
    <div className="fortune-daily-advice-grid">
      {chapter("advice")&&<section className="fortune-page-section"><h2>오늘 추천하는 행동</h2><p>{chapter("advice").body}</p></section>}
      {chapter("chart")&&<section className="fortune-page-section"><h2>오행으로 살펴본 오늘의 바탕</h2><p>{chapter("chart").body}</p></section>}
    </div>
    <ReportOverview type="saju" overview={overview} part="luck"/>
    <ReportOverview type="saju" overview={overview} part="closing"/>
    {chapters.filter(section=>!new Set(["summary","today","money","business","work","love","people","life","personality","advice","chart"]).has(section.key)).map(section=><section className="fortune-page-section" key={section.key}><h2>{section.title}</h2><p>{section.body}</p></section>)}
  </div>;
}

export function ReportBook({result,allowLan,finish,narration}){
  const [qrOpen,setQrOpen]=useState(false);
  const chapters=result.report.sections;
  return <main className="fortune-daily-reader" aria-label="오늘의 사주 보고서">
    <header>
      <p>FORTUNE · 운명의 문</p>
      <h1>{result.displayName?`${result.displayName}님의 오늘 사주`:"오늘의 사주"}</h1>
      {result.readingDate&&<time dateTime={result.readingDate}>{result.readingDate.replaceAll("-",".")}</time>}
      {result.report.mode==="demo"&&<small>개발 테스트 예시 · AI 해석 없음</small>}
    </header>
    <div className="fortune-daily-layout">
      <aside className="fortune-daily-side"><ReportArt result={result} kiosk/></aside>
      <article className="fortune-daily-scroll" tabIndex={0} aria-label="오늘의 사주 본문">
        <DailySajuPage page="opening" result={result} chapters={chapters}/>
        <DailySajuPage page="domains" result={result} chapters={chapters}/>
        <DailySajuPage page="guidance" result={result} chapters={chapters}/>
      </article>
    </div>
    <footer className="fortune-daily-actions">
      <ResultNarrationControls narration={narration}/>
      <button className="secondary" onClick={()=>setQrOpen(true)}>휴대폰으로 결과 받기</button>
      <button className="primary" onClick={finish}>상담 종료</button>
    </footer>
    {qrOpen&&<ReportQrDialog result={result} allowLan={allowLan} close={()=>setQrOpen(false)}/>}
  </main>;
}
