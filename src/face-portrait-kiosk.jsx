import React,{useEffect,useState} from "react";
import {createPortal} from "react-dom";
import {portraitTracks,thermalSize,thermalTone} from "./face-portrait-session.js";
import {faceDigestForReport} from "./face-stage-reading.js";
import "./face-portrait-kiosk.css";

const tracksFor=new WeakMap();
let engine=null;
function landmarker(){
  engine??=(async()=>{
    const {FilesetResolver,FaceLandmarker}=await import("@mediapipe/tasks-vision");
    const files=await FilesetResolver.forVisionTasks("/vision/wasm");
    return FaceLandmarker.createFromOptions(files,{runningMode:"IMAGE",numFaces:2,baseOptions:{modelAssetPath:"/vision/face.task",delegate:"CPU"}});
  })().catch(()=>null);
  return engine;
}
function landmarksOn(portrait){
  if(tracksFor.has(portrait))return tracksFor.get(portrait);
  const work=(async()=>{
    const tracker=await landmarker();
    if(!tracker)return null;
    const image=new Image();image.src=portrait.aiPortrait;
    try{
      await image.decode();
      const found=tracker.detect(image);
      return found.faceLandmarks?.length===1?portraitTracks(found.faceLandmarks[0]):null;
    }finally{image.removeAttribute("src");}
  })().catch(()=>null);
  tracksFor.set(portrait,work);
  return work;
}
export function KioskAiPortrait({portrait,regions=[]}){
  const [marks,setMarks]=useState(null),[status,setStatus]=useState("checking");
  useEffect(()=>{
    let active=true;
    setMarks(null);setStatus("checking");
    landmarksOn(portrait).then(value=>{if(active){setMarks(value);setStatus(value?"ready":"unconfirmed");}});
    return()=>{active=false;};
  },[portrait]);
  const shown=marks?regions.flatMap(region=>marks[region]??[]):[];
  return <div className="fortune-ai-portrait" data-marker-state={status}>
    <div className="fortune-ai-portrait-image">
      <img src={portrait.aiPortrait} alt="실제 촬영으로 제작한 나의 AI 흑백 초상" width="1024" height="1024"/>
      {shown.length>0&&<svg className="fortune-ai-portrait-mark" viewBox="0 0 1000 1000" aria-hidden="true">
        {shown.map((points,i)=><polyline key={i} points={points}/>)}
      </svg>}
    </div>
    {status==="unconfirmed"&&regions.length>0&&<small>초상에서 정확한 부위를 확인하지 못해 표시를 생략합니다.</small>}
  </div>;
}
async function thermalRaster(src,size){
  const im=new Image();im.src=src;
  const canvas=document.createElement("canvas");
  try{
    await im.decode();
    if(!im.naturalWidth||!im.naturalHeight)throw new Error("portrait_image_missing");
    canvas.width=size.dots;canvas.height=Math.round(size.dots*im.naturalHeight/im.naturalWidth);
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    if(!ctx)throw Error("portrait_canvas_unavailable");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingQuality="high";ctx.drawImage(im,0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    ctx.putImageData(new ImageData(thermalTone(pixels.data),canvas.width,canvas.height),0,0);
    return canvas.toDataURL("image/png");
  }finally{canvas.width=canvas.height=0;im.removeAttribute("src");}
}
export function KioskPortraitReceipt({portrait,sections,report}){
  const [width,setWidth]=useState(80),[job,setJob]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  useEffect(()=>{
    if(!job)return;
    let frame;
    const clear=()=>{delete document.body.dataset.fortunePortraitPrint;setJob(null);setBusy(false);};
    const printing=()=>{
      if(document.body.dataset.fortunePortraitPrint)return;
      document.body.dataset.fortunePortraitPrint="1";
      frame=requestAnimationFrame(()=>{try{window.print();}catch{setError("인쇄 창을 열지 못했습니다.");clear();}});
    };
    const image=document.getElementById("fortune-receipt-raster");
    if(image?.complete&&image.naturalWidth)printing();
    else if(image)image.addEventListener("load",printing,{once:true});
    const fail=()=>{setError("인쇄용 초상을 표시하지 못했습니다.");clear();};
    image?.addEventListener("error",fail,{once:true});
    window.addEventListener("afterprint",clear);
    return()=>{cancelAnimationFrame(frame);delete document.body.dataset.fortunePortraitPrint;image?.removeEventListener("load",printing);
      image?.removeEventListener("error",fail);window.removeEventListener("afterprint",clear);};
  },[job]);
  const begin=async()=>{
    if(busy||!portrait?.aiPortrait)return;
    setError("");setBusy(true);
    try{
      const size=thermalSize(width);
      const png=await thermalRaster(portrait.aiPortrait,size);
      const digest=faceDigestForReport(report??{sections});
      setJob({size,png,summary:String(digest.headline??"").slice(0,110),cards:(digest.cards??[]).slice(0,3)});
    }catch{setBusy(false);setError("인쇄용 초상을 준비하지 못했습니다. 다시 시도해 주세요.");}
  };
  return <>
    <div className="fortune-kiosk-portrait-receipt">
      <label>영수증 용지 <select value={width} onChange={e=>setWidth(Number(e.target.value))} disabled={busy}>
        <option value="80">80mm</option><option value="58">58mm</option>
      </select></label>
      <button type="button" className="photo-secondary" disabled={busy} onClick={begin}>{busy?"인쇄 준비 중…":"초상과 풀이 인쇄"}</button>
      {error&&<p role="alert">{error}</p>}
    </div>
    {job&&createPortal(<article id="fortune-portrait-receipt" style={{"--fortune-receipt-width":job.size.area+"mm"}}>
      <h1>FORTUNE</h1><p>나의 관상 이야기</p>
      <img id="fortune-receipt-raster" src={job.png} alt="상담 화면에서 본 동일한 흑백 초상"/>
      {job.summary&&<p>{job.summary}</p>}
      {job.cards.map((card,index)=><section key={card.id??index}><h2>{card.title}</h2>
        {card.interpretation&&<p>{Array.from(String(card.interpretation)).slice(0,110).join("")}</p>}
      </section>)}
      <small>전통문화 기반 오락 콘텐츠</small>
    </article>,document.body)}
  </>;
}
