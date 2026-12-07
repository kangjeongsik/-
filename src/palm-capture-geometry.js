const tips=[4,8,12,16,20];
const fingers=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20],[5,9,13,17]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rotate=({x,y},angle)=>({x:x*Math.cos(angle)-y*Math.sin(angle),y:x*Math.sin(angle)+y*Math.cos(angle)});
function bounds(points){
  return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),
    top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
}

export function palmPose(landmarks,detected,hand,aspect){
  let scanBounds,reviewPose;
  const fail=error=>({palmDetected:true,error,scanBounds,reviewPose});
  if(landmarks.length<21||landmarks.slice(0,21).some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)))
    return fail("손가락 끝부터 손목까지 한 화면에 보여 주세요.");
  const points=landmarks.slice(0,21).map(({x,y})=>({x,y}));
  const raw=bounds(points);
  scanBounds=raw;
  const {left,right,top,bottom}=raw;
  if(left<.012||right>.988||top<.012||bottom>.988)return fail("손가락 끝과 손목이 잘리지 않게 화면 안으로 옮겨 주세요.");

  // Distances and rotation use pixel proportions, not normalized x and y as equal units.
  const physical=points.map(({x,y})=>({x:x*aspect,y}));
  const axis={x:physical[9].x-physical[0].x,y:physical[9].y-physical[0].y};
  const length=Math.hypot(axis.x,axis.y);
  if(length<.08)return fail("손바닥을 카메라 쪽으로 펴 보여 주세요.");
  const angle=-Math.PI/2-Math.atan2(axis.y,axis.x);
  const upright=bounds(physical.map(point=>rotate(point,angle)));
  if(upright.bottom-upright.top<.26||upright.right-upright.left<.21)
    return fail("손바닥이 작게 보입니다. 카메라에 조금 더 가까이 보여 주세요.");
  if(distance(physical[5],physical[17])>=length*.40)
    reviewPose={bounds:raw,palmPose:{points,angle}};
  if(Math.abs((left+right)/2-.5)>.23||Math.abs((top+bottom)/2-.5)>.24)
    return fail("손바닥을 안내 영역 중앙에 맞춰 주세요.");
  const observed=detected?.categoryName?.toLowerCase();
  if(!(detected?.score>=.75)||!["left","right"].includes(observed))
    return fail("손바닥 방향을 확인하는 중입니다. 렌즈 쪽으로 손을 펴 주세요.");
  if(observed!==hand)return fail(`현재 ${observed==="left"?"왼손":"오른손"}으로 인식됐습니다. 촬영할 손을 맞춰 주세요.`);
  if(distance(physical[5],physical[17])<length*.45||tips.slice(1).some((tip,i)=>
    distance(physical[tip],physical[0])<length*(i===3?1.06:1.19)))
    return fail("손바닥이 렌즈를 보도록 펴고 손가락을 살짝 벌려 주세요.");
  const palm=[points[0],points[5],points[9],points[17]];
  const mean=axis=>palm.reduce((sum,point)=>sum+point[axis],0)/palm.length;
  const cx=mean("x"),cy=mean("y");
  return {palmDetected:true,palmPose:{points,angle},bounds:raw,
    detailBounds:bounds(palm.map(({x,y})=>({x:(x+cx)/2,y:(y+cy)/2}))),
    paths:fingers.map(path=>path.map(i=>points[i])),markers:[0,...tips].map(i=>points[i])};
}

export function palmCropPlan(pose,width,height,maxSize){
  if(!pose||!Number.isFinite(pose.angle)||!pose.points?.length)return null;
  const frame=pose.points.map(({x,y})=>rotate({x:x*width,y:y*height},pose.angle));
  const area=bounds(frame);
  const padding=Math.max(area.right-area.left,area.bottom-area.top)*.105;
  const cropWidth=area.right-area.left+2*padding,cropHeight=area.bottom-area.top+2*padding;
  const scale=Math.min(1,maxSize/Math.max(cropWidth,cropHeight));
  return {angle:pose.angle,left:area.left-padding,top:area.top-padding,scale,width:Math.max(1,Math.round(cropWidth*scale)),
    height:Math.max(1,Math.round(cropHeight*scale))};
}


export const palmPortraitAspect=4/5;
export function palmViewRegion(width,height,mode){
  if(mode!=="portrait")return {x:0,y:0,width,height};
  const w=Math.min(width,height*palmPortraitAspect),h=Math.min(height,width/palmPortraitAspect);
  return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}

export function palmSkinRegion(pose,width,height,maxSize){
  const plan=palmCropPlan(pose,width,height,maxSize);
  if(!plan)return null;
  const project=({x,y})=>{
    const p=rotate({x:x*width,y:y*height},plan.angle);
    return {x:(p.x-plan.left)*plan.scale/plan.width,y:(p.y-plan.top)*plan.scale/plan.height};
  };
  const [wrist,thumb,thumbJoint,index,middle,ring,pinky]=[0,1,2,5,9,13,17].map(i=>project(pose.points[i]));
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const center=mix(wrist,middle,.52);
  // Knuckle centers are not the skin boundary. Include the thenar and
  // hypothenar edges where crease ends often lie, without entering fingers.
  const rim=(p,x,y=0)=>({x:p.x+x,y:p.y+y});
  const thumbSide=Math.sign(thumbJoint.x-pinky.x)||-1;
  const outward=Math.min(.048,Math.abs(index.x-pinky.x)*.15);
  return [rim(mix(wrist,thumb,.52),outward*thumbSide),rim(thumbJoint,outward*.72*thumbSide),
    rim(index,0,-.015),rim(middle,0,-.02),rim(ring,0,-.017),rim(pinky,-outward*thumbSide,-.008),
    rim(mix(wrist,pinky,.60),-outward*thumbSide),rim(mix(wrist,pinky,.20),-outward*.90*thumbSide)]
    .map(point=>mix(point,center,.035))
    .map(({x,y})=>({x:Math.min(.995,Math.max(.005,x)),y:Math.min(.995,Math.max(.005,y))}));
}
