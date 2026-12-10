const pairs=[[10,152],[33,133],[263,362],[133,362],[98,327],[61,291],[1,152],[50,280],[172,397]];
const weights=[1.1,.6,.6,.9,1,1,.7,.6,.8];
export function faceRatios(points,aspect=1){
 const point=i=>points?.[i];
 const distance=(a,b)=>{
  const x=point(a),y=point(b);
  return [x?.x,x?.y,y?.x,y?.y].every(Number.isFinite)?Math.hypot((x.x-y.x)*aspect,x.y-y.y):NaN;
 };
 const base=distance(234,454);
 if(!Number.isFinite(base)||base<.07)return null;
 const ratios=pairs.map(([a,b])=>distance(a,b)/base);
 return ratios.every(n=>Number.isFinite(n)&&n>.015&&n<3)?ratios:null;
}
export function pickClosestFace(ratios,references){
 if(!Array.isArray(ratios)||ratios.length!==weights.length||!ratios.every(Number.isFinite))return null;
 let winner=null,best=Infinity;
 for(const ref of references){
  if(!Array.isArray(ref.ratios)||ref.ratios.length!==weights.length||!ref.ratios.every(Number.isFinite))continue;
  const distance=ratios.reduce((s,x,i)=>s+weights[i]*(x-ref.ratios[i])**2,0);
  if(distance<best){best=distance;winner=ref;}
 }
 return winner;
}
let model;
export async function readEventFace(image){
 model??=import("@mediapipe/tasks-vision").then(async({FaceLandmarker,FilesetResolver})=>{
  const files=await FilesetResolver.forVisionTasks("/vision/wasm");
  return FaceLandmarker.createFromOptions(files,{runningMode:"IMAGE",numFaces:2,baseOptions:{modelAssetPath:"/vision/face.task",delegate:"CPU"}});
 }).catch(error=>{model=undefined;throw error;});
 const result=(await model).detect(image).faceLandmarks;
 if(result.length!==1)return null;
 const face=result[0],ratios=faceRatios(face,image.naturalWidth/image.naturalHeight);
 if(!ratios)return null;
 const marks=[33,133,362,263,1,61,291,13,152,10,234,454,199,168].map(i=>[face[i].x,face[i].y]);
 return {ratios,marks};
}