import React,{useEffect,useRef} from "react";
import "./face-finale.css";

// One symbolic deer vignette. Local SVG only: no face photo, lookup, or network request.
export function FaceFinale({onContinue}){
 const heading=useRef(null),next=useRef(onContinue);
 next.current=onContinue;
 useEffect(()=>{
  heading.current?.focus({preventScroll:true});
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const ms=reduced?9000:8000;
  const timer=setTimeout(()=>next.current?.(),ms);
  return ()=>clearTimeout(timer);
 },[]);
 return <section className="face-finale" aria-label="관상 엔딩">
  <div className="face-finale-art" aria-hidden="true">
   <svg viewBox="0 0 720 470" focusable="false">
    <defs>
     <radialGradient id="animal-glow" cx="50%" cy="43%" r="61%"><stop stopColor="#edbe68" stopOpacity=".91"/><stop offset=".48" stopColor="#7e5943" stopOpacity=".68"/><stop offset="1" stopColor="#131f1d" stopOpacity="0"/></radialGradient>
     <linearGradient id="animal-gold" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f9da95"/><stop offset="1" stopColor="#794c31"/></linearGradient>
     <g id="animal-pine"><path d="M0 0-30 73h19l-29 44h29l-36 47h94l-36-47h29L11 73h19z"/><path d="M-3 156H3v32H-3z"/></g>
    </defs>
    <rect width="720" height="470" fill="url(#animal-glow)"/>
    <circle cx="360" cy="196" r="113" fill="#eeac65" opacity=".16"/>
    <circle cx="360" cy="196" r="114" fill="none" stroke="#e5ae69" strokeOpacity=".34"/>
    <g fill="#1c2721"><use href="#animal-pine" transform="translate(70 127) scale(1.5)"/><use href="#animal-pine" transform="translate(148 198) scale(1.08)"/><use href="#animal-pine" transform="translate(652 130) scale(1.53)"/><use href="#animal-pine" transform="translate(572 196) scale(1.17)"/></g>
    <path d="M0 396Q115 369 250 399T484 402Q585 371 720 397V470H0z" fill="#172320"/>
    <g className="face-finale-deer" fill="#372520" stroke="url(#animal-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
     <path d="M186 302c17-14 31-13 45-8 47-42 112-17 154-30 17-5 24-19 30-40l17-59 21-13 24 11 16 19-8 11-34-1-12 27-2 69c-4 29-20 54-43 63l-12 54h-11l-2-63-52 7-51-2-12 59h-11l-3-70-30-11-13-17z"/>
     <path d="M435 158q-15-25-38-29 4 27 31 43m28-19q15-20 34-16-8 22-26 24" />
     <path d="M438 158q-15-35-11-65m5 42q-14-10-21-27m13 15q14-14 11-30m25 62q18-38 14-63m-5 42q18-10 24-25m-19 9q-10-12-10-27" fill="none"/>
     <circle cx="468" cy="172" r="2" fill="#ffdea6" stroke="none"/>
    </g>
   </svg>
  </div>
  <div className="face-finale-copy">
   <p>운명의 거울 · 마지막 장면</p>
   <h2 ref={heading} tabIndex={-1}>숲속에 비친 사슴</h2>
   <p>오늘의 이야기를 숲의 한 장면으로 남겨요.</p>
   <small>재미를 위한 동물상 연출입니다. 실제 닮음 판정이 아닙니다.</small>
   <button type="button" className="photo-primary" onClick={onContinue}>리포트 보기</button>
  </div>
 </section>;
}
