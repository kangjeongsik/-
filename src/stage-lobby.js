// Scope reuse to this mounted menu and exact cover nodes/sources.
// A changed offer, failed decode or evicted image must never inherit readiness.
const primed = new WeakMap();
function prepare(menu,images,doc){
  const same=primed.get(menu);
  if(same&&same.items.length===images.length&&images.every((img,i)=>
    img===same.items[i].img&&img.src===same.items[i].src&&
    (!same.finished||img.complete&&img.naturalWidth)))return same.pending;
  const ticket={items:images.map(img=>({img,src:img.src}))};
  // Two decoders at most. The foreground click joins the same queue.
  let next=0;
  async function decode(){
    while(next<images.length){
      if(!menu.isConnected||primed.get(menu)!==ticket)throw Error("Stale lobby");
      const {img,src}=ticket.items[next++];
      try{
        if(img.decode)await img.decode();
        if(img.src!==src||!img.complete||!img.naturalWidth)throw Error("Missing lobby cover");
        if(menu.dataset?.progressive==="covers"&&primed.get(menu)===ticket&&menu.isConnected)
          img.dataset.coverReady="true";
      }catch(err){
        if(menu.dataset?.progressive!=="covers")throw err;
        // Only decoration may fail. Keep the real labelled button operable.
      }
    }
  }
  if(menu.dataset?.progressive==="covers")
    for(const {img} of ticket.items)delete img.dataset.coverReady;
  primed.set(menu,ticket);
  ticket.pending=Promise.all([decode(),decode()]);
  ticket.pending.then(()=>{ticket.finished=true},()=>{if(primed.get(menu)===ticket)primed.delete(menu)});
  return ticket.pending;
}

export function primeLobby(menu,doc=document){
  if(!menu?.isConnected)return;
  const images=Array.from(menu.querySelectorAll(".fortune-orbit-object img"));
  for(const img of images){img.decoding="async";img.loading="eager"}
  prepare(menu,images,doc);
  // The lobby uses installed system fonts. No external font or service fetch.
  for(const spec of ['700 40px system-ui','400 18px system-ui'])
    doc.fonts?.load?.(spec,"나의 운명을 만나는 곳").catch(()=>{});
}

export function stageLobby(menu,audio,reveal,doc=document,win=window){
  let disposed=false,frame=0,ready=false;
  const alive=()=>!disposed&&menu.isConnected;
  const images=Array.from(menu.querySelectorAll(".fortune-orbit-object img"));
  const cleanup=()=>{
    disposed=true;
    win.cancelAnimationFrame(frame);
    doc.removeEventListener("visibilitychange",resume);
    for(const event of events)audio?.removeEventListener(event,resume);
    win.clearTimeout(watchdog);
  };
  const finish=ok=>{
    if(!alive())return;
    cleanup();
    reveal(ok);
  };
  function resume(){
    win.cancelAnimationFrame(frame);
    if(!alive()||!ready||doc.hidden)return;
    if(audio&&!audio.error&&audio.readyState<3)return;
    // Let the compositor build the menu behind the retained attract layer.
    frame=win.requestAnimationFrame(()=>{
      if(!alive()||doc.hidden)return;
      frame=win.requestAnimationFrame(()=>{
        if(!alive()||doc.hidden)return;
        finish(!audio||(!audio.error&&audio.readyState>=3));
      });
    });
  }
  const events=["canplay","error"];
  for(const event of events)audio?.addEventListener(event,resume);
  doc.addEventListener("visibilitychange",resume);
  // Fail open to a usable silent menu if an asset never resolves. Never schedule audio by time.
  const watchdog=win.setTimeout(()=>finish(false),10000);
  const covers=prepare(menu,images,doc);
  // A labelled orbit with independent controls can paint without artwork.
  const progressive=menu.dataset?.progressive==="covers";
  Promise.all([doc.fonts?.ready,progressive?undefined:covers]).then(()=>{ready=true;resume();},()=>finish(false));
  return cleanup;
}
