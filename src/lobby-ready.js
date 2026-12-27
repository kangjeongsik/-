// No playback during warm-up. Only the subsequent trusted button may start a session.
export function checkLobbyStart(menu, greeting, source, touch, doc) {
  if (!menu?.isConnected || doc.hidden || doc.fonts?.status === "loading") return false;
  if (!menu.querySelector(".lobby-menu-heading h1")) return false;
  if (Number(menu.dataset.offerCount) && !menu.querySelector(".fortune-orbit-confirm")) return false;
  if ([...menu.querySelectorAll(".fortune-orbit-object img")].some(img=>!img.complete || !img.naturalWidth || !img.dataset.coverReady)) return false;
  if (source && (greeting?.source !== source || !greeting.player)) return false;
  return [source && greeting.player, touch].every(player=>!player || (!player.error && player.readyState >= 3));
}

export function awaitLobbyStart(menu, getGreeting, source, touch, finish, win=window, doc=document) {
  let closed=false, frame, paints=0;
  const stop=()=>{closed=true;win.cancelAnimationFrame(frame);win.clearTimeout(timer)};
  const complete=ok=>{if(!closed){stop();finish(ok)}};
  // Timeout is failure only; never open the menu on a deadline.
  const timer=win.setTimeout(()=>complete(false),12000);
  const check=()=>{
    if(closed)return;
    const greeting=getGreeting();
    if(touch?.error || (source && greeting?.source===source && greeting.player?.error))return complete(false);
    if(checkLobbyStart(menu,greeting,source,touch,doc)){
      if(++paints>=3)return complete(true);
    }else paints=0;
    frame=win.requestAnimationFrame(check);
  };
  frame=win.requestAnimationFrame(check);
  return stop;
}
