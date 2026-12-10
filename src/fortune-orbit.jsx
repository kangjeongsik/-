import React, {useEffect,useRef,useState} from "react";
import "./fortune-orbit.css";

export const officialDeckBack="/fortune-art/deck/back.webp";
export function topicArt(key){
  return key==="crush"?"/fortune-art/reveal/cups-1.webp":"/fortune-art/topics/"+key+".webp";
}
export function OrbitCard({item,book=false}) {
  const title=item.label;
  return <span className={"fortune-orbit-model"+(book?" fortune-orbit-book":"")}>
    <span className="fortune-orbit-front">
      <span className="fortune-orbit-plate">
        <small aria-hidden="true">{book?"F O R T U N E":"운명의 타로"}</small>
        <img src={item.art} aria-hidden="true" alt="" draggable="false"/>
        <strong>{title}</strong>
        {item.price&&<b>{item.price}원</b>}
      </span>
    </span>
    <span className="fortune-orbit-rear" aria-hidden="true">
      <img src={book&&item.art ? item.art : officialDeckBack} alt="" draggable="false"/>{book&&<small>FORTUNE</small>}
    </span>
    <span className="fortune-orbit-pages" aria-hidden="true"/>
    <span className="fortune-orbit-spine" aria-hidden="true"/>
  </span>;
}
export function FortuneOrbit({items,label,kind,confirmText,onConfirm,locked=false,opening=false}){
  const firstAvailable=Math.max(0,items.findIndex(item=>!item.disabled));
  const [index,setIndex]=useState(firstAvailable);
  const [position,setPosition]=useState(firstAvailable);
  const current=useRef(firstAvailable),target=useRef(firstAvailable),anim=useRef(null),drag=useRef(null),ignoreClick=useRef(0);
  const n=items.length, book=kind==="book";
  const at=n?((index%n)+n)%n:0;
  const selected=items[at];
  useEffect(()=>()=>cancelAnimationFrame(anim.current),[]);
  useEffect(()=>{
    cancelAnimationFrame(anim.current);drag.current=null;current.current=target.current=firstAvailable;setIndex(firstAvailable);setPosition(firstAvailable);
  },[n,firstAvailable]);
  function move(delta){
    if(locked||n<2||!delta)return;
    const start=current.current;
    const dst=Math.round(target.current)+delta;
    target.current=dst;
    setIndex(dst);
    cancelAnimationFrame(anim.current);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){
      current.current=dst;setPosition(dst);return;
    }
    const begins=performance.now();
    function frame(now){
      const t=Math.min(1,Math.max(0,(now-begins)/460));
      const easing=t*t*t*(10+t*(-15+6*t));
      current.current=start+(dst-start)*easing;
      setPosition(current.current);
      if(t<1)anim.current=requestAnimationFrame(frame);
    }
    anim.current=requestAnimationFrame(frame);
  }
  function pointerDown(event){
    if(locked||n<2||(event.button!==0&&event.pointerType==="mouse"))return;
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY};
  }
  function pointerUp(event){
    const begin=drag.current;
    if(!begin||begin.id!==event.pointerId)return;
    drag.current=null;
    const dx=event.clientX-begin.x,dy=event.clientY-begin.y;
    if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.22){
      ignoreClick.current=performance.now()+450;
      move(dx<0?1:-1);
    }
  }
  function onTile(i){
    if(locked||performance.now()<ignoreClick.current)return;
    let delta=i-at;
    if(delta>n/2)delta-=n;
    if(delta<-n/2)delta+=n;
    if(delta){move(delta);return;}
    if(selected&&!selected.disabled)onConfirm(selected);
  }
  return <section className={"fortune-orbit-shell fortune-orbit-"+kind}
    data-fan={opening||undefined} data-locked={locked||undefined}
    aria-label={label}
    onKeyDown={event=>{
      if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();move(event.key==="ArrowLeft"?-1:1);}
    }}>
    <div className="fortune-orbit-viewport" onPointerDown={pointerDown} onPointerUp={pointerUp}
      onPointerCancel={()=>{drag.current=null;}} onPointerLeave={()=>{drag.current=null;}}>
      <div className="fortune-orbit-rim" aria-hidden="true"/>
      {items.map((item,i)=>{
        const angle=n===1?0:(i-position)*Math.PI*2/n;
        const a=Math.atan2(Math.sin(angle),Math.cos(angle));
        const near=Math.cos(a);
        const nearSize=.59+.41*(near+1)/2;
        const x=Math.sin(a)*(n===2?30:38.4);
        const y=41+(near*16);
        const rot=((a+Math.PI*2)%(Math.PI*2) - (a<0?Math.PI*2:0)) * 180/Math.PI-Math.sin(a)*21;
        return <button className="fortune-orbit-object" type="button" key={item.key}
          data-item={item.key} data-focused={i===at} aria-label={item.label}
          aria-current={i===at?"true":undefined}
          tabIndex={i===at?0:-1} aria-hidden={near<-.14?true:undefined}
          disabled={locked||(i===at&&item.disabled)}
          style={{"--x":x+"%","--y":y+"%","--size":nearSize,"--yaw":rot+"deg","--depth":Math.round((near+1)*50+1),"--dim":.55+(near+1)*.225,"--delay":(i%5)*65+"ms"}}
          onClick={()=>onTile(i)}><OrbitCard item={item} book={book}/></button>;
      })}
      {n>1&&<><button className="fortune-orbit-arrow prev" type="button" aria-label="이전" disabled={locked} onClick={()=>move(-1)}>‹</button>
      <button className="fortune-orbit-arrow next" type="button" aria-label="다음" disabled={locked} onClick={()=>move(1)}>›</button></>}
    </div>
    {selected&&<div className="fortune-orbit-actions">
      <span className="fortune-orbit-count" aria-label={String(at+1)+" / "+String(n)}>{String(at+1).padStart(2,"0")} / {String(n).padStart(2,"0")}</span>
      <div aria-live="polite"><strong>{selected.label}</strong>{selected.price&&<span> · {selected.price}원</span>}
      {selected.description&&<small>{selected.description}</small>}
      {selected.note&&<small>{selected.note}</small>}</div>
      <button className="primary fortune-orbit-confirm" type="button" disabled={locked||selected.disabled} onClick={()=>onConfirm(selected)}>{confirmText}</button>
    </div>}
  </section>;
}

export const fortuneFilms={
  book:{src:"/fortune-orbit/tarot-book.mp4",ms:2100,caption:"운세 카드를 펼치고 있어요"},
  start:{src:"/fortune-orbit/tarot-start.mp4",ms:2200,caption:"세 장의 카드가 기다립니다"},
};
export function FortuneOrbitInterlude({kind,onDone}){
  const video=useRef(null), sent=useRef(false), done=useRef(onDone);
  done.current=onDone;
  const [playing,setPlaying]=useState(false);
  const def=fortuneFilms[kind];
  function finish(){
    if(sent.current)return;
    sent.current=true;done.current();
  }
  useEffect(()=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;}
    const timeout=setTimeout(finish,def.ms+375);
    const el=video.current;
    el?.play().catch(e=>{if(e.name!=="AbortError")finish();});
    return()=>{clearTimeout(timeout);el?.pause();};
  },[kind]);
  return <main className="fortune-orbit-interlude" data-orbit-film={kind} aria-label={def.caption}>
    <div className="fortune-orbit-interlude-still" aria-hidden="true">
      {[-1,0,1].map(n=><img key={n} style={{"--fan":n}} src={officialDeckBack} alt="" draggable="false"/>)}
    </div>
    <video ref={video} src={def.src} data-playing={playing} preload="auto" muted playsInline disablePictureInPicture
      onPlaying={()=>setPlaying(true)} onEnded={finish} onError={finish} aria-hidden="true"/>
    <p>{def.caption}</p><button className="secondary" type="button" onClick={finish}>바로 이동</button>
  </main>;
}
