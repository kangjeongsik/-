import React,{useEffect,useRef,useState} from "react";
import {pickClosestFace,readEventFace} from "./face-event-match.js";
import "./face-event-preview.css";
import {FaceEventMorph} from "./face-event-morph.jsx";
const types=["image/jpeg","image/png","image/webp"];
const accept=types.join(",");
const maxSize=8*1024*1024;
const valid=f=>Boolean(f&&types.includes(f.type)&&f.size>0&&f.size<=maxSize);
function decode(url){
 const image=new Image();image.src=url;
 return image.decode().then(()=>{if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>32000000)throw Error("badImage");return image;});
}
function label(file){return file.name.replace(/\.[^.]+$/u,"").slice(0,45)||"행사 인물";}
export function FaceEventControl({detect=readEventFace}={}){
 const [active,setActive]=useState(false);
 return <section className="face-event-entry" aria-label="무료 이벤트 설정">
   <h2>친구 초대 무료 이벤트</h2>
   <label><input type="checkbox" checked={active} onChange={event=>setActive(event.target.checked)}/> 이벤트용 닮은꼴 사진</label>
   <p>참가자와 보호자 동의가 확인된 친구만 촬영합니다. 일반 상담·결제·QR에는 연결되지 않습니다.</p>
   {active&&<FaceEventDialog detect={detect} dismiss={()=>setActive(false)}/>}
 </section>;
}
function FaceEventDialog({detect,dismiss}){
 const dialog=useRef(null),title=useRef(null),video=useRef(null),streamRef=useRef(null),alive=useRef(true);
 const allUrls=useRef(new Set()),refs=useRef([]),epoch=useRef(0),refEpoch=useRef(0),guestUrl=useRef(null),guestPicking=useRef(false);
 const [catalog,setCatalog]=useState([]),[result,setResult]=useState(null),[phase,setPhase]=useState("reading"),[notice,setNotice]=useState("");
 const [importing,setImporting]=useState(false),[working,setWorking]=useState(false),[camera,setCamera]=useState(false);
 const [tip,setTip]=useState(false);
 const make=blob=>{const url=URL.createObjectURL(blob);allUrls.current.add(url);return url;};
 const drop=url=>{if(url&&allUrls.current.delete(url))URL.revokeObjectURL(url);};
 function stopCamera(){streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;if(video.current)video.current.srcObject=null;setCamera(false);}
 function clearGuest(){epoch.current++;stopCamera();drop(guestUrl.current);guestUrl.current=null;setResult(null);setPhase("reading");setWorking(false);}
 useEffect(()=>{
  alive.current=true;const el=dialog.current;el.showModal();title.current?.focus();
  const hide=()=>{if(document.hidden&&!guestPicking.current){clearGuest();}};
  const exit=()=>{clearGuest();dismiss();};
  document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",exit);
  return ()=>{
   alive.current=false;epoch.current++;refEpoch.current++;streamRef.current?.getTracks().forEach(t=>t.stop());
   streamRef.current=null;for(const url of allUrls.current)URL.revokeObjectURL(url);
   allUrls.current.clear();refs.current=[];guestUrl.current=null;
   document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",exit);if(el.open)el.close();
  };
 },[]);
 useEffect(()=>{
  if(!result)return;
  const t=setTimeout(clearGuest,45000);return()=>clearTimeout(t);
 },[result]);
 useEffect(()=>{
  if(!result||phase==="reveal")return;
  const timer=setTimeout(()=>setPhase(phase==="reading"?"question":"reveal"),phase==="reading"?4600:1600);
  return()=>clearTimeout(timer);
 },[result,phase]);
 async function importPeople(e){
  const files=[...e.currentTarget.files].slice(0,12);e.currentTarget.value="";
  if(!files.length)return;
  clearGuest();setImporting(true);setNotice("");
  const token=++refEpoch.current,good=[];
  for(const file of files){
   if(!alive.current||refEpoch.current!==token)break;
   if(!valid(file))continue;
   const url=make(file);
   try{
    const image=await decode(url),face=await detect(image);
    if(!face||!alive.current||refEpoch.current!==token){drop(url);continue;}
    good.push({url,ratios:face.ratios,marks:face.marks,image,name:label(file)});
   }catch{drop(url);}
  }
  if(!alive.current||refEpoch.current!==token){good.forEach(x=>drop(x.url));return;}
  if(good.length){
   refs.current.forEach(x=>drop(x.url));refs.current=good;setCatalog(good);
   setNotice(good.length===files.length?"":(files.length-good.length)+"장에서는 한 사람의 정면 얼굴을 읽지 못했어요.");
  }else setNotice("정면 얼굴이 한 명 보이는 인물 사진을 등록해 주세요.");
  setImporting(false);
 }
 async function compare(blob){
  clearGuest();setNotice("");
  if(!valid(blob)||!refs.current.length)return;
  const token=epoch.current,url=make(blob);guestUrl.current=url;setWorking(true);
  try{
   const image=await decode(url),face=await detect(image);
   if(!alive.current||epoch.current!==token)return;
   const best=pickClosestFace(face?.ratios,refs.current);
   if(!best){drop(url);guestUrl.current=null;setNotice("얼굴 한 명이 정면에 보이도록 다시 찍어 주세요.");return;}
   await decode(best.url);
   if(alive.current&&epoch.current===token&&!document.hidden)setResult({source:{url,image,marks:face.marks},best});
   else if(alive.current&&epoch.current===token)clearGuest();
  }catch{
   if(alive.current&&epoch.current===token){drop(url);guestUrl.current=null;setNotice("사진을 비교하지 못했어요. 정면 사진으로 다시 시도해 주세요.");}
  }finally{if(alive.current&&epoch.current===token)setWorking(false);}
 }
 async function openCamera(){
  clearGuest();setNotice("");const token=epoch.current;setCamera(true);
  try{
   const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:720}},audio:false});
   if(!alive.current||epoch.current!==token||document.hidden){input.getTracks().forEach(t=>t.stop());if(alive.current&&epoch.current===token)setCamera(false);return;}
   streamRef.current=input;if(video.current){video.current.srcObject=input;await video.current.play();}
  }catch{if(alive.current&&epoch.current===token){stopCamera();setNotice("카메라를 열지 못했어요. 카메라 권한을 확인하거나 사진을 선택해 주세요.");}}
 }
 function capture(){
  const el=video.current;
  if(!el?.videoWidth||!el.videoHeight){setNotice("카메라를 준비하고 있어요. 잠시 뒤 다시 눌러 주세요.");return;}
  const c=document.createElement("canvas"),factor=Math.min(1,720/el.videoWidth),token=epoch.current;
  c.width=Math.round(el.videoWidth*factor);c.height=Math.round(el.videoHeight*factor);
  c.getContext("2d").drawImage(el,0,0,c.width,c.height);
  c.toBlob(blob=>{c.width=0;c.height=0;if(alive.current&&epoch.current===token&&blob)void compare(blob);},"image/jpeg",.92);
 }
 return <dialog className="face-event" ref={dialog} aria-labelledby="face-event-title" onCancel={e=>{e.preventDefault();dismiss();}}>
  <header><div><small>FORTUNE · 초대 전용 · 무료</small><h2 id="face-event-title" tabIndex={-1} ref={title}>닮은꼴 사진 이벤트</h2></div><button type="button" onClick={dismiss}>종료</button></header>
  {result&&phase!=="reveal"?<section className="face-event-show face-event-intro" aria-live="polite">
   <div className="face-event-frame">{result.source.marks&&result.best.marks?<FaceEventMorph source={result.source} target={result.best} animate={false}/>:<img src={result.source.url} draggable={false} alt="방금 찍은 사진"/>}</div>
   {phase==="reading"?<><h3>오늘의 얼굴 풀이</h3><p>지금 찍은 사진에서 눈과 코, 입이 놓인 비율을 살펴봤어요. 사람마다 다른 얼굴의 균형이 오늘 사진의 포인트예요.</p></>:<h3>나랑 닮은 연예인은 누구일까요?</h3>}
   <button type="button" onClick={()=>setPhase(phase==="reading"?"question":"reveal")}>{phase==="reading"?"닮은꼴로 이어서 보기":"사진 보기"}</button>
  </section>:result?<section className="face-event-show">
   <div className="face-event-frame" aria-label="사진 전환 장면">
    {result.source.marks&&result.best.marks?<FaceEventMorph source={result.source} target={result.best}/>:<>
      <img className="face-event-source" src={result.source.url} draggable={false} alt="방금 찍은 사진"/>
      <img className="face-event-reveal" src={result.best.url} draggable={false} alt="가장 비슷한 행사 사진"/>
    </>}
    <span className="face-event-sweep" aria-hidden="true"/>
   </div>
   <h3 className="face-event-match-name">오늘의 닮은꼴 · {result.best.name}</h3><p>등록된 사진 중 얼굴 비율이 가장 비슷한 사진이에요. 재미로만 봐 주세요.</p>
   <button type="button" onClick={()=>{clearGuest();setNotice("");title.current?.focus();}}>다음 친구</button>
  </section>:<div className="face-event-setup">
   <p>촬영과 비교는 이 기기에서만 해요. 사진이나 비교 결과는 저장하거나 전송하지 않습니다.</p>
   {(!catalog.length||tip)&&<fieldset><legend>행사 시작 전 한 번만</legend>
    <label>행사 사용을 허락받은 인물 사진 <input type="file" multiple accept={accept} disabled={importing||working} onChange={importPeople}/></label>
    <small>정면 얼굴 사진을 여러 장 고르면 파일 이름이 결과에 표시돼요. 기본으로 들어 있는 연예인 사진은 없습니다.</small>
   </fieldset>}
   {catalog.length>0&&<button type="button" onClick={()=>setTip(!tip)}>등록 사진 {catalog.length}장 {tip?"접기":"관리"}</button>}
   {camera&&<video ref={node=>{video.current=node;if(node&&streamRef.current&&node.srcObject!==streamRef.current)node.srcObject=streamRef.current;}} autoPlay muted playsInline aria-label="촬영 미리보기"/>}
   <div className="face-event-actions">
    <button type="button" disabled={!catalog.length||importing||working} onClick={camera?capture:openCamera}>{camera?"촬영하고 풀이 시작":"카메라 열기"}</button>
    <label className="face-event-file">사진으로 비교 <input type="file" accept={accept} disabled={!catalog.length||importing||working} onClick={()=>{
     clearGuest();guestPicking.current=true;window.addEventListener("focus",()=>setTimeout(()=>{guestPicking.current=false;},0),{once:true});
    }} onCancel={()=>{guestPicking.current=false;}} onChange={e=>{
     guestPicking.current=false;const f=e.currentTarget.files?.[0];e.currentTarget.value="";void compare(f);
    }}/></label>
   </div>
   {(importing||working)&&<p role="status">{importing?"행사 사진 준비 중…":"닮은꼴 찾는 중…"}</p>}
  </div>}
  {notice&&<p role="status">{notice}</p>}
 </dialog>;
}