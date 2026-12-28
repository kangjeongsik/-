// Presentation and media readiness are independent. A deadline can only reject.
export function scenePresentation(root, selector, win=window, doc=document, firstCue=false,diag,layoutOnly=false){
  if(!root?.querySelector||!win.requestAnimationFrame)return {ready:Promise.resolve(false),valid:()=>false,cancel(){}};
  let lastVisible=false,node,frame,observer,intersection,seen=false,settled=false,cancelled=false,painted=false,resolve;
  const ready=new Promise(done=>{resolve=done});
  // First live text, never the empty backing. Hit testing normally skips pointer-transparent covers.
  function covered(x,y){
    if(!firstCue||!["tarot","premium"].includes(root.dataset?.filmProduct)||!node.closest?.(".film-caption-band")||!doc.elementFromPoint)return false;
    layers: for(const layer of root.querySelectorAll("*")){
      if(layer.contains(node)||node.contains(layer))continue;
      const box=layer.getBoundingClientRect();
      if(x<box.left||x>=box.right||y<box.top||y>=box.bottom)continue;
      const css=win.getComputedStyle(layer);
      if(css.pointerEvents!=="none"||css.visibility!=="visible"||Number(css.opacity)!==1||
         !css.backgroundColor.startsWith("rgb("))continue;
      for(let a=layer.parentElement;a;a=a.parentElement)if(Number(win.getComputedStyle(a).opacity)<1)continue layers;
      // Probe stacking synchronously, restoring the exact prior inline attribute before yielding.
      const prior=layer.getAttribute("style");
      try{
        layer.style.setProperty("pointer-events","auto","important");
        const top=doc.elementFromPoint(x,y);
        if(top===layer||layer.contains(top))return true;
      }finally{
        if(prior===null)layer.removeAttribute("style");
        else layer.setAttribute("style",prior);
      }
    }
    return false;
  }
  function valid(){
    if(cancelled||doc.hidden||!root?.isConnected||!node?.isConnected||root.querySelector(selector)!==node)return false;
    if(root.querySelector('.film-backdrop[data-backdrop-phase="loading"]'))return false;
    const media=root.querySelector('.time-film-layer[data-phase="loading"]');
    if(media&&!media.querySelector("img")?.naturalWidth)return false;
    const r=node.getBoundingClientRect();
    if(!r.width||!r.height||r.bottom<=0||r.top>=win.innerHeight||r.right<=0||r.left>=win.innerWidth)return false;
    for(let p=node;p;p=p.parentElement){
      const style=win.getComputedStyle(p);
      if(style.display==="none"||style.visibility!=="visible"||Number(style.opacity)<=0)return false;
      if(p===root)break;
    }
    if(covered((r.left+r.right)/2,(r.top+r.bottom)/2))return false;
    const hit=doc.elementFromPoint?.((r.left+r.right)/2,(r.top+r.bottom)/2);
    return !doc.elementFromPoint||Boolean(hit&&(node.contains(hit)||hit.contains(node)));
  }
  function finish(ok){
    if(settled)return;
    diag?.(firstCue?"caption-finish":"panel-finish",{ok,seen,painted,cancelled,connected:Boolean(node?.isConnected),observer:Boolean(observer),visible:lastVisible});
    settled=true;win.clearTimeout(deadline);win.cancelAnimationFrame(frame);
    observer?.disconnect();intersection?.disconnect();resolve(ok);
  }
  function cancel(){cancelled=true;finish(false)}
  function entries(list){
    for(const e of list)if(e.element===node&&e.renderTime>0&&e.identifier===node?.getAttribute("elementtiming"))painted=true;
  }
  function check(fresh=[]){
    if(settled)return;
    win.cancelAnimationFrame(frame);
    const next=root?.querySelector(selector);
    if(node!==next){
      node=next;diag?.(firstCue?"caption-node":"panel-node",{present:Boolean(node)});seen=false;painted=false;intersection?.disconnect();
      if(node&&win.IntersectionObserver){
        // An empty backing may be intersecting but not visibility-certified under a filter.
        // Allow mounting text after layout; only the separate live glyph gate can release audio.
        const track=(firstCue||!layoutOnly)&&"isVisible" in (win.IntersectionObserverEntry?.prototype??{});
        intersection=new win.IntersectionObserver(records=>{
          for(const e of records)if(e.target===node)seen=e.isIntersecting&&(!track||e.isVisible);
        },track?{trackVisibility:true,delay:100}:{});
        intersection.observe(node);
      }
    }
    if(Array.isArray(fresh))entries(fresh);
    entries(observer?.takeRecords?.()??[]);
    const visible=valid();
    if(diag)lastVisible=visible;
    if(visible){
      // Fallback for unsupported or missing element entries, without counting frames.
      let stable=true;
      for(let p=node;p;p=p.parentElement){
        if((p.getAnimations?.()??[]).some(a=>(a.pending||a.playState==="running")&&a.effect?.getTiming?.().iterations!==Infinity))stable=false;
        if(p===root)break;
      }
      if(painted||(!firstCue||!observer)&&stable&&(seen||!win.IntersectionObserver))return finish(true);
    }
    frame=win.requestAnimationFrame(check);
  }
  const deadline=win.setTimeout(()=>{diag?.(firstCue?"caption-timeout":"panel-timeout");finish(false)},8500);
  if(win.PerformanceObserver?.supportedEntryTypes?.includes("element")){
    try{
      observer=new win.PerformanceObserver(list=>check(list.getEntries()));
      observer.observe({type:"element",buffered:true});
    }catch{observer?.disconnect();observer=null}
  }
  check();
  return {ready,valid,cancel};
}

// A fresh caption node is mounted only after the current clip is ready.
// No timer can approve playback. A failed presentation uses normal retry UI.
let firstCueSerial=0;
export function withFirstCaption(base,root,reveal,win=window,doc=document,diag){
  const id="cue-"+(++firstCueSerial);
  let view,cancelled=false;
  const valid=()=>!cancelled&&!doc.hidden&&root?.isConnected&&(!base||base.valid())&&(!view||view.valid());
  return {
    ready:base?.ready??Promise.resolve(true),valid,
    async caption(){
      if(!valid()||view)return false;
      view=scenePresentation(root,'[data-first-cue="'+id+'"]',win,doc,true,diag);
      reveal(id);
      return await view.ready&&valid();
    },
    cancel(){
      cancelled=true;
      view?.cancel();base?.cancel();
    }
  };
}

export function mediaReady(player,signal){
  if(signal?.aborted||player.error)return Promise.resolve(false);
  if(player.readyState>=3)return Promise.resolve(true);
  return new Promise(resolve=>{
    const finish=ok=>{
      clearTimeout(deadline);
      player.removeEventListener("canplay",check);
      player.removeEventListener("error",fail);
      signal?.removeEventListener("abort",fail);
      resolve(ok);
    };
    const fail=()=>finish(false),check=()=>{if(player.readyState>=3)finish(true)};
    const deadline=setTimeout(fail,8500);
    player.addEventListener("canplay",check);
    player.addEventListener("error",fail);
    signal?.addEventListener("abort",fail);
    check();
  });
}

// Use the output head when available. No wall-time extrapolation on a suspended context.
export function playedSeconds(c){
  if(c.kind!=="decoded"){
    const a=c.player;
    if(!c.started||a.seeking||a.paused||a.readyState<2)return null;
    return a.currentTime;
  }
  if(c.context.state!=="running")return null;
  const output=c.context.getOutputTimestamp?.()?.contextTime;
  const head=Number.isFinite(output)?Math.min(output,c.context.currentTime):c.context.currentTime;
  return head>c.start?(head-c.start)*c.speed:null;
}

export function sampleWhileVisible(read,win=window,doc=document){
  let frame,closed=false;
  function update(){
    if(closed)return;
    if(!doc.hidden)read();
    if(!closed)frame=win.requestAnimationFrame?.(update);
  }
  update();
  return ()=>{closed=true;win.cancelAnimationFrame?.(frame)};
}
