// Wait for the actual lobby title. Abort instead of greeting over a selection.
export function welcomeAfterPaint({current,play,doc=document,win=window}){
 let closed=false,frame=0,heading=null,focus=null,stable=0,painted=null,observer=null;
 const listeners=[];
 const watch=(type,fn)=>{doc.addEventListener(type,fn,true);listeners.push([type,fn]);};
 function cancel(){
   if(closed)return;
   closed=true;win.cancelAnimationFrame(frame);observer?.disconnect();
   for(const [event,fn] of listeners)doc.removeEventListener(event,fn,true);
 }
 function reset(){win.cancelAnimationFrame(frame);stable=0;heading=null;
   if(!closed&&!doc.hidden)frame=win.requestAnimationFrame(check);
 }
 function check(){
   if(closed||!current())return cancel();
   if(doc.hidden){stable=0;return;}
   const title=doc.querySelector(".lobby-menu-heading h1"),menu=title?.closest(".lobby-menu");
   if(menu?.dataset.picking==="true"||doc.querySelector(".fortune-orbit-interlude"))return cancel();
   const next=menu?.querySelector('[data-focused="true"]')?.dataset.item;
   if(focus&&next&&next!==focus)return cancel();
   if(next)focus=next;
   if(title!==heading){heading=title;stable=0;}
   const visible=el=>{
     if(!el?.isConnected||!el.getClientRects().length)return false;
     const style=win.getComputedStyle(el);
     return style.visibility==="visible"&&style.display!=="none"&&Number(style.opacity)>=.95;
   };
   let ready=visible(title)&&visible(menu)&&doc.fonts?.status!=="loading";
   if(ready){
     const rect=title.getBoundingClientRect();
     ready=rect.bottom>0&&rect.top<win.innerHeight&&rect.right>0&&rect.left<win.innerWidth;
   }
   if(!ready)stable=0;
   else if(++stable>=3&&(!observer||painted===title||stable>=45)){
     if(!closed&&!doc.hidden&&current()){cancel();play();}
     return;
   }
   frame=win.requestAnimationFrame(check);
 }
 if(win.PerformanceObserver?.supportedEntryTypes?.includes("element")){
   observer=new win.PerformanceObserver(list=>{
     for(const e of list.getEntries())if(e.identifier==="fortune-lobby-title"&&e.renderTime>0)painted=e.element;
   });
   observer.observe({type:"element",buffered:true});
 }
 watch("visibilitychange",reset);
 const leave=e=>{if(e.target?.closest?.(".fortune-orbit-lobby button,.fortune-orbit-viewport"))cancel();};
 watch("pointerdown",leave);watch("click",leave);
 reset();
 return cancel;
}
