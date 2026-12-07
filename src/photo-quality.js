import {palmCropPlan} from "./palm-capture-geometry.js";

export function measurePhoto(canvas,region,palm){
  const {width,height}=canvas;
  const left=Math.max(1,Math.ceil(width*region.left)),right=Math.min(width-1,Math.floor(width*region.right));
  const top=Math.max(1,Math.ceil(height*region.top)),bottom=Math.min(height-1,Math.floor(height*region.bottom));
  const data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,width,height).data;
  const light=i=>data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;
  let total=0,hot=0,detail=0,n=0,texture=0;
  for(let y=top;y<bottom;y+=2)for(let x=left;x<right;x+=2){
    const i=(y*width+x)*4,yStep=width*4,center=light(i);
    const edge=Math.abs(2*center-light(i-4)-light(i+4))+Math.abs(2*center-light(i-yStep)-light(i+yStep));
    total+=center;
    if(center>246)hot++;
    if(edge>=10)texture++;
    detail+=Math.min(edge,48);n++;
  }
  const score=n?detail/n:0;
  const issue=!n?"empty":total/n<44?"dark":total/n>226||hot/n>.16?"glare":
    score<(palm?2.8:2.3)||texture/n<.045?"soft":"";
  const message=issue==="empty"?"촬영 대상이 더 선명하게 보이도록 가까이 와 주세요.":
    issue==="dark"?"빛이 부족합니다. 손이나 얼굴에 고른 빛을 비춰 주세요.":
    issue==="glare"?"반사광이 강합니다. 조명이나 손의 각도를 조금 바꿔 주세요.":
    issue==="soft"?(palm?"손바닥 중앙 주름에 초점이 맞도록 멈춰 주세요. 가까우면 손을 조금 멀리해 보세요.":
      "얼굴에 초점이 맞도록 정면을 보고 잠시 멈춰 주세요."):"";
  return {score,issue,message};
}

export function frameMovement(first,second){
  if(!first||!second)return Infinity;
  return Math.max(...["left","right","top","bottom"].map(key=>Math.abs(first[key]-second[key])));
}

export function palmCrop(canvas,bounds,maxSize,pose){
  const plan=palmCropPlan(pose,canvas.width,canvas.height,maxSize);
  if(plan){
    const cropped=document.createElement("canvas");
    cropped.width=plan.width;cropped.height=plan.height;
    const context=cropped.getContext("2d");
    context.fillStyle="#f0ebe4";context.fillRect(0,0,cropped.width,cropped.height);
    context.setTransform(plan.scale,0,0,plan.scale,-plan.left*plan.scale,-plan.top*plan.scale);
    context.rotate(plan.angle);
    context.drawImage(canvas,0,0);
    return cropped;
  }
  const padding=.075;
  const x=Math.floor(Math.max(0,bounds.left-padding)*canvas.width);
  const y=Math.floor(Math.max(0,bounds.top-padding)*canvas.height);
  const width=Math.ceil(Math.min(1,bounds.right+padding)*canvas.width)-x;
  const height=Math.ceil(Math.min(1,bounds.bottom+padding)*canvas.height)-y;
  const cropped=document.createElement("canvas");
  const scale=Math.min(1,maxSize/Math.max(width,height));
  cropped.width=Math.round(width*scale);cropped.height=Math.round(height*scale);
  cropped.getContext("2d").drawImage(canvas,x,y,width,height,0,0,cropped.width,cropped.height);
  return cropped;
}

export function focusSupport(track){
  const caps=track?.getCapabilities?.()??{};
  const settings=track?.getSettings?.()??{};
  const modes=Array.isArray(caps.focusMode)?caps.focusMode:[];
  const distance=caps.focusDistance;
  return {modes,current:settings.focusMode,width:settings.width,height:settings.height,
    distance:distance&&Number.isFinite(distance.min)&&Number.isFinite(distance.max)&&distance.max>distance.min?distance:null,
    value:settings.focusDistance};
}

export async function applyCameraFocus(track,mode,distance){
  const supported=focusSupport(track);
  if(!supported.modes.includes(mode)||!track.applyConstraints)return false;
  if(mode==="manual"&&(!supported.distance||!Number.isFinite(distance)||distance<supported.distance.min||distance>supported.distance.max))return false;
  await track.applyConstraints({advanced:[{focusMode:mode,...(mode==="manual"?{focusDistance:distance}:{})}]});
  const actual=focusSupport(track);
  return actual.current===mode;
}
