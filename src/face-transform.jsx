import React,{useEffect,useState} from "react";
import {faceTransformConcepts,isFaceTransformConcept,transformClientMs,transformDisplayMs,transformImage,posterShareKey} from "./face-transform-client.js";
import "./face-transform.css";
import {useExtendedWait} from "./use-extended-wait.js";
import "./wait-continuity.css";

export function FaceTransformConsent({value,onChange,busy,status="ready",onRetry}){
 const update=delta=>onChange({...value,...delta});
 const available=status==="ready";
 const selected=available&&isFaceTransformConcept(value?.concept);
 return <fieldset className="face-transform-consent">
   <legend>관상풀이 뒤 AI 사진 변신</legend>
   <p>네 가지 중 하나를 미리 고르면 상담하는 동안 사진을 준비해 마지막에 보여 드려요. 고르지 않아도 관상풀이는 계속됩니다.</p>
   {!available&&<div role="status"><p>{status==="checking"?"사진 변신을 사용할 수 있는지 확인 중이에요.":"지금은 사진 변신을 사용할 수 없어요. 관상풀이는 계속할 수 있습니다."}</p>{status==="unavailable"&&onRetry&&<button type="button" className="photo-secondary" disabled={busy} onClick={onRetry}>변신 기능 다시 확인</button>}</div>}
   <label>원하는 엔딩 <select value={value?.concept??""} disabled={busy||!available}
     onChange={e=>onChange(e.target.value?{concept:e.target.value}:{})}>
     <option value="">사진 연출 안 함</option>
     {Object.entries(faceTransformConcepts).map(([id,c])=><option key={id} value={id}>{c.label}</option>)}
   </select></label>
   {!available&&<ul aria-label="사진 변신 네 가지">{Object.entries(faceTransformConcepts).map(([id,c])=><li key={id}>{c.label}</li>)}</ul>}
   {selected&&<>
     {value.concept==="feminine"&&<p>여성스러운 헤어와 메이크업으로 연출합니다. 사진으로 실제 성별을 판단하지 않습니다.</p>}
     {value.concept==="young"&&<p>성인 모습의 범위에서 연출합니다.</p>}
     <label><input type="checkbox" checked={value.adult===true} disabled={busy}
       onChange={e=>update(e.target.checked?{adult:true}:{adult:false,edit:false,share:false})}/> 저는 만 19세 이상이며 제 얼굴 사진입니다.</label>
     <p>선택한 연출을 만들기 위해 촬영 사진을 OpenAI 이미지 생성 서비스에 보냅니다. 원본은 이 앱의 서버나 QR에 보관하지 않으며, 제공자의 데이터 처리 정책이 적용됩니다. 동의하지 않아도 관상풀이는 볼 수 있습니다.</p>
     <label><input type="checkbox" checked={value.edit===true} disabled={busy||!value.adult}
       onChange={e=>update(e.target.checked?{edit:true}:{edit:false,share:false})}/> 사진 전송과 선택한 연출에 동의합니다.</label>
     <label><input type="checkbox" checked={value.share===true} disabled={busy||!value.edit}
       onChange={e=>update({share:e.target.checked})}/> 완성된 합성 사진도 QR 리포트에 넣기 (선택)</label>
     {value.edit&&<p>선택하지 않으면 합성 사진은 키오스크 화면에서만 볼 수 있어요. QR 리포트에 넣으면 링크를 가진 사람이 최대 24시간 동안 볼 수 있습니다. 공유하지 않은 합성 사진은 서버 임시 보관소에서 5분 안에 지워집니다.</p>}
   </>}
 </fieldset>;
}

export function FaceTransformFinale({transformation,source,onContinue}){
 const concept=faceTransformConcepts[transformation?.concept];
 const photo=transformImage(transformation?.image);
 const initial=Boolean(source&&globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches!==true);
 const [phase,setPhase]=useState(initial?"reveal":"result");
 const [error,setError]=useState(false);
 useEffect(()=>{
   const finish=()=>onContinue();
   const conceal=()=>{if(document.hidden)finish();};
   const expire=setTimeout(finish,transformDisplayMs);
   const settle=initial?setTimeout(()=>setPhase(state=>state==="reveal"?"result":state),transformClientMs+450):null;
   window.addEventListener("pagehide",finish);
   document.addEventListener("visibilitychange",conceal);
   return()=>{clearTimeout(expire);clearTimeout(settle);window.removeEventListener("pagehide",finish);document.removeEventListener("visibilitychange",conceal);};
 },[]);
 if(!concept||!photo||error)return <FaceTransformationStatus source={source} onContinue={onContinue}/>;
 return <section className="face-transform-finale" aria-label="사진 연출">
   <small>FORTUNE · 운명의 거울</small><h1>{concept.title}</h1>
   <figure className={"face-transform-frame"+(phase==="reveal"?" face-transform-dissolve":"")} style={{"--face-transform-duration":transformClientMs+"ms"}}>
     {source&&phase!=="result"&&<img src={source} alt="내 촬영 사진"/>}
     {phase!=="original"&&<img src={photo} alt="완성된 AI 합성 사진" data-poster
       onError={()=>setError(true)} onAnimationEnd={()=>setPhase("result")}/>}
   </figure>
   <p role="status">{phase==="reveal"?"사진이 서서히 바뀌고 있어요.":"AI로 연출한 이미지입니다."}</p>
   <div className="face-transform-actions">
     {source&&phase!=="reveal"&&<>
       <button type="button" className="photo-secondary" aria-pressed={phase==="original"} onClick={()=>setPhase("original")}>원본 보기</button>
       <button type="button" className="photo-secondary" aria-pressed={phase==="result"} onClick={()=>setPhase("result")}>결과 보기</button>
     </>}
     {phase==="reveal"&&<button type="button" className="photo-secondary" onClick={()=>setPhase("result")}>전환 건너뛰기</button>}
     <button type="button" className="photo-primary" onClick={onContinue}>{phase==="reveal"?"연출 건너뛰고 리포트 보기":"관상 리포트 보기"}</button>
   </div>
 </section>;
}
export function FaceTransformReportCover({posterKey,viewToken}){
 const [photo,setPhoto]=useState(null);
 const key=posterShareKey(posterKey);
 useEffect(()=>{
   setPhoto(null);
   if(!key||!/^[a-f0-9]{48}$/u.test(viewToken??""))return;
   const controller=new AbortController();
   let expiry;
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(7000)]);
   void fetch("/api/face-transform/poster",{method:"POST",cache:"no-store",referrerPolicy:"no-referrer",signal,
     headers:{"Content-Type":"application/json"},body:JSON.stringify({shareKey:key,viewToken})}).then(r=>r.ok?r.json():null).then(p=>{
       const lifetime=Date.parse(p?.expiresAt)-Date.now();
       if(!signal.aborted&&isFaceTransformConcept(p?.style)&&transformImage(p.image)&&lifetime>0){
         setPhoto({...p,key});expiry=setTimeout(()=>setPhoto(null),Math.min(lifetime,86400000));
       }
     }).catch(()=>{});
   return()=>{clearTimeout(expiry);controller.abort();};
 },[key,viewToken]);
 if(!photo||photo.key!==key||Date.parse(photo.expiresAt)<=Date.now())return null;
 return <section className="face-transform-cover">
    <h2>{faceTransformConcepts[photo.style].title}</h2>
    <figure className="face-transform-frame"><img src={photo.image} alt="선택한 AI 합성 사진" onError={()=>setPhoto(null)}/></figure>
    <p>AI로 연출한 이미지입니다.</p>
 </section>;
}
export function FaceTransformationStatus({pending,source,onContinue}){
 const original=transformImage(source);
 const extended=useExtendedWait(Boolean(pending),25000);
 return <section className="face-transform-finale" data-transform-pending={pending||undefined} aria-label="사진 연출 상태">
   <h1>{pending?"선택한 모습으로 사진을 만들고 있어요":"사진 연출을 완료하지 못했어요"}</h1>
   {original&&<><figure className="face-transform-frame"><img src={original} alt="합성하지 않은 원본 촬영 사진"/></figure>
     <p>원본 촬영 사진 · 합성 전</p></>}
   {pending&&<span className="transform-wait-shimmer" aria-hidden="true"><i/><i/><i/></span>}
   <p role="status">{pending?(extended?"사진 연출이 조금 더 걸리고 있어요. 기다리거나 연출을 취소하고 관상 리포트를 볼 수 있어요.":"합성이 끝나면 이 자리에서 자동으로 보여 드립니다."):"이번에는 합성 이미지를 받지 못했습니다. 원본 사진은 QR에 넣지 않아요."}</p>
   <button type="button" className="photo-primary" onClick={onContinue}>{pending?"사진 연출 취소하고 리포트 보기":"관상 리포트 보기"}</button>
 </section>;
}
