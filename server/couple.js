import { pillarRelations } from "./saju-relations.js";

const elements = ["목", "화", "토", "금", "수"];
const images = {목:"자라는 숲", 화:"따뜻한 불빛", 토:"단단한 흙", 금:"빛나는 금속", 수:"흐르는 물"};

export function coupleNames(input){
  return [input.person,input.partner].map((person,i)=>{
    const name=typeof person?.name==="string"?Array.from(person.name.replace(/[\p{Cc}\p{Cf}]/gu,"").trim()).slice(0,24).join(""):"";
    return name||[ "첫 번째 사람", "두 번째 사람" ][i];
  });
}

export function addressCouple(text,names){
  return text.replace(/첫\s*번째\s*사람|두\s*번째\s*사람/gu,label=>names[label.startsWith("첫")?0:1]);
}

export function compareCouple(charts,names=["첫 번째 사람","두 번째 사람"]) {
  const [first, second] = charts;
  const a = first.dayElement;
  const b = second.dayElement;
  const shared = elements.filter(key => first.counts[key] > 0 && second.counts[key] > 0);
  const distinct = charts.map((chart, index) => elements.filter(key => chart.counts[key] > 0 && charts[1-index].counts[key] === 0));
  const difference = a && b ? (elements.indexOf(b) - elements.indexOf(a) + 5) % 5 : null;
  const relationship = [
    "두 사람의 일간은 같은 오행입니다.",
    "첫 번째 사람의 일간 오행이 두 번째 사람의 일간 오행을 생하는 관계입니다.",
    "첫 번째 사람의 일간 오행이 두 번째 사람의 일간 오행을 극하는 관계입니다.",
    "두 번째 사람의 일간 오행이 첫 번째 사람의 일간 오행을 극하는 관계입니다.",
    "두 번째 사람의 일간 오행이 첫 번째 사람의 일간 오행을 생하는 관계입니다."
  ];
  const bothKnown=charts.every(chart=>chart.rawPillars?.[2]);
  const connections=bothKnown?pillarRelations(first.rawPillars[2],second.rawPillars[2]):[];
  return {shared, distinct, relationship: addressCouple(relationship[difference] ?? "확정된 일간 오행이 부족해 두 일간의 관계를 표시하지 않습니다.",names),
    dayStemCombination:bothKnown?connections.includes("천간합"):null,
    daySeat:{branches:charts.map(chart=>chart.analysis?.daySeat?.branch??null),
      relations:bothKnown?connections.filter(kind=>kind!=="천간합"):null,
      same:bothKnown?first.rawPillars[2][1]===second.rawPillars[2][1]:null,
      basis:"일지는 가까운 관계의 반응을 읽는 자리이며, 전통적으로 배우자궁으로도 해석한다."}};
}

export function createCertificate(prepared, input) {
  const names=prepared.evidence.names??coupleNames(input);
  const [a,b] = prepared.charts.map(chart => chart.dayElement);
  const shared = prepared.evidence.comparison.shared[0];
  const line = a && b
    ? a === b
      ? `두 줄기의 ${images[a]}, 서로 다른 속도로 같은 풍경을 향합니다.`
      : `${images[a]}의 결을 지닌 마음과 ${images[b]}의 리듬을 지닌 마음이, 오늘 한 장면을 나눕니다.`
    : shared
      ? `두 사람에게서 함께 보이는 ${images[shared]}의 빛을 오늘의 장면에 담습니다.`
      : "오늘 나란히 마주한 두 사람이 서로의 속도를 알아가는 첫 장을 엽니다.";
  return {names,date:prepared.today,elements:[a,b],line,relationship:prepared.evidence.relationshipType};
}

// The offline example uses only confirmed day elements; live writing uses both full profiles.
const portraits={
  목:["새로운 일을 제안하는","처음부터 잘하려는 부담을 덜어 주는","‘같이 한번 해 볼까?’","처음엔 서툴러도 네가 같이 해 줘서 좋았어"],
  화:["작은 기쁨에도 바로 반응하는","함께 기뻐해 주는","‘그 얘기 좀 더 해 줘!’","네가 먼저 웃어 주니 나도 신이 났어"],
  토:["불편한 점을 먼저 챙기는","마음 놓고 기댈 자리를 만드는","‘필요한 게 있으면 내가 챙겨 갈게’","내가 말하기 전에 네가 챙겨 줘서 편했어"],
  금:["작은 차이를 알아보는","복잡한 선택을 간단하게 정리해 주는","‘이게 너한테 더 잘 맞을 것 같아’","고민하던 걸 네가 딱 짚어 줬어"],
  수:["말하지 않은 사정까지 헤아려 보는","다른 길도 열어 두는","‘아까 하려던 얘기가 뭐였어?’","내 이야기를 끝까지 들어 줘서 고마워"]
};
export function demoCoupleSections({charts,evidence,labels}) {
  const names=evidence.names.map((name,i)=>name===["첫 번째 사람","두 번째 사람"][i]?["첫 번째 분","두 번째 분"][i]:name+" 씨");
  const [a,b]=names;
  const [x,y]=charts.map(chart=>chart.dayElement);
  const [one,two]=charts.map(({dayElement})=>portraits[dayElement]??["상대의 말을 들어 보는","생각을 나눌 시간을 주는","‘어떤 게 좋겠어?’","내 의견을 먼저 물어봐 줘서 좋았어"]);
  const known=Boolean(x&&y);
  const same=known&&x===y;
  const limited=evidence.relationshipScope||evidence.relationshipType==="친구";
  const relation=evidence.relationshipType;
  const profile=(i,portrait)=>{
    const {dayElement,dayMaster}=charts[i];
    if(!dayElement)return ["태어난 시각에 따라 중심 기운이 달라지는 만큼 성향을 한 가지로 단정하지 않을게요.","가까운 사람이 힘들어할 때 먼저 이야기를 듣는지, 당장 도울 방법을 찾는지 떠올려 보세요."];
    return [`${names[i]}의 중심인 ${dayMaster}${dayElement}, 흔히 ${images[dayElement]}에 비유해요. 가까운 사람에게 ${portrait[0]} 모습으로 마음을 보일 수 있어요.`,
      `${portrait[2]} 같은 말이 그 예예요. ${i?"먼저 나서 주는 것도 좋지만 상대가 지금 원하는 도움이 무엇인지 물을 때 진심이 더 잘 전해져요.":"좋은 뜻에서 먼저 건넨 말도 상대가 아직 마음을 정하지 못했을 땐 재촉처럼 들릴 수 있어요."}`];
  };
  const connection=!known?"태어난 날의 중심 기운을 둘 다 확정할 수 없어 두 기운의 관계는 열어 둘게요.":same?
    `두 분은 ${images[x]}의 기운을 나란히 지녔어요. 잘 통한다는 느낌과 말하지 않아도 알 거라는 기대가 함께 생길 수 있죠.`:
    compareBalance(x,y,a,b);
  const examples={
    summary:[same?"둘이 통하는 게 많아도 정작 중요한 순간엔 상대가 먼저 말해 주길 기다릴 수 있어요.":
      `${a}의 ${one[0]} 모습과 ${b}의 ${two[0]} 모습이 어울릴 때 서로 든든해져요.`,
      "다만 먼저 나선 사람은 ‘이번엔 나도 좀 기대고 싶은데’ 싶고, 뒤에서 지켜본 사람은 ‘믿고 맡겼는데 왜 섭섭하지?’ 싶을 수 있어요."],
    first:profile(0,one),second:profile(1,two),
    attraction:[`${a}에게는 ${b}의 ${two[1]} 모습이 유난히 반가울 수 있어요. ‘${two[3]}’라는 말이 나오는 순간이죠.`,
      same?`${b}에게도 익숙한 장점이라 더 잘 보여요. 내가 늘 하던 걸 상대가 먼저 해 줄 때 긴장이 풀리는 거예요.`:
      `반대로 ${b}에게는 ${a}의 ${one[1]} 모습이 힘이 돼요. 혼자 애쓰던 순간에 더 크게 느껴질 수 있고요.`],
    elements:[connection,charts.some(c=>c.timeUnknown)?"출생 시각이 없는 분은 확인되는 부분만 읽었어요. 보이지 않는 기운이 평생 없다는 뜻은 아니에요.":"두 분 사이에 잘하는 일이 달라도 한 사람이 계속 양보해야 한다는 뜻은 아니에요."],
    emotion:[`${a}에게는 ‘${one[3]}’라고 말해 보세요. 막연히 좋았다는 말보다 어떤 행동이 마음에 남았는지 들을 때 진심이 전해져요.`,
      same?`${b}에게는 받은 배려를 행동으로 돌려주세요. ‘이번엔 내가 먼저 해 두고 싶었어’라는 말도 곁들여 보세요.`:
      `${b}에게는 ‘${two[3]}’라는 말이 잘 닿을 수 있어요. 평소에 티 나지 않던 노력도 눈여겨보고 있었다는 뜻이니까요.`],
    communication:["‘어떻게 생각해?’가 꼭 답을 골라 달라는 말은 아니에요. 내 고민을 이해해 달라는 부탁일 때가 있죠.","한쪽이 해결책부터 꺼내기 전에 ‘내 생각을 말해 볼까, 아니면 더 들어 줄까?’ 하고 물어보세요."],
    strengths:["두 분의 힘은 처음 계획이 어긋났을 때 더 잘 드러날 수 있어요.","가려던 곳이 문을 닫았다면 한 명은 근처에서 다른 곳을 찾고, 한 명은 오늘 꼭 하고 싶었던 일이 뭔지 짚어 보세요."],
    conflict:["한참 알아본 걸 보여 줬는데 ‘거긴 좀 아닌데’라는 답이 돌아오는 순간을 떠올려 보세요. 한 사람은 장소를 바꾸자는 뜻이지만 다른 사람은 들인 수고까지 거절당한 기분이 들어요.","그래서 ‘그럼 네가 해’라는 말이 나오면 장소를 고르는 일보다 누가 더 애썼는지 따지는 일이 커질 수 있어요."],
    recovery:["의견을 낸 쪽은 ‘네가 찾아본 곳부터 같이 보자. 다른 곳도 필요하면 내가 알아볼게’라고 말해 보세요.","먼저 알아본 쪽은 ‘꼭 거기로 가자는 게 아니야. 나만 신경 쓰는 것 같아서 속상했어’라고 말해 보세요. 그래야 사과할 부분이 보입니다."],
    marriage:limited||relation==="썸"?["편안함은 마음에 들지 않을 때도 눈치 보지 않고 말할 수 있는 데서 시작해요.","이번엔 ‘다음에 하고 싶어’라는 답이 와도 이유를 캐묻기보다 나중에 다시 제안할 여유를 주세요."]:
      [relation==="부부"?"함께 지내면서 힘이 되는 건 지친 날에 먼저 움직여 주는 사람이에요.":"오래 함께할 생각이라면 둘 중 한 명이 지쳤을 때 남은 한 사람이 어떻게 움직이는지 보세요.","저녁을 같이 준비한다면 평소 덜 챙기던 쪽이 메뉴부터 장보기와 뒤처리까지 맡아 보세요. 다음 할 일을 매번 물어보면 상대는 여전히 마음을 못 놓거든요."],
    economy:limited?["같이 할 일을 정할 때 한 사람은 재미를, 다른 사람은 쉬는 시간을 먼저 생각할 수 있어요.","둘 다 편한 시간부터 정하고 그 안에서 하고 싶은 걸 하나씩 골라 보세요."]:
      ["두 분의 선택은 아깝다고 느끼는 게 무엇인지에 따라 달라져요. 같은 물건을 두고도 한 사람은 지금 드는 돈을, 다른 사람은 두 번 사야 할 가능성을 보거든요.","가격부터 비교하기 전에 오래 쓰고 싶은지, 가볍게 써 보고 싶은지부터 이야기해 보세요."],
    activities:["같이 걷다가 상대가 좋아할 것 같은 풍경을 하나씩 찍어 보세요.","사진을 바꿔 보면서 왜 그 장면을 골랐는지 들어 보세요. 고른 장면보다 나를 어떻게 기억하고 있었는지가 더 반가울 수 있어요."],
    advice:[`${a.endsWith("분")?a+"은":a+"는"} ‘오늘은 내가 좀 기대도 될까?’라고, ${b.endsWith("분")?b+"은":b+"는"} ‘그건 내가 해 볼게’라고 서로에게 말을 건네 보세요.`,"다음번에는 거꾸로 해 보세요. 잘하는 일이라도 가끔은 내려놓을 수 있어야 둘 다 편해져요."],
    story:[`두 분, ${a} 그리고 ${b} 사이에 ‘오늘은 네가 먼저 했네’라는 말이 나오는 순간을 눈여겨보세요.`,
      "한 사람이 늘 먼저 챙기던 일을 다른 사람이 오늘 먼저 해 놓으면, 말로 다 하지 못했던 고마움이 그대로 전해질 거예요."]
  };
  return Object.entries(labels).map(([key,title])=>({key,title,body:examples[key].join("\n\n")}));
}

function compareBalance(x,y,a,b){
  const forward=elements[(elements.indexOf(x)+1)%5]===y;
  const reverse=elements[(elements.indexOf(y)+1)%5]===x;
  if(!forward&&!reverse)return `${images[x]}, ${images[y]}. 이 차이는 한 사람이 놓친 부분을 다른 사람이 알아채는 힘으로도 읽어요. 다른 생각이 나온다고 사이가 나쁘다는 뜻은 아니에요.`;
  const [from,to,start,end]=forward?[a,b,x,y]:[b,a,y,x];
  return `${from}의 기운이 ${to}의 기운을 돕는 ${start}생${end}의 조합이에요. 한 사람이 닦은 바탕 위에 상대가 자기 장점을 펼치기 좋은 그림이죠.`;
}
