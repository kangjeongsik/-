import {faceExampleStage,faceModelPractice} from "./face-model-library.js";
import {faceModelStory} from "./face-model-story.js";
import {faceCombinedTopics} from "./face-model-topics.js";
import {faceLongIllustration,faceLongReportExtra,teenLongIllustrations,teenReportExtra} from "./face-long-illustration.js";
import {distinguishFaceGroups} from "./face-reading-cases.js";
import {faceForeheadLean} from "./face-forehead-lean.js";
import {facePhotoLean} from "./face-photo-lean.js";
import {faceRegionPractice} from "./face-region-practice.js";
import {deepenFaceRegion} from "./face-reading-depth.js";
import {prepareFaceFollowups} from "./face-choice-followups.js";
import {chinDetailFromPhoto,selectFaceDiscovery} from "./face-discovery.js";
import {faceCoreQuestions} from "./face-core-questions.js";
import {faceGuidedReading} from "./face-guided-reading.js";
import {faceStoryHook,faceStoryClosing} from "./face-story-hook.js";
import {faceGentle,faceGentleGroup} from "./face-gentle-flow.js";
// Verified cultural source, not a method for predicting actual personal outcomes.
// _Gujin tushu jicheng_, Arts 631, quoting _Shenxiang quanbian_, 十二宮訣.
export const sourcedFaceVoiceMin=3;
export const sourcedFaceVoiceSceneLimit=165;
const classic="https://zh.wikisource.org/wiki/欽定古今圖書集成/博物彙編/藝術典/第631卷#十二宮訣";
const opening="지금부터 전통 관상에서 얼굴을 어떻게 풀이했는지 살펴볼게요. 실제 성격이나 미래를 알아맞히는 것은 아니에요.";
const sources={
  forehead:{name:"이마",heading:"이마와 어린 시절",chapter:"상모",meaning:"옛 관상에서는 이마를 어린 시절과 연결해 봤어요.",scope:/이마|머리선/u,
  },
  browCenter:{name:"미간",heading:"두 눈썹 사이를 살피는 법",chapter:"명궁",meaning:"옛 관상에서는 두 눈썹 사이를 얼굴의 중심으로 봤어요.",scope:/미간|눈썹 사이/u,
  },
  brows:{name:"눈썹",heading:"눈썹과 형제자매",chapter:"형제",meaning:"옛 관상에서는 눈썹을 보고 형제자매 사이를 풀이했어요.",scope:/눈썹/u,
  },
  eyes:{name:"눈매",heading:"눈과 집안 살림",chapter:"전택",meaning:"눈을 집과 살림살이의 상징으로 본 옛 관상책도 있어요.",scope:/눈매|눈꼬리|눈의|눈은|눈이|눈꺼풀|양쪽 눈|흰자|검은자|눈동자|홍채/u,
  },
  nose:{name:"코",heading:"코와 재물운",chapter:"재백",meaning:"옛 관상에서 코는 재물운을 보는 자리예요.",scope:/콧대|콧등|코끝|콧방울|콧구멍|코는/u,
  },
  chin:{name:"턱",heading:"턱과 나이 든 뒤의 삶",chapter:"상모",meaning:"옛 관상에서 턱은 나이 든 뒤의 삶을 상징했어요.",scope:/턱|아래턱/u,
  },
};
const unsafe=/https?:|[<>{}\n\r]|\d{4}[-./]\d{1,2}|주민등록|전화번호|정신질환|건강 상태|부자가 될|성격(?:을|이|은)|신원|지능|실제 재산/u;
const uncertain=/모호|흐릿|가려|확인할 수 없|안 보|보이지 않|분명하지 않|판단.{0,5}어렵|잘 모르|불확실|알 수 없/u;
const negatedShape=/않|아니|없|못|불분명|모호|거의 같은|비슷한|넘지|지나지|닿지|나가지|드러나지|향하지|들리지|보기 어렵/u;
const ambiguity=/각도|고개|카메라|그림자|빛 때문에|~|추정|같기도|듯한/u;
const norm=s=>String(s??"").normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"");
const t=(s)=>Array.from(s).length;
// These comparisons explicitly describe a visible shape. A phrase such as
// "doesn't look curved" on its own is not evidence that a hidden feature is visible.
const visibleComparisons={
 nose:/^콧등은 정면에서 크게 굽어 보이지 않고 비교적 곧게 이어져요[.!]?$/u,
 brows:/^눈썹은 양쪽 모두 끝이 눈꼬리보다 크게 바깥으로 나가 보이지 않고, 거의 비슷한 폭에서 마무리돼요[.!]?$/u,
};
function spoken(s){
 if(visibleComparisons.nose.test(s))return "콧등이 거의 곧아요.";
 if(visibleComparisons.brows.test(s))return "양쪽 눈썹 끝은 눈꼬리와 거의 같은 위치에 있어요.";
 let line=s.trim().replace(/[.!?。！？]+$/u,"")
  .replace(/눈은 가로로 길게 벌어지기보다 (?:적당한|단정한) 길이로 보이며,\s*/gu,"")
  .replace(/눈은 가로로 길게 퍼지기보다 단정한 길이로 보이[^,]{0,5},\s*/gu,"")
  .replace(/^\s*상하 폭은 크게 넓지 않/gu,"윗눈꺼풀과 아랫눈꺼풀 사이는 넓지 않")
  .replace(/미간 주변이 깊게 패이거나 강한 음영으로 갈라져 보이(?:진|지는) 않(?:아요|습니다|는다)/gu,"두 눈썹 사이가 깊게 들어가 보이지는 않아요")
  .replace(/하관 윤곽/gu,"턱선").replace(/치켜오르/gu,"올라가").replace(/양쪽에서 턱끝으로 내려오며 급격히 꺾이지 않고 완만한 곡선으로 모인다/gu,"양쪽에서 턱끝으로 부드럽게 모여요")
  .replace(/^미간은 두 눈썹/u,"두 눈썹").replace(/크게 굴곡 없이 비교적 곧게 내려오는 인상이 보여요/gu,"거의 곧게 내려와요")
  .replace(/급격히/gu,"크게").replace(/과하게 올라가거나 처지지 않고 수평에 가까/gu,"크게 올라가거나 처지지 않고 거의 수평에 가까").replace(/큰 굴곡 없이 비교적 곧게/gu,"거의 곧게").replace(/둥글게 맺혀요/gu,"둥글어요").replace(/전체적으로 너무 얇지는 않아요/gu,"많이 얇지는 않아요")
  .replace(/이어집니다$/u,"이어져요").replace(/굽습니다$/u,"굽어요").replace(/갑니다$/u,"가요").replace(/모입니다$/u,"모여요").replace(/가깝습니다$/u,"가까워요")
  .replace(/이어지고,\s*/g,"이어져요. ").replace(/마무리되고,\s*/g,"마무리돼요. ").replace(/드러나고,\s*/g,"드러나요. ")
  .replace(/나뉜다$/u,"나뉘어요").replace(/보인다$/u,"보여요")
  .replace(/맺힌다$/u,"맺혀요").replace(/퍼진다$/u,"퍼져요")
  .replace(/이어진다$/u,"이어져요").replace(/마무리된다$/u,"마무리돼요")
  .replace(/드러난다$/u,"드러나요").replace(/받친다$/u,"받쳐요")
  .replace(/보입니다$/u,"보여요").replace(/([가-힣])입니다$/u,(_,c)=>c+((c.charCodeAt(0)-0xac00)%28?"이에요":"예요"))
  .replace(/있습니다$/u,"있어요").replace(/않습니다$/u,"않아요")
  .replace(/됩니다$/u,"돼요").replace(/않는다$/u,"않아요").replace(/않다$/u,"않아요")
  .replace(/됩니?다$/u,"돼요").replace(/형태다$/u,"모양이에요")
  .replace(/편이다$/u,"편이에요").replace(/가깝다$/u,"가까워요")
  .replace(/이어지며,\s*/gu,"이어져요. ").replace(/내려오며,\s*/gu,"내려와요. ")
  .replace(/놓이며,\s*/gu,"놓여 있어요. ").replace(/얇지 않으며,\s*/gu,"아주 얇지는 않아요. ".replace("아주 ",""))
  .replace(/흐름이다$/u,"흐름이에요").replace(/윤곽이다$/u,"윤곽이에요")
  .replace(/떨어져 있다$/u,"떨어져 있어요").replace(/나란히 있다$/u,"나란히 있어요")
  .replace(/자리한다$/u,"자리해요").replace(/뻗는다$/u,"뻗어요").replace(/만난다$/u,"만나요")
  .replace(/이룬다$/u,"이뤄요").replace(/위치를 잡는다$/u,"위치를 잡아요")
  .replace(/느껴진다$/u,"느껴져요").replace(/유지한다$/u,"유지해요")
  .replace(/과도하게 /gu,"크게 ").replace(/안쪽에서 바깥쪽으로 완만한 곡선을 이루며/gu,"안쪽에서 바깥쪽으로 부드럽게 휘어")
  .replace(/과하게 올라가거나 처지지 않고 수평에 가까워요/gu,"거의 수평이에요")
  .replace(/전체적으로 너무 얇지는 않아요/gu,"많이 얇지는 않아요")
  .replace(/둥글게 맺혀요/gu,"둥글어요")
  .replace(/좌우 눈매의 기울기가 크게 다르지 않아요/gu,"양쪽 눈매가 비슷한 각도예요")
  .replace(/^미간은 양 눈썹 안쪽 끝 사이가 좁지 않게 비어 있고, 세로로 (?:크게|급격한) 굴곡 없이 평평해 보여요/u,"두 눈썹 사이에 여유가 있어요. 가운데는 평평해 보여요")
  .replace(/좌우 눈썹 사이가 지나치게 좁지 않게 열려 보이며,\s*중심부가 매끈한 편이에요/gu,"두 눈썹 사이는 많이 좁지 않고, 가운데는 매끈해 보여요")
  .replace(/^미간은 두 눈썹/u,"두 눈썹")
  .replace(/눈썹산이 크게 각지지 않아요/gu,"눈썹 윗부분이 뾰족하지 않아요")
  .replace(/크게 굴곡 없이 비교적 곧게 내려오는 인상이 보여요/gu,"거의 곧게 내려와요")
  .replace(/상하 폭은 크게 넓지 않아요/gu,"윗눈꺼풀과 아랫눈꺼풀 사이는 넓지 않아요")
  .replace(/눈썹 끝은 각 눈꼬리보다 바깥으로 더 나가지 않게 비슷한 선에서 마무리돼요/gu,"눈썹 끝이 눈꼬리와 비슷한 위치에 있어요")
  .replace(/눈썹은 전체가 완만한 곡선이고 눈썹 끝은/gu,"눈썹은 전체적으로 부드럽게 휘어 있어요. 끝은")
  .replace(/크게 휘지 않고 비교적 곧게 내려와요/gu,"거의 곧게 내려와요")
  .replace(/턱끝은 둥글게 마감되고, 턱의 아래 윤곽선이 날카롭지 않게 완만하게 이어져요/gu,"턱끝은 둥글고 아래 턱선은 부드럽게 이어져요")
  .replace(/턱의 가로폭이 좁게 모이기보다는 아래에서 안정적으로 받치는 형태로 보여요/gu,"턱 아래쪽은 폭이 크게 좁아지지 않아요")
  .replace(/콧방울은 좌우로 크게 벌어지지 않고 코끝 아래에서 단정하게 자리해요/gu,"콧방울은 양옆으로 크게 벌어지지 않아요")
  .replace(/눈썹은 전체적으로 두껍고 진하며, 눈썹산이 완만하게 올라간 뒤 끝으로 갈수록 가늘어져요/u,"눈썹은 굵고 진해요. 끝으로 갈수록 가늘어져요")
  .replace(/미간은 좌우 눈썹 사이에 비교적 좁지 않은 여백이 있고, 주름이나 깊은 음영이 두드러지지 않아요/u,"두 눈썹 사이는 많이 좁지 않아요. 주름이나 짙은 그늘은 두드러지지 않아요")
  .replace(/미간은 눈썹 사이가 가까워 보이고 세로 주름이 옅게 보여요/u,"두 눈썹이 가까이 있고, 그 사이에 옅은 세로 주름이 보여요")
  .replace(/미간은 비교적 좁지 않게 열려 보이고, 콧대 시작부와 매끈하게 이어져 보여요/u,"두 눈썹 사이는 많이 좁지 않아요. 가운데에서 콧대로 부드럽게 이어져요")
  .replace(/두 눈은 가로로 길게 벌어지기보다 또렷한 타원형에 가깝고, 눈동자와 흰자 경계가 선명해요/u,"두 눈은 타원형에 가까워요. 눈동자와 흰자의 경계가 또렷해요")
  .replace(/양쪽 눈썹 꼬리는 각 눈의 바깥쪽 끝과 비슷한 선상까지 이어져 보여요/u,"양쪽 눈썹 끝은 눈꼬리와 비슷한 자리에 있어요")
  .replace(/미간 폭은 크게 좁거나 넓지 않고, 눈썹 안쪽 끝이 서로 가까이 모이지도 멀어지지도 않게 떨어져 있어요/u,"두 눈썹 사이가 아주 좁거나 넓지는 않아요");
 line=line
  .replace(/^미간은 비교적 좁지 않게 여백이 확보돼 보여요$/u,"두 눈썹 사이는 많이 좁지 않아요")
  .replace(/^미간 위쪽으로 콧대 시작부가 부드럽게 이어져 보여요$/u,"두 눈썹 사이에서 콧대로 부드럽게 이어져요")
  .replace(/^미간이 비교적 좁고, 미간 중심에 옅은 세로 주름이 보여요$/u,"두 눈썹 사이가 좁아 보이고, 가운데 옅은 세로 주름이 있어요")
  .replace(/^미간 폭이 좁아 보이고, 눈썹 안쪽 시작점이 서로 가까워 보여요$/u,"두 눈썹의 안쪽 끝이 서로 가까워 보여요")
  .replace(/^양쪽 눈썹은 완만한 곡선으로 휘며 두께 변화가 크지 않게 이어져 보여요$/u,"눈썹은 양쪽 다 부드럽게 휘고, 굵기가 거의 일정해요")
  .replace(/^눈썹이 짙고 두께가 있으며, 전체적으로 완만한 아치형 곡선을 이뤄요$/u,"눈썹이 짙고 도톰해요. 전체적으로 부드럽게 휘어 있어요")
  .replace(/^양쪽 눈은 가로로 길게 늘어나기보다 비교적 단정한 폭으로 보여요$/u,"양쪽 눈은 옆으로 길게 늘어난 모양은 아니에요")
  .replace(/^양쪽 눈이 수평에 가깝게 놓이고 흰자·검은자의 대비가 비교적 또렷해요$/u,"두 눈은 거의 같은 높이에 있고, 흰자와 검은자가 또렷이 구분돼요")
  .replace(/^양쪽 눈이 가로로 길게 놓이고, 눈꼬리가 크게 올라가거나 내려가지 않은 인상이어요$/u,"두 눈은 옆으로 길고, 눈꼬리가 크게 올라가거나 내려가지 않았어요")
  .replace(/^턱끝은 지나치게 뾰족하지 않고 둥근 곡선으로 마감돼 보여요$/u,"턱끝은 뾰족하지 않고 둥글어요")
  .replace(/^아래턱 라인은 양쪽이 매끈하게 이어지며 각이 강하게 드러나지 않아요$/u,"턱선은 양쪽이 큰 각 없이 부드럽게 이어져요")
  .replace(/^턱끝이 뾰족하기보다는 둥글고, 아래턱 윤곽이 좌우로 비교적 넓게 잡혀 보여요$/u,"턱끝은 둥글고, 아래턱은 양옆으로 넓어 보여요")
  .replace(/^아래턱 윤곽이 크게 꺾이지 않고 이어져 보여요$/u,"아래턱은 큰 각 없이 부드럽게 이어져요")
  .replace(/^미간 공간이 비교적 좁게 보이고, 눈썹 시작점이 서로 가까워 보여요$/u,"두 눈썹의 안쪽 끝이 서로 가까워 보여요")
  .replace(/^눈썹은 전체적으로 완만한 곡선을 이루고 두께가 비교적 고르게 보여요$/u,"눈썹은 부드럽게 휘고, 굵기가 거의 일정해요")
  .replace(/^눈은 가로로 길게 찢어진 형태라기보다 완만한 폭으로 보여요$/u,"눈은 옆으로 길게 뻗은 모양은 아니에요")
  .replace(/^양쪽 눈의 크기와 위치는 큰 비대칭이 두드러지지 않아요$/u,"두 눈의 크기와 위치는 크게 다르지 않아 보여요")
  .replace(/^아래턱 윤곽선이 부드럽게 내려와요$/u,"턱선은 아래로 부드럽게 이어져요")
  .replace(/^미간은 양 눈썹 안쪽 사이에 여백이 있고, 그 공간의 윤곽은 비교적 평평하게 이어져 보여요$/u,"두 눈썹 사이에 틈이 있고 그 부분은 평평해 보여요")
  .replace(/눈꺼풀 라인/gu,"눈꺼풀 선");
 return /(?:요|죠|네요|습니다|입니다)$/u.test(line)?line.trim()+".":null;

}
function evidenceFor(section,spec){
 if(section?.visibility!=="visible"||typeof section.observation!=="string")return [];
 const s=section.observation.trim();
 if(t(s)<15||t(s)>280||unsafe.test(s))return [];
 return (s.match(/[^.!?。！？]+[.!?。！？]?/gu)??[]).map(x=>x.trim())
   .filter(x=>spec.scope.test(x)&&(!uncertain.test(x)||visibleComparisons[section.key]?.test(x))&&t(norm(x))>=8&&t(x)<=145);
}
const shapePart=(s)=>s.split(/[.,;。]/u).map(x=>x.trim()).filter(x=>!uncertain.test(x)&&!ambiguity.test(x));
const addFact=(items,key,value,choices)=>{
 if(Object.hasOwn(choices,value))items.push({key,value,text:choices[value]});
};
function structuredEvidence(region,structured){
 const out=[];
 if(region==="nose"){
  const n=structured?.nose;
  if(!n||["partly_hidden","hidden"].includes(structured.noseCoverage))return out;
  addFact(out,"bridge",n.bridge,{straight:"콧등이 거의 곧아요.",curved:"콧등이 곡선을 그리며 내려와요."});
  addFact(out,"bridgeProfile",n.bridgeProfile,{prominent:"콧등이 높게 솟아 보여요.",low:"콧등이 낮게 이어져 보여요."});
  addFact(out,"tip",n.tip,{full:"코끝이 도톰해 보여요."});
  if(structured.view==="front"){
   if(n.tipDirection==="upturned"&&n.openings==="clearly_visible"){
    out.push({key:"upturnedOpenings",value:"confirmed",text:"정면에서 코끝이 위로 들려 콧구멍이 뚜렷하게 보여요."});
   }else addFact(out,"openings",n.openings,{clearly_visible:"정면에서 콧구멍이 또렷하게 보여요.",not_clearly_visible:"정면에서는 콧구멍이 뚜렷하게 보이지 않아요."});
  }
 }else if(region==="brows"&&structured?.view==="front"&&!["partly_hidden","hidden"].includes(structured.browCoverage)){
  const b=structured.brows;
  if(b?.leftTail===b?.rightTail)addFact(out,"tails",b?.leftTail,{
   past_eye:"양쪽 눈썹 끝이 눈꼬리보다 바깥까지 이어져요.",
   short_of_eye:"양쪽 눈썹이 눈꼬리에 닿기 전에 끝나요.",
   aligned:"양쪽 눈썹 끝이 눈꼬리와 비슷한 위치에 있어요."});
 }
 return out;
}

const consensusFields={
 nose:{bridge:["straight","curved"],bridgeProfile:["prominent","low"],tip:["full","not_full"],
  tipDirection:["upturned","not_upturned"],openings:["clearly_visible","not_clearly_visible"]},
 brows:{leftTail:["past_eye","aligned","short_of_eye"],rightTail:["past_eye","aligned","short_of_eye"]},
};
const consensusMessages={
 nose:"코의 자세한 모양은 이 사진에서 뚜렷하게 보이지 않아요.",
 brows:"이 사진에서는 눈썹이 눈꼬리보다 더 길게 뻗었는지 알기 어려워요.",
};
export function reconcileFaceShapeEvidence(primary,review){
 if(!primary||typeof primary!=="object")return {shape:undefined,disagreements:new Set(),fields:{}};
 const shape={view:primary.view,noseCoverage:primary.noseCoverage,browCoverage:primary.browCoverage};
 const disagreements=new Set(),fieldsByRegion={};
 const coverage={nose:"noseCoverage",brows:"browCoverage"};
 for(const [region,fields] of Object.entries(consensusFields)){
  const key=coverage[region], observed=primary[key], second=review?.[key];
  if(["partly_hidden","hidden"].includes(second))shape[key]=second;
  const r={};shape[region]=r;
  const frontal=primary.view==="front"&&review?.view==="front";
  const clear=observed==="clear"&&second==="clear";
  for(const [f,allowed] of Object.entries(fields)){
   const a=primary[region]?.[f],b=review?.[region]?.[f];
   if(!frontal||!clear){r[f]="unclear";continue;}
   if(allowed.includes(a)&&allowed.includes(b)&&a!==b){disagreements.add(region);(fieldsByRegion[region]??=[]).push(f);}
   r[f]=allowed.includes(a)&&a===b?a:"unclear";
  }
 }
 return {shape,disagreements,fields:fieldsByRegion};
}

function ruleFromFacts(region,facts,structured,verified){
 if(structured?.view!=="front")return null;
 const has=(key,value)=>facts.some(f=>f.key===key&&f.value===value);
 if(region==="nose"){
  if(verified&&has("bridge","straight")&&has("bridgeProfile","prominent")&&has("tip","full")&&has("upturnedOpenings","confirmed"))
   return {id:"full-nose-openings",keys:["bridge","bridgeProfile","tip","upturnedOpenings"],
     speech:"전통 관상에서는 곧고 높은 콧대와 도톰한 코끝을 재물이 넉넉한 상징으로, 위로 향한 코끝 아래는 들어온 돈을 남기는 데 신경 쓸 상징으로 따로 봤어요."};
  if(has("upturnedOpenings","confirmed")&&!has("tip","full"))
   return {id:"upturned-nostrils",keys:["upturnedOpenings"],speech:"옛 관상책에는 이 모양을 두고, 돈이 들어와도 모아 두기 어려운 모습에 빗댄 풀이가 있어요."};
  if(!has("upturnedOpenings","confirmed")&&structured.nose?.tipDirection!=="upturned"&&has("bridge","straight")&&has("bridgeProfile","prominent")&&has("tip","full"))
   return {id:"full-straight-nose",keys:["bridge","bridgeProfile","tip"],speech:"옛 관상책에서는 콧대가 곧고 높으면서 코끝이 도톰한 모습을 재물이 넉넉한 상징으로 봤어요."};
 }
 if(region==="brows"&&has("tails","past_eye"))
   return {id:"brows-past-eye-corners",keys:["tails"],speech:"옛 관상책은 이렇게 눈썹이 길게 뻗은 모양을 형제자매가 잘 지내는 모습에 빗댔어요."};
 return null;
}
function findRule(region,quotes){
 const pieces=quotes.flatMap(shapePart);
 if(region==="nose"){
   const straight=pieces.find(x=>/콧(?:대|등).{0,29}(?:곧게|곧은|반듯)/u.test(x)&&!/곧지|반듯하지/u.test(x));
   const full=pieces.find(x=>/코끝.{0,19}(?:도톰|두툼|도톰하|살집이 있)/u.test(x)&&!/(?:도톰|두툼|살집).{0,9}(?:않|아니|적|없)/u.test(x));
   const up=pieces.find(x=>/정면.{0,38}콧구멍.{0,19}(?:위를 향|위쪽으로 들)/u.test(x)&&!/향하지|들리지|향한.{0,8}(?:아니|않)|향한다고.{0,10}(?:보기 어렵|할 수 없)/u.test(x));
   const raised=pieces.find(x=>/콧(?:대|등).{0,22}(?:높게 솟|오똑하|높이 솟)/u.test(x)&&!/오똑하.{0,6}(?:않|아니)|높지|솟지|높게 솟.{0,8}(?:않|아니)/u.test(x));
   if(straight&&full&&raised&&!up)return {id:"full-straight-nose",parts:[straight,full,raised],
     speech:"옛 관상책에서는 콧대가 곧고 높으면서 코끝이 도톰하면 재물이 넉넉한 모양으로 봤어요."};
   if(up&&!full)return {id:"upturned-nostrils",parts:[up],
     speech:"옛 관상책에서는 정면에서 콧구멍이 위를 향해 보이면 재물이 잘 모이지 않는 모양으로 봤어요."};
 }
 if(region==="brows"){
  const moon=pieces.find(x=>/눈썹.{0,22}초승달/u.test(x)&&/가지런|고르게/u.test(x)&&!/가지런하지|고르지/u.test(x));
  const beyond=pieces.find(x=>/눈썹(?:의)?(?:\s*(?:바깥쪽|끝|꼬리)){0,2}.{0,12}(?:눈꼬리|눈의 바깥쪽 끝).{0,9}(?:너머|바깥까지|지나|보다.{0,6}바깥)/u.test(x)&&!negatedShape.test(x));
  if(beyond)return {id:"brows-past-eye-corners",parts:[beyond],
    speech:"옛 관상책은 이렇게 눈썹이 길게 뻗은 모양을 형제자매가 잘 지내는 모습에 빗댔어요."};
  if(moon)return {id:"crescent-brows",parts:[moon],speech:"옛 관상책에서는 눈썹이 초승달처럼 가지런히 굽은 경우를 형제자매가 화목한 모습에 빗댔어요."};
 }
 return null;
}
function tentativeNoseObservation(section,primary,review){
 if(section?.visibility!=="visible"||primary?.view!=="front"||review?.view!=="front"||
     primary.noseCoverage!=="clear"||review.noseCoverage!=="clear")return null;
 const observed=section.observation??"";
 if(typeof observed!=="string"||unsafe.test(observed)||observed.length>280||/(?:흐려|가려|그림자|비친|조명 때문|판단하기 어렵|확인하기 어렵)/u.test(observed))return null;
 const fields=[
  {key:"tip",value:"full",signal:/코끝.{0,16}(?:도톰|두툼)/u,against:/코끝.{0,22}(?:얇|납작)|(?:도톰|두툼).{0,11}(?:않|아니)/u,
   view:"사진상으로는 코끝이 도톰한 쪽에 가까워 보여요.",
   note:"옛 관상에서는 도톰한 코끝에 곧고 높은 콧대까지 함께 보일 때, 재물을 차곡차곡 모으는 모습에 빗댔어요. 지금 보이는 코끝만으로 그 풀이가 맞는다고 단정하진 않아요."},
  {key:"bridge",value:"curved",signal:/콧(?:대|등).{0,22}(?:곡선|휘어|굽어)/u,against:/콧(?:대|등).{0,16}(?:곧|반듯)|(?:휘어|굽어).{0,8}않/u,
   view:"사진상으로는 콧등이 살짝 휘어 이어지는 쪽에 가까워 보여요.",
   note:"옛 관상에서는 곧고 높은 콧대에 도톰한 코끝이 함께 보일 때 붙이는 재물 풀이가 있어요. 여기서 보이는 콧등에는 그 풀이를 그대로 붙이기 어려워요."}
 ];
 return fields.find(({key,value,signal,against})=>{
   const a=primary.nose?.[key],b=review.nose?.[key];
   return ((a===value&&b==="unclear")||(b===value&&a==="unclear"))&&signal.test(observed)&&!against.test(observed);
 })??null;
}

export function buildSourcedFaceConsultation(sections,structured,verification){
 const strict=verification?.required===true;
 const check=strict?reconcileFaceShapeEvidence(structured,verification?.evidence):null;
 const source=check?.shape??structured;
 const lookup=new Map((Array.isArray(sections)?sections:[]).map(x=>[x.key,x]));
 const groups=[],seenQuotes=new Set();
 for(const [key,spec] of Object.entries(sources)){
  const section=lookup.get(key);
  const coverage=key==="nose"?source?.noseCoverage:key==="brows"?source?.browCoverage:undefined;
  if(["partly_hidden","hidden"].includes(coverage))continue;
  const quotes=evidenceFor(section,spec).filter(x=>!seenQuotes.has(norm(x)));
  const disputed=check?.disagreements.has(key)??false;
  const facts=section?.visibility==="visible"?structuredEvidence(key,source):[];
  const tentative=strict&&key==="nose"?tentativeNoseObservation(section,structured,verification?.evidence):null;
  if(!quotes.length&&!facts.length&&!tentative)continue;
  const factRule=disputed?null:ruleFromFacts(key,facts,source,strict);
  const rule=(structured||strict)&&(key==="nose"||key==="brows")?null:findRule(key,quotes);
  const speakable=quotes.filter(q=>spoken(q)&&(!strict||key!=="nose")&&(!strict||key!=="brows"||
   !/눈꼬리|눈의 바깥|눈가.{0,8}끝|길|짧|연장|뻗/u.test(q)));
  const applied=rule&&rule.parts.every(p=>speakable.some(q=>q.includes(p)))?rule:null;
  const proof=applied?speakable.filter(q=>applied.parts.some(p=>q.includes(p))):speakable.slice(0,2);
  if(!proof.length&&!facts.length&&!tentative)continue;
  const shownFacts=factRule?facts.filter(f=>factRule.keys.includes(f.key)):key==="nose"?
   [...facts.filter(f=>f.key==="openings"||f.key==="upturnedOpenings"||f.key==="tip"),...facts.filter(f=>f.key==="bridge"||f.key==="bridgeProfile")].slice(0,3):facts.slice(0,3);
  const extra=shownFacts.length&&key==="brows"&&!factRule?proof.filter(q=>!/눈꼬리|눈의 바깥쪽 끝|눈의 바깥 끝/u.test(q)).slice(0,1):[];
  const words=shownFacts.length?[...extra.map(spoken),...shownFacts.map(f=>f.text)]:proof.map(spoken);
  if(tentative)words.push(tentative.view);
  for(const q of proof)seenQuotes.add(norm(q));
  const observation=words.join(" ")
    .replace("두 눈썹 사이는 많이 좁지 않아요. 두 눈썹 사이에서 콧대로 부드럽게 이어져요.","두 눈썹 사이는 많이 좁지 않고 가운데에서 콧대로 부드럽게 이어져요.")
    .replace(/^(?:정면 )?사진(?:에서|을 보면)\s*/u,"");
  const dispute=key==="nose"?(check?.fields?.nose??[]):[];
  const context=tentative&&!factRule&&!applied?tentative.note:disputed?(dispute.includes("openings")?
    (dispute.includes("tip")||dispute.includes("tipDirection")?
      "이 사진만으로는 코끝 모양과 콧구멍이 얼마나 보이는지 확실하지 않아요.":
      "정면에서 콧구멍이 얼마나 보이는지는 사진만으로 확실하지 않아요."):
    dispute.includes("tipDirection")?
    shownFacts.some(f=>f.key==="openings"&&f.value==="clearly_visible")?
      "콧구멍은 보여도 코끝이 위로 들렸는지는 이 사진만으로 알기 어려워요.":
      "코끝이 위로 들렸는지는 이 사진만으로 알기 어려워요.":
    dispute.includes("tip")?"코끝이 얼마나 도톰한지는 이 사진에서 뚜렷하게 보이지 않아요.":consensusMessages[key]):key==="nose"&&!factRule&&!applied&&source?.view==="front"?
    shownFacts.some(f=>f.key==="openings"&&f.value==="clearly_visible")?
      "옛 관상에서는 코끝이 위로 들린 모양을 따로 봤어요. 사진에서 콧구멍이 보인다고 해서 코끝이 들렸다는 뜻은 아니에요.":
    shownFacts.some(f=>f.key==="tip"&&f.value==="full")&&source.nose?.bridgeProfile==="unclear"?
      "옛 관상에서는 코끝뿐 아니라 콧대 높이도 함께 봤어요. 이 사진에서는 콧대가 얼마나 높은지 알기 어려워요.":null:null;
  const interpretation=factRule?.speech??applied?.speech??null;
  groups.push({region:key,title:spec.heading,meaning:spec.meaning,observation,interpretation,context,...((disputed&&!interpretation)?{disputed:true}:{}),
    rule:factRule?.id??applied?.id??null,...(tentative?{tentative:{view:tentative.view,note:tentative.note}}:{}),evidence:shownFacts.length?[...extra.map(quote=>({region:key,quote})),...shownFacts.map(({key:feature,value})=>({region:key,feature,value}))]:proof.map(quote=>({region:key,quote})),source:{url:classic,chapter:spec.chapter}});
 }
 return groups;
}
const faceModernTone=copy=>typeof copy==="string"?copy
  .replace(/옛 관상책/gu,"전통 관상 문헌")
  .replace(/옛 관상학/gu,"전통 관상학")
  .replace(/옛 관상/gu,"전통 관상")
  .replace(/옛 책/gu,"전통 문헌")
  .replace(/옛 풀이/gu,"전통 풀이")
  .replace(/이 옛 이야기/gu,"이 풀이")
  .replace(/이 옛 비유/gu,"이 비유")
  .replace(/옛 재물 비유/gu,"전통 관상의 재물 비유"):copy;
export function makeSourcedFacePlan(sections,structured,verification,{quality,questionFirst=false,workInterest,audience,extended=false,lively=false,businessFocus=false,respectfulFlow=false,choiceFollowup=false,comboReading=false,coherentFlow=false,lifeStage}={}){
 const groups=buildSourcedFaceConsultation(sections,structured,verification);
 if(groups.length<2)return null;
 const primary=selectFaceDiscovery(groups);
 const detail=verification?.required===true?chinDetailFromPhoto(groups):null;
 const discovery=primary??detail;
 for(const item of [primary,detail].filter(Boolean)){
  const focus=groups.find(g=>g.region===item.region);
  if(focus.interpretation)focus.interpretation=[focus.interpretation,item.text].join(" ");
  else focus.context=[item.text,focus.context].filter(Boolean).join(" ");
 }
 const hasRegion=key=>groups.some(g=>g.region===key);
 const covered=v=>["hidden","partly_hidden"].includes(v);
 const omitted=[];
 if(!hasRegion("brows")&&(covered(structured?.browCoverage)||sections?.some(s=>s.key==="brows")))omitted.push("눈썹");
 if(!hasRegion("nose")&&(covered(structured?.noseCoverage)||sections?.some(s=>s.key==="nose")))omitted.push("코");
 const scopeNote=omitted.length?
   "이 사진에선 "+omitted.join("과 ")+" 모양을 자세히 확인하기 어려워요. 잘 보이는 부위부터 살펴볼게요.":
   quality==="partial"?"이 사진에서 모양이 또렷하게 보이는 부위만 살펴볼게요.":"";
 const hook=lively&&questionFirst&&!respectfulFlow?faceStoryHook(groups):null;
 const close=lively&&questionFirst&&!respectfulFlow?faceStoryClosing(groups,hook):null;
 const questions=questionFirst&&!choiceFollowup?faceCoreQuestions(groups,{workInterest,audience,lively,hook,businessFocus}):[];
 const used=new Set(),spokenSentences=new Set();
 const overviewRegion=questions[0]?.region;
 const hasBusiness=questions.some(q=>q.id==="face-answer-business");
 // Let the overview own its main interpretation. The detail chapter can show
 // the photo or offer a new fact, but should not make the same point again.
 const freshDetail=g=>{
  if(overviewRegion!==g.region||g.tentative)return g.interpretation??g.context;
  if(g.rule==="full-straight-nose"||g.rule==="upturned-nostrils")
    return "옛 관상책에는 코 주변을 곳간과 부엌에 빗댄 대목도 있어요. 재물 이야기를 왜 코에서 시작했는지 보여 주는 비유예요.";
  return null;
 };
 const ordered=discovery?[...groups.filter(g=>g.region===discovery.region),...groups.filter(g=>g.region!==discovery.region)]:groups;
 const shown=choiceFollowup?groups.map(faceGentleGroup).map(deepenFaceRegion):groups;
 const currentForehead=shown.find(g=>g.region==="forehead");
 const forehead=choiceFollowup?faceForeheadLean(sections.find(s=>s.key==="forehead"),currentForehead):currentForehead;
 const withForehead=forehead&&forehead!==currentForehead?[forehead,...shown.filter(g=>g.region!=="forehead")]:shown;
 const typed=choiceFollowup?withForehead.map(g=>facePhotoLean(g,structured,verification?.evidence,sections.find(s=>s.key===g.region))).map(g=>({...g,practice:faceRegionPractice(g,audience)})):withForehead;
 const classified=choiceFollowup?distinguishFaceGroups(typed,{rawNose:structured?.nose,checkedNose:verification?.evidence?.nose,audience}):typed;
 const stage=audience==="child"?"neutral":audience==="teen"?"teen":audience==="adult"&&lifeStage!=="teen"?faceExampleStage(lifeStage):"neutral";
 const portraits=choiceFollowup&&comboReading?classified.map(g=>({...g,practice:faceModelPractice(g,stage)||g.practice})):classified;
 const displayGroups=choiceFollowup?portraits.map(g=>({...g,meaning:faceModernTone(g.meaning),interpretation:faceModernTone(g.interpretation),context:faceModernTone(g.context),practice:faceModernTone(g.practice)})):
   respectfulFlow?[...ordered].sort((a,b)=>Number(b.region==="nose")-Number(a.region==="nose")).map(faceGentleGroup):ordered;
 const absentStages=choiceFollowup?[
   ["forehead","옛 관상에서는 이마로 인생의 초반을 이야기했어요. 이 사진에서는 이마의 높이와 폭을 함께 확인할 수 없어, 다음으로 보이는 부위부터 자세히 살펴볼게요.","이마와 인생의 초반"],
   ["eyes","옛 관상에서는 눈매로 밖에서 맡는 자리를 이야기하기도 했어요. 이번 사진에선 눈매를 충분히 확인하기 어려워 다음 부위로 넘어갈게요.","눈매와 사회에서 맡는 자리"],
   ["nose","옛 관상에서는 코를 재백궁, 곧 재물운을 살피던 자리로 불렀어요. 이번 사진에서 코의 모양을 충분히 확인하지 못해 개인 재물 풀이는 붙이지 않았어요.","코에 담긴 재물 이야기"],
   ["chin","옛 관상에서는 턱으로 인생의 후반을 이야기했어요. 이번 사진에서는 아래턱 전체 윤곽을 읽기 어려워, 사진에서 확인한 부분까지만 풀이했어요.","턱과 나이 든 뒤의 삶"],
 ]:[];
 const visualOrder=["forehead","browCenter","brows","eyes","nose","chin"];
 const greeting=respectfulFlow?"사진에서 보이는 부분을 하나씩 살펴볼게요. 옛 관상에서 그 부위를 어떻게 읽었는지부터 이야기해 드릴게요.":lively?"같은 얼굴도 어디를 보느냐에 따라 이야기가 달라져요. 오늘은 옛 관상의 비유를 사진과 함께 읽어볼게요.":opening;
 const modelStory=choiceFollowup&&comboReading?faceModelStory(displayGroups,audience):null;
 const actualFirst=visualOrder.map(k=>displayGroups.find(g=>g.region===k)).find(Boolean)??displayGroups[0];
 const bridgeOpen={forehead:"이마에서 시작해, 얼굴에서 또렷하게 보이는 다른 부분으로 이야기를 이어갈게요.",browCenter:"이 사진에서는 눈썹 사이부터 살펴보면 이야기가 쉬워요.",brows:"이번에는 눈썹에서 이야기를 시작해 볼게요.",eyes:"먼저 눈매부터 함께 살펴볼게요.",nose:"사진에서 보이는 코의 윤곽부터 살펴볼게요.",chin:"먼저 턱선에서 보이는 부분부터 짚어볼게요."};
 const thematicClose={forehead:"처음 살펴본 이마 이야기처럼, 새로 해 보고 싶은 일이 있다면 작게 한 가지부터 시작해 보세요.",browCenter:"처음 짚은 눈썹 사이의 이야기로 돌아가 볼게요. 답부터 정하기 어려운 날에는, 지금 가장 중요한 것 하나만 먼저 골라도 충분해요.",brows:"처음 본 눈썹 이야기로 돌아가 볼게요. 가까운 사람과 생각이 다를 땐, 결론보다 서로 무엇을 중요하게 보는지 먼저 들어 보세요.",eyes:"처음 살핀 눈매 이야기처럼, 선택지가 많을 땐 가장 궁금한 것 하나부터 살펴봐도 좋아요.",nose:"처음 살펴본 재물 이야기의 핵심은, 들어오는 것과 실제로 남는 것을 나눠 보는 거예요.",chin:"처음 턱선에서 시작한 이야기처럼, 지금 무리 없이 이어갈 수 있는 일 하나를 남겨 보세요."};
 const sayGreeting=coherentFlow?(modelStory?modelStory.focus+" "+modelStory.open:bridgeOpen[actualFirst.region]??faceModernTone(greeting)):modelStory?modelStory.focus+" "+modelStory.open:choiceFollowup?faceModernTone(greeting):greeting;
 const closing=modelStory?.end??(coherentFlow?thematicClose[actualFirst.region]:null);
 const modelClose=closing?[[closing,null,"오늘의 관상 이야기"]]:[];
 const intro=[!coherentFlow&&scopeNote?[sayGreeting,scopeNote].join(" "):sayGreeting,actualFirst.region,"전통 관상 이야기"];
 // Spend the long cut on the audience's main questions rather than more anatomy.
 const emphasis=hasBusiness&&extended&&quality==="clear"&&groups.length>=5?{
   "face-answer-money":"평소보다 돈이 많이 들어온 한 번과, 필요한 돈을 쓰고도 조금씩 남는 때는 달라요. 특별히 여유로웠던 때를 빼고도 남는 몫이 있는지 보면, 같은 곳간 이야기도 내 생활에 대입하기 쉬워요.",
   "face-answer-business":"뭔가를 혼자 맡으면 내가 원하는 대로 정할 수 있지만, 일이 겹치면 혼자 다 챙기기 어렵죠. 누군가와 같이하면 서로 잘하는 일을 나눌 수 있지만, 먼저 뜻을 맞추는 시간이 필요해요. 어느 방식이 내게 더 편할지 상상해 보세요."
 }:{};
 const followups=respectfulFlow?questions.filter(q=>q.id!=="face-answer-overview").map(q=>({...q,answer:faceGentle(q.answer).replace("재물 풀이를 확정하는 대신, 옛 관상의 곳간 이야기를 오늘의 생활에 빗대어 볼게요.","재백궁의 곳간 이야기를 요즘 모습으로 바꿔볼게요.").replace("옛 관상의 곳간 이야기를 오늘의 일로 옮겨볼게요. 돈을 들어오게 하는 일과 남겨 두는 일, 재미가 꽤 달라요.","이제 그 이야기를 일로 이어볼게요. 돈이 들어오는 길을 만드는 일과, 들어온 돈을 정리하는 일은 해보면 재미가 꽤 달라요.").replace(!displayGroups.find(g=>g.region==="nose")?.rule?" 옛 그림의 코끝에 붙은 48세는 수입이 달라지는 날짜가 아니에요.":" ","")})):questions;
 const answers=followups.flatMap(q=>[[q.answer,respectfulFlow?null:q.region,q.title],...(emphasis[q.id]?[[emphasis[q.id],null,q.title]]:[])]);
 const regionCopy=g=>respectfulFlow?[[[g.meaning,g.observation,g.interpretation??g.context,g.practice].filter(Boolean).join(" "),g.region,g.region==="nose"?"코에 담긴 재물 이야기":g.title]]:[[g.meaning+" "+g.observation,g.region,g.title],
   ...(freshDetail(g)&&(!hasBusiness||g.tentative||overviewRegion!==g.region&&g.rule)?[[freshDetail(g),g.region,g.title]]:[])];
 const regionsToPlay=choiceFollowup?displayGroups:respectfulFlow?displayGroups.filter(g=>g.region==="nose"||g.rule||g.tentative||g.region==="chin"||!displayGroups.some(n=>n.region==="nose")&&g===displayGroups[0]).slice(0,hasBusiness?3:4):hasBusiness?ordered.filter(g=>g.region===overviewRegion||g.rule||g.tentative||g.region==="nose"||g.region==="chin").slice(0,3):ordered;
  const longChoice=choiceFollowup&&extended&&audience!=="child"&&(audience!=="teen"||comboReading);
 const longCopy=new Map(),reportOnly=new Map();
 if(longChoice){
   // Leave room for the speech endpoint (2,450 narrated characters).
   // Estimate before splitting; the estimate includes spaces dropped at scene boundaries.
   let headroom=2420-sayGreeting.length-(scopeNote?.length??0)-(modelStory?.end.length??0)-3;
   for(const key of visualOrder){
     const g=regionsToPlay.find(row=>row.region===key);
     const base=g?regionCopy(g)[0][0]:(absentStages.find(row=>row[0]===key)?.[1]??"");
     headroom-=base.length+1;
   }
   for(const key of new Set([...Object.keys(modelStory?.beats??{}),"eyes","nose","forehead","browCenter","brows","chin"])){
     const g=regionsToPlay.find(row=>row.region===key);
     if(!g)continue;
     const example=faceModernTone(modelStory?.beats[key]??(audience==="teen"?teenLongIllustrations[key]:faceLongIllustration(g)));
     if(!example)continue;
     if(example.length+1<=headroom){
       longCopy.set(key,example);
       headroom-=example.length+1;
     }else reportOnly.set(key,example);
   }
 }
 const choiceSections=choiceFollowup?visualOrder.flatMap(key=>{
   const visible=regionsToPlay.find(g=>g.region===key);
   if(visible){
     const copy=regionCopy(visible);
     const illustration=longCopy.get(key);
     if(illustration)return copy.map(([body,region,label])=>[body+" "+illustration,region,label]);
     return copy;
   }
   const missing=absentStages.find(row=>row[0]===key);
   if(coherentFlow)return [];
   return missing?[[faceModernTone(missing[1]),null,missing[2]]]:[];
 }):null;
 const original=[intro,...answers,...(choiceSections??regionsToPlay.flatMap(regionCopy)),...(close?[close]:[]),...modelClose];
 let available=Math.max(0,1480-original.reduce((sum,[copy])=>sum+t(copy),0));
 const extras=extended&&questionFirst&&!respectfulFlow?faceGuidedReading(ordered,quality).filter(([,region])=>!hasBusiness||region==="nose"||region===overviewRegion):[];
 const extraFor=g=>extras.filter(([,region])=>region===g.region);
 const guided=[];
 // Visit distinct features before adding another example to the same feature.
 for(let round=0;round<2;round++)for(const g of ordered){
  const extra=extraFor(g)[round];
  if(extra&&t(extra[0])<=available){guided.push(extra);available-=t(extra[0]);}
 }
 const scenes=[intro,...(respectfulFlow?[]:answers),...(choiceSections??regionsToPlay.flatMap(g=>[
  ...regionCopy(g),...guided.filter(([,region])=>region===g.region),
 ])),...(respectfulFlow?answers:[]),...(close?[close]:[]),...modelClose].flatMap(([text,key,label])=>{
  const chunks=[];
  let line="";
  const sentences=text.split(/(?<=\.)\s+/u);
  if(sentences.some(sentence=>t(sentence)>sourcedFaceVoiceSceneLimit))return [];
  for(const sentence of sentences){
    if(questionFirst){
      const key=norm(sentence);
      if(spokenSentences.has(key))continue;
      spokenSentences.add(key);
    }
    if(line&&t(line+" "+sentence)>sourcedFaceVoiceSceneLimit){chunks.push(line);line="";}
    line+=(line?" ":"")+sentence;
  }
  if(line)chunks.push(line);
  return chunks.flatMap(copy=>{
    const clean=norm(copy);
    if(used.has(clean))return [];
    used.add(clean);
    return [{anchor:key,label,text:copy,stageFocus:label==="전통 관상 이야기"||!key?[]:[key],paragraph:true,rate:.96,pause:570}];
  });
 });
 if(scenes.length<sourcedFaceVoiceMin)return null;
 const characters=scenes.reduce((sum,scene)=>sum+t(scene.text),0);
 const readingTargetMs=(guided.length||hasBusiness&&extended&&quality==="clear"&&groups.length>=5)&&characters>=1100&&characters<=2450?Math.min(234000,Math.max(180000,Math.round((characters*150+scenes.length*420)/1000)*1000)):undefined;
 const defaultTopics=choiceFollowup?prepareFaceFollowups(displayGroups,audience):[];
 const selectedTopics=choiceFollowup&&comboReading?faceCombinedTopics(displayGroups,defaultTopics,stage,audience):defaultTopics;
 const topicCards=choiceFollowup?selectedTopics.map(c=>({...c,title:faceModernTone(c.title),interpretation:faceModernTone(c.interpretation)})):followups.map(q=>({id:q.id,title:q.title,topicAnswer:true,interpretation:[q.answer,emphasis[q.id]].filter(Boolean).join(" "),regions:respectfulFlow?[]:q.region?[q.region]:[]}));
 const regionCards=displayGroups.map((g,i)=>({id:"sourced-"+i,title:g.region==="nose"&&respectfulFlow?"코에 담긴 재물 이야기":g.title,meaning:g.meaning,interpretation:g.interpretation??g.context,hasMatchedReading:Boolean(g.interpretation),hasContext:Boolean(g.context),practice:[g.practice,reportOnly.get(g.region),longChoice?faceModernTone(audience==="teen"?teenReportExtra[g.region]:faceLongReportExtra(g)):""].filter(Boolean).join(" "),basis:g.observation,regions:[g.region]}));
 return {groups:displayGroups,plan:{version:3,title:"운명의 거울 · 전통 관상 풀이",scenes,...(readingTargetMs?{readingTargetMs,guidedFacePacing:true}:{})},
  digest:{headline:choiceFollowup?"사진으로 읽는 전통 관상":respectfulFlow?"사진으로 읽는 옛 관상 이야기":hook?.title??discovery?.title??"사진에서 본 모습과 옛 관상 이야기",scopeNote,...(choiceFollowup?{followupMode:"pick-one-v1"}:{}),cards:respectfulFlow?[...regionCards,...topicCards]:[...topicCards,...regionCards]}};
}
