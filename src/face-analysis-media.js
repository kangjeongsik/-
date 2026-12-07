const safePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
const paths={
  outline:["outline"],forehead:["forehead"],browCenter:["browCenter"],
  brows:["browL","browR"],eyes:["eyeL","eyeR"],nose:["nose","noseTip"],noseTip:["noseTip"],
  noseWings:["noseTip"],cheeks:["cheekL","cheekR"],lips:["lips"],chin:["chin"],
  balance:["forehead","nose","chin"],peaks:["forehead","nose","cheekL","cheekR","chin"]
};
export function highlightCapturedFace(geometry,regions=[]){
  if(!geometry)return [];
  const [outline,eyeL,eyeR,lips]=geometry.paths??[];
  const measured={...geometry.facePortrait,outline,eyeL,eyeR,lips};
  return [...new Set(regions.flatMap(region=>Object.hasOwn(paths,region)?paths[region]:[]))]
    .flatMap(name=>Array.isArray(measured[name])&&measured[name].length>=2&&measured[name].every(safePoint)?[{name,points:measured[name]}]:[]);
}
export function prepareFaceAnalysisPhoto(captured,requestedImage,now=Date.now()){
  if(!captured||!Number.isFinite(captured.expiresAt)||captured.expiresAt<=now||captured.image!==requestedImage||
    typeof requestedImage!=="string"||requestedImage.length>85000||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(requestedImage))return null;
  const {aspect,geometry}=captured;
  if(!Number.isFinite(aspect)||aspect<.4||aspect>3.2)return null;
  const outline=geometry?.paths?.[0];
  const aligned=Array.isArray(outline)&&outline.length>=22&&outline.every(safePoint);
  return {
    image:requestedImage,aspect,
    geometry:aligned?{bounds:geometry.bounds,paths:geometry.paths,facePortrait:geometry.facePortrait,foreheadGuide:geometry.foreheadGuide,faceScan:geometry.faceScan}:null
  };
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function faceDisplayCrop(aspect,bounds,target=1.22){
  const full={x:0,y:0,w:1,h:1,aspect};
  const {left,top,right,bottom}=bounds??{};
  if(![left,top,right,bottom].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||right<=left||bottom<=top||aspect<=0||target<=0)return full;
  const shape=target/aspect;
  const h=Math.min(1,1/shape,Math.max(.54,(bottom-top)*1.35,(right-left)*1.55/shape));
  const w=shape*h;
  if(w<right-left||h<bottom-top)return full;
  const centerX=(right+left)/2,centerY=(top+bottom)/2+(bottom-top)*.12;
  const x=clamp(centerX-w/2,Math.max(0,right-w),Math.min(left,1-w));
  const y=clamp(centerY-h/2,Math.max(0,bottom-h),Math.min(top,1-h));
  return {x,y,w,h,aspect:target};
}
