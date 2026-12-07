export const FACE_SCAN_ORDER=["forehead","browCenter","brows","eyes","nose","cheeks","lips","chin"];
export const FACE_SCAN_INFO={
 forehead:{label:"이마",title:"삶의 초반",copy:"옛 관상에서는 이마를 인생 앞부분의 흐름과 연결해 봤어요."},
 brows:{label:"눈썹",title:"형제자매",copy:"옛 관상책에서는 눈썹을 형제자매와 관련된 부위로 보기도 했어요."},
 nose:{label:"코",title:"재물운",copy:"옛 관상에서는 코를 재물이 들어오고 쌓이는 흐름과 연결해 봤어요."},
 chin:{label:"턱",title:"삶의 후반",copy:"옛 관상에서는 턱을 인생 뒷부분의 흐름과 연결해 봤어요."},
};
export const FACE_SCAN_LABEL={forehead:"이마",browCenter:"미간",brows:"눈썹",eyes:"눈매",nose:"코",cheeks:"광대",lips:"입매",chin:"턱선"};
export const FACE_INTRO_END=10700;
export const FACE_CARD_MS=4400;
const clamp=(v)=>Math.max(0,Math.min(1,v));
const mix=(a,b,t)=>a+(b-a)*t;
function visible(p){return p&&typeof p.x==="number"&&typeof p.y==="number"&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1}
export function faceWaitFrame(elapsed, anchors={}, {ready=false,reducedMotion=false}={}){
 if(ready)return {stage:"ready",scanY:null,keys:[],focus:null};
 const ms=Math.max(0,elapsed||0);
 const valid=FACE_SCAN_ORDER.filter(key=>visible(anchors[key]));
 if(!reducedMotion&&ms<4200)return {stage:"overview",scanY:mix(.03,.97,clamp(ms/4200)),keys:[],focus:null};
 if(!reducedMotion&&ms<FACE_INTRO_END){
  const scanY=mix(.03,.97,clamp((ms-4600)/6100));
  const keys=valid.filter(key=>anchors[key].y<=scanY).sort((a,b)=>anchors[a].y-anchors[b].y);
  return {stage:"outline",scanY:ms>=4600?scanY:null,keys,focus:keys.at(-1)??null};
 }
 const cardKeys=["forehead","brows","nose","chin"].filter(key=>valid.includes(key));
 const cardIndex=Math.floor(Math.max(0,ms-(reducedMotion?0:FACE_INTRO_END))/FACE_CARD_MS);
 return {stage:"explain",scanY:null,keys:valid,focus:cardKeys.length?cardKeys[cardIndex%cardKeys.length]:null};
}
export function facePointer(anchor,{gutter=12}={}){
 if(!visible(anchor))return null;
 const x=(anchor.x*100).toFixed(2),y=(anchor.y*100).toFixed(2);
 return {x:Number(x),y:Number(y),path:"M100 "+y+" H"+x,lead:Math.max(0,gutter)};
}
