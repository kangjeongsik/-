import { ResultNarrationControls } from "./result-narration";
import React, {useEffect, useRef, useState} from "react";
import {ReportQrDialog} from "./report-qr";
import {reportParagraphs} from "./report-pagination";
import {DetailContents} from "./detail-contents";
import "./couple.css";

export const elementColors={목:"#8addaa",화:"#ff8f9c",토:"#e8bb7b",금:"#e9e3d8",수:"#8abcf9"};
const readingGroups=[
  ["overview","두 사람의 바탕",["summary","first","second","attraction","elements","strengths"]],
  ["dialogue","마음과 대화",["emotion","communication","conflict","recovery"]],
  ["together","함께하는 미래",["marriage","economy","advice","story"]]
];
const disclaimer="전통 명리를 바탕으로 두 사람의 관계를 돌아보는 오락 및 참고용 콘텐츠입니다.";

function drawCertificate(canvas, certificate){
  const {names,date,elements,line,relationship}=certificate;
  const ctx=canvas.getContext("2d");
  const gold=ctx.createLinearGradient(0,0,850,1200);
  gold.addColorStop(0,"#8e5f3f");
  gold.addColorStop(.38,"#ffe2a3");
  gold.addColorStop(.62,"#b57e51");
  gold.addColorStop(1,"#fff0bb");
  const background=ctx.createRadialGradient(540,450,10,540,450,790);
  background.addColorStop(0,"#4b243e");
  background.addColorStop(1,"#100a1b");
  ctx.fillStyle=background;
  ctx.fillRect(0,0,1080,1350);
  ctx.save();
  ctx.fillStyle="#ffe6bc";
  for(let i=0;i<100;i++){
    ctx.globalAlpha=.08+(i%7)*.037;
    ctx.beginPath();
    ctx.arc(85+(i*173)%913,90+(i*257)%1150,i%8===0?2.5:1,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle=gold;
  ctx.lineWidth=2;
  ctx.strokeRect(43,43,994,1264);
  ctx.strokeRect(59,59,962,1232);
  ctx.save();
  ctx.globalAlpha=.36;
  for(const x of [76,1004]){
    for(const y of [76,1274]){
      ctx.beginPath();
      ctx.moveTo(x,y-14);
      ctx.lineTo(x+14,y);
      ctx.lineTo(x,y+14);
      ctx.lineTo(x-14,y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.ellipse(540,524,302,91,-.2,0,Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(540,524,292,116,.18,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign="center";
  ctx.fillStyle=gold;
  ctx.font='30px "Malgun Gothic", sans-serif';
  ctx.fillText("FORTUNE · 운명의 문",540,166);
  ctx.font='bold 78px "Batang", serif';
  ctx.fillText("우리의 인연 증서",540,294);
  ctx.beginPath();
  ctx.moveTo(330,524);
  ctx.bezierCurveTo(465,322,623,727,750,524);
  ctx.stroke();
  [330,750].forEach((x,i)=>{
    const color=elementColors[elements[i]]||"#ffdfb5";
    const glow=ctx.createRadialGradient(x,524,8,x,524,100);
    glow.addColorStop(0,color);
    glow.addColorStop(1,"transparent");
    ctx.fillStyle=glow;
    ctx.fillRect(x-100,424,200,200);
    ctx.fillStyle="#fff7e7";
    ctx.font='50px "Batang", serif';
    ctx.fillText(elements[i]||"✧",x,542);
  });
  ctx.fillStyle="#fff3df";
  ctx.font='bold 56px "Malgun Gothic", sans-serif';
  ctx.fillText(names[0],540,730,880);
  ctx.fillStyle=gold;
  ctx.fillText("&",540,805);
  ctx.fillStyle="#fff3df";
  ctx.fillText(names[1],540,880,880);
  ctx.font='36px "Malgun Gothic", sans-serif';
  let row="", y=1000;
  for(const word of line.split(" ")){
    const next=row?row+" "+word:word;
    if(ctx.measureText(next).width>810){ctx.fillText(row,540,y);row=word;y+=54;}
    else row=next;
  }
  ctx.fillText(row,540,y);
  ctx.fillStyle=gold;
  ctx.font='30px "Malgun Gothic", sans-serif';
  ctx.fillText(date,540,1180);
  elements.forEach((element,i)=>{
    const x=450+i*180;
    ctx.strokeStyle=elementColors[element]||"#e1c198";
    ctx.beginPath();ctx.arc(x,1171,15,0,Math.PI*2);ctx.stroke();
  });
  ctx.font='24px "Malgun Gothic", sans-serif';
  ctx.fillText(relationship?`${relationship} · 두 사람의 중심 오행`:"두 사람의 중심 오행으로 엮은 기념 이미지",540,1240);
}

export function Certificate({certificate}){
  const canvas=useRef(null);
  const [error,setError]=useState("");
  useEffect(()=>{drawCertificate(canvas.current,certificate);},[certificate]);
  function save(){
    setError("");
    canvas.current.toBlob(async blob=>{
      if(!blob){setError("이미지를 준비하지 못했습니다. 다시 시도해 주세요.");return;}
      const file=new File([blob],"FORTUNE-인연증서.png",{type:blob.type});
      try{
        if(navigator.canShare?.({files:[file]})){
          await navigator.share({files:[file],title:"FORTUNE · 우리의 인연 증서"});
          return;
        }
      }catch(error){
        if(error.name==="AbortError")return;
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.download=file.name;
      link.href=url;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    },"image/png");
  }
  return <figure className="couple-certificate">
    <canvas ref={canvas} width={1080} height={1350} role="img" aria-label={`우리의 인연 증서. ${certificate.names.join(" 그리고 ")}. ${certificate.line} ${certificate.date}. FORTUNE 운명의 문 기념용 콘텐츠.`}/>
    <button className="couple-button" onClick={save}>인연 증서 저장 · 공유</button>
    {error&&<p role="alert">{error}</p>}
  </figure>;
}

function Comparison({charts,names,comparison}){
  return <section className="couple-comparison">
    <h2>두 사람의 오행</h2>
    <div className="couple-pair">{charts.map((chart,i)=><article key={i}>
      <h3>{names[i]}</h3>
      <div className="couple-pillars">{chart.pillars.map((pillar,index)=><span key={index}>{["년주","월주","일주","시주"][index]} <b>{pillar?.join("")||"미확정"}</b></span>)}</div>
      {Object.entries(elementColors).map(([key,color])=><div className="couple-meter" key={key}><b>{key}</b><meter min="0" max="8" value={chart.counts[key]} aria-label={key} style={{"--element":color}}/><span>{chart.counts[key]}</span></div>)}
      {chart.timeUnknown&&<p>출생시간 미상 · 확정 가능한 기둥만 집계했습니다.</p>}
    </article>)}</div>
    <p>{comparison.relationship} 생과 극은 전통 명리에서 기운이 서로 돕거나 조절하는 관계를 뜻합니다.</p>
    {comparison.daySeat?.relations&&<div className="couple-connection">
      <span>{names[0]} <b>{comparison.daySeat.branches[0]}</b></span>
      <span aria-hidden="true">✦ ━ ✦</span>
      <span>{names[1]} <b>{comparison.daySeat.branches[1]}</b></span>
      <p>일지 관계 · {comparison.daySeat.relations.join(" · ")||(comparison.daySeat.same?"같은 일지":"해당 합·충·형·파·해 없음")}
        {comparison.dayStemCombination&&" · 일간 천간합"}</p>
    </div>}
    <p>두 사람에게 함께 보이는 오행 <strong>{comparison.shared.join(" · ")||"없음"}</strong></p>
    <p>한 사람의 확정된 원국에서만 보이는 오행 <strong>{names.map((name,i)=>`${name} · ${comparison.distinct[i].join(" · ")||"없음"}`).join(" / ")}</strong></p>
  </section>;
}

export function CoupleResult({result,mobile,allowLan,finish,narration}){
  const [tab,setTab]=useState("overview");
  const [mobileDetail,setMobileDetail]=useState(false);
  const [qr,setQr]=useState(false);
  const certificateDialog=useRef(null);
  const {certificate,report,comparison,charts}=result;
  const group=readingGroups.find(([key])=>key===tab);
  const assigned=new Set([...readingGroups.flatMap(([, ,keys])=>keys),"activities"]);
  const chapters=report?.sections.filter(({key})=>group?.[2].includes(key)||(tab==="together"&&!assigned.has(key)))??[];
  const options=[...readingGroups.map(([key,title])=>[key,title]),["compare","오행 비교"],["certificate","인연 증서"]];
  return <main className={`couple-stage couple-result ${mobile?"couple-mobile":""}`}>
    <header className="couple-result-header">
      <span className="couple-brand">FORTUNE · 운명의 문</span>
      <h1>{certificate.names.join(" · ")}</h1>
      <p>{mobile?"우리의 인연 증서":[result.relationshipType,"인연 이야기"].filter(Boolean).join(" · ")}</p>
      {!mobile&&report.mode==="demo"&&<small>개발 테스트 · AI 해석 없음</small>}
    </header>
    {mobile?<>
      {report&&<nav className="couple-mobile-tabs" aria-label="모바일 결과 선택">
        <button type="button" aria-pressed={!mobileDetail} onClick={()=>setMobileDetail(false)}>금박 증서</button>
        <button type="button" aria-pressed={mobileDetail} onClick={()=>setMobileDetail(true)}>상담 전문</button>
      </nav>}
      {mobileDetail&&report?<div className="couple-mobile-detail">
        <h1 className="report-print-title">커플 애정궁합 상세 리포트</h1>
        <DetailContents sections={report.sections}/>
        {report.sections.map(({key,title,body})=><article className="couple-chapter" key={key} id={"detail-"+key} data-detail-key={key} tabIndex={-1}>
          <h2>{title}</h2>{reportParagraphs(body).map((paragraph,i)=><p key={i}>{paragraph}</p>)}
        </article>)}
        <button className="couple-detail-print" type="button" onClick={()=>window.print()}>상담 전문 PDF 저장 / 인쇄</button>
      </div>:<>
        <Certificate certificate={certificate}/><p><button type="button" onClick={()=>certificateDialog.current?.showModal()}>증서 크게 보기</button></p>
        <dialog ref={certificateDialog}><Certificate certificate={certificate}/><form method="dialog"><button>닫기</button></form></dialog>
      </>}
    </>:<>
      <div className="couple-reader">
        <nav aria-label="인연 이야기 목차">{options.map(([key,title])=><button key={key} onClick={()=>setTab(key)} aria-current={tab===key?"page":undefined}>{title}</button>)}</nav>
        <div className="couple-reader-content" key={tab} tabIndex={0} aria-label="인연 이야기 본문">
          {tab==="compare"&&<>
            <Comparison charts={charts} names={certificate.names} comparison={comparison}/>
            {report.sections.filter(({key})=>key==="activities").map(section=><section className="couple-chapter" key={section.key}>
              <h2>{section.title}</h2><div className="couple-traits">{reportParagraphs(section.body).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</div>
            </section>)}
          </>}
          {chapters.map(section=><article className={`couple-chapter ${section.key==="summary"?"couple-core":""}`} key={section.key}><h2>{section.title}</h2>{reportParagraphs(section.body).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</article>)}
          {tab==="certificate"&&<>
            <button type="button" onClick={()=>certificateDialog.current.showModal()}>증서 크게 보기</button>
            <Certificate certificate={certificate}/>
            <dialog ref={certificateDialog} className="couple-certificate-dialog" aria-label="인연 증서 크게 보기">
              <Certificate certificate={certificate}/>
              <form method="dialog"><button type="submit">닫기</button></form>
            </dialog>
          </>}
        </div>
      </div>
      <footer className="couple-actions">
        <ResultNarrationControls narration={narration}/>
        <button className="couple-button" onClick={()=>setQr(true)}>증서 QR 받기</button>
        <button onClick={finish}>체험 마치기</button>
      </footer>
      {qr&&<ReportQrDialog result={result} allowLan={allowLan} close={()=>setQr(false)} certificate/>}
    </>}
    <p className="couple-disclaimer">{mobile?"두 사람의 체험을 기념하는 디지털 이미지입니다.":disclaimer}</p>
  </main>;
}
