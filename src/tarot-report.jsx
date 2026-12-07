import { ResultNarrationControls } from "./result-narration";
import React, { useEffect, useRef, useState } from "react";
import { TarotFace } from "./kiosk-design";
import { reportParagraphs } from "./report-pagination";
import { ReportQrDialog } from "./report-qr";
import { DetailContents } from "./detail-contents";
import "./tarot-report.css";

const pageTitles = ["세 장이 건네는 메시지", "카드별 상세 해석", "오늘부터 해 볼 선택"];
const positionKeys = ["past", "present", "direction"];
const firstPageKeys = ["summary", "connection"];
const usedKeys = new Set([...firstPageKeys, ...positionKeys]);

function Orientation({ card }) {
  return <span className="tarot-report-orientation">{card.reversed ? "역방향" : "정방향"}</span>;
}

function Chapter({ section, children }) {
  if (!section) return null;
  return <section className="tarot-report-chapter" data-detail-key={section.key}>
    {children || <h3>{section.title}</h3>}
    {reportParagraphs(section.body).map((part, i) => <p key={i}>{part}</p>)}
  </section>;
}

export function TarotReport({ result, mobile, allowLan, finish, narration}) {
  const [page, setPage] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const reader = useRef(null);
  const heading = useRef(null);
  const { report, cards, topic, question } = result;
  const { overview, sections } = report;
  const byKey = new Map(sections.map(section => [section.key, section]));
  const last = page === pageTitles.length - 1;
  useEffect(() => {
    const element = reader.current;
    const update = () => setScrollable(element.scrollHeight > element.clientHeight + 4);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(element.children[page]);
    update();
    return () => observer.disconnect();
  }, [page]);
  function move(delta) {
    setPage(current => Math.max(0, Math.min(pageTitles.length - 1, current + delta)));
    reader.current.scrollTop = 0;
    heading.current.focus({preventScroll:true});
  }
  return <main className="fortune-stage tarot-report" aria-label="타로 상담 보고서">
    {mobile&&<h1 className="report-print-title">타로 카드</h1>}
    <div className="tarot-report-heading">
      <p>FORTUNE / 운명의 타로</p>
      <h1>{topic || "타로 리딩"}</h1>
      <h2 ref={heading} tabIndex={-1}>{pageTitles[page]}</h2>
      {report.mode === "demo" && <small>화면 검증용 예시 · AI 해석 없음</small>}
    </div>
    <div ref={reader} className="tarot-report-reader" tabIndex={0} aria-label="보고서 내용. 길면 위아래로 밀어 읽으세요.">
      <article className="tarot-report-page tarot-report-summary" hidden={page !== 0}>
        <h3>당신이 선택한 카드</h3>
        <ol className="tarot-report-spread">
          {cards.map(card => <li key={card.id}>
            <span>{card.position}</span><TarotFace className={card.reversed ? "fortune-reversed" : undefined} card={card}/><strong>{card.name}</strong><Orientation card={card}/>
          </li>)}
        </ol>
        {(question || overview) && <div className="tarot-report-summary-copy">
          {question && <p className="tarot-report-quote">{question}</p>}
          {overview && <>
            <div className="tarot-report-hook">
              <h3>핵심 메시지 {overview.verdict && <span>{overview.verdict}</span>}</h3>
              <p>{overview.hook}</p>
            </div>
            <div className="tarot-report-signals">
              <section><h3>살펴볼 기회</h3><p>{overview.opportunity}</p></section>
              <section><h3>유의할 점</h3><p>{overview.caution}</p></section>
            </div>
          </>}
        </div>}
        <div className="tarot-report-narrative">
          <Chapter section={byKey.get("summary")}><h3>종합 해석</h3></Chapter>
          <Chapter section={byKey.get("connection")}/>
        </div>
      </article>
      <article className="tarot-report-page tarot-report-positions" hidden={page !== 1}>
        {positionKeys.map((key, i) => {
          const card = cards[i];
          return <Chapter key={key} section={byKey.get(key)}>
            <div className="tarot-report-card-heading"><span>{byKey.get(key)?.title}</span>
              <h3>{card?.name} {card && <Orientation card={card}/>}</h3>
            </div>
          </Chapter>;
        })}
      </article>
      <article className="tarot-report-page tarot-report-advice" hidden={page !== 2}>
        <Chapter section={byKey.get("advice")}><h3>{topic ? `${topic}에 관한 실천 조언` : "실천 조언"}</h3></Chapter>
        {sections.filter(section => !usedKeys.has(section.key) && section.key!=="advice").map(section =>
          <Chapter key={section.key} section={section}/>)}
        {overview?.closing && <blockquote><h3>마무리 메시지</h3><p>{overview.closing}</p></blockquote>}
      </article>
    </div>
    <footer className="tarot-report-footer">
      <nav aria-label="보고서 페이지">
        <button type="button" className="secondary" onClick={() => move(-1)} disabled={page === 0}>이전 페이지</button>
        <span aria-live="polite" aria-label={`3페이지 중 ${page + 1}페이지`}>{page + 1} / 3</span>
        <button type="button" className="primary" onClick={() => move(1)} disabled={last}>다음 페이지</button>
      </nav>
      {mobile&&<DetailContents sections={pageTitles.map((title,key)=>({key:String(key),title}))} onChoose={key=>{
        setPage(Number(key));reader.current.scrollTop=0;heading.current.focus({preventScroll:true});
      }}/>}
      <div className="tarot-report-actions">
        {mobile ? <button className="secondary" onClick={() => window.print()}>PDF 저장 / 인쇄</button> : <>
          <ResultNarrationControls narration={narration}/>
          <button className="secondary" onClick={() => setQrOpen(true)}>휴대폰으로 결과 받기</button>
          <button className="secondary" onClick={finish}>상담 종료</button>
        </>}
      </div>
      <small>{scrollable && "본문을 위아래로 밀어 계속 읽으세요. · "}타로 상담은 오락 및 참고용 콘텐츠입니다.</small>
    </footer>
    {qrOpen && <ReportQrDialog result={result} allowLan={allowLan} close={() => setQrOpen(false)}/>}
  </main>;
}
