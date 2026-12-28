import {readPartialForehead} from "./face-forehead-lean.js";
import {faceConsultationPrompt,faceConsultationSchema} from "./face-ai-consultation.js";
import {storySchema,storyPrompt} from "./photo-story-prompt.js";
import {photoCulture,photoReportVersion} from "../src/photo-culture.js";
import {palmLineKeys} from "../src/palm-line-evidence.js";
import {palmReadableKeys} from "../src/palm-feature-reading.js";
import {primaryPalmLines} from "../src/palm-crease-geometry.js";
import {photoKnowledge} from "../src/photo-knowledge.js";

const object=properties=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const string={type:"string"};
const visibility={type:"string",enum:["visible","limited","unseen"]};
const section=object({visibility,observation:string,culture:string});
const choice=(...values)=>({type:"string",enum:[...values,"unclear"]});
const faceShapeEvidence=object({
 view:choice("front","angled"),
 noseCoverage:choice("clear","partly_hidden","hidden"),
 browCoverage:choice("clear","partly_hidden","hidden"),
 nose:object({bridge:choice("straight","curved"),bridgeProfile:choice("prominent","low"),tip:choice("full","not_full"),tipDirection:choice("upturned","not_upturned"),openings:choice("clearly_visible","not_clearly_visible")}),
 brows:object({leftTail:choice("past_eye","aligned","short_of_eye"),rightTail:choice("past_eye","aligned","short_of_eye")})
});
const palmLines=new Set(palmLineKeys);
const point=object({x:{type:"integer"},y:{type:"integer"}});
export const palmReadingShape=object({
  lines:object(Object.fromEntries(primaryPalmLines.map(key=>[key,object({evidence:string,meaning:string})]))),
  synthesis:object({keys:{type:"array",items:{type:"string",enum:primaryPalmLines}},meaning:string,question:string})
});
const claims=/(?:성격|지능|건강|수명|재산|능력|미래|결혼 여부|재물운).{0,25}(?:타고났|높습니다|낮습니다|예측됩니다|정해져|보장됩니다|임을 뜻|할 사람)|부자가 될|성공을 보장|오래 살|반드시 이루/iu;
const generic=/^(?:해당|이) 부위를 살펴볼 수 있습니다[.!]?$/u;
const clean=value=>typeof value==="string"?value.replace(/[\p{Cc}\p{Cf}]/gu," ").replace(/\s+/gu," ").trim():"";

export function photoCulturePrompt(kind,hand,{story=false,locatablePalm=false,faceConsultation=false,sourceFirst=false,audience}={}){
  const palmConsult=kind==="palm"&&locatablePalm;
  const schema=object({quality:{type:"string",enum:["clear","partial","unusable"]},
    hand:{type:"string",enum:kind==="palm"?["left","right","unclear"]:["none"]},
    chapters:object(Object.fromEntries(photoCulture[kind].map(([key])=>[key,section]))),
    ...(kind==="face"&&sourceFirst?{faceShapeEvidence}:{}),
    ...(palmConsult?{linePoints:object(Object.fromEntries(palmLineKeys.map(key=>[key,{type:"array",items:point}])))}:{}),
    ...(story?{consultation:storySchema(kind,photoCulture[kind].map(([key])=>key))}:{}),
    ...(kind==="face"&&faceConsultation&&!sourceFirst?{faceConsultation:faceConsultationSchema}:{})});
  const labels=photoCulture[kind].map(([key,title,term])=>`${key}=${title} (${term})`).join("\n");
  if(palmConsult)return {schema,prompt:`이 사진은 손금 문화 체험에 쓰이는 손바닥 사진이다. 해석이나 성격 추정 없이 선의 물리적 모양만 관찰한다. 선택은 ${hand}이나 엄지 방향과 손바닥을 보고 손을 독립 판정한다. 판단 못하면 unclear. 손바닥이 아닌 사진, 잘려서 주요 영역이 없거나 흐려 읽을 수 없는 사진은 unusable.
손가락 끝이나 외곽보다 손바닥 안쪽을 크게 살펴본다. 다음 자리를 서로 구분해 따로 확인한다.
life는 엄지와 검지 사이에서 시작해 엄지 볼을 따라 돌아가는 곡선이다. 감싸는 폭, 곡선이 이어지는 방향이나 끊긴 구간을 살핀다.
head는 손바닥 가운데를 가르는 선이다. 수평에 가깝거나 손목 쪽으로 기우는지, 가지가 갈라지는지 살핀다.
heart는 손가락 뿌리 아래에 있고 head보다 손가락 쪽에 있는 가로 주름이다. 방향과 굽는 모습이나 분기를 살핀다.
fate는 손목 쪽에서 손바닥 중앙 위로 향하는 주름이다. 길이, 이어짐이나 다른 주름과의 실제 만남을 살핀다. 일반 세로 잔주름을 무조건 운명선으로 부르지 않는다.
이름과 모양을 구별할 수 있는 한 구간이 있으면 visible이다. 나머지 구간이나 끝을 모를 때도 보인 특징 하나만 observation에 구체적으로 쓴다. 구분 못하면 limited, 보이지 않으면 unseen이고 observation은 빈 문자열. 끝이나 교차점을 추정하지 않는다. 주름 둘이 겹치는 듯하면 각각의 방향을 보고 서로 다른 선인지 먼저 확인한다. 두 이름을 한 선에 붙이지 않는다.
linePoints는 좌표가 확인된 실제 주름 위 3~8점이다. 사진 왼쪽 위 0,0과 오른쪽 아래 100,100 기준 정수 좌표로 실제 보인 부분만 순서대로 짚는다. 모르면 빈 배열이다. 정확한 경로를 못 짚어도 명확히 관찰한 한 구간의 observation은 남긴다. 확인되지 않은 연결은 그리지 않는다. 이 사진을 바깥이나 화면에 표시된 확대 크기 기준으로 재지 않는다.
네 주요 선 외에는 보이는 형태를 설명할 근거가 없으면 limited로 비운다. 모든 culture는 빈 문자열. 얼굴이나 신원, 성격, 건강, 지능, 수명, 재산, 결혼과 미래는 추론하지 않는다.
${labels}${story?storyPrompt:""}`};
  const notes=photoKnowledge[kind].map(([key,term,,,note])=>key+" "+term+" "+note).join("\n");
  const focus=kind==="palm"?
    `바르게 저장된 한 장의 손바닥 사진이다. 고객 선택은 ${hand}이나 사진에서 엄지 위치와 손바닥 방향을 확인해 hand를 독립 판정한다. 확인 불가면 unclear. 손금이 보이는 구간의 길이·굵기·곡률·방향·분기·교차 중 식별 가능한 것만 기록한다. 선 역할이 모호하면 limited. 그림자나 외곽을 선으로 분류하지 않는다. 결혼선은 정면 사진에서는 관찰하지 않는다. 구는 위치만 설명한다.`:
    "한 사람의 정면 얼굴이다. 이마 윗경계·눈썹·미간·콧대와 코끝·광대·인중·턱의 보이는 윤곽, 곡선, 배치, 상대적 비율을 항목별로 다르게 기술한다. 가린 헤어라인, 귀, 법령, 그림자 속 특징은 유보한다. 삼정 중 두 구간만 보이면 보이는 범위만 설명한다.";
  return {schema,prompt:`전통 도감 문화 체험을 위한 한국어 리포트다. ${focus}
각 장에서 시각적으로 확실한 물리 특징만 observation에 한두 문장으로 기록한다. 상태는 visible(선명), limited(일부 또는 모호), unseen(가려지거나 안 보임)으로 구분한다. limited/unseen에도 보이지 않는 부분을 추정하지 말고 observation은 빈 문자열로 둔다. 전체 품질이 나쁘면 unusable.
culture에는 해당 도감이 그 부위를 어떻게 나누고 어떤 상징적 장면으로 표현했는지 쓴다. 실제 고객의 운이나 특성을 주장하지 않는다. 결과의 실제 성격·건강·지능·수명·부·능력·결혼·미래나 신원, 인구학적 특성을 추론하지 않는다. 사라지거나 없는 선으로 단정하지 않는다. 위치 좌표는 요청하지도 반환하지도 않는다.
사진에서 확인된 모양과 옛 도감의 시각적 표현을 비교하는 구체적인 설명을 쓴다. 불확실한 장은 문화적 배경에 한정한다. 같은 도감 설명이나 문장을 반복하지 않는다. 먼저 실제 관찰, 이후 문화 해설을 구분한다. ${kind==="face"&&faceConsultation?"상세 리포트는 낭독 대본과 별개다. 위에서 요청한 도감 그림의 비유와 관찰 먼저 쓰는 순서는 상세 리포트에만 적용한다. "+(sourceFirst?"":"낭독 대본 faceConsultation에는 아래의 전통 의미 먼저 쓰는 규칙을 적용한다. ")+" 12장의 culture는 각각 70~130자, 전체 상세 리포트는 용어 포함 약 1,800~3,200자를 목표로 간결하게 쓴다.":"12장 전체 합계(서버가 붙이는 용어 포함) 3,000~4,500자, culture 각 120~240자를 목표로 한다."} 관찰 불가 항목은 길이를 채우지 않는다. 종합 장에는 새 관찰을 만들지 말고 두드러진 조형적 공통점을 요약한다. 문화 문장은 다음 검증 메모의 범위를 따른다. 없던 문헌이나 분류를 덧붙이지 않는다.
${kind==="face"&&sourceFirst?"이 모드에서는 우선 모양만 기록한다. 같은 소개문 대신 부위마다 눈에 보이는 윤곽·간격·방향 중 확인한 차이부터 쓴다. 전통 상징과 가벼운 비유는 후속 대본에서만 붙이므로 관찰에 성격·재산·건강 추측을 섞지 않는다. faceShapeEvidence는 리포트 문장을 복사하지 말고 사진을 다시 가까이 보며 채운다. noseCoverage는 마스크나 손 등으로 콧등·코끝·콧구멍 중 일부라도 가려졌으면 partly_hidden, 대부분 가려졌으면 hidden이다. browCoverage도 양쪽 눈썹 끝을 직접 확인해야 clear다. 가린 부위가 있어도 다른 얼굴 부위는 보이는 범위만 기록한다. 고개가 돌아가거나 위아래로 기울어 있으면 angled이며, 콧구멍이 보인다는 이유로 front 처리하지 않는다. eyes와 nose 사이만 보지 말고 코끝 바로 아래의 실제 양쪽 콧구멍 경계를 확인한다. openings는 검은 그림자가 아니라 입구가 또렷할 때만 clearly_visible이다. tipDirection은 코끝 윤곽이 위로 들려 있는지이며 입구가 보인다는 이유만으로 upturned를 쓰지 않는다. bridgeProfile은 깊이를 알 수 없는 정면 한 장이면 unclear를 써도 된다. 눈썹 양끝은 각 눈의 바깥쪽 끝과 직접 비교한다. 짧아 보이기만 하면 short_of_eye라고 단정하지 않는다. 확신이 없으면 unclear를 쓴다. observation은 한 문장에 한 가지 특징을 일상적인 해요체로 쓴다. ‘미간’ 대신 ‘두 눈썹 사이’, ‘눈이 찢어졌다’ 대신 ‘눈이 옆으로 길어요’처럼 평가하지 않는 말로 쓴다. 부정이나 비교의 뜻을 바꾸지 않는다. 눈썹의 길이가 선명하면 눈썹 끝과 눈꼬리 중 어느 쪽이 더 바깥에 있는지 각각 비교한다. 단지 길어 보인다는 뜻으로 눈꼬리를 넘는다고 쓰지 않는다. 코에서는 정면에서 콧구멍 입구가 어느 방향을 향하는지, 콧등이 비교적 곧은지, 높이가 확실히 보이는지, 코끝이 두툼한지를 서로 다른 관찰로 나눈다. 보이는 정도와 실제 방향을 혼동하지 않는다. 각도나 조명 때문에 판단하기 어렵다면 방향이나 높이는 적지 않는다. 이마는 별도 예외다. 머리선 일부가 가려져도 보이는 이마의 가운데·옆선·윗선에서 형태를 구분할 수 있으면 limited로 표시하되 observation에 실제로 보인 특징 한 문장을 남긴다. 완전히 가려졌으면 unseen이며 빈 문자열이다. 중앙부의 평평함, 실제 보이는 윗선의 곡선, 가로 폭, 눈썹에서 머리선까지의 세로 길이는 서로 다른 관찰이다. 머리선이 가려지면 높이는 추정하지 않는다. 눈매는 양쪽 눈이 가로로 긴지와 흰자·검은자의 경계가 또렷한지를 별도로 확인하고, 분명하게 보인 특징만 한 문장씩 적는다. 턱끝의 곡선과 아래턱 전체의 볼륨은 구분한다. 모양을 추측하거나 모두 적을 필요는 없다. ":""}${labels}
${notes}
${story?storyPrompt:""}${kind==="face"&&faceConsultation&&!sourceFirst?"\n"+faceConsultationPrompt(audience):""}`};
}

export function assemblePhotoCulture(kind,parsed,hand,{locatablePalm=false,faceConsultation=false,sourceFirst=false}={}){
  if(!["clear","partial"].includes(parsed?.quality)||kind==="palm"&&parsed.hand!==hand)throw Error("photo_retake");
  const source=photoCulture[kind];
  const livePalm=kind==="palm"&&locatablePalm;
  const observations=new Set(),stories=new Set();
  let usable=0,visibleLines=0;
  const sections=source.map(([key,title,glossary,background])=>{
    const item=parsed.chapters?.[key];
    if(!item||!["visible","limited","unseen"].includes(item.visibility))throw Error("missing_sections");
    const observed=clean(item.observation),culture=clean(item.culture);
    const visibility=key==="marriage"?"limited":item.visibility;
    const accepted=visibility==="visible"&&observed.length>=15&&observed.length<=280&&!claims.test(observed)&&
      !generic.test(observed)&&!observations.has(observed);
    if(accepted){
      if(!["story","summary","crossings","mounts"].includes(key))usable++;
      if(kind==="palm"&&palmLines.has(key))visibleLines++;
      observations.add(observed);
    }
    const story=culture.length>=65&&culture.length<=420&&!claims.test(culture)&&!stories.has(culture)&&
      !/(?:당신은|고객님은|당신의 미래|사진에서.{0,12}보입)/u.test(culture)?culture:background;
    stories.add(culture);
    const partialForehead=kind==="face"&&sourceFirst&&key==="forehead"&&visibility==="limited"&&!claims.test(observed)&&readPartialForehead(observed);
    return {key,title,glossary,...(partialForehead?{partialForeheadObservation:observed}:{}),visibility:accepted?"visible":visibility==="unseen"?"unseen":"limited",
      observation:accepted?observed:key==="marriage"?"정면 사진에서 손날 쪽 주름은 확인할 수 없습니다.":
        visibility==="unseen"?"이 사진에서는 해당 특징을 확인할 수 없습니다.":"이 사진에서는 세부 형태를 구분하기 어렵습니다.",
      body:story};
  });
  if(livePalm&&palmReadableKeys(sections).length<2)throw Error("palm_more_detail");
  if(!livePalm&&(usable<2||kind==="palm"&&!visibleLines))throw Error("photo_retake");
  const length=sections.reduce((sum,item)=>sum+Array.from(item.observation+item.glossary+item.body).length,0);
  if(length>4500||parsed.quality==="clear"&&length<(kind==="palm"&&locatablePalm?1500:kind==="face"&&faceConsultation?1700:3000))throw Error("length_outside_target");
  return {mode:"ai",schemaVersion:photoReportVersion,quality:parsed.quality,
    ...(kind==="palm"?{hand}:{}),sections};
}
