import {jsPDF} from "jspdf";
import {reportParagraphs} from "./report-pagination";
import {mobileReportStory} from "./mobile-report-story.js";
import {photoReportMetadata} from "./photo-report-metadata.js";
import {palmNames} from "./palm-feature-reading.js";
import {palmLineNarratives} from "./palm-line-story.js";
import {photoPlainReading} from "./photo-plain-reading";
import {faceDigestForReport} from "./face-stage-reading.js";
import {photoReportVersion} from "./photo-culture";
import {photoSources} from "./photo-knowledge";
import {compactPremium,compactTimeline} from "./premium-compact";

function loadImage(source){
  if(!source)return Promise.resolve(null);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>resolve(null);
    image.src=source;
  });
}

// Canvas uses the phone's Korean fonts without embedding a large font file.
export async function saveMobileReport({result,title,cover,created,returnBlob=false}){
  await document.fonts?.ready;
  const doc=new jsPDF({unit:"mm",format:"a4",compress:true});
  doc.setProperties({title});
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1527;
  const context=canvas.getContext("2d",{alpha:false});
  if(!context)throw Error("pdf_canvas_unavailable");
  const margin=62,lineHeight=40,width=canvas.width-2*margin;
  const font=(size,weight)=>context.font=weight+" "+size+"px system-ui, sans-serif";
  let y=0,page=0;
  function start(){
    context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);
    context.fillStyle="#43321b";font(23,700);context.fillText("FORTUNE",margin,57);
    y=103;
  }
  function commit(){
    context.fillStyle="#554a3b";font(20,400);context.fillText(String(++page),margin,canvas.height-30);
    if(page>1)doc.addPage();
    doc.addImage(canvas.toDataURL("image/jpeg",.82),"JPEG",0,0,210,297,undefined,"FAST");
  }
  function room(height){
    if(y+height>canvas.height-75){commit();start();}
  }
  function text(value,{size=27,weight=400,after=12}={}){
    if(!value)return;
    const lineSize=Math.max(lineHeight,size+10);
    for(const block of String(value).split("\n")){
      font(size,weight);
      let line="";
      for(const char of block){
        if(line&&context.measureText(line+char).width>width){
          room(lineSize);font(size,weight);context.fillStyle="#251f19";
          context.fillText(line,margin,y);y+=lineSize;line="";
        }
        line+=char;
      }
      room(lineSize);font(size,weight);context.fillStyle="#251f19";
      context.fillText(line,margin,y);y+=lineSize;
    }
    y+=after;
  }
  function picture(image,x,top,maxWidth,maxHeight){
    const iw=image?.naturalWidth??image?.width,ih=image?.naturalHeight??image?.height;
    if(!iw||!ih)return;
    const scale=Math.min(maxWidth/iw,maxHeight/ih);
    context.drawImage(image,x+(maxWidth-iw*scale)/2,top,iw*scale,ih*scale);
  }
  start();
  text(title,{size:43,weight:700});
  text(created,{size:23});
  const photo=result.type==="face"||result.type==="palm";
  const {sections,question,overview}=mobileReportStory(result);
  if(photo&&result.report?.mode!=="ai")text("샘플 · 실제 촬영 및 분석 결과가 아닙니다.");
  if(result.type==="face"&&result.report?.schemaVersion===photoReportVersion){
    const {headline,cards}=faceDigestForReport(result.report);
    const observationFirst=result.report.faceDigest?.flow==="observation-first-v2";
    const structured=observationFirst||result.report.faceDigest?.flow==="symbol-first-v1";
    if(cards.length){
      text("오늘의 한 줄",{size:30,weight:700,after:2});
      text(headline,{size:25,after:13});
    }
    for(const card of cards){
      text(card.title,{size:29,weight:700,after:1});
      if(structured&&card.meaning){
        if(!observationFirst)text(card.meaning,{size:24,after:1});
        text("사진에서 보이는 모습  "+card.basis,{size:21,after:1});
        if(observationFirst)text(card.meaning,{size:24,after:1});
      }
      text(card.interpretation,{size:24,after:1});
      if(card.practice)text("생활에 옮기면  "+card.practice,{size:23,after:structured?14:1});
      if(card.basis&&!(structured&&card.meaning))text("풀이에 참고한 부위  "+card.basis,{size:21,after:14});
    }
    if(!cards.length||(!structured&&result.report.faceDigest?.edition==="mirror-v1")){
      if(!cards.length)text("AI 상담 대본이 준비되지 않아 사진 관찰과 전통 해설을 담았습니다.",{size:23,after:12});
      for(const section of result.report.sections.filter(section=>section.visibility==="visible")){
        text(section.title,{size:29,weight:700,after:2});
        text(section.observation,{size:23,after:1});
        text(section.body,{size:22,after:13});
      }
    }
    text("사진에서 확인한 모양을 옛 관상에 빗댄 오락용 풀이입니다.",{size:21});
    commit();
    if(Date.parse(result.expiresAt)<=Date.now())throw Error("result_expired");
    if(returnBlob)return doc.output("blob");
    doc.save("FORTUNE-"+title.replaceAll(" ","-")+".pdf");
    return;
  }
  const preview=await loadImage(cover);
  if(preview){picture(preview,margin,y,width,220);y+=246;}
  const certificate=document.querySelector(".mobile-reader .couple-certificate canvas");
  if(certificate){room(480);picture(certificate,margin,y,width,440);y+=468;}
  if(result.type==="tarot"&&question)text([result.topic,question].filter(Boolean).join(" · "));
  const cards=Array.from(document.querySelectorAll(".mobile-reader-cards img"));
  if(cards.length){
    room(224);
    cards.forEach((card,index)=>picture(card,margin+index*width/cards.length,y,width/cards.length,205));
    y+=224;
    text(result.cards.map(card=>[card.position,card.name,card.reversed?"역방향":"정방향"].filter(Boolean).join(" ")).join(" · "));
  }
  text(result.annualBasis);
  if(result.type!=="tarot")text(question&&[result.topic,question].filter(Boolean).join(" · "));
  for(const [label,value] of overview)text(label+" · "+value);
  const plainPhoto=photo&&result.report?.schemaVersion===photoReportVersion;
  if(plainPhoto){
    text("한눈에 보는 풀이",{size:33,weight:700});
    if(result.type==="palm"&&result.report.mode==="ai"&&!result.scenario){
      const {detail,synthesis}=palmLineNarratives(result.report.sections,result.report.palmReading);
      for(const {key,feature,application,evidence} of detail.filter(d=>d.feature)){
        room(185);
        text(palmNames[key]+" · "+feature.answer,{size:29,weight:700});
        text(feature.why+" "+feature.contrast);
        text(application);
        text("풀이에 참고한 모습 · "+evidence,{size:22});
      }
      if(synthesis){
        text("두 선을 함께 보면",{size:28,weight:700});
        text(synthesis.meaning);
        text(synthesis.question);
      }
      const unknown=detail.filter(d=>!d.feature);
      if(unknown.length)text("이번 사진에서 확인되지 않아 풀이하지 않은 선 · "+unknown.map(d=>palmNames[d.key]).join(", "),{size:22});
    }else{
      const reading=photoPlainReading(result.type,result.report.sections);
      if(!reading.length)text("사진에서 뚜렷하게 확인된 부분이 적어, 보이지 않는 모양까지 짐작해 풀이하지 않았어요.");
      for(const topic of reading){
        room(175);
        text(topic.label,{size:30,weight:700});
        text("사진에서 본 모습  "+topic.evidence.map(item=>item.text).join(" "));
        text("옛 풀이로 보면  "+topic.symbol+" "+topic.answer);
        text("내 생활에 빗대면  "+topic.example);
      }
    }
  }
  const consultation=photo&&!plainPhoto?photoReportMetadata(result.type,result.report,result.id):null;
  if(consultation){
    text("명인 상담 핵심",{size:31,weight:700});
    text(consultation.takeaway);
  }
  const compact=compactPremium(result);
  if(!plainPhoto)for(const [index,section] of sections.entries()){
    room(126);
    text((compact?String(index+1).padStart(2,"0")+" · ":"")+section.title,{size:31,weight:700,after:7});
    if(compact)text(section.headline,{weight:700});
    text(section.observation);
    if(photo)text(section.glossary,{weight:700});
    if(typeof section.body==="string")for(const paragraph of reportParagraphs(section.body))text(paragraph);
  }
  if(consultation?.sources?.length){
    room(126);
    text("전통 문헌",{size:31,weight:700});
    for(const {source,term,locator} of consultation.sources)
      text(term+" · "+(photoSources[source]?.title??"")+" "+locator,{size:23,after:4});
  }
  const charts=result.charts??[result.saju,result.person1?.saju,result.person2?.saju].filter(Boolean);
  const timing=compactTimeline(result);
  for(const [name,timeline] of [["대운",timing?.periods??charts[0]?.luck?.periods],
    ["연도별 운세",timing?.years],["월별 운세",timing?.months]]){
    if(!timeline?.length)continue;
    room(126);
    text(name,{weight:700});
    for(const entry of timeline){
      const label=entry.label??entry.year??[entry.startYear,entry.endYear].filter(Boolean).join("–");
      text([label,entry.ganZhi,entry.theme].filter(Boolean).join(" · "),{after:3});
    }
  }
  for(const chart of charts)if(chart.counts)
    text("오행 분포 · "+Object.entries(chart.counts).map(([key,count])=>key+" "+count).join(" / "));
  if(photo)text("전통문화에 기반한 오락용 콘텐츠입니다. 외모나 손금으로 실제 성격, 건강, 수명, 재산, 능력 또는 미래를 판단할 수 없습니다.");
  commit();
  if(Date.parse(result.expiresAt)<=Date.now())throw Error("result_expired");
  if(returnBlob)return doc.output("blob");
  doc.save("FORTUNE-"+title.replaceAll(" ","-")+".pdf");
}
