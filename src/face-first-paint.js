import {mediaReady,scenePresentation} from "./scene-output-clock.js";

// The media watchdog only rejects. An audio start requires a fresh visible line.
export async function faceFirstPaint(player,root,id,signal,current,reveal,win=window,doc=document){
  const live=()=>!signal.aborted&&current()&&!doc.hidden&&root?.isConnected;
  if(!live()||!await mediaReady(player,signal)||!live())return false;
  if(!win.IntersectionObserver&&!win.PerformanceObserver?.supportedEntryTypes?.includes("element"))return false;
  const view=scenePresentation(root,'[data-face-first="'+id+'"]',win,doc,true);
  signal.addEventListener("abort",view.cancel,{once:true});
  try{
    reveal();
    return await view.ready&&live()&&view.valid()&&!player.error&&player.readyState>=3;
  }finally{
    signal.removeEventListener("abort",view.cancel);
    view.cancel();
  }
}
