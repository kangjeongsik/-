import React,{useEffect,useRef,useState} from "react";
import {pickClosestFace,readEventFace} from "./face-event-match.js";
import {FaceEventMorph,prepareFaceMorph} from "./face-event-morph.jsx";
import "./face-event-preview.css";
const directory="/api/rehearsal/face-event/";
const modelTimeout=12000;
export const freeFaceEvent=({rehearsal,enabled,order,kind,preview})=>Boolean(rehearsal&&enabled&&order?.rehearsalLive&&kind==="face"&&!preview);

function imageAt(url){const img=new Image();img.src=url;return img.decode().then(()=>img);}
export async function loadEventPortraits({signal,fetcher=fetch,read=readEventFace,decode=imageAt}={}){
 const r=await fetcher(directory+"catalog.json",{cache:"no-cache",signal});
 if(!r.ok)return [];
 const data=await r.json();
 if(!Array.isArray(data)||data.length<2)return [];
 const result=[];
 for(const row of data.slice(0,24)){
  if(signal?.aborted)break;
  if(row?.approvedForEvent!==true||!/^[\p{L}\p{N} .·-]{1,48}$/u.test(row.name??"")||
    typeof row.file!=="string"||!/^[a-z0-9_-]+\.(?:jpg|png|webp)$/i.test(row.file))continue;
  try{
   const image=await decode(directory+"photo/"+row.file),features=await read(image);
   if(features?.marks&&features?.ratios&&!signal?.aborted)result.push({...features,image,name:row.name});
  }catch{}
 }
 return result.length>=2?result:[];
}
export async function prepareEventPortrait(photo,portraits,{read=readEventFace,decode=imageAt,prepare=prepareFaceMorph}={}){
 if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo?.image??"")||photo.image.length>85000)return null;
 const [image,refs]=await Promise.all([decode(photo.image),portraits]);
 if(refs.length<2)return null;
 const face=await read(image),target=pickClosestFace(face?.ratios,refs);
 if(!face?.marks||!target?.marks)return null;
 const source={image,marks:face.marks};
 return {source,target,prepared:prepare(source,target)};
}
export function useEventPortrait(enabled,rehearsalReady){
 const [gallery,setGallery]=useState({state:"idle",count:0}),[match,setMatch]=useState(null);
 const refs=useRef(null),serial=useRef(0),captureStop=useRef(null);
 function clear(){serial.current++;captureStop.current?.();captureStop.current=null;setMatch(null);}
 useEffect(()=>{
  const abort=new AbortController();
  if(!rehearsalReady){refs.current=null;setGallery({state:"idle",count:0});return;}
  setGallery({state:"loading",count:0});
  refs.current=loadEventPortraits({signal:abort.signal}).catch(()=>[]);
  refs.current.then(list=>{if(!abort.signal.aborted)setGallery({state:list.length?"ready":"empty",count:list.length});});
  return()=>abort.abort();
 },[rehearsalReady]);
 useEffect(()=>{
  if(!enabled)clear();
  const hide=()=>{if(document.hidden)clear();};
  document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",clear);
  return()=>{serial.current++;captureStop.current?.();document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",clear);};
 },[enabled]);
 function start(photo,orderId){
  clear();
  if(!enabled||!photo||!orderId||!refs.current)return;
  const token=serial.current;
  let active=true;const timer=setTimeout(()=>{active=false;},modelTimeout);
  captureStop.current=()=>{active=false;clearTimeout(timer);};
  void prepareEventPortrait(photo,refs.current).then(value=>{
   if(active&&serial.current===token&&!document.hidden&&value)setMatch({id:orderId,...value});
  }).catch(()=>{}).finally(()=>clearTimeout(timer));
 }
 return {gallery,match,start,clear};
}
export function FaceEventSwitch({enabled,onChange,gallery}){
 return <section className="face-event-entry" aria-label="무료 이벤트 설정">
  <h2>친구 초대 무료 이벤트</h2>
  <label><input type="checkbox" checked={enabled} disabled={gallery?.state!=="ready"} onChange={e=>onChange(e.target.checked)}/>
   이벤트용 닮은꼴 사진</label>
  <p>참가자와 보호자 동의를 확인한 관리자 AI 무료 테스트에서만 사용합니다. 기존 관상 AI 분석 동의와 별개로 닮은꼴 비교를 위한 추가 전송은 없습니다.</p>
  <small role="status">{gallery?.state==="ready"?gallery.count+"명의 승인된 비교 사진 준비 완료.":gallery?.state==="loading"?"비교 사진 확인 중…":gallery?.state==="idle"?"먼저 관리자에서 실제 AI 테스트를 시작해 주세요.":"사용 허락이 확인된 연예인 사진이 아직 연결되지 않았어요."}</small>
 </section>;
}
export function ConnectedEventFinale({match,onContinue}){
 const [question,setQuestion]=useState(true),head=useRef(null),next=useRef(onContinue);
 next.current=onContinue;
 useEffect(()=>{head.current?.focus();const t=setTimeout(()=>setQuestion(false),1600);return()=>clearTimeout(t);},[]);
 useEffect(()=>{const t=setTimeout(()=>next.current(),12000);return()=>clearTimeout(t);},[]);
 return <main className="face-event finale-connected" aria-label="친구 초대 무료 이벤트 엔딩">
  <section className="face-event-show">
    <div className="face-event-frame"><FaceEventMorph source={match.source} target={match.target} prepared={match.prepared} animate={!question}/>{!question&&<span className="face-event-sweep" aria-hidden="true"/>}</div>
    {question?<h2 ref={head} tabIndex={-1}>나랑 닮은 연예인은 누구일까요?</h2>:<><h2>오늘의 닮은꼴 · {match.target.name}</h2><p>재미로 보는 얼굴 비율 비교 · 사진 전환 연출</p></>}
    <button type="button" onClick={onContinue}>리포트 보기</button>
  </section>
 </main>;
}