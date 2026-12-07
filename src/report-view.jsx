import React, {lazy, useRef, useState} from "react";
import { serviceDesign } from "./kiosk-design";
import { ReportOverview } from "./report-overview";
import { Chart, ReportArt } from "./report-art";
import { ReportBook } from "./report-book";
import { TarotReport } from "./tarot-report";
import { reportParagraphs as paragraphs } from "./report-pagination";
import "./detail-contents.css";
const PremiumReport=lazy(()=>import("./premium-experience").then(m=>({default:m.PremiumReport})));

export function ReportView(props){
  if(props.result.type==="tarot")return <TarotReport {...props}/>;
  if(props.result.type==="premium")return <PremiumReport {...props}/>;
  return props.mobile?<MobileReport result={props.result}/>:<ReportBook {...props}/>;
}

function MobileReport({result}){
  const [active,setActive]=useState("summary"), [evidenceOpen,setEvidenceOpen]=useState(false);
  const reading=useRef(null);
  const {report}=result;
  const chartAnalysis=report.sections.find(chapter=>chapter.key==="chart");
  const chapters=report.sections.filter(chapter=>chapter.key!=="chart");
  const choose=key=>{
    const target=reading.current?.querySelector('[data-chapter="'+key+'"]');
    if(!target)return;
    setActive(key);
    const behavior=matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";
    target.scrollIntoView({block:"start",behavior});
    target.focus({preventScroll:true});
  };
  const evidence=()=>{
    setEvidenceOpen(true);
    requestAnimationFrame(()=>choose("evidence"));
  };
  const contents=<>
    <div className="fortune-report-layout">
      <aside className="fortune-report-sidebar">
        <div className="fortune-report-artwork">
          <ReportArt result={result}/>
          {result.type==="saju"&&report.overview&&<blockquote className="fortune-daily-closing"><small>오늘 나에게 전하는 한마디</small><p>{report.overview.closing}</p></blockquote>}
        </div>
      </aside>
      <div className="fortune-report-contents">
        {<label className="fortune-mobile-toc">보고서 목차
          <select value={active} onChange={event=>event.target.value==="evidence"?evidence():choose(event.target.value)}>
            {chapters.map(chapter=><option key={chapter.key} value={chapter.key}>{chapter.title}</option>)}
            {result.charts.length>0&&<option value="evidence">명리학 상세보기</option>}
          </select>
        </label>}
        <article ref={reading} tabIndex={0} aria-label="상담 보고서 본문">
          <small className="fortune-report-mode">{report.mode==="demo"?"개발 테스트 예시 · AI 해석 없음":"나만의 운세 리포트"}</small>
          {result.type==="annual"&&<p>{result.annualBasis}</p>}
          {result.type==="tarot"&&<p className="fortune-report-question">{result.topic}{result.question&&` · ${result.question}`}</p>}
          {chapters.map(chapter=><section key={chapter.key} className="fortune-continuous-section" data-detail-key={chapter.key} data-chapter={chapter.key} tabIndex={-1}>
            {chapter.key==="summary"&&<ReportOverview type={result.type} overview={report.overview} onChoose={choose}
              sectionLabels={Object.fromEntries(chapters.map(({key,title})=>[key,title]))}/>}
            <div className="fortune-chapter">
              <h2>{chapter.key==="summary"&&report.overview?"종합 해석":chapter.title}</h2>
              {paragraphs(chapter.body).map((p,i)=><p key={i}>{p}</p>)}
              {chapter.key==="decade"&&result.charts[0]?.luck?.periods?.length>0&&<ul>{result.charts[0].luck.periods.map(period=><li key={period.startYear}>{period.startYear}–{period.endYear}년 · {period.ganZhi}</li>)}</ul>}
            </div>
          </section>)}
          {result.charts.length>0&&<section className="fortune-continuous-section fortune-evidence" data-chapter="evidence" tabIndex={-1} data-open={evidenceOpen}>
            {result.charts.map((chart,i)=><Chart key={i} chart={chart} title={result.charts.length>1?`${i+1}번째 사람의 원국`:"명리학 상세보기"}/>)}
            {chartAnalysis&&<section className="fortune-chapter" data-detail-key="chart"><h2>{chartAnalysis.title}</h2>{paragraphs(chartAnalysis.body).map((text,i)=><p key={i}>{text}</p>)}</section>}
          </section>}
          <p className="fortune-report-notice">본 콘텐츠는 전통 사주·타로 해석과 AI 기술을 활용한 오락 및 참고용 콘텐츠입니다.</p>
        </article>
      </div>
    </div>
    <footer className="fortune-result-actions">
      <button className="primary" onClick={()=>window.print()}>PDF 저장 / 인쇄</button>
    </footer>
  </>;
  return <main className="fortune-mobile-report fortune-continuous"><h1>{result.type==="saju"&&result.displayName?
    `${result.displayName}님의 오늘의 사주`:result.type==="saju"?"오늘의 사주":result.type==="annual"?
      `${result.annualYear}년 올해의 운세`:serviceDesign[result.type].reading}</h1>{contents}</main>;
}

