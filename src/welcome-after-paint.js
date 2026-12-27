// A frame callback alone says nothing about whether this title reached the display.
export function welcomeAfterPaint({current,play,audio,doc=document,win=window}){
 let closed=false,frame=0,title=null,focus=null,painted=null,observer=null,intersection=null,seen=false,visibleSince=0;
 const listeners=[];
 const now=()=>win.performance.now();
 let resumedAt=0;
 const titleNode=()=>doc.querySelector(".lobby-menu-heading h1");
 const capture=entries=>{
   for(const e of entries){
     if(e.renderTime>resumedAt&&e.element&&e.element===titleNode()&&
       e.identifier?.startsWith("fortune-lobby-title-")&&e.identifier===e.element.getAttribute("elementtiming"))painted=e;
   }
 };
 function watch(target,event,fn){target?.addEventListener?.(event,fn,true);listeners.push([target,event,fn]);}
 function cancel(){
   if(closed)return;
   closed=true;win.cancelAnimationFrame(frame);observer?.disconnect();intersection?.disconnect();
   for(const [target,event,fn] of listeners)target?.removeEventListener?.(event,fn,true);
 }
 function schedule(){if(!closed&&!frame&&!doc.hidden)frame=win.requestAnimationFrame(check);}
 // A supplied presentation timestamp is already a compositor acknowledgement.
 // Recheck the live route, occlusion and media synchronously on that event.
 function presented(list){
   if(closed||doc.hidden)return;
   capture(list.getEntries());
   if(!painted||painted.element!==titleNode())return;
   win.cancelAnimationFrame(frame);frame=0;
   check();
 }
 function observe(el){
   intersection?.disconnect();seen=false;visibleSince=0;title=el;
   if(!el||!win.IntersectionObserver)return;
   const track="isVisible" in (win.IntersectionObserverEntry?.prototype??{});
   try{intersection=new win.IntersectionObserver(entries=>{
     for(const e of entries)if(e.target===title)seen=e.isIntersecting&&(!track||e.isVisible);
     schedule();
   },track?{trackVisibility:true,delay:100}:{}); // minimum allowed by IntersectionObserver v2
   intersection.observe(el);}catch{intersection?.disconnect();intersection=null;}
 }
 function check(){
   frame=0;
   if(closed||!current())return cancel();
   if(doc.hidden)return;
   const el=titleNode(),menu=el?.closest(".lobby-menu");
   if(menu?.dataset.picking==="true"||doc.querySelector(".fortune-orbit-interlude"))return cancel();
   const next=menu?.querySelector('[data-focused="true"]')?.dataset.item;
   if(focus&&next&&next!==focus)return cancel();
   if(next)focus=next;
   if(el!==title)observe(el);
   if(!audio||audio.error)return cancel();
   const visible=(node,min)=>{
     if(!node?.isConnected||!node.getClientRects().length)return false;
     const style=win.getComputedStyle(node);
     return style.visibility==="visible"&&style.display!=="none"&&Number(style.opacity)>=min;
   };
   capture(observer?.takeRecords?.()??[]);
   const confirmed=el&&painted?.element===el;
   let ready=visible(el,.95)&&visible(menu,confirmed&&menu.classList?.contains("fortune-orbit-lobby") ? .65 : .95)&&doc.fonts?.status!=="loading";
   if(ready){
     const r=el.getBoundingClientRect();
     ready=r.bottom>0&&r.top<win.innerHeight&&r.right>0&&r.left<win.innerWidth;
     if(ready&&doc.elementFromPoint){
       const hit=doc.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
       ready=hit===el||el.contains?.(hit);
     }
   }
   // Without a matching presentation timestamp use the unobscured, settled
   // layout. This is a best-effort fallback, not proof of compositor delivery.
   const settled=node=>!(node?.getAnimations?.()??[]).some(a=>a.pending||a.playState==="running");
   // A staged menu changes layers while geometry may already be stable.
   // In supporting browsers never play ahead of the new title presentation.
   const needPaint=menu?.dataset.staged==="true"&&observer;
   if(needPaint&&!confirmed)return;
   const fallback=!needPaint&&(!intersection||seen)&&settled(menu)&&settled(el);
   if(ready&&(confirmed||fallback)){
     visibleSince ||= confirmed ? painted.renderTime : now();
     // Never let late media or an old buffered entry start a stale greeting.
     if(now()-visibleSince>300)return cancel();
     if(audio.readyState>=3&&current()&&!doc.hidden){
       cancel();
       play();
       return;
     }
   }
   schedule();
 }
 if(win.PerformanceObserver?.supportedEntryTypes?.includes("element")){
   try{
     observer=new win.PerformanceObserver(presented);
     observer.observe({type:"element",buffered:true});
   }catch{observer?.disconnect();observer=null;}
 }
 watch(doc,"visibilitychange",()=>{win.cancelAnimationFrame(frame);frame=0;observe(null);painted=null;resumedAt=now();schedule();});
 const leave=e=>{if(e.target?.closest?.(".fortune-orbit-lobby button,.fortune-orbit-viewport"))cancel();};
 watch(doc,"pointerdown",leave);watch(doc,"click",leave);watch(win,"pagehide",cancel);
 watch(audio,"canplay",schedule);watch(audio,"error",cancel);
 schedule();
 return cancel;
}
