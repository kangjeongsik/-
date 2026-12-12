import { chronicleChapters, chronicleTitle } from "./destiny-chronicle.js";
import { chapterSections, preserveChapterSelection, readyChapterIds, readingBlocks } from "./premium-chapter-state.js";
import { flushSync } from "react-dom";
import { ResultNarrationControls } from "./result-narration";
import { createLocalNarration } from "./result-narration-local.js";
import React, {useEffect, useRef, useState} from "react";
import {Canvas, useFrame} from "@react-three/fiber";
import {ReportQrDialog} from "./report-qr";
import {reportParagraphs} from "./report-pagination";
import "./premium-experience.css";
import {AnalysisWaitLoop} from "./analysis-wait-loop.jsx";

const media = "/premium-media/";
const pillars = ["년주", "월주", "일주", "시주"];
const elements = [["목", "#75d19b"], ["화", "#ff8671"], ["토", "#e7b567"], ["금", "#dce6ef"], ["수", "#7bbcfb"]];
const cueVolume = {gate:.34, pillars:.20, elements:.17, book:.47, reveal:.12};

export function playPremiumCue(name) {
  const audio = new Audio(`${media}${name}-sfx.mp3`);
  audio.volume = cueVolume[name];
  void audio.play().catch(() => {});
  return () => audio.pause();
}

function OrbitMeshes({counts, animate}) {
  const group = useRef(null);
  useFrame(({clock}) => {
    if (!animate) return;
    group.current.rotation.y = clock.elapsedTime * .17;
    group.current.rotation.z = Math.sin(clock.elapsedTime * .22) * .22;
  });
  return <group ref={group} rotation={[.65, .4, .2]}>
    {elements.map(([key, color], i) => <group key={key} rotation={[i * .46, i * .64, 0]}>
      <mesh><torusGeometry args={[1.12 + i * .24, .009, 8, 96]}/><meshBasicMaterial color={color} transparent opacity={.35}/></mesh>
      {Array.from({length: counts?.[key] ?? 0}, (_, j) => {
        const angle = j * 1.37 + i * 2.4, radius = 1.12 + i * .24;
        return <mesh key={j} position={[radius * Math.cos(angle), radius * Math.sin(angle), 0]}>
          <sphereGeometry args={[.065, 12, 12]}/><meshBasicMaterial color={color}/>
        </mesh>;
      })}
    </group>)}
  </group>;
}

class OrbitBoundary extends React.Component {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() { return this.state.failed ? null : this.props.children; }
}

export function Orbit({counts, animate}) {
  return <div className="premium-orbit" aria-hidden="true"><OrbitBoundary><Canvas dpr={[1, 1.5]} frameloop={animate ? "always" : "demand"} camera={{position:[0,0,6.8], fov:42}}>
    <OrbitMeshes counts={counts} animate={animate}/>
  </Canvas></OrbitBoundary></div>;
}

function useMotion() {
  const [motion, setMotion] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return motion;
}

const premiumWaitNotes=["태어난 날을 바탕으로 타고난 성향을 살펴보고 있어요.","지나온 시기와 지금의 흐름을 연결하고 있어요.","앞으로 눈여겨볼 시기와 선택을 정리하고 있어요.","완성된 풀이는 상담 마지막에 QR로 다시 볼 수 있어요."];

export function PremiumCinema({ready,preparedCount,previewHeadline,previewHeadlineOnly=false,previewVoice,previewVolume,onPreviewPlaying,chart,person,enabled,music,volume,duck=1,onReady,onCancel}){
  const [takingLonger,setTakingLonger]=useState(false);
  const [waitNote,setWaitNote]=useState(0);
  useEffect(()=>{
    if(ready)return;
    const timer=setInterval(()=>setWaitNote(index=>(index+1)%premiumWaitNotes.length),6500);
    return ()=>clearInterval(timer);
  },[ready]);
  useEffect(()=>{
    if(ready)return;
    const timer=setTimeout(()=>setTakingLonger(true),55000);
    return ()=>clearTimeout(timer);
  },[ready]);
  const previewSpeech=useRef(null);
  const [previewState,setPreviewState]=useState("idle");
  useEffect(()=>{
    const onHidden=()=>{if(document.hidden){previewSpeech.current?.stop();setPreviewState("idle");}};
    document.addEventListener("visibilitychange",onHidden);
    return ()=>{document.removeEventListener("visibilitychange",onHidden);previewSpeech.current?.stop();};
  },[]);
  useEffect(()=>{if(!previewVoice){previewSpeech.current?.stop();setPreviewState("idle");}},[previewVoice]);
  const playPreview=()=>{
    if(!previewHeadline||!previewVoice||document.hidden)return;
    previewSpeech.current?.stop();
    previewSpeech.current=createLocalNarration({text:previewHeadline,kind:"premium",rate:.94,volume:previewVolume,
      synth:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,onState:state=>{setPreviewState(state);if(state==="playing")onPreviewPlaying?.();},onActive:()=>{}});
    previewSpeech.current.start();
  };
  const [preview,setPreview]=useState(null);
  const audio=useRef(null);
  const motion=useMotion();
  const visibleChart=chart??preview;
  useEffect(()=>{
    if(!enabled||!motion)return;
    const controller=new AbortController();
    const {birth,time,timeUnknown,calendar,leap,gender,ziSect}=person;
    fetch("/api/saju",{method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,
      body:JSON.stringify({birth,time,timeUnknown,calendar,leap,gender,ziSect})})
      .then(response=>response.ok?response.json():null)
      .then(data=>{if(!controller.signal.aborted&&data?.ok)setPreview(data);})
      .catch(()=>{});
    return ()=>controller.abort();
  },[person,enabled,motion]);
  useEffect(()=>{
    const player=audio.current;
    if(!music||!enabled||!player)return;
    void player.play().catch(()=>{});
    return ()=>player.pause();
  },[music,enabled]);
  useEffect(()=>{if(audio.current)audio.current.volume=Math.min(.26,Math.max(0,volume*duck));},[volume,duck]);
  return <main className="premium-cinema" data-phase="preparation">
    <audio ref={audio} src={media+"music.mp3"} loop preload="none"/>
    <AnalysisWaitLoop kind="premium" enabled={enabled}/>
    {enabled&&motion&&visibleChart&&<Orbit counts={visibleChart.counts} animate={motion}/>}
    <div className="premium-cinema-copy">
      <p className="premium-brand">FORTUNE · 운명의 문</p>
      <h1>당신의 흐름을 살펴보고 있습니다</h1>
      <p role="status">{ready?"상담이 준비되었습니다.":preparedCount?`풀이는 ${preparedCount}개까지 준비됐어요. 끊김 없이 들으실 수 있도록 나머지 이야기도 준비하고 있어요.`:"출생 정보를 바탕으로 첫 이야기를 준비하고 있어요."}</p>
      {!ready&&<p className="premium-wait-note">{premiumWaitNotes[waitNote]}</p>}
      {!ready&&previewHeadline&&<aside aria-label={previewHeadlineOnly?"먼저 보는 풀이 자막":"먼저 보는 풀이"}>
        <p>{"\uBA3C\uC800 \uBCF4\uB294 \uD480\uC774"}</p><p>{previewHeadline}</p>
        {previewVoice&&<button type="button" className="secondary" disabled={previewState==="loading"}
          onClick={()=>{if(previewState==="playing"){previewSpeech.current?.stop();setPreviewState("idle");}else playPreview();}}>
          {previewState==="playing"?"\uBBF8\uB9AC \uB4E3\uAE30 \uC911\uC9C0":"\uCCAB \uD480\uC774 \uBBF8\uB9AC \uB4E3\uAE30"}</button>}
        {previewVoice&&previewState==="unavailable"&&<small role="status">{"\uC774 \uAE30\uAE30\uC5D0\uC11C\uB294 \uD55C\uAD6D\uC5B4 \uBBF8\uB9AC \uB4E3\uAE30\uB97C \uC7AC\uC0DD\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694."}</small>}
      </aside>}
      {!ready&&takingLonger&&<div className="premium-wait-actions">
        <p>작성에 시간이 더 걸리고 있어요. 대기를 멈춰도 같은 접수에서 결과를 확인할 수 있어요.</p>
        {onCancel&&<button type="button" className="secondary" onClick={onCancel}>대기 중단</button>}
      </div>}
      {ready&&<button className="primary" onClick={onReady}>상담 결과 보기</button>}
    </div>
  </main>;
}

function BirthChart({chart, motion}) {
  if (!chart) return null;
  return <div className="premium-chart">
    <div className="premium-pillars" aria-label="계산된 사주팔자">
      {pillars.map((label, i) => <div key={label} className="premium-pillar" data-known={Boolean(chart.pillars[i])} style={{"--pillar-index":i}}>
        <small>{label}</small><b>{chart.pillars[i]?.join("") || "미확정"}</b><span>{chart.rawPillars?.[i]}</span>
      </div>)}
    </div>
    {chart.timeUnknown && <p>출생시간 미상으로 확정할 수 없는 기둥과 대운은 표시하지 않습니다.</p>}
    <div className="premium-elements" data-motion={motion}>
      {motion&&<Orbit counts={chart.counts} animate={motion}/>}
      <dl aria-label="오행 개수">{elements.map(([label, color]) => <div key={label} style={{"--energy":color}}>
        <dt>{label}</dt><dd><meter min="0" max="8" value={chart.counts?.[label] ?? 0} aria-label={`${label} 개수`}/><b>{chart.counts?.[label] ?? 0}</b></dd>
      </div>)}</dl>
    </div>
    <p>오행 개수는 확인된 천간과 지지를 각각 한 번씩 셉니다. 사주의 강약을 나타내는 점수와는 다릅니다.</p>
    {chart.analysis&&<details className="premium-calculation-notes">
      <summary>명리 계산 근거 보기</summary>
      {chart.analysis.season&&<p>월령 {chart.analysis.season.branch} · 중심 지장간 {chart.analysis.season.mainStem}</p>}
      <p>일간 강약 · {chart.analysis.strength.reading}</p>
      {chart.analysis.strength.rootPlaces.length>0&&<p>일간과 같은 오행이 뿌리내린 자리 · {chart.analysis.strength.rootPlaces.join(" · ")}</p>}
      {chart.analysis.connections.length>0&&<p>합·충·형·파·해 · {chart.analysis.connections.map(item=>`${item.kind}(${item.places.join("·")})`).join(" / ")}</p>}
      {chart.analysis.stars.length>0&&<p>전통 신살 · {chart.analysis.stars.map(item=>`${item.kind}(${item.base} 기준 ${item.place})`).join(" / ")}</p>}
      {Object.values(chart.rules??{}).map(rule=><p key={rule}>{rule}</p>)}
    </details>}
  </div>;
}

const focusFields={wealth:"재물",career:"사업·사회적 성취",relationship:"가까운 인연",support:"귀인"};
const stamp=value=>value?.slice(0,16).replace("T"," ") ?? "";
function FocusPeriods({timing}){
  const entries=Object.entries(timing?.candidates??{}).filter(([,items])=>items.length);
  return <section className="chronicle-focus">
    <h3>분야별 주목할 시기</h3>
    {entries.length?<div className="premium-insight-grid">{entries.map(([field,items])=><section key={field}>
      <h4>{focusFields[field]}</h4>{items.map(item=><p key={item.key}>{item.key.startsWith("period")?"대운":"세운"} · {item.starts.slice(0,10)} ~ {item.endsAt.slice(0,10)} 전
        {item.fullAgeAtStart!=null&&` · 시작 시점 만 ${item.fullAgeAtStart}세`}
        {item.signal&&<small>계산 근거 · {item.signal.role}{item.signal.relations.length?` · ${[...new Set(item.signal.relations)].join("·")}`:" · 대운과 세운에서 확인된 합"}</small>}
        {item.cautions&&<small>변화가 커지는 관계도 함께 보입니다.</small>}
      </p>)}</section>)}</div>:<p>확인된 근거에서 따로 강조할 시기 후보가 없습니다.</p>}
    <small>{timing?.basis||"전통 명리 계산에 따른 정성적 해석입니다."}</small>
  </section>;
}

function TemperamentMap({chart}){
  if(!chart?.analysis)return null;
  const {season,daySeat,strength}=chart.analysis;
  return <section className="chronicle-temperament">
    <h3>내면의 기질 지도</h3>
    <div className="premium-insight-grid">
      <section><h4>나를 이루는 중심</h4><p>{chart.dayMaster?`${chart.dayMaster} 일간 · ${chart.dayElement}`:"일간 미확정"}</p></section>
      <section><h4>태어난 계절</h4><p>{season?`${season.branch} 월령 · ${season.element}`:"월령 미확정"}</p></section>
      <section><h4>가까운 관계에서 드러나는 결</h4><p>{daySeat?`${daySeat.branch} 일지 · ${daySeat.mainGod}`:"일지 미확정"}</p></section>
      <section><h4>중심 기운이 뿌리내린 자리</h4><p>{strength?.rootPlaces?.join("·")||"확인된 통근 없음"}</p></section>
    </div>
    <small>원국에서 확인된 항목을 펼쳐 보여주는 전통 명리 지도입니다.</small>
  </section>;
}

function DestinyTimeline({result,kind,brief}){
  const timing=result.timing??{};
  const entries=kind==="decade"?(timing.periods??result.charts?.[0]?.luck?.periods??[]):
    kind==="annual"?(timing.years??[]):(timing.months??[]);
  const keyAt=(entry,index)=>entry.key??`period${index+1}`;
  const [periodId,setPeriodId]=useState(null);
  const selected=entries.find((entry,i)=>keyAt(entry,i)===(periodId??timing.current))??entries[0];
  const index=entries.indexOf(selected);
  const label=entry=>entry.label??(entry.year?`${entry.year}년`:`${entry.startYear}–${entry.endYear}년`);
  const byKey=new Map(result.report.sections.map(section=>[section.key,section]));
  const read=(entry,i)=>{
    const section=byKey.get(keyAt(entry,i));
    return <section className="premium-period" key={keyAt(entry,i)} data-detail-key={!brief?section?.key:undefined}>
      <h3>{label(entry)}</h3>
      {entry.starts&&entry.endsAt&&<p>{stamp(entry.displayStarts??entry.starts)} ~ {stamp(entry.endsAt)} 전</p>}
      {entry.followingCycle&&<small>마지막 전망 구간 · {stamp(entry.followingCycle.starts)} ~ {stamp(entry.followingCycle.endsAt)} 전</small>}
      {entry.fullAgeAtStart!=null&&<small>시작 시점 만 {entry.fullAgeAtStart}세 · 명리식 {entry.startAge}세</small>}
      {entry.segments?.length>1&&<small>월운 교체 · {stamp(entry.segments[1].starts)}</small>}
      {section?.headline&&<h4>{section.headline}</h4>}
      {section&&(brief?readingBlocks(section.body).slice(0,2):readingBlocks(section.body)).map(({heading,body},j)=>
        <p key={j}>{heading&&<strong>{heading} · </strong>}{body}</p>)}
    </section>;
  };
  if(!entries.length){
    const range=timing.unknownLuck;
    return kind==="decade"?<section className="premium-period">
      <h3>출생시간 미상 · 대운 계산 범위</h3>
      {range&&<p>첫 대운 시작 추정 범위 · {range.firstStart.join(" ~ ")}</p>}
      <p>{range?"출생일의 시간대와 절입 경계를 표본으로 계산했습니다.":"현재 입력으로 첫 대운의 범위를 정하기 어렵습니다."}
        {" "}현재 대운과 정확한 교체 시각은 출생시간 확인이 필요합니다.</p>
    </section>:<p>표시할 시기 자료가 없습니다.</p>;
  }
  const rest=timing.transitionDays;
  const current=entries.find(entry=>entry.key===timing.current);
  const next=entries.find(entry=>entry.key===timing.next);
  return <div className="premium-life">
    {(kind==="decade"||kind==="annual")&&<>
      {kind==="decade"&&result.charts?.[0]?.luckDirection&&<p>대운 진행 · {result.charts[0].luckDirection}</p>}
      {kind==="annual"&&timing.periods?.find(entry=>entry.key===timing.current)&&
        <p className="premium-current-cycle"><b>현재 대운</b> · {timing.periods.find(entry=>entry.key===timing.current).ganZhi}</p>}
      {current&&<p className="premium-current-cycle"><b>현재 대운</b> · {stamp(current.starts)} ~ {stamp(current.endsAt)} 전
        {current.fullAgeAtStart!=null&&` · 시작 시점 만 ${current.fullAgeAtStart}세`}</p>}
      {next&&<p><b>다음 대운</b> · {stamp(next.starts)} 시작 · 만 {next.fullAgeAtStart}세</p>}
      {rest!=null&&<p>{rest===0?"다음 대운 예정일은 오늘입니다.":`다음 대운까지 ${rest.toLocaleString("ko-KR")}일 남았습니다.`}</p>}
    </>}
    <div className="premium-calendar" aria-label={kind==="decade"?"대운 기간 선택":kind==="annual"?"연도별 운세 선택":"월별 운세 선택"}>
      {entries.map((entry,i)=><button key={keyAt(entry,i)} onClick={()=>setPeriodId(keyAt(entry,i))} aria-pressed={i===index}>
        <b>{label(entry)}</b>{entry.key===timing.current&&<span>현재 대운</span>}
        {entry.fullAgeAtStart!=null&&<small> 만 {entry.fullAgeAtStart}세부터</small>}
        {kind==="annual"&&<small>{byKey.get(keyAt(entry,i))?.headline}</small>}
      </button>)}
    </div>
    {selected&&read(selected,index)}
    {timing.basis&&<small>{timing.basis}</small>}
  </div>;
}

export function PremiumReport({result, mobile, allowLan, finish, narration, retry}) {
  const storageKey=result.id?`fortune-chapter:${result.id}`:null;
  const [active, setActive] = useState(()=>{
    let saved;
    try{saved=storageKey&&sessionStorage.getItem(storageKey);}catch{}
    return preserveChapterSelection(saved,result);
  });
  const [printing,setPrinting]=useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const motion = useMotion();
  const article = useRef(null);

  const partial=result.partial===true;
  const printedPeriods=new Map(["periods","years","months"].flatMap(group=>(result.timing?.[group]??[]).map(entry=>[entry.key,entry])));
  const readyIds=readyChapterIds(result);
  const isReady=key=>readyIds.includes(key);
  const readyChapters=chronicleChapters.filter(({id})=>isReady(id));
  const activeKey=active??readyIds[0]??"summary";
  const chapter=chronicleChapters.findIndex(({id})=>id===activeKey);
  const {title,art,timeline}=chronicleChapters[chapter];
  const selected=chapterSections(result,activeKey);
  const lead=selected[0];
  const [conclusion,...rest]=readingBlocks(lead?.body??"");
  const summary=conclusion?.body;
  const adjacent=step=>readyChapters[readyChapters.findIndex(({id})=>id===activeKey)+step]?.id;
  useEffect(()=>{article.current?.scrollTo(0,0);},[activeKey]);
  useEffect(()=>{if(active===null&&readyIds.length)setActive(readyIds[0]);},[active,readyIds[0]]);
  useEffect(()=>{
    if(storageKey&&active)try{sessionStorage.setItem(storageKey,active);}catch{}
  },[active,storageKey]);
  useEffect(()=>{
    if(partial)return;
    const prepare=()=>flushSync(()=>setPrinting(true));
    const restore=()=>setPrinting(false);
    window.addEventListener("beforeprint",prepare);
    window.addEventListener("afterprint",restore);
    return ()=>{window.removeEventListener("beforeprint",prepare);window.removeEventListener("afterprint",restore);};
  },[partial]);
  return <main className="premium-report fortune-chronicle" data-detail={mobile?"full":"brief"}>
    <header className="premium-report-header"><p className="premium-brand">FORTUNE · 운명의 문</p><h1>{chronicleTitle}</h1>
      <small>{result.report.mode === "demo" ? "개발 테스트 예시 · AI 해석 없음" : "전통 명리 계산과 AI 해석을 활용한 참고 콘텐츠"}</small>
      {partial&&<p className="premium-pending" role="status">{readyChapters.length} / {chronicleChapters.length}장 열람 가능 · {result.failed?(result.failureMessage||"같은 접수에서 미완료 상담을 다시 받을 수 있습니다."):"나머지 상담을 작성하고 있습니다."}</p>}
    </header>
    <div className="premium-report-grid">
      <nav aria-label="운명서 목차">{chronicleChapters.map(({id,title},i) => <button key={id} disabled={!isReady(id)} aria-pressed={activeKey===id} onClick={() => setActive(id)}><small>{String(i+1).padStart(2,"0")}</small>{title}</button>)}</nav>
      <article ref={article} tabIndex={0} aria-label="운명서 본문" data-chapter-id={activeKey}>
        <div key={activeKey}>
        <section className={`premium-chapter-hero ${activeKey==="summary"?"chronicle-cover":""}`} key={activeKey} data-detail-key={mobile?lead?.key:undefined}>
          <img src={`/fortune-art/${art}`} alt=""/>
          <div><p className="premium-chapter-label">제{chapter+1}장{lead?.headline&&lead.headline!==title&&` · ${title}`}</p>
            <h2>{activeKey==="summary"&&result.displayName?`${result.displayName}님의 운명 연대기`:title}</h2>{lead?.headline&&lead.headline!==title&&!summary?.startsWith(lead.headline)&&<h3>{lead.headline}</h3>}{summary&&<p>{summary}</p>}
            {!isReady(activeKey)&&<p role="status">선택한 장을 다시 준비하고 있습니다.</p>}
          </div>
        </section>
        <div className="premium-reading-blocks">
          {(mobile?rest:rest.slice(0,2)).map(({heading,body},i)=><section className="premium-reading-section" key={i}>
            {heading&&<h3>{heading}</h3>}{reportParagraphs(body).map((paragraph,j)=><p key={j}>{paragraph}</p>)}
          </section>)}
          {selected.slice(1).map(section=><section className="premium-reading-section" key={section.key} data-detail-key={mobile?section.key:undefined}>
            <h3>{section.title}</h3>{section.headline&&section.headline!==section.title&&<h4>{section.headline}</h4>}
            {(mobile?readingBlocks(section.body):readingBlocks(section.body).slice(0,1)).map(({heading,body},i)=>
              <p key={i}>{heading&&<strong>{heading} · </strong>}{body}</p>)}
          </section>)}
        </div>
        {isReady(activeKey)&&timeline&&(timeline==="highlights"?<FocusPeriods timing={result.timing}/>:
          <DestinyTimeline result={result} kind={timeline} brief={!mobile}/>)}
        {activeKey==="summary"&&<TemperamentMap chart={result.charts?.[0]}/>}
        {activeKey==="closing"&&result.charts?.[0]?.dayElement&&<section className="premium-period">
          <h3>운명을 떠올리는 상징</h3>
          <p>{({목:"돋아나는 새잎",화:"은은한 불빛",토:"단단한 땅",금:"맑은 금속",수:"고요히 흐르는 물"})[result.charts[0].dayElement]}</p>
          <small>태어난 날의 중심 오행 {result.charts[0].dayElement}에서 가져온 상징입니다.</small>
        </section>}
        {activeKey==="summary"&&<details className="premium-detail"><summary>분석 근거 보기</summary><BirthChart chart={result.charts?.[0]} motion={motion}/></details>}
        </div>
      </article>
    </div>
    {printing&&<div className="premium-print">
      <h1>프리미엄 종합사주 · {chronicleTitle}</h1>
      {result.charts?.[0] && <section><h2>전통 명리 계산</h2>
        <p>{pillars.map((label,i) => `${label} ${result.charts[0].pillars[i]?.join("") || "미확정"}`).join(" · ")}</p>
        <p>{elements.map(([label]) => `${label} ${result.charts[0].counts?.[label] ?? 0}`).join(" · ")}</p>
      </section>}
      {chronicleChapters.map(({id,title,timeline})=><section key={id}><h2>{title}</h2>
        {[...chapterSections(result,id),...result.report.sections.filter(section=>
          (timeline==="decade"&&/^period\d+$/u.test(section.key))||(timeline==="annual"&&/^year\d+$/u.test(section.key))||
          (timeline==="monthly"&&/^month\d+$/u.test(section.key)))].map(section=><section className="chronicle-print-section" key={section.key} data-detail-key={section.key}>
          <h3>{section.title}</h3>
          {printedPeriods.has(section.key)&&(()=>{
            const entry=printedPeriods.get(section.key);
            return <p>{stamp(entry.displayStarts??entry.starts)} ~ {stamp(entry.endsAt)} 전
              {entry.fullAgeAtStart!=null&&` · 시작 시점 만 ${entry.fullAgeAtStart}세`}
              {entry.segments?.length>1&&` · 월운 교체 ${stamp(entry.segments[1].starts)}`}</p>;
          })()}
          {readingBlocks(section.body).map(({heading,body},i)=><div key={i}>{heading&&<h4>{heading}</h4>}<p>{body}</p></div>)}
        </section>)}</section>)}
    </div>}
    <footer className="premium-report-actions">
      <div className="premium-chapter-controls">
        <button className="secondary" disabled={!adjacent(-1)} onClick={()=>setActive(adjacent(-1))}>이전 이야기</button>
        <button className="primary" disabled={!adjacent(1)} onClick={()=>setActive(adjacent(1))}>다음 이야기</button>
      </div>
      {partial?(result.failed&&<button className="primary" onClick={retry}>미완료 상담 다시 받기</button>):mobile ? <button className="primary" onClick={() => window.print()}>PDF 저장 / 인쇄</button> : <>
        <button className="secondary" onClick={finish}>처음으로</button>
        <ResultNarrationControls narration={narration}/>
        <button className="primary" onClick={() => setQrOpen(true)}>휴대폰으로 받기</button>
      </>}
    </footer>
    {qrOpen && <ReportQrDialog result={result} allowLan={allowLan} close={() => setQrOpen(false)}/>}
  </main>;
}
