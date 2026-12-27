// Rasterize related layers together while the live attract surface covers them.
// A status paint lets the browser handle input before starting the next group.
export const warmGroups=["poster","covers"];
export function onStatusPaint(node,next,win=window,doc=document){
  let closed=false,observer,intersection,frame,queued=false;
  function stop(){
    closed=true;
    observer?.disconnect();
    intersection?.disconnect();
    win.cancelAnimationFrame(frame);
    doc.removeEventListener("visibilitychange",resume);
  }
  function advance(){
    if(closed||!node.isConnected||doc.hidden)return;
    stop();
    next();
  }
  function enqueue(){
    if(closed||doc.hidden||queued)return;
    queued=true;
    // Give queued touch and focus events priority over the next raster group.
    win.cancelAnimationFrame(frame);
    frame=win.requestAnimationFrame(()=>{
      const run=()=>{queued=false;advance()};
      if(win.scheduler?.postTask)win.scheduler.postTask(run,{priority:"background"});
      else run();
    });
  }
  function yieldLayout(){
    if(closed||doc.hidden||queued||frame)return;
    frame=win.requestAnimationFrame(()=>{
      frame=win.requestAnimationFrame(()=>{frame=0;enqueue()});
    });
  }
  function resume(){
    win.cancelAnimationFrame(frame);
    frame=0;queued=false;
    intersection?.disconnect();
    if(closed||doc.hidden)return;
    // Layout fallback for missing Element Timing. It only advances hidden
    // painting. The existing cover/audio readiness and title gate still apply.
    if(win.IntersectionObserver){
      intersection=new win.IntersectionObserver(entries=>{
        if(entries.some(e=>e.target===node))yieldLayout();
      });
      intersection.observe(node);
    }else yieldLayout();
  }
  doc.addEventListener("visibilitychange",resume);
  if(win.PerformanceObserver?.supportedEntryTypes?.includes("element")){
    try{
      observer=new win.PerformanceObserver(list=>{
        if(list.getEntries().some(e=>e.element===node&&e.renderTime>0))enqueue();
      });
      observer.observe({type:"element"});
    }catch{observer?.disconnect()}
  }
  resume();
  return stop;
}

export function waitForOrbit(menu,start,win=window){
  const parent=menu.parentElement;
  const cover=parent?.querySelector(".lobby-attract[data-work]");
  if(!cover)return start();
  let cleanup,done=false;
  const watch=new win.MutationObserver(()=>{
    if(done||cover.isConnected&&cover.hasAttribute("data-work"))return;
    done=true;
    watch.disconnect();
    if(menu.isConnected)cleanup=start();
  });
  watch.observe(cover,{attributes:true,attributeFilter:["data-work"]});
  watch.observe(parent,{childList:true});
  return ()=>{done=true;watch.disconnect();cleanup?.()};
}
