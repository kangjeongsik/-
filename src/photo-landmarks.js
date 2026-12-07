import {measureForeheadGuide} from "./face-forehead-guide.js";
import {facePortraitExtras} from "./face-portrait-geometry.js";
import {captureScanMesh} from "./face-scan-mesh.js";
import {palmPose} from "./palm-capture-geometry.js";
const faceOutline=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109,10];
const leftEye=[33,160,158,133,153,144,33],rightEye=[362,385,387,263,373,380,362];
const lowerFace=[61,40,37,0,267,270,291,321,314,17,84,91,61];
export function captureGeometry(result,kind,hand,frameAspect=1,{maxTurn=.26}={}){
  const groups=kind==="face"?result.faceLandmarks:result.landmarks;
  if(groups?.length!==1)return {error:kind==="face"?"얼굴 한 명이 프레임에 들어오게 해 주세요.":"손바닥 한 개를 프레임에 보여 주세요."};
  const points=groups[0];
  if(kind==="palm")return palmPose(points,(result.handedness??result.handednesses)?.[0]?.[0],hand,frameAspect);
  const indices=faceOutline;
  const frame=indices.map(i=>points[i]);
  if(frame.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return {error:"특징점이 선명하게 보이도록 다시 촬영해 주세요."};
  const xs=frame.map(p=>p.x),ys=frame.map(p=>p.y);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  if(left<.04||right>.96||top<.04||bottom>.96)return {error:"촬영 대상 전체가 안내 영역 안에 들어오게 해 주세요."};
  if(right-left<.20||bottom-top<.26)return {error:"카메라에 조금 더 가까이 와 주세요."};
  if(right-left>.85||bottom-top>.88)return {error:"카메라에서 조금 물러나 촬영 대상 전체를 보여 주세요."};
  if(Math.abs((left+right)/2-.5)>.19||Math.abs((top+bottom)/2-.5)>.20)
    return {error:"촬영 대상을 화면 중앙에 맞춰 주세요."};
  const paths=[];
  const a=points[33],b=points[263],nose=points[1];
  if(!a||!b||!nose||b.x<=a.x)return {error:"얼굴을 정면으로 보여 주세요."};
  const tilt=Math.abs(Math.atan2(b.y-a.y,(b.x-a.x)*frameAspect))*180/Math.PI;
  const turn=(nose.x-(a.x+b.x)/2)/(b.x-a.x);
  if(tilt>15||Math.abs(turn)>maxTurn)return {turn,tilt,error:"얼굴이 기울지 않도록 카메라 정면을 바라봐 주세요."};
  paths.push(faceOutline,leftEye,rightEye,lowerFace);
  const xy=p=>({x:p.x,y:p.y});
  return {bounds:{left,right,top,bottom},paths:paths.map(path=>path.map(i=>xy(points[i]))),
    markers:[],turn,facePortrait:facePortraitExtras(points),faceScan:captureScanMesh(points)};
}

export async function openPhotoTracker(kind,geometryOptions){
  const {FilesetResolver,FaceLandmarker,HandLandmarker}=await import("@mediapipe/tasks-vision");
  const vision=await FilesetResolver.forVisionTasks("/vision/wasm");
  const options={baseOptions:{modelAssetPath:`/vision/${kind}.task`,delegate:"CPU"},runningMode:"IMAGE"};
  const tracker=kind==="face"?await FaceLandmarker.createFromOptions(vision,{...options,numFaces:2}):
    await HandLandmarker.createFromOptions(vision,{...options,numHands:2});
  // The tracker and encoded image both use the original unmirrored pixels.
  return {detect:(image,hand)=>{
      const geometry=captureGeometry(tracker.detect(image),kind,hand,image.width/image.height,geometryOptions);
      if(kind==="face"&&geometry.bounds)geometry.foreheadGuide=measureForeheadGuide(image,geometry);
      return geometry;
    },
    close:()=>tracker.close()};
}
