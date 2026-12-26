import KeepsakeDelivery from "./keepsake-delivery.jsx";
import {FaceTransformReportCover} from "./face-transform.jsx";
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
import AnnualMobileReport from "./annual-mobile-report.jsx";
import {mobileReportChapters} from "./mobile-report-chapters.js";
import {mobileReportStory} from "./mobile-report-story.js";
import {compactPremium,compactTimeline} from "./premium-compact";
import "./mobile-report.css";
import ForeignReport from "./foreign-report.jsx";
import {privateReadingLocale} from "./foreign-report-local.js";
import {publicLocaleEnabled} from "./locale-entry.js";

const titles={saju:"오늘의 사주",tarot:"타로 카드",couple:"커플 애정궁합",premium:"프리미엄 종합사주",
  annual:"올해의 운세",face:"운명의 거울",palm:"손금의 비밀"};
const seoulDate=new Intl.DateTimeFormat("ko-KR",{dateStyle:"long",timeZone:"Asia/Seoul"});
const seoulTime=new Intl.DateTimeFormat("ko-KR",{dateStyle:"long",timeStyle:"medium",timeZone:"Asia/Seoul"});
const format=(value,formatter=seoulDate)=>Number.isFinite(Date.parse(value))?formatter.format(new Date(value)):"";
const entries=(value)=>Array.isArray(value)?value:[];
function goToChapter(event,id){
  const target=document.getElementById(id);if(!target)return;
  event.preventDefault();
  for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==="DETAILS")parent.open=true;
  if(target.tagName==="DETAILS")target.open=true;
  const heading=target.matches("details")?target.querySelector("summary"):target.querySelector("h2,h3");
  heading?.focus({preventScroll:true});target.scrollIntoView({block:"start"});
}

export default function MobileReport({result,error,readStatus,retryRead,clearResult,preview=false,backHref}){
  const [expired,setExpired]=useState(false),[status,setStatus]=useState(""),[saving,setSaving]=useState(false);
  const expiry=Date.parse(result?.expiresAt);
  useEffect(()=>{
    if(!Number.isFinite(expiry))return;
    let timer;
    const check=()=>{
      clearTimeout(timer);
      const left=expiry-Date.now();
      if(left<=0){setExpired(true);clearResult?.(null);}
      else timer=setTimeout(check,Math.min(left,2147483647));
    };
    check();
    document.addEventListener("visibilitychange",check);
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",check);};
  },[expiry,clearResult]);
  const locale=publicLocaleEnabled(import.meta.env.VITE_FORTUNE_MULTILINGUAL_RELEASE)?privateReadingLocale(globalThis.location,result):null;
  if(locale)return <ForeignReport locale={locale} result={result} error={error} readStatus={readStatus} retryRead={retryRead} expired={expired||expiry<=Date.now()} mobile/>;
  if(!result||expired||expiry<=Date.now())return <main className="mobile-reader mobile-reader-empty">
    <small>FORTUNE</small><h1 role="status">{expired||expiry<=Date.now()?"열람 기간이 끝났습니다":error||"상담 결과를 불러오고 있습니다"}</h1>
    {!preview&&!expired&&!(expiry<=Date.now())&&readStatus==="retryable"&&retryRead&&<button type="button" className="primary" onClick={retryRead}>결과 다시 불러오기</button>}
  </main>;
  const kind=result.type==="saju"&&result.tier==="premium"?"premium":result.type;
  const photo=kind==="face"||kind==="palm";
  const livePalm=kind==="palm"&&result.report?.mode==="ai"&&!result.scenario;
  const title=kind==="annual"&&Number.isInteger(result.annualYear)?result.annualYear+"년 신년운세":titles[kind]??result.title??"상담 리포트";
  const sample=preview||result.report?.mode==="demo";
  const cover=photo?photoPoster(kind):kind==="annual"?"/fortune-art/lobby/annual.webp":artwork(kind);
  const {sections,question,overview}=mobileReportStory(result);
  const groups=kind==="annual"?[]:mobileReportChapters(kind,sections);
  const photoConsultation=photo?photoReportMetadata(kind,result.report,result.id):null;
  const cards=entries(result.cards);
  const timing=compactTimeline(result)??{};
  const compact=compactPremium(result);
  const charts=result.charts??[result.saju,result.person1?.saju,result.person2?.saju].filter(Boolean);
  const periods=timing.periods??charts[0]?.luck?.periods;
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
    {groups.map(group=><section key={group.id} className="mobile-reader-reading" id={"report-"+group.id} aria-labelledby={"heading-"+group.id}>
      <h2 id={"heading-"+group.id} tabIndex={-1}>{group.title}</h2>
      {group.description&&<p className="mobile-reader-description">{group.description}</p>}
      {group.items.map(({section,index,label})=><details key={index} id={"chapter-"+index} data-detail-key={section.key} open={kind==="tarot"||(!photo&&index===0)}>
        <summary><span>{label||section.title}</span></summary>
        <div className="mobile-reader-chapter">
          {section.title&&section.title!==label&&<p className="mobile-reader-original-title">{section.title}</p>}
          {section.headline&&section.headline!==section.title&&section.headline!==label&&<p className="mobile-reader-observation"><strong>{section.headline}</strong></p>}
          {section.observation&&<p className="mobile-reader-observation">{section.observation}</p>}
          {photo&&section.glossary&&<p className="photo-glossary">{section.glossary}</p>}
          {typeof section.body==="string"&&reportParagraphs(section.body).map((paragraph,i)=><p key={i}>{paragraph}</p>)}
        </div>
      </details>)}
    </section>)}
    </>;
  return <main className="mobile-reader" data-mobile-report={kind} id="report-top">
    {kind==="face"&&!preview&&<FaceTransformReportCover posterKey={new URLSearchParams(globalThis.location?.hash?.slice(1)).get("poster")} viewToken={globalThis.location?.pathname?.match(/^\/view\/([a-f0-9]{48})\/?$/u)?.[1]}/>}
    <header className="mobile-reader-cover">
      <img src={cover} alt=""/>
      <div><small>FORTUNE · 운명의 문</small><h1>{title}</h1>
        {format(result.createdAt)&&<time dateTime={result.createdAt}>{format(result.createdAt)} 상담</time>}
        {sample&&<p className="mobile-reader-sample">{photo?"예시 리포트 · 실제 촬영 및 분석 결과가 아닙니다":"예시 리포트 · 실제 개인 분석이 아닙니다"}</p>}
      </div>
    </header>
    <div className="mobile-reader-actions">
      {backHref&&<a href={backHref}>예시 상담으로 돌아가기</a>}
      {!preview&&<button type="button" disabled={saving} onClick={save}>{saving?"PDF 준비 중…":"PDF 저장하기"}</button>}
      {format(result.expiresAt,seoulTime)&&<details><summary>열람 기간</summary>
        <p><time dateTime={result.expiresAt}>{format(result.expiresAt,seoulTime)}</time>까지 (한국 시간)</p>
        <p>휴대폰에 저장한 PDF는 열람 기간이 끝난 뒤에도 기기에 남아요.</p>
      </details>}
      {status&&<p role="status">{status}</p>}
    </div>
    <KeepsakeDelivery kind={kind} preview={preview} isSample={sample}/>
    {groups.length>0&&<nav className="mobile-reader-index" aria-label="리포트 빠른 목차">
      <h2>바로 읽기</h2><div>{groups.map(({id,title})=><a key={id} href={"#report-"+id} onClick={event=>goToChapter(event,"report-"+id)}>{title}</a>)}</div>
    </nav>}
    {result.certificate&&<section className="mobile-reader-extra"><h2>인연 기념 증서</h2><Certificate certificate={result.certificate}/></section>}
    {kind==="tarot"&&question&&<section className="mobile-reader-note"><h2>내가 고른 질문</h2><p>{question}</p></section>}
    {cards.length>0&&<section className="mobile-reader-extra"><h2>선택한 카드</h2><ul className="mobile-reader-cards">
      {cards.map((card,index)=><li key={index}><span>{card.position}</span><TarotFace card={card} className={card.reversed?"fortune-reversed":undefined}/>
        <strong>{card.name}</strong><span>{card.reversed?"역방향":"정방향"}</span></li>)}
    </ul></section>}
    {kind!=="tarot"&&question&&<section className="mobile-reader-note"><h2>내가 고른 질문</h2><p>{question}</p></section> }
    {result.annualBasis&&<p className="mobile-reader-note">{result.annualBasis}</p>}
    {overview.length>0&&<section className="mobile-reader-note"><h2>상담 핵심</h2>{overview.map(([label,value])=>
      <div key={label}><strong>{label}</strong><p>{value}</p></div>)}</section>}
    {photo&&result.scenario&&<nav className="mobile-reader-note photo-scenario-select" aria-label="합성 사례">
      <strong>{result.scenario}</strong><p>{photoScenarioTitles[kind].map((title,i)=><React.Fragment key={title}>{i>0&&" · "}
        <a href={"?"+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),case:String(i+1)})}
          aria-label={title}>{i+1}</a></React.Fragment>)}</p>
    </nav>}
    {kind==="annual"?<AnnualMobileReport result={result}/>:photo?<>
      <PhotoPlainCards kind={kind} faceReport={kind==="face"&&result.report?.faceDigest?.edition==="mirror-v1"?result.report:undefined} sections={sections} palmReading={result.report?.palmReading} livePalm={livePalm}/>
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
    <footer><a className="mobile-reader-top" href="#report-top">맨 위로</a> 전통문화에 기반한 오락용 콘텐츠입니다. {photo&&"외모나 손금으로 실제 성격, 건강, 수명, 재산, 능력 또는 미래를 판단할 수 없습니다."}</footer>
  </main>;
}
