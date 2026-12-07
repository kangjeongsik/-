import {faceCases,normalizeFaceAudience} from "./face-reading-cases.js";

const uncertain=/미확인|불확실|확인.{0,8}(?:어렵|힘들|없습니다)|확인되지|판단하기 어렵|잘 보이지 않|가려져|가려져서|불분명|추정|구분하기 어렵|정보가 없|짐작/u;
const claims=/부자가 될|반드시|보장|(?:성격|수명|재산|미래|건강|지능).{0,22}(?:타고났|높습니다|낮습니다|정해져|판단됩니다|예측됩니다)/u;
const negativeFeature=/(?:둥글|넓|좁|평평|뚜렷|완만|두드러|부드럽|가늘|얇|굵|올라가|내려가|곧|반듯하)지\s*(?:않|못)|(?:각|굴곡)(?:이|은).{0,5}(?:없|드러나지 않)|수평이 아니/u;
const levelNegative=/크게.{0,8}(?:올라가지 않|내려가지 않)|올라가지 않고.{0,12}수평/u;

function observations(section){
  if(section?.visibility!=="visible"||typeof section.observation!=="string")return [];
  return (section.observation.match(/[^.!?。！？]+[.!?。！？]?/gu)??[]).map(value=>value.trim().replace(/\s+/gu," ").replace(/[.!?。！？]+$/u,""))
    .filter(value=>value.length>=10&&value.length<=220&&!uncertain.test(value)&&!claims.test(value));
}
function featureMatch(key,variant,line){
  if(!variant.match.test(line))return false;
  if(key==="eyes"&&variant.id==="level"&&levelNegative.test(line)&&!/수평이 아니/u.test(line))return true;
  return !negativeFeature.test(line);
}

const toneRest={
  forehead:["출발을 살피는 자리","옛 관상에서는 이마를 출발할 때 마주하는 환경에 비겼어요."],
  browCenter:["선택 앞의 여백","옛 그림에서 미간은 시선이 모이는 자리예요."],
  brows:["사람 사이의 온도","눈썹은 눈에 앞서 살펴보던 자리예요."],
  eyes:["먼저 살피는 자리","옛 풀이에서는 눈을 무언가를 먼저 살피는 자리에 비겼어요."],
  nose:["드나드는 것에 붙인 상징","코를 무언가 드나드는 곳간에 빗댄 옛 이야기가 있어요."],
  cheeks:["함께 움직이는 자리","광대는 일을 움직이는 힘에 빗댄 옛 상징이 있어요."],
  lips:["생각을 밖으로 전하는 자리","입은 마음을 말로 건네는 자리에 비겼어요."],
  chin:["오래 남길 바탕","옛 풀이에선 턱을 시간이 지나도 남는 생활의 바탕에 비겼어요."]
};

export function observedFaceReading(sections){
  const lookup=new Map((Array.isArray(sections)?sections:[]).map(section=>[section?.key,section]));
  return Object.entries(faceCases).map(([key,[part,variants]])=>{
    const seen=observations(lookup.get(key));
    for(const line of seen){
      const variant=variants.find(item=>featureMatch(key,item,line));
      if(variant)return {key,part,observed:line,variant,region:key==="nose"&&variant.id==="tip"?"noseTip":key};
    }
    return {key,part,observed:seen[0]??"",region:key};
  });
}

const groups=[
  ["기회와 생활",["nose","chin"]],
  ["선택과 역할",["cheeks","forehead","browCenter"]],
  ["사람과 대화",["lips","eyes","brows"]]
];
export function buildFaceDigest(observed,audience){
  const mode=normalizeFaceAudience(audience);
  const cards=groups.flatMap(([category,keys])=>{
    const item=keys.map(key=>observed.find(row=>row.key===key)).find(row=>row?.variant);
    if(!item)return [];
    const {key,part,region,variant,observed:proof}=item;
    return [{id:key+"-"+variant.id,category,title:variant.title,interpretation:variant.reading,
      practice:variant.examples[mode],basis:part+" · "+proof,keys:[key],regions:[region]}];
  });
  return {headline:cards[0]?.title??"사진에서 확인된 부위를 중심으로 전통 상징을 살펴봤습니다.",cards};
}
const pairs=[
  {ids:["nose:tip","chin:round"],title:"남겨 둔 것과 다시 돌아올 힘",
    text:"코에서 남겨 두는 이야기를 들었고, 턱에서는 돌아올 힘을 보았죠. 두 이야기는 이어집니다. 꼭 더 많이 해 놓아야 생활이 단단한 건 아니에요. 내가 좋아하는 일을 다시 꺼내 쓸 시간과 기운을 저녁에 조금 남겨 두는 것도, 오늘 얻은 것을 오래 쓰는 방법입니다."},
  {ids:["nose:bridge","chin:defined"],title:"골라 잡은 하나를 내 것으로",
    text:"코에서는 이것저것 들여오기보다 이미 고른 하나를 키우는 이야기였고, 턱에서는 마무리를 봤지요. 둘을 함께 보면 재미있는 질문이 남습니다. 다음에 무엇을 새로 시작할지 말고, 지금 가진 것 가운데 무엇을 끝까지 가져가 내 것으로 남겨 볼까요?"},
  {ids:["nose:tip","chin:defined"],title:"남겨서 마무리하는 이야기",
    text:"코에서 내일을 위해 조금 남겨 두는 이야기를 했고, 턱에서는 마무리할 한 가지를 골랐어요. 무조건 덜 쓰라는 말은 아니에요. 다음에 정말 끝내고 싶은 일이 있다면 그 일에 쓸 시간이나 마음부터 미리 남겨 두자는 이야기입니다."},
  {ids:["nose:bridge","chin:round"],title:"좋아하는 하나를 오래 이어가는 법",
    text:"코에서는 이미 고른 것을 한 가지 키우는 쪽이었고, 턱에서는 돌아올 속도를 생각했어요. 이 둘을 붙이면 좋은 것을 아주 열심히 해치우기보다, 모레도 다시 하고 싶어지는 만큼 남겨 두는 이야기가 됩니다. 오늘 쉬는 것도 그걸 오래 하기 위한 선택일 수 있지요."},
  {ids:["eyes:level","lips:lift"],title:"먼저 눈으로 듣고 다음 말을 내어 주기",
    text:"눈에서는 상대를 살피되 마음까지 맞히지 말자고 했죠. 입에서는 지난 말을 기억해 주는 이야기를 했어요. 둘을 붙이면 뜻밖에 쉬워집니다. 무엇을 새로 말할지 준비하는 대신, 상대가 언제 말이 길어졌는지를 기억하는 거예요. 그게 둘만의 다음 대화가 될 수 있습니다."},
  {ids:["eyes:directed","lips:plain"],title:"첫마디보다 두 번째 질문",
    text:"눈에서 먼저 궁금한 것을 짚고 입에선 오해가 있을 때 한 장면을 다시 물어봤어요. 상대와 말이 어긋난 날에도 처음부터 대화를 잘했어야 하는 건 아니에요. 한 번 더 물어보는 두 번째 말이, 첫마디로 못 한 일을 해 주기도 하니까요."},
  {ids:["browCenter:narrow","cheeks:defined"],title:"여럿이 막혔을 때 한 가지부터",
    text:"미간에서 먼저 고를 기준을 찾았고, 광대에서는 이야기가 멈췄을 때 작은 제안을 생각했어요. 둘을 이어 보면 좋은 제안이란 선택지를 더 많이 내는 말이 아니라, 다 같이 해 보고 아니라면 고칠 수 있는 첫걸음을 내놓는 말입니다."},
  {ids:["browCenter:open","cheeks:soft"],title:"서로에게 조금씩 남겨 주는 자리",
    text:"미간의 여백에서는 답을 조금 늦춰 둘 자리를, 광대에서는 곁의 사람이 일을 직접 해 볼 자리를 이야기했어요. 나서지 않는 것이 무관심과 같은 뜻은 아니죠. 먼저 들어주고 맡겨 보는 것도 곁에 있다는 표시가 됩니다."}
];
function findPairs(observed){
  const map=new Map(observed.filter(item=>item.variant).map(item=>[item.key+":"+item.variant.id,item]));
  const found=pairs.filter(pair=>pair.ids.every(id=>map.has(id)));
  return found.slice(0,2).map(pair=>({...pair,regions:pair.ids.map(id=>map.get(id).region)}));
}
const scene=(anchor,label,text,stageFocus=[],pause=480)=>({anchor,label,text,stageFocus,paragraph:true,rate:.96,pause});

export function longFaceNarration(sections,{hasFilmGreeting=false,audience,sample=false}={}){
  const mode=normalizeFaceAudience(audience), observed=observedFaceReading(sections);
  const recognized=observed.filter(item=>item.variant);
  const unseen=observed.filter(item=>!item.observed);
  const scenes=observed.flatMap(({key,part,observed:line,variant,region})=>{
    if(!line)return [];
    if(!variant){
      const [topic,symbol]=toneRest[key];
      return [scene(key,part+" · "+topic,line+". "+symbol+" 이번 사진에서는 그 이상을 단정하지 않고 이 옛 비유까지만 살펴볼게요.",[region],540)];
    }
    const label=part+" · "+variant.title;
    return [scene(key,label,line+".",[region],340),scene(key,label,variant.reading,[region]),scene(key,label,variant.examples[mode],[region],650)];
  });
  if(unseen.length)scenes.push(scene("coverage","사진에서 확인한 범위",
    unseen.map(item=>item.part).join(", ")+" 쪽은 사진에서 모양을 뚜렷하게 확인하기 어려워 세부 풀이에서 뺐어요. 다시 보고 싶다면 빛을 정면에서 고르게 받고 한 번 더 찍어 보세요."));
  for(const pair of findPairs(observed))scenes.push(scene(pair.regions[0],"두 곳을 함께 보면 · "+pair.title,pair.text,pair.regions,800));
  const strongest=recognized.find(row=>row.key==="nose")??recognized.find(row=>row.key==="lips")??recognized[0];
  if(strongest)scenes.push(scene("summary","오늘 가져갈 이야기 · "+strongest.variant.title,
    "마지막으로 오늘 기억할 한 가지를 남겨요. "+strongest.variant.title+". 다 맞아야 할 답이 아니라 마음에 드는 이야기 하나만 골라 가셔도 된답니다.",[],700));
  else scenes.push(scene("summary","오늘의 마무리",
    "이번에는 모양으로 풀이할 수 있는 단서가 많지 않았어요. 전통 비유로 가볍게 들으시고, 더 살펴보고 싶다면 정면을 바라보고 빛이 고른 곳에서 다시 찍어 보세요.",[],650));
  const total=scenes.reduce((sum,item)=>sum+Array.from(item.text).length,0);
  const welcome=[{text:sample?"지금부터 가상 사례로 관상풀이가 어떻게 진행되는지 보여드릴게요. 이마부터 턱까지 차례로 살펴봐요.":hasFilmGreeting?
    "촬영 잘 마치셨어요. 이마에서 턱으로 눈길을 옮기면서 뚜렷하게 보인 곳부터 같이 짚어 볼게요.":
    "어서 오세요. 오늘 찍은 사진을 같이 보죠. 선명하게 보인 곳을 먼저 짚고, 그 모양에 빗댄 옛 이야기를 들려드릴게요."}];
  return {version:3,title:"운명의 거울 · 명인 상담",welcome,scenes,
    ...(scenes.length>=18&&total>=1450?{readingTargetMs:270000}:{})};
}
