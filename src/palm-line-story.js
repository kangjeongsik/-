import {verifyPalmConsultation} from "./palm-consult-evidence.js";
import {palmSpeech,palmObservationSentence} from "./palm-speech.js";
import {palmFeature,palmNames} from "./palm-feature-reading.js";
import {primaryPalmLines} from "./palm-crease-geometry.js";

export function palmLineNarratives(sections,candidate){
  const reviewed=candidate?.style==="feature_application_v2"?verifyPalmConsultation(candidate,sections):null;
  const byKey=new Map(sections.map(section=>[section.key,section]));
  const detail=primaryPalmLines.map(key=>{
    const section=byKey.get(key);
    const observation=section?.visibility==="visible"?palmObservationSentence(section.observation):"";
    const feature=observation?palmFeature(key,section.observation):null;
    const verified=reviewed?.lines?.[key];
    return {key,observation,feature,application:feature?palmSpeech(verified?.meaning??feature.action):"",
      evidence:verified?palmSpeech(verified.evidence):observation};
  });
  return {detail,synthesis:reviewed?.synthesis};
}

const joined={
  "life.head":"생명선에서 읽은 일상의 속도와 두뇌선에서 읽은 판단 방식은 선택을 실제 일정으로 옮길 때 만나요. 먼저 무엇을 고를지 정하고, 그다음 지속할 수 있는 분량을 따로 정해 보라는 이야기예요.",
  "life.heart":"생명선이 다루는 내 리듬과 감정선이 다루는 관계는 서로를 가늠할 때 함께 봐요. 상대에게 잘 맞춰 주는 것과 다음에도 기분 좋게 만날 여유를 남기는 건 다른 문제니까요.",
  "life.fate":"생명선에서 나온 생활의 리듬과 운명선에서 나온 일의 방향을 같이 보면, 좋은 기회와 오래 할 수 있는 기회를 구분하는 이야기가 돼요. 결정할 때 일의 크기와 내가 감당할 속도를 따로 살펴보는 쪽입니다.",
  "head.heart":"두뇌선의 선택 기준과 감정선의 표현 방식은 의견이 다를 때 특히 만나요. 머릿속으로 정리한 결론이 있어도 바로 밀어붙이기보다, 상대가 무엇을 중요하게 생각하는지 먼저 묻는 그림이에요.",
  "head.fate":"두뇌선에서 살핀 판단 방식과 운명선에서 살핀 일의 방향을 합치면, 결정을 내리는 기준과 결정 뒤에 남길 역할을 따로 정하는 이야기예요. 두 가지가 같다고 가정하면 선택은 쉬워도 지속하기는 어려울 수 있어요.",
  "heart.fate":"감정선에서 얘기한 신뢰와 운명선에서 얘기한 일의 방향은 함께 일할 사람을 고를 때 만나요. 잘 맞는다는 느낌과 각자가 무엇을 책임질 수 있는지는 따로 확인하자는 풀이입니다."
};

export function palmLineStory(sections,display={},candidate){
  const {detail,synthesis}=palmLineNarratives(sections,candidate);
  const usable=detail.filter(d=>d.feature);
  const missing=detail.filter(d=>!d.feature);
  const scenes=[];
  function add(label,text,key,role,extra={}){
    scenes.push({text:palmSpeech(text),label,anchor:key,stageFocus:key?[key]:[],role,paragraph:true,pause:650,rate:.96,...extra});
  }
  if(usable.length<2){
    const one=usable[0];
    add("부분 풀이",one?"이전에 촬영한 사진에서 "+palmNames[one.key]+" 한 가지가 구분됐어요. "+one.feature.why:
      "이전 촬영에서는 모양을 구분할 수 있는 주요 선이 충분하지 않았어요.",null,"opening");
    return {version:3,title:"손금의 비밀 · 부분 풀이",scenes};
  }
  const names=usable.map(d=>palmNames[d.key]).join(", ");
  add("손바닥 전체",names+"의 특징이 이번 사진에서 구분됐어요. 각각의 모양을 전통에서는 어떻게 다르게 이야기했는지 볼게요.",null,"opening");
  for(const {key,observation,feature,application} of usable){
    const title=palmNames[key];
    const hasPath=Array.isArray(display?.keys)&&display.keys.includes(key);
    add(title,(hasPath?"사진의 금색 주름이 "+title+"이에요. ":title+"부터 볼게요. ")+observation+" "+feature.why,key,"interpretation");
    add(title,feature.contrast+" "+application,key,"interpretation");
  }
  const pair=usable.slice(0,2).map(d=>d.key).join(".");
  add("전체 풀이",(synthesis?.meaning||joined[pair])+(synthesis?.question?" "+synthesis.question:"")+
      (missing.length?" "+missing.map(d=>palmNames[d.key]).join(", ")+"은 이번 사진에서 구분되지 않아 함께 풀이하지 않았어요.":""),null,"closing");
  return {version:3,title:"손금의 비밀 · 명인 상담",scenes};
}
