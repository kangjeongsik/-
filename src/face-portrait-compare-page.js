import React from "react";
import {createRoot} from "react-dom/client";
import {captureGeometry} from "./photo-landmarks.js";
import {drawFacePortraitWash} from "./face-portrait-wash.js";
import {facePortraitExtras,makeFacePortrait} from "./face-portrait-geometry.js";
import {SessionFacePortrait} from "./face-portrait.jsx";
import {renderStudy,printStudy} from "./face-portrait-contour-study.js";

const $=id=>document.getElementById(id);
const $status=$("status"),video=$("video"),source=$("source"),printButtons=$("widths");
const oldRoot=createRoot($("old"));
let runtime=null,stream=null,sequence=0,camEpoch=0,current=null,mode="screen",ppi=576;
function status(s,error=false){$status.textContent=s;$status.dataset.error=String(error);}
function busy(on){
  $("photo").disabled=on;$("open").disabled=on||Boolean(stream);
  $("take").disabled=on||!stream||video.readyState<2;
}
function closeCamera(){
  camEpoch++;
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  $("camera").hidden=true;busy(false);
}
function clearComparison(){
  sequence++;
  if(current){
    current.study.canvas.width=0;
    for(const image of current.receipts.values())image.width=0;
    current=null;
  }
  source.removeAttribute("src");$("ref").hidden=true;$("ref").open=false;
  oldRoot.render(null);$("new").replaceChildren();$("clear").disabled=true;
}
function show(){
  const receipt=mode==="receipt";
  $("screen").setAttribute("aria-pressed",String(!receipt));$("receipt").setAttribute("aria-pressed",String(receipt));
  $("paper58").setAttribute("aria-pressed",String(ppi===384));$("paper80").setAttribute("aria-pressed",String(ppi===576));
  $("panels").classList.toggle("print",receipt);$("panels").dataset.paper=String(ppi);
  printButtons.hidden=!receipt;
  if(!current)return;
  oldRoot.render(React.createElement(SessionFacePortrait,{portrait:current.before,proof:receipt?"ink":"woodcut"}));
  let art=current.study.canvas;
  if(receipt){
    if(!current.receipts.has(ppi))current.receipts.set(ppi,printStudy(current.study,ppi));
    art=current.receipts.get(ppi);
  }
  art.setAttribute("role","img");art.setAttribute("aria-label",receipt?"새 흑백 초상의 "+(ppi===384?"58":"80")+"밀리미터 영수증 폭 미리보기":"실제 사진의 이목구비와 머리 윤곽으로 그린 새 초상");
  $("new").replaceChildren(art);
}

async function getRuntime(){
  if(!runtime){
    runtime=(async()=>{
      const {FilesetResolver,FaceLandmarker,ImageSegmenter}=await import("@mediapipe/tasks-vision");
      const files=await FilesetResolver.forVisionTasks("/vision/wasm");
      const options={runningMode:"IMAGE",baseOptions:{modelAssetPath:"/vision/face.task",delegate:"CPU"},numFaces:2};
      const segOptions={runningMode:"IMAGE",baseOptions:{modelAssetPath:"/src/fortune-selfie-multiclass.tflite",delegate:"CPU"},outputCategoryMask:false,outputConfidenceMasks:true};
      let face;
      try{
        face=await FaceLandmarker.createFromOptions(files,options);
        const segmenter=await ImageSegmenter.createFromOptions(files,segOptions);
        return {face,segmenter};
      }catch(error){
        face?.close();throw new Error("로컬 초상 모델을 열지 못했습니다. 비교판 설치 완료 메시지와 로컬 서버 주소를 확인한 뒤 다시 열어 주세요.",{cause:error});
      }
    })().catch(error=>{runtime=null;throw error;});
  }
  return runtime;
}
const dimensions=media=>[media.videoWidth||media.naturalWidth||media.width,media.videoHeight||media.naturalHeight||media.height];
function snapshot(media){
  const [w,h]=dimensions(media);
  if(!w||!h)throw Error("사진이나 카메라 화면을 읽지 못했습니다.");
  const scale=Math.min(1,960/Math.max(w,h)),canvas=document.createElement("canvas");
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  canvas.getContext("2d",{willReadFrequently:true}).drawImage(media,0,0,canvas.width,canvas.height);
  return canvas;
}

async function processFrame(canvas){
  closeCamera();clearComparison();busy(true);$("clear").disabled=false;
  const token=sequence;
  try{
    status("내 PC에서 얼굴 특징점과 머리·피부·옷 영역을 확인하는 중입니다.");
    const {face,segmenter}=await getRuntime();
    if(token!==sequence)return;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(token!==sequence)return;
    const aspect=canvas.width/canvas.height, detected=face.detect(canvas);
    const geometry=captureGeometry(detected,"face",null,aspect);
    if(!geometry||geometry.error)throw Error(geometry?.error??"사진에서 얼굴을 찾지 못했습니다.");
    geometry.facePortrait=facePortraitExtras(detected.faceLandmarks[0]);
    const frame=canvas.toDataURL("image/jpeg",.90);
    const wash=await drawFacePortraitWash(frame,geometry,aspect);
    if(token!==sequence)return;
    const comparison=makeFacePortrait({...geometry,faceWash:wash},aspect);
    const clean=makeFacePortrait(geometry,aspect);
    if(!comparison||!clean)throw Error("선명한 얼굴 윤곽을 찾지 못했습니다. 다시 촬영해 주세요.");
    const study=renderStudy(canvas,geometry,clean,segmenter);
    current={before:comparison,study,receipts:new Map()};
    source.src=frame;$("ref").hidden=false;show();
    status("같은 사진 한 장으로 만든 비교 결과입니다. ‘영수증 폭’에서도 눈매와 외곽을 확인해 보세요.");
  }catch(error){
    if(token===sequence){
      clearComparison();status(error instanceof Error?error.message:"초상을 그리지 못했습니다. 다시 시도해 주세요.",true);
      busy(false);
    }
  }finally{
    canvas.width=0;if(token===sequence)busy(false);
  }
}
$("open").onclick=async()=>{
  if(!navigator.mediaDevices?.getUserMedia){status("이 로컬 브라우저에서 카메라 연결을 지원하지 않습니다. 이 PC의 사진 열기를 이용해 주세요.",true);return;}
  closeCamera();clearComparison();const token=++camEpoch;$("camera").hidden=false;busy(true);
  status("카메라 권한을 확인하고 있습니다.");
  try{
    const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1920},height:{ideal:1080},facingMode:"user"}});
    if(token!==camEpoch){media.getTracks().forEach(t=>t.stop());return;}
    stream=media;video.srcObject=media;await video.play();
    if(token===camEpoch){busy(false);status("준비되면 ‘지금 촬영’을 눌러 주세요.");}
  }catch{
    if(token===camEpoch){closeCamera();status("카메라를 열지 못했습니다. 브라우저 카메라 권한과 USB 연결 상태를 확인하거나 이 PC의 사진을 열어 주세요.",true);}
  }
};
video.onloadeddata=()=>{if(stream)$("take").disabled=false;};
$("take").onclick=()=>{try{void processFrame(snapshot(video));}catch(error){status(error.message,true);}};
$("close").onclick=()=>{closeCamera();status("카메라를 껐습니다.");};
$("clear").onclick=()=>{closeCamera();clearComparison();status("이 화면의 사진과 초상을 지웠습니다.");};
$("photo").onchange=async event=>{
  const input=event.target,file=input.files?.[0];input.value="";
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>24*1024*1024){status("24MB 이하 JPG, PNG 또는 WebP 사진을 선택해 주세요.",true);return;}
  closeCamera();clearComparison();const token=sequence;busy(true);$("clear").disabled=false;
  const link=URL.createObjectURL(file),photo=new Image();
  try{
    photo.src=link;await photo.decode();
    if(token===sequence)void processFrame(snapshot(photo));
  }catch{
    if(token===sequence){clearComparison();busy(false);status("사진 파일을 열지 못했습니다. 다른 사진으로 시도해 주세요.",true);}
  }finally{URL.revokeObjectURL(link);photo.removeAttribute("src");}
};
$("screen").onclick=()=>{mode="screen";show();};$("receipt").onclick=()=>{mode="receipt";show();};
$("paper58").onclick=()=>{ppi=384;show();};$("paper80").onclick=()=>{ppi=576;show();};
window.addEventListener("pagehide",()=>{closeCamera();clearComparison();});
