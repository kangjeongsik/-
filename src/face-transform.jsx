import {StageClock} from "./stage-clock.jsx";
import React,{useEffect,useId,useRef,useState} from "react";
import {faceTransformConcepts,isFaceTransformConcept,transformClientMs,transformDisplayMs,transformImage,posterShareKey} from "./face-transform-client.js";
import "./face-transform.css";
import {useExtendedWait} from "./use-extended-wait.js";
import "./wait-continuity.css";

const endingExamples={
 young:"조금 더 앳된 인상",
 older:"세월이 느껴지는 인상",
 idol:"무대 조명과 아이돌 스타일",
 feminine:"다른 헤어·스타일의 인상"
};

export function FaceEndingChooser({value,onChange,disabled,available,onBack}){
 const title=useId(),intro=useId(),lock=useRef(false);
 const [draft,setDraft]=useState(isFaceTransformConcept(value)?value:"");
 const [failed,setFailed]=useState(false);
 const choose=next=>{
   if(lock.current||disabled||(next&&!available))return;
   lock.current=true;
   onChange(next?{concept:next}:{});
 };
 return <section className="face-examples" aria-labelledby={title} aria-describedby={intro}>
     {!disabled&&<StageClock seconds={30} kind={3} onElapsed={()=>choose("")}/>}
     <header className="face-ending-head">
       <div><span className="face-ending-kicker">FORTUNE · 관상 엔딩</span>
       <h2 id={title}>만약 내가 이렇게 된다면?</h2>
       <p id={intro}>같은 가상 인물로 만든 전후 예시예요. 실제 결과는 다를 수 있어요.</p></div>
       <button className="face-ending-close" type="button" disabled={disabled} onClick={onBack}>← 이전</button>
     </header>
     {failed&&<div role="status">일부 예시를 불러오지 못했습니다. 설명으로 고르거나 건너뛸 수 있어요.</div>}
     <div onErrorCapture={()=>setFailed(true)} className="face-ending-grid" role="group" aria-label="네 가지 엔딩">
       {Object.entries(faceTransformConcepts).map(([id,concept])=>
         <button key={id} type="button" className="face-ending-card" data-ending={id} aria-pressed={draft===id}
           onClick={()=>setDraft(id)}>
           <div className="face-ending-pair" aria-hidden="true">
             <div><img src="/face-ending-examples/original.jpg" decoding="async" loading="eager" alt=""/><span>전</span></div>
             <div><img src={"/face-ending-examples/"+id+".jpg"} decoding="async" loading="eager" alt=""/>

               <span>후</span></div>
           </div>
           <strong>{concept.label}</strong><small>{endingExamples[id]}</small>
         </button>)}
     </div>
     <footer className="face-ending-footer">
       <button type="button" className="face-ending-skip" disabled={disabled} onClick={()=>choose("")}>건너뛰기</button>
       <button type="button" className="face-ending-confirm" disabled={!draft||disabled||!available} onClick={()=>choose(draft)}>선택하고 다음</button>
     </footer>
 </section>;
}

const endingUnavailable={
 session:"운영 권한을 확인해 주세요. 이 기기에서 관리자 로그인이 필요합니다.",
 limit:"오늘 사진 연출 테스트 한도에 도달했어요.",
 paused:"사진 연출이 안전 한도 확인을 위해 일시 중지됐어요.",
 menu:"관리자 테스트에서 관상이 켜져 있지 않아요.",
 setup:"지금은 사진 생성 연결이나 사용 설정을 확인해야 해요."
};
export function FaceTransformConsent({onChoose,value,onChange,busy,status="ready",reason,onRetry}){
 const update=delta=>onChange({...value,...delta});
 const available=status==="ready";
 const selected=available&&isFaceTransformConcept(value?.concept);
 return <fieldset className="face-transform-consent">
   <legend>만약 내가 이렇게 된다면?</legend>
   <p>네 가지 중 하나를 미리 고르면 상담하는 동안 사진을 준비해 마지막에 보여 드려요. 고르지 않아도 관상풀이는 계속됩니다.</p>
   {!available&&<div role="status"><p>{status==="checking"?"사진 연출을 사용할 수 있는지 확인 중이에요.":((Object.hasOwn(endingUnavailable,reason)?endingUnavailable[reason]:"지금은 사진 연출을 사용할 수 없어요.")+" 관상풀이는 계속할 수 있습니다.")}</p>{status==="unavailable"&&onRetry&&<button type="button" className="photo-secondary" disabled={busy} onClick={onRetry}>사진 연출 다시 확인</button>}</div>}
   {available&&<button type="button" className="face-ending-open" disabled={busy} onClick={onChoose}>{selected?faceTransformConcepts[value.concept].label+" · 다시 선택":"연출 없이 진행 · 다시 선택"}</button>}
   {selected&&<>
     <button type="button" className="photo-secondary" disabled={busy} onClick={()=>onChange({})}>연출 선택 취소</button>
     {value.concept==="feminine"&&<p>여성스러운 헤어와 메이크업으로 연출합니다. 사진으로 실제 성별을 판단하지 않습니다.</p>}
     {value.concept==="young"&&<p>성인 모습의 범위에서 연출합니다.</p>}
     <label><input type="checkbox" checked={value.adult===true} disabled={busy}
       onChange={e=>update(e.target.checked?{adult:true}:{adult:false,edit:false,share:false})}/> 저는 만 19세 이상이며 제 얼굴 사진입니다.</label>
     <p>선택한 연출을 만들기 위해 촬영 사진을 OpenAI 이미지 생성 서비스에 보냅니다. 원본은 이 앱의 리포트나 QR에 보관하지 않습니다. OpenAI의 기본 악용 모니터링 로그에는 전송 사진이 최대 30일 보관될 수 있습니다. 동의하지 않아도 관상풀이는 볼 수 있습니다.</p>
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
