import React,{useEffect,useRef,useState} from "react";
import "./face-event-preview.css";

const allowed=new Set(["image/jpeg","image/png","image/webp"]);
const fileAccept=[...allowed].join(",");
const maxFile=8*1024*1024;

export function FaceEventControl(){
 const [enabled,setEnabled]=useState(false),[open,setOpen]=useState(false);
 return <section className="face-event-entry" aria-label="무료 이벤트 설정">
   <h2>친구 초대 무료 이벤트</h2>
   <label><input type="checkbox" checked={enabled} onChange={e=>{setEnabled(e.target.checked);if(!e.target.checked)setOpen(false);}}/>
     이벤트용 닮은꼴 사진</label>
   <p>관리자 화면에서만 열립니다. 일반 상담·결제·QR에는 연결되지 않습니다.</p>
   {enabled&&<button type="button" className="secondary" onClick={()=>setOpen(true)}>무료 이벤트 열기</button>}
   {enabled&&open&&<FaceEventDialog onDismiss={()=>{setOpen(false);setEnabled(false);}}/>}
 </section>;
}

function FaceEventDialog({onDismiss}){
 const modal=useRef(null),header=useRef(null),photoInput=useRef(null),referenceInput=useRef(null);
 const urls=useRef({participant:null,reference:null}),generations=useRef({participant:0,reference:0});
 const [rights,setRights]=useState(false),[guardian,setGuardian]=useState(false),[willing,setWilling]=useState(false);
 const [images,setImages]=useState({participant:null,reference:null}),[shown,setShown]=useState(false),[warning,setWarning]=useState("");
 const bothConsent=guardian&&willing;
 const resetSlot=slot=>{
   ++generations.current[slot];
   if(urls.current[slot])URL.revokeObjectURL(urls.current[slot]);
   urls.current[slot]=null;
   const input=slot==="participant"?photoInput:referenceInput;
   if(input.current)input.current.value="";
   setImages(items=>({...items,[slot]:null}));setShown(false);
 };
 useEffect(()=>{
   const el=modal.current;el.showModal();header.current?.focus();
   const end=()=>{for(const slot of ["participant","reference"]){++generations.current[slot];if(urls.current[slot])URL.revokeObjectURL(urls.current[slot]);urls.current[slot]=null;}};
   const close=()=>{end();onDismiss();};
   const hide=()=>{if(document.hidden)close();};
   document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",close);
   return ()=>{end();document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",close);if(el.open)el.close();};
 },[]);
 useEffect(()=>{
   if(!images.participant&&!shown)return;
   const timeout=setTimeout(()=>{resetSlot("participant");setGuardian(false);setWilling(false);setWarning("사진 표시 시간이 끝났어요. 다음 참가자는 동의를 다시 확인해 주세요.");},60000);
   return ()=>clearTimeout(timeout);
 },[images.participant,shown]);
 function pick(event,slot){
   const input=event.currentTarget,file=input.files?.[0];
   resetSlot(slot);setWarning("");
   if(!file||(slot==="participant"?!bothConsent:!rights))return;
   if(!allowed.has(file.type)||file.size<1||file.size>maxFile){setWarning("8MB 이하 JPG·PNG·WebP 사진을 골라 주세요.");return;}
   const gate=generations.current[slot],url=URL.createObjectURL(file);
   urls.current[slot]=url;
   const candidate=new Image();
   const failed=()=>{
     if(gate!==generations.current[slot])return;
     resetSlot(slot);setWarning("이 사진을 열지 못했어요. 다른 사진을 골라 주세요.");
   };
   candidate.onload=()=>{
     if(gate!==generations.current[slot])return;
     if(!candidate.naturalWidth||!candidate.naturalHeight||candidate.naturalWidth*candidate.naturalHeight>32000000){failed();return;}
     setImages(items=>({...items,[slot]:url}));
   };
   candidate.onerror=failed;candidate.src=url;
 }
 function nextGuest(){
   resetSlot("participant");setGuardian(false);setWilling(false);setWarning("");header.current?.focus();
 }
 function start(withPhoto){
   if(!rights||!images.reference||withPhoto&&(!bothConsent||!images.participant))return;
   if(!withPhoto){resetSlot("participant");setGuardian(false);setWilling(false);}
   setShown(true);
 }
 return <dialog className="face-event" ref={modal} aria-labelledby="face-event-title" onCancel={e=>{e.preventDefault();onDismiss();}}>
   <header><div><small>FORTUNE · 초대 전용 · 무료</small><h2 id="face-event-title" tabIndex={-1} ref={header}>닮은꼴 사진 이벤트</h2></div>
     <button type="button" onClick={onDismiss}>종료</button></header>
   {shown?<section className="face-event-show">
     <div className="face-event-frame" aria-label="사진 전환 장면">
       {images.participant?<img className="face-event-source" src={images.participant} draggable={false} alt="참가자가 고른 사진"/>:<div className="face-event-silhouette" aria-hidden="true">✧</div>}
       <img className="face-event-reveal" src={images.reference} draggable={false} alt="운영자가 고른 연출 사진"/>
       <span className="face-event-sweep" aria-hidden="true"/>
     </div>
     <p>재미로 보는 사진 전환입니다. 실제 닮은 사람을 판정한 결과가 아니에요.</p>
     <button type="button" onClick={nextGuest}>사진 지우고 다음 참가자</button>
   </section>:<div className="face-event-setup">
     <p>사진은 이 탭에서만 잠시 사용해요. 서버 전송, 결과 저장, QR 공유는 없어요. 사진 없이도 연출을 볼 수 있어요.</p>
     <fieldset><legend>1. 보여줄 사진</legend>
       <label><input type="checkbox" checked={rights} onChange={e=>{setRights(e.target.checked);if(!e.target.checked)resetSlot("reference");}}/> 이 행사에서 이 사진과 인물의 얼굴을 전환 연출에 사용해도 된다는 허락을 확인했어요.</label>
       <label>행사용 사진 선택 <input type="file" accept={fileAccept} disabled={!rights} ref={referenceInput} onChange={e=>pick(e,"reference")}/></label>
       <small>{images.reference?"행사용 사진이 준비됐어요.":"연예인 사진은 기본 제공되지 않아요. 행사에 사용해도 되는 사진만 골라 주세요."}</small>
     </fieldset>
     <fieldset><legend>2. 참가자 사진 · 선택</legend>
       <label><input type="checkbox" checked={guardian} onChange={e=>{setGuardian(e.target.checked);if(!e.target.checked)resetSlot("participant");}}/> 보호자에게 사용 목적을 설명하고 동의를 확인했어요.</label>
       <label><input type="checkbox" checked={willing} onChange={e=>{setWilling(e.target.checked);if(!e.target.checked)resetSlot("participant");}}/> 참가자도 사진을 쓰는 데 동의했어요.</label>
       <label>참가자 사진 선택 <input type="file" accept={fileAccept} disabled={!bothConsent} ref={photoInput} onChange={e=>pick(e,"participant")}/></label>
       {images.participant&&<small>참가자 사진이 준비됐어요.</small>}
     </fieldset>
     <div className="face-event-actions"><button type="button" disabled={!images.reference||!images.participant||!rights||!bothConsent} onClick={()=>start(true)}>닮은꼴 사진 공개</button>
       <button type="button" disabled={!images.reference||!rights} onClick={()=>start(false)}>내 사진 없이 보기</button></div>
   </div>}
   {warning&&<p role="status">{warning}</p>}
 </dialog>;
}
