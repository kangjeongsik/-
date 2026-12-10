import React, {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import "./fortune-orbit.css";
import "./fortune-orbit-edition.css";

export const officialDeckBack="/fortune-art/deck/back.webp";
const folio={tarot:["♠","#784861"],couple:["☾","#894d63"],premium:["✧","#37496a"],annual:["☉","#895b3d"],face:["◇","#3f6270"],saju:["✷","#4f565b"]};
export function topicArt(key){
  return "/fortune-art/orbit-topics/"+key+".jpg";
}
export function OrbitCard({item,book=false}) {
  const [glyph,tint]=folio[item.key]??["✦","#5a465b"];
  const cover=book&&["tarot","couple","premium","annual","face"].includes(item.key)?"/fortune-art/orbit-books/"+item.key+".jpg":item.art;
  return <span className={"fortune-orbit-model"+(book?" fortune-orbit-book":"")} style={{"--folio":tint}}>
    <span className="fortune-orbit-front">
      <span className="fortune-orbit-plate">
        <img src={cover} aria-hidden="true" alt="" draggable="false"/>
        <small aria-hidden="true">{book?"F O R T U N E":"운명의 타로"}</small>
        <strong>{item.label}</strong>
        {book&&<i aria-hidden="true">{glyph}</i>}
      </span>
    </span>
    {book&&<>
      <span className="fortune-orbit-rear" aria-hidden="true"><small>{glyph}</small></span>
      <span className="fortune-orbit-pages" aria-hidden="true"/>
      <span className="fortune-orbit-page-top" aria-hidden="true"/>
      <span className="fortune-orbit-page-bottom" aria-hidden="true"/>
      <span className="fortune-orbit-spine" aria-hidden="true"><small>{glyph}　{item.label}</small></span>
    </>}
  </span>;
}
const wrap=(i,n)=>n?((i%n)+n)%n:0;
export function FortuneOrbit({items,label,kind,confirmText,onConfirm,locked=false,opening=false}){
  const first=Math.max(0,items.findIndex(item=>!item.disabled));
  const [index,setIndex]=useState(first);
  const viewport=useRef(null),nodes=useRef([]),state=useRef({x:first,goal:first,v:0,frame:0,last:0,width:0,height:0,drag:null,ignore:0});
  const n=items.length,book=kind==="book",at=wrap(index,n),selected=items[at];
  function paint(){
    const s=state.current;
    for(let i=0;i<n;i++){
      const el=nodes.current[i]; if(!el)continue;
      const a=n<2?0:(i-s.x)*2*Math.PI/n, depth=Math.cos(a), lateral=Math.sin(a);
      const q=(depth+1)/2, x=lateral*s.width*(n===2?.30:.399), y=depth*s.height*.157;
      const size=.44+.56*Math.pow(q,.87), yaw=lateral*(book?62:52), slot=Math.round(q*96)+1;
      el.style.transform="translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) translate(-50%,-54%) scale("+size.toFixed(4)+")";
      el.style.setProperty("--yaw",yaw.toFixed(2)+"deg");
      if(el.style.zIndex!==String(slot))el.style.zIndex=slot;
      el.style.opacity=(.32+.68*q).toFixed(3);
    }
  }
  function stop(){const s=state.current;cancelAnimationFrame(s.frame);s.frame=0;s.last=0;}
  function settle(){
    const s=state.current;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){stop();s.x=s.goal;s.v=0;paint();return;}
    if(s.frame)return;
    function tick(now){
      const t=s.last?Math.min(.045,(now-s.last)/1000):1/60;
      s.last=now;
      const k=11.1, d=s.x-s.goal, c=s.v+k*d, decay=Math.exp(-k*t);
      s.x=s.goal+(d+c*t)*decay;
      s.v=(s.v-k*c*t)*decay;
      if(Math.abs(s.goal-s.x)<.001&&Math.abs(s.v)<.015){s.x=s.goal;s.v=0;s.frame=0;s.last=0;paint();return;}
      paint();s.frame=requestAnimationFrame(tick);
    }
    s.frame=requestAnimationFrame(tick);
  }
  useLayoutEffect(()=>{
    const s=state.current, el=viewport.current;
    s.x=s.goal=first;s.v=0;s.drag=null;setIndex(first);
    function measure(){s.width=el.clientWidth;s.height=el.clientHeight;paint();}
    measure();const observer=new ResizeObserver(measure);observer.observe(el);
    return()=>{observer.disconnect();stop();};
  },[n,first,kind]);
  function target(dst){const s=state.current;s.goal=dst;setIndex(dst);settle();}
  function move(delta){if(!locked&&n>1&&delta)target(state.current.goal+delta);}
  function pointerDown(e){
    if(locked||n<2||e.target.closest(".fortune-orbit-arrow")||e.button!==0)return;
    const s=state.current;s.drag={id:e.pointerId, x:e.clientX,y:e.clientY,start:s.x,old:s.goal,lastX:e.clientX,lastT:performance.now(),vx:0,active:false};
  }
  function pointerMove(e){
    const s=state.current,d=s.drag;
    if(!d||d.id!==e.pointerId)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.active){
      if(Math.abs(dx)<7||Math.abs(dx)<=Math.abs(dy)*1.2)return;
      d.active=true;stop();s.v=0;viewport.current.setPointerCapture(e.pointerId);
    }
    const step=Math.max(82,s.width*(book?.238:.181)),now=performance.now(),dt=Math.max(8,now-d.lastT);
    d.vx=d.vx*.44+(e.clientX-d.lastX)/dt*.56;d.lastX=e.clientX;d.lastT=now;
    s.x=d.start-dx/step;paint();
    const current=Math.round(s.x);setIndex(i=>i===current?i:current);
  }
  function pointerUp(e,canceled=false){
    const s=state.current,d=s.drag;
    if(!d||d.id!==e.pointerId)return;
    s.drag=null;if(!d.active)return;
    s.ignore=performance.now()+340;
    const dx=e.clientX-d.x,step=Math.max(82,s.width*(book?.238:.181));
    const vx=performance.now()-d.lastT<100?d.vx:0;
    let dst=canceled?d.old:Math.round(s.x-Math.max(-.53,Math.min(.53,vx*135/step)));
    if(!canceled&&Math.abs(dx)>29&&dst===Math.round(d.start))dst+=dx<0?1:-1;
    s.v=canceled?0:Math.max(-3,Math.min(3,-vx*1000/step));
    target(dst);
  }
  function onTile(i){
    if(locked||performance.now()<state.current.ignore)return;
    let delta=i-at;
    if(delta>n/2)delta-=n;
    if(delta<-n/2)delta+=n;
    if(delta){move(delta);return;}
    if(selected&&!selected.disabled)onConfirm(selected);
  }
  return <section className={"fortune-orbit-shell fortune-orbit-"+kind}
    data-fan={opening||undefined} data-locked={locked||undefined} aria-label={label}
    onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}}}>
    <div ref={viewport} className="fortune-orbit-viewport" onPointerDown={pointerDown} onPointerMove={pointerMove}
      onPointerUp={pointerUp} onPointerCancel={e=>pointerUp(e,true)} onPointerLeave={()=>{if(!state.current.drag?.active)state.current.drag=null;}}>
      <div className="fortune-orbit-rim" aria-hidden="true"/>
      {items.map((item,i)=><button ref={el=>nodes.current[i]=el} className="fortune-orbit-object" type="button" key={item.key}
          data-item={item.key} data-focused={i===at} aria-label={item.label} aria-current={i===at?"true":undefined}
          tabIndex={i===at?0:-1} disabled={locked||(i===at&&item.disabled)} onClick={()=>onTile(i)}
          style={{"--delay":(i%5)*48+"ms"}}><OrbitCard item={item} book={book}/></button>)}
      {n>1&&<><button className="fortune-orbit-arrow prev" type="button" aria-label="이전" disabled={locked} onClick={()=>move(-1)}>‹</button>
      <button className="fortune-orbit-arrow next" type="button" aria-label="다음" disabled={locked} onClick={()=>move(1)}>›</button></>}
    </div>
    {selected&&<div className="fortune-orbit-actions">
      <span className="fortune-orbit-count" aria-label={String(at+1)+" / "+String(n)}>{String(at+1).padStart(2,"0")} / {String(n).padStart(2,"0")}</span>
      <div aria-live="polite"><strong>{selected.label}</strong>{selected.price&&<span> · {selected.price}원</span>}
      {selected.description&&<small>{selected.description}</small>}{selected.note&&<small>{selected.note}</small>}</div>
      <button className="primary fortune-orbit-confirm" type="button" disabled={locked||selected.disabled} onClick={()=>onConfirm(selected)}>{confirmText}</button>
    </div>}
  </section>;
}

const choreography={book:{ms:1810,cards:9,caption:"어떤 운세를 만나볼까요?"},start:{ms:2390,cards:11,caption:"이제, 당신의 세 장을 골라보세요."}};
export function FortuneOrbitInterlude({kind,onDone}){
  const sent=useRef(false),done=useRef(onDone),def=choreography[kind];done.current=onDone;
  function finish(){if(!sent.current){sent.current=true;done.current();}}
  useEffect(()=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;}
    const id=setTimeout(finish,def.ms);return()=>clearTimeout(id);
  },[kind]);
  return createPortal(<main className="fortune-orbit-interlude fortune-shuffle-theatre" data-orbit-film={kind} aria-label={def.caption} style={{"--sequence":def.ms+"ms"}}>
    <div className="fortune-shuffle-halo" aria-hidden="true"/><div className="fortune-shuffle-floor" aria-hidden="true"/>
    {kind==="book"&&<div className="fortune-shuffle-hero" aria-hidden="true"><span className="fortune-shuffle-leaves"/><span className="fortune-shuffle-cover"/></div>}
    <div className="fortune-shuffle-cast" aria-hidden="true">
      {Array.from({length:def.cards},(_,i)=>{
        const offset=i-(def.cards-1)/2, side=Math.sign(offset)||1, set=Math.abs(offset);
        return <span key={i} className="fortune-shuffle-card" style={{"--i":i,"--delay":(set*20+(kind==="book"?140:0))+"ms",
          "--launch":side*(36+set*7)+"cqw","--launch-y":(-20+(i%4)*14)+"cqh","--tilt":(offset*11)+"deg",
          "--cross":(-side*(11+set*2.1))+"cqw","--x":offset*(kind==="book"?8.8:7.05)+"cqw",
          "--y":(set*2.15-3)+"cqh","--twist":offset*6+"deg","--end":offset*5+"cqw"}}><img src={officialDeckBack} alt="" draggable="false"/></span>;
      })}
    </div>
    <div className="fortune-shuffle-veil" aria-hidden="true"/>
    <div className="fortune-shuffle-caption"><small>FORTUNE · 운명의 문</small><p>{def.caption}</p></div>
    <button className="secondary" type="button" onClick={finish}>바로 이동</button>
  </main>,document.body);
}
