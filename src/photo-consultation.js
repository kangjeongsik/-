import {photoKnowledge,photoPatterns} from "./photo-knowledge.js";
import {photoHumor} from "./photo-humor.js";

const titles={face:"운명의 거울",palm:"손금의 비밀"};
const openings={
  face:["같은 얼굴에서도 보는 순서에 따라 다른 선이 먼저 들어옵니다.","오늘은 한 부위에서 시작해 그 옆에 이어지는 모양까지 살펴봅니다.","정면에 어떤 모양들이 함께 놓였는지 차례로 보겠습니다.","눈에 들어온 첫 부분과, 다시 봤을 때 남는 부분을 비교해 볼까요."],
  palm:["짧은 선부터 보아도 좋습니다. 먼저 그 주름이 다른 선과 어떤 자리에 있는지 짚겠습니다.","선 길이보다 어디에서 시작하고 어느 쪽으로 가는지를 먼저 보죠.","손바닥 전체를 보고, 큰 주름과 주변의 선을 구분해 따라가겠습니다.","한 줄씩 보다가 서로 가까워지는 자리에서 잠깐 멈추겠습니다."]
};
const sceneName={opening:"명인의 첫 관찰",observation:"사진에서 본 형태",tradition:"옛 도감의 해설",humor:"잠깐의 재치",closing:"오늘의 종합"};
const topicFor={forehead:"balance",browCenter:"eyes",brows:"eyes",crossings:"crossings",peaks:"balance"};
const compareLead=["이제 도감 쪽 이야기를 해 보죠.","여기서 옛 기록을 펼쳐 보겠습니다.","이 자리에 붙인 옛 이름을 들어 보시죠.","사진에서 확인한 모양을 옛 설명과 나란히 놓아 볼게요."];

function seed(text){
  let value=2166136261;
  for(const char of String(text))value=Math.imul(value^char.codePointAt(0),16777619);
  return value>>>0;
}
const visible=section=>section?.visibility==="visible"&&typeof section.observation==="string"&&!/^이 사진에서는/u.test(section.observation);
const ambiguous=/않|못|모호|미확인|불명|불확실|추정|어렵|일 수도|같아 보/u;
const normal=text=>text.replace(/[^\p{L}\p{N}]/gu,"").slice(0,200);
const closings={
  axis:"가운데의 곧은 선을 먼저 보고 양옆의 폭이 어떻게 펼쳐지는지 살폈습니다.",
  eyes:"눈썹과 눈매가 각각 어디에서 방향을 바꾸는지가 오늘의 중심입니다.",
  lower:"입술에서 턱까지 내려가며 가로 경계가 아래 윤곽으로 바뀌는 모습을 보았습니다.",
  upper:"이마의 넓은 구역에서 미간 한 자리로 시선을 좁혔습니다.",
  join:"붙어 있는 처음과 다른 방향으로 난 끝을 한 손에서 함께 확인했습니다.",
  separate:"두 선 사이의 빈자리도 출발 모양을 구분하는 데 도움이 됐습니다.",
  "sun-separate":"짧은 주름과 세로선의 간격이 오늘 두 형태를 구분한 단서였습니다.",
  "sun-branch":"두 선을 비교할 때 약지 방향 가지가 어디에서 시작하는지를 먼저 살폈습니다."
};
const comparisons={
  nose:"옛 오관설에서는 콧대의 직선과 코끝의 둥근 끝을 따로 짚은 뒤 같은 장에서 읽었습니다. 코 전체를 한 가지 모양이라고 부르면 두 기준이 사라집니다.",
  forehead:"삼정이 쓰는 이마의 경계는 머리카락이 나는 선입니다. 이마 중앙의 여백을 보는 일과 그 경계에서 미간까지의 높이를 비교하는 일은 다른 관찰입니다.",
  eyes:"오관설은 눈에 붙은 감찰관과 눈썹에 붙은 보수관을 별도로 적었습니다. 눈매가 길게 보이는지만 가지고 그 위 눈썹의 굽음을 설명할 수는 없습니다.",
  chin:"옛 삼정에서는 코 아래와 인중에서 시작해 턱끝까지 내려가며 아래 구간을 잡았습니다. 턱끝의 곡선과 구간 전체의 길이는 별개의 형태입니다.",
  life:"케이로의 생명선 도판은 엄지 밑을 넓게 돌 때와 엄지에 가까이 돌 때를 따로 그립니다. 호가 어느 쪽으로 감기는지는 주름의 길이를 재는 것과 다릅니다.",
  head:"케이로의 도판 II와 III에서는 두뇌선의 시작이 붙거나 떨어지는 모습이 먼저 갈립니다. 이후의 방향은 따로 읽기 때문에, 중간의 기울기로 출발점까지 정할 수는 없습니다.",
  heart:"케이로의 감정선 도판은 손가락 아래의 가로 주름을 다룹니다. 이 가로 주름 위쪽 끝이 향하는 자리와, 두뇌선 위로 지나가는 위치는 따로 비교할 수 있습니다.",
  fate:"케이로의 운명선 장에는 손목 근처에서 출발한 예와 손바닥 가운데서 시작한 예가 실려 있습니다. 위쪽 윤곽이 흐리면 출발한 곳과 보이는 마지막 곳을 구분해서 기록합니다."
};

function captionChunks(text){
  const chunks=[];
  let remaining=text.trim();
  while(remaining.length>130){
    const split=remaining.lastIndexOf(" ",130);
    const end=split>55?split:130;
    chunks.push(remaining.slice(0,end));
    remaining=remaining.slice(end).trimStart();
  }
  if(remaining)chunks.push(remaining);
  return chunks;
}

export function composePhotoConsultation(kind,sections,orderId=""){
  const records=photoKnowledge[kind];
  if(!records||!Array.isArray(sections))return null;
  const byKey=new Map(sections.map(section=>[section.key,section]));
  const observed=sections.filter(section=>visible(section)&&records.some(([key])=>key===section.key));
  if(!observed.length)return null;
  const signature=observed.map(section=>section.key+normal(section.observation)).join("|");
  const voiceSeed=seed(orderId+signature);
  const sameKind=photoHumor.filter(item=>item.topic===kind||item.topic==="detail");
  const usedJokes=new Set();
  const selectedJokes=[];
  const scenes=[];
  const add=(role,text,anchor,pause=1150)=>{
    const chunks=captionChunks(text);
    chunks.forEach((caption,index)=>scenes.push({role,label:sceneName[role],text:caption,anchor,pause:index+1===chunks.length?pause:350,
      rate:role==="humor"?.94:role==="closing"?.86:.91}));
  };
  const joke=(anchor,light=false)=>{
    const topic=topicFor[anchor]??anchor;
    const choices=photoHumor.filter(item=>item.topic===topic&&!usedJokes.has(item.id));
    const pool=choices.length?choices:sameKind.filter(item=>!usedJokes.has(item.id));
    const item=pool[(voiceSeed+selectedJokes.length*17)%pool.length];
    if(!item)return;
    usedJokes.add(item.id);selectedJokes.push(item.id);
    add("humor",item.text,anchor,light?800:1500);
  };
  const matches=([,keys,match])=>keys.every(key=>visible(byKey.get(key)))&&
    byKey.get(keys[0]).observation.split(/[.!?]/u).some(sentence=>!ambiguous.test(sentence)&&match.test(sentence));
  const found=photoPatterns[kind].filter(matches);
  const contradicts=(first,second)=>found.some(([id])=>id===first)&&found.some(([id])=>id===second);
  const formation=found.filter(([id])=>!(
    ["join","separate"].includes(id)&&contradicts("join","separate")||
    ["sun-branch","sun-separate"].includes(id)&&contradicts("sun-branch","sun-separate")));
  const pair=formation.find(([,keys])=>keys.every(key=>observed.some(item=>item.key===key)));
  const priority=pair?.[1]??[];
  const featured=[...observed.filter(item=>priority.includes(item.key)),...observed.filter(item=>!priority.includes(item.key))].slice(0,7);
  add("opening",openings[kind][voiceSeed%4]+" 먼저 ‘"+featured[0].title+"’부터 보죠.",featured[0].key);
  const seenTerms=new Set();
  featured.forEach((section,index)=>{
    add("observation",section.observation,section.key);
    const source=records.filter(([key])=>key===section.key);
    const record=source[(voiceSeed+index)%source.length];
    if(record){
      const [,term,,,note]=record;
      add("tradition",(index===0?compareLead[voiceSeed%4]+" ":"")+term+". "+note,section.key);
      seenTerms.add(term);
    }
    if(index<3)joke(section.key);
    else if(index===3||index===5)joke(section.key,true);
  });
  for(const [,keys,,text] of formation.slice(0,2))add("tradition",text,keys.at(-1),1550);
  while(selectedJokes.length<Math.min(5,observed.length+2))joke(featured.at(-1).key,true);
  const first=featured[0],last=featured.at(-1);
  const focus=featured.map(({key,title})=>({key,title}));
  const takeaway=pair?closings[pair[0]]:featured.length>1?
    `${first.title}에서 시작해 ${last.title}까지 살폈습니다. 한 부위의 모양과 주변에서 확인한 형태를 함께 기록했습니다.`:
    `${first.title}에서 눈에 띄는 부분을 중심으로 오늘 장면을 구성했습니다.`;
  for(const {key} of featured){
    const core=scenes.filter(scene=>["observation","tradition"].includes(scene.role)).reduce((sum,scene)=>sum+scene.text.length,0);
    const words=scenes.reduce((sum,scene)=>sum+scene.text.length,0)+takeaway.length+66;
    if(core/words>=.60)break;
    if(comparisons[key])add("tradition",comparisons[key],key);
  }
  add("closing",takeaway+" 이 기록은 형태와 도감의 상징을 함께 읽은 이야기입니다. 기질이나 삶의 결말을 정하는 이야기는 아닙니다.",last.key,1750);
  return {version:1,title:titles[kind]+" · 명인 상담",focus,takeaway,scenes,jokes:selectedJokes,
    sources:records.filter(record=>seenTerms.has(record[1])&&focus.some(item=>item.key===record[0])).map(([key,term,source,locator])=>({key,term,source,locator}))};
}

// The detailed report remains the source of the spoken interpretation.
export function composePhotoNarration(kind,sections){
  if(!photoKnowledge[kind]||!Array.isArray(sections))return null;
  const evidence=sections.filter(item=>visible(item)&&item.body?.trim()&&item.title);
  if(!evidence.length)return null;
  const byKey=new Map(evidence.map(item=>[item.key,item]));
  const contains=(key,pattern)=>byKey.get(key)?.observation.split(/[,.!?]/u)
    .some(part=>!ambiguous.test(part)&&pattern.test(part));
  const faceAxis=kind==="face"&&contains("nose",/콧대[^,.]{0,40}(?:곧게|반듯하게) (?:내려|이어)/u)
    &&byKey.has("cheeks")&&byKey.has("chin");
  const palmBranch=kind==="palm"&&contains("sun",/운명선에서 (?:갈라져|시작)/u)&&byKey.has("fate");
  const palmGap=kind==="palm"&&contains("sun",/(?:운명선|세로선)[^,.]{0,28}(?:간격|분리|떨어)/u)&&byKey.has("fate");
  const shape=faceAxis?{
    keys:["nose","peaks","cheeks","chin"],
    bridges:{peaks:"코만 보면 곧은 선이죠. 같은 중심을 이마와 양 광대와 턱까지 넓혀 보는 틀이 오악입니다.",cheeks:"이제 코에서 눈을 떼고 양옆으로 가 보죠. 이 사진에서는 볼 쪽 경계가 어떻게 이어질까요?",chin:"마지막으로 광대에서 턱끝까지 따라가 보세요. 처음 본 콧대와는 다른 방향입니다."},
    question:"콧대는 반듯한데, 얼굴 전체까지 곧은 선으로 읽어도 될까요? 코에서 시작해 광대와 턱까지 내려가 보겠습니다.",
    answer:"처음엔 곧은 콧대가 눈에 들어왔죠. 옆으로 시선을 옮겨 광대의 폭을 보고, 아래에서는 턱의 윤곽을 따라갔습니다. 코 한 곳에 붙이는 이름으로는 이 배치를 다 설명할 수 없습니다."
  }:palmBranch||palmGap?{
    keys:["fate","head","sun"],anchor:"sun",
    bridges:{sun:"이제 처음에 물었던 약지 아래로 돌아오죠. 가운데 선과 맞닿는 자리부터 확인해 보겠습니다."},
    question:"약지 아래 짧은 선은 어디서 시작했을까요? 가운데 세로선부터 따라가면 두 선의 관계가 보입니다.",
    answer:palmBranch?"처음 물었던 약지 아래 선으로 돌아오죠. 이 기록에서 중요한 건 길이보다 출발점입니다. 중앙 세로선에서 나오는 가지라서 두 선을 이어 읽을 수 있습니다.":"처음 물었던 짧은 선으로 돌아오죠. 길이보다 두 선 사이의 간격이 단서입니다. 중앙 세로선에서 나온 가지처럼 하나로 이어 읽을 근거가 없습니다."
  }:null;
  const focus=shape?shape.keys.map(key=>byKey.get(key)).filter(Boolean):evidence.slice(0,4);
  const first=focus[0],last=focus.at(-1);
  const scenes=[];
  const add=(role,text,key,pause)=>captionChunks(text).forEach((chunk,i,chunks)=>scenes.push({
    role,label:sceneName[role],text:chunk,anchor:key,pause:i===chunks.length-1?pause:350,rate:role==="closing"?.9:.96
  }));
  add("opening",shape?.question??"사진에서 가장 분명하게 보이는 모양은 무엇일까요? "+first.title+"에서 찾은 단서부터 보겠습니다.",shape?.anchor??first.key,1500);
  for(const section of focus){
    if(shape?.bridges[section.key])add("tradition",shape.bridges[section.key],section.key,700);
    add("observation",section.observation,section.key,650);
    add("tradition",section.body,section.key,1050);
  }
  const takeaway=shape?.answer??"처음 질문으로 돌아오죠. "+first.observation+
    (first===last?"":" 마지막으로 본 부분은 이렇게 기록됐습니다. "+last.observation);
  add("closing",takeaway+" 여기까지는 사진에서 확인한 형태와 옛 문헌의 상징을 함께 읽은 이야기입니다.",last.key,1750);
  return {version:2,title:titles[kind]+" · 명인 상담",scenes};
}
