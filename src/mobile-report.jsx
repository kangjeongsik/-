import React,{useEffect,useState} from "react";
import {artwork,TarotFace} from "./kiosk-design";
import {photoPoster} from "./photo-film";
import {PhotoPlainCards} from "./photo-plain-cards";
import {PhotoAtlas} from "./photo-atlas";
import {photoScenarioTitles} from "./photo-scenarios";
import {photoSources} from "./photo-knowledge";
import {photoReportMetadata} from "./photo-report-metadata.js";
import {Certificate} from "./couple-result";
import {reportParagraphs} from "./report-pagination";
import {overviewRows} from "./mobile-report-overview";
import {compactPremium,compactTimeline} from "./premium-compact";
import "./mobile-report.css";

const titles={saju:"오늘의 사주",tarot:"타로 카드",couple:"커플 애정궁합",premium:"프리미엄 종합사주",
  annual:"올해의 운세",face:"운명의 거울",palm:"손금의 비밀"};
const seoulDate=new Intl.DateTimeFormat("ko-KR",{dateStyle:"long",timeZone:"Asia/Seoul"});
const seoulTime=new Intl.DateTimeFormat("ko-KR",{dateStyle:"long",timeStyle:"medium",timeZone:"Asia/Seoul"});
const format=(value,formatter=seoulDate)=>Number.isFinite(Date.parse(value))?formatter.format(new Date(value)):"";
const entries=(value)=>Array.isArray(value)?value:[];

export default function MobileReport({result,error,clearResult}){
  const [expired,setExpired]=useState(false),[status,setStatus]=useState(""),[saving,setSaving]=useState(false);
  const expiry=Date.parse(result?.expiresAt);
  useEffect(()=>{
    if(!Number.isFinite(expiry))return;
    let timer;
    const check=()=>{
      clearTimeout(timer);
      const left=expiry-Date.now();
      if(left<=0){setExpired(true);clearResult(null);}
      else timer=setTimeout(check,Math.min(left,2147483647));
    };
    check();
    document.addEventListener("visibilitychange",check);
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",check);};
  },[expiry,clearResult]);
  if(!result||expired||expiry<=Date.now())return <main className="mobile-reader mobile-reader-empty">
    <small>FORTUNE</small><h1>{expired||expiry<=Date.now()?"열람 기간이 끝났습니다":error||"상담 결과를 불러오고 있습니다"}</h1>
  </main>;
  const kind=result.type==="saju"&&result.tier==="premium"?"premium":result.type;
  const photo=kind==="face"||kind==="palm";
  const livePalm=kind==="palm"&&result.report?.mode==="ai"&&!result.scenario;
  const title=titles[kind]??result.title??"상담 리포트";
  const cover=photo?photoPoster(kind):kind==="annual"?"/fortune-art/lobby/annual.webp":artwork(kind);
  const sections=entries(result.report?.sections);
  const photoConsultation=photo?photoReportMetadata(kind,result.report,result.id):null;
  const cards=entries(result.cards);
  const timing=compactTimeline(result)??{};
  const compact=compactPremium(result);
  const charts=result.charts??[result.saju,result.person1?.saju,result.person2?.saju].filter(Boolean);
  const periods=timing.periods??charts[0]?.luck?.periods;
  const overview=overviewRows(result.report?.overview);
  const timelines=[["대운",periods],["연도별 운세",timing.years],["월별 운세",timing.months]].filter(([,items])=>entries(items).length);
  async function save(){
    setSaving(true);setStatus("");
    try{
      const {saveMobileReport}=await import("./mobile-report-pdf");
      if(expiry<=Date.now())return;
      await saveMobileReport({result,title,cover,created:format(result.createdAt)});
      setStatus("PDF를 준비했습니다. 휴대폰의 다운로드 또는 저장 위치를 확인해 주세요.");
    }catch{setStatus("PDF를 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");}
    finally{setSaving(false);}
  }
  const reading=<>{photoConsultation&&kind!=="face"&&!livePalm&&<section className="mobile-reader-note">
      <h2>상담 정리</h2><p>{photoConsultation.takeaway}</p>
      {photoConsultation.focus?.length>0&&<p>{photoConsultation.focus.map(item=>item.title).join(" · ")}</p>}
      {photoConsultation.sources?.length>0&&<details className="photo-knowledge-sources"><summary>참고한 옛 문헌</summary><ul>
        {photoConsultation.sources.map(({term,source,locator})=><li key={term}>{term} · {locator} · {photoSources[source]?.scope}
          {photoSources[source]&&<p><a href={photoSources[source].url} target="_blank" rel="noreferrer">{photoSources[source].title}</a></p>}</li>)}
      </ul></details>}
    </section>}

    {photo&&<PhotoAtlas kind={kind} report={result.report}/>}
    {sections.length>0&&<section className="mobile-reader-reading">
      <h2>{photo?"부위별 원문":kind==="couple"?"상세 궁합 리포트":"상담 전문"}</h2>
      <label>목차 <select defaultValue="" onChange={event=>{
        const target=document.getElementById(event.target.value);
        if(target){target.open=true;target.scrollIntoView({block:"start"});target.querySelector("summary")?.focus({preventScroll:true});}
        event.target.value="";
      }}><option value="">읽을 항목 선택</option>{sections.map((section,index)=><option key={index} value={"chapter-"+index}>{section.title}</option>)}</select></label>
      {sections.map((section,index)=><details key={index} id={"chapter-"+index} data-detail-key={section.key} open={!photo&&index===0}>
        <summary>{compact&&String(index+1).padStart(2,"0")+" · "}{section.title}</summary><div>
          {compact&&section.headline&&<p className="mobile-reader-observation"><strong>{section.headline}</strong></p>}
          {section.observation&&<p className="mobile-reader-observation">{section.observation}</p>}
          {photo&&section.glossary&&<p className="photo-glossary">{section.glossary}</p>}
          {reportParagraphs(section.body).map((paragraph,i)=><p key={i}>{paragraph}</p>)}
        </div>
      </details>)}
    </section>}
    </>;
  return <main className="mobile-reader">
    <header className="mobile-reader-cover">
      <img src={cover} alt=""/>
      <div><small>FORTUNE · 운명의 문</small><h1>{title}</h1>
        {format(result.createdAt)&&<time dateTime={result.createdAt}>{format(result.createdAt)} 상담</time>}
        {photo&&result.report?.mode!=="ai"&&<p className="photo-sample-label">샘플 · 실제 촬영 및 분석 결과가 아닙니다.</p>}
        {kind==="premium"&&result.report?.mode==="demo"&&<p>합성 상담 샘플</p>}
      </div>
    </header>
    <aside className="mobile-reader-retention">
      {format(result.expiresAt,seoulTime)&&<p><strong>열람 만료</strong> <time dateTime={result.expiresAt}>{format(result.expiresAt,seoulTime)} (한국 시간)</time></p>}
      <p>소장하려면 열람 기간 안에 PDF를 저장해 주세요. 휴대폰에 저장한 파일은 서버에서 상담 결과를 삭제한 뒤에도 남습니다.</p>
      <button type="button" disabled={saving} onClick={save}>{saving?"PDF 준비 중…":"PDF 저장하기"}</button>
      {status&&<p role="status">{status}</p>}
    </aside>
    {result.certificate&&<section className="mobile-reader-extra"><h2>인연 기념 증서</h2><Certificate certificate={result.certificate}/></section>}
    {cards.length>0&&<section className="mobile-reader-extra"><h2>선택한 카드</h2><ul className="mobile-reader-cards">
      {cards.map((card,index)=><li key={index}><span>{card.position}</span><TarotFace card={card} className={card.reversed?"fortune-reversed":undefined}/>
        <strong>{card.name}</strong><span>{card.reversed?"역방향":"정방향"}</span></li>)}
    </ul></section>}
    {result.question&&<p className="mobile-reader-note">{result.topic} · {result.question}</p>}
    {result.annualBasis&&<p className="mobile-reader-note">{result.annualBasis}</p>}
    {overview.length>0&&<section className="mobile-reader-note"><h2>상담 핵심</h2>{overview.map(([label,value])=>
      <div key={label}><strong>{label}</strong><p>{value}</p></div>)}</section>}
    {photo&&result.scenario&&<nav className="mobile-reader-note photo-scenario-select" aria-label="합성 사례">
      <strong>{result.scenario}</strong><p>{photoScenarioTitles[kind].map((title,i)=><React.Fragment key={title}>{i>0&&" · "}
        <a href={"?"+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),case:String(i+1)})}
          aria-label={title}>{i+1}</a></React.Fragment>)}</p>
    </nav>}
    {photo?<>
      <PhotoPlainCards kind={kind} sections={sections} palmReading={result.report?.palmReading} livePalm={livePalm}/>
      <details className="photo-plain-original"><summary>{kind==="face"?"자세히 보기":"부위별 자세한 풀이와 옛 문헌"}</summary>{reading}</details>
    </>:reading}
    {timelines.length>0&&<section className="mobile-reader-extra">
      <h2>운의 흐름</h2>
      {timelines.map(([name,items])=><details key={name}>
        <summary>{name}</summary><ol>{items.map((item,i)=><li key={i}><b>{item.label??item.year??[item.startYear,item.endYear].filter(Boolean).join("–")}</b>
          {item.ganZhi&&" · "+item.ganZhi}{item.key&&item.key===timing.current?" · 현재 대운":""}
          {compact&&result.report.timingNotes?.[item.key]?.focus&&" · "+result.report.timingNotes[item.key].focus}
          {item.theme&&<p>{item.theme}</p>}</li>)}</ol>
      </details>)}
    </section>}
    {charts.some(chart=>chart?.counts)&&<section className="mobile-reader-extra"><h2>오행 분포</h2>
      {charts.map((chart,index)=>chart?.counts&&<dl className="mobile-reader-elements" key={index}>
        {Object.entries(chart.counts).map(([element,count])=><div key={element}><dt>{element}</dt><dd><progress max={Math.max(8,count)} value={count}/><span>{count}</span></dd></div>)}
      </dl>)}
    </section>}
    <footer>전통문화에 기반한 오락용 콘텐츠입니다. {photo&&"외모나 손금으로 실제 성격, 건강, 수명, 재산, 능력 또는 미래를 판단할 수 없습니다."}</footer>
  </main>;
}
