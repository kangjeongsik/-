import {openKioskCamera,stopKioskCamera,cameraProblem} from "./kiosk-devices.js";
import {measurePhoto} from "./photo-quality.js";

// Created only from an explicit consent click. No image leaves this scope.
export function localPreview(video,show,{open=openKioskCamera,load=async()=>{
  const {openPhotoTracker}=await import("./photo-landmarks.js");
  return openPhotoTracker("face");
}}={}){
  let closed=false,media,tracker,timer,timeout,prepared=false,stable=0;
  const track=()=>media?.getVideoTracks()[0];
  function dispose(){
    if(closed)return;
    closed=true;
    clearInterval(timer);clearTimeout(timeout);
    document.removeEventListener("visibilitychange",hide);
    window.removeEventListener("pagehide",cancel);
    track()?.removeEventListener("ended",lost);
    stopKioskCamera(media);
    video.srcObject=null;
    try{tracker?.close();}catch{}
  }
  function end(message){
    if(closed)return;
    dispose();show("off",message);
  }
  function cancel(){end("미리보기를 종료했습니다.");}
  function hide(){if(document.hidden)cancel();}
  function lost(){end("카메라 연결을 확인해 주세요.");}
  function live(){
    return !closed&&!document.hidden&&track()?.readyState==="live"&&!track().muted&&
      video.readyState>=2&&!video.paused&&video.videoWidth>0&&video.videoHeight>0;
  }
  function sample(){
    if(closed)return;
    if(!live())return lost();
    const canvas=document.createElement("canvas");
    canvas.width=512;canvas.height=Math.max(1,Math.round(512*video.videoHeight/video.videoWidth));
    try{
      canvas.getContext("2d").drawImage(video,0,0,canvas.width,canvas.height);
      const pose=tracker.detect(canvas);
      const advice=pose.error||measurePhoto(canvas,pose.bounds,false).message;
      stable=advice?0:stable+1;
      prepared=stable>=3;
      show(prepared?"ready":"checking",advice||"렌즈를 보고 턱을 수평으로 유지해 주세요.");
    }catch{end("위치 확인 기능을 준비하지 못했습니다. 직원에게 알려 주세요.");}
    finally{canvas.width=canvas.height=0;}
  }
  document.addEventListener("visibilitychange",hide);
  window.addEventListener("pagehide",cancel);
  timeout=setTimeout(()=>end("점검 시간이 끝났습니다. 무료로 다시 점검할 수 있습니다."),60000);
  show("checking","카메라를 준비하고 있습니다.");
  void (async()=>{
    try{
      if(document.hidden)return cancel();
      const stream=await open(undefined,{width:1920,height:1080});
      if(closed){stopKioskCamera(stream);return;}
      media=stream;
      track().addEventListener("ended",lost);
      video.srcObject=stream;
      await video.play();
      if(closed)return;
      const model=await load();
      if(closed){model.close();return;}
      tracker=model;
      timer=setInterval(sample,300);
    }catch(error){end(cameraProblem(error));}
  })();
  return {dispose,confirm(){
    if(!prepared||!live())return false;
    sample();
    if(closed||!prepared)return false;
    dispose();return true;
  }};
}
