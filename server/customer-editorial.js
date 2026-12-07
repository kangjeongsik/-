// Examples guide the writing, not the calculation. Never emit them as canned results.
const common = `[손님이 듣는 풀이]
첫 줄에 이 편의 답을 평소 쓰는 말로 한 번만 말한다. 다음에는 실제 계산 또는 카드의 단서가 왜 그 답으로 이어지는지 쉬운 말로 설명한다. 예시는 누구나 떠올릴 만한 상황 하나면 충분하다. 앞 문장에 나온 상황을 이어서, 어떤 일이 달라지고 무엇을 할 수 있는지 끝까지 말한다. 대화 인용은 답이나 반응으로 맺는다. 제목, 본문, 낭독의 첫 줄에서 같은 문장을 반복하지 않는다.
다른 편으로 옮겨도 말이 되는 조언, 다 들어주기·우선순위 정하기·다시 확인하기 같은 만능 답을 반복하지 않는다. 상황에 따라 무엇을 먼저 보거나 다르게 할지가 바뀌어야 한다. 같은 근거를 다시 보더라도 다른 질문에 답한다. 번역투, 업계에서만 쓰는 상황, 고객이 이미 겪은 것처럼 쓰는 예, 확인되지 않은 직업·관계·부모 여부는 피한다. 지금 가능한 행동으로 마치되, 억지로 모든 편을 지시문으로 끝내지는 않는다. 아래 사례는 상황과 행동을 고르는 기준이다. 문구를 복사하지 않고 근거가 없으면 사례를 쓰지 않는다. 같은 근거에서 결론은 유지하고 문장과 예시만 자연스럽게 바꾼다.`;
const cases={
 reflection:["낯선 것을 익히기","혼자 읽어도 답이 안 나는 부분만 짧게 묻기","필요 없는 정보까지 모으느라 정작 시작이 늦어지는지 보기"],
 expression:["좋은 생각을 밖으로 보여 주기","가까운 사람에게 설명해 이해하기 어려운 부분 하나 고치기","말로만 끌던 일을 눈에 보이는 작은 결과로 마치기"],
 resources:["돈이나 시간을 써야 하는 선택","꼭 필요한 소비인지 며칠 뒤에도 필요할지 생각하기","받는 돈뿐 아니라 퇴근 뒤나 쉬는 날이 얼마나 줄어드는지 살피기"],
 responsibility:["맡은 일과 갑자기 들어온 요청이 겹치기","남의 부탁을 거절하기 힘들다면 오늘 가능한 만큼만 말하기","마감이 급한 일과 다른 사람을 기다리게 하는 일을 구분해 먼저 할 일 정하기"],
 autonomy:["내 방식과 다른 사람 의견이 부딪히기","상대가 중요하게 보는 이유 하나를 먼저 물어보기","혼자 정해도 되는 일과 함께 정해야 하는 일을 나누기"],
 ease:["함께하면 일이 쉽게 풀리는 상황","이미 도움받은 일은 상대에게 고마웠던 점만 구체적으로 말하기","부담 없는 규모로 한 번 같이 해보고 더 이어갈지 정하기"],
 friction:["계획이나 기대가 엇갈리는 상황","기존 계획을 다 바꾸지 말고 실제로 바뀐 것부터 알아보기","같은 말이 다르게 들렸다면 의도를 추측하기보다 내가 이해한 뜻을 말하기"],
};
const families=[
 ["reflection",["정인","편인"]],["expression",["식신","상관"]],["resources",["정재","편재"]],
 ["responsibility",["정관","편관"]],["autonomy",["비견","겁재"]]
];
const frictionNames=new Set(["충","육충","형","해","육해","파","원진"]);
const easeNames=new Set(["합","육합","삼합","반합","천간합"]);
function cycleKeys(cycle){
 const branch=[...(cycle?.daySeatRelations??[]),...(cycle?.natalRelations??[]).flatMap(x=>x.relations??[])];
 return [families.find(([,roles])=>roles.includes(cycle?.stemGod))?.[0],
  branch.some(x=>frictionNames.has(x))?"friction":undefined,branch.some(x=>easeNames.has(x))?"ease":undefined].filter(Boolean);
}
const instructions={
 saju:`[오늘의 사주] 하루 범위 안에서만 읽는다. 종합운은 오늘 유독 알아차리기 쉬운 변화 하나. 재물은 돈이 나가는 선택, 직장운은 이미 맡은 일, 사업운은 제안·거래를 고민할 때의 조건, 애정은 좋아하는 사람이나 가까운 사이의 표현, 인간관계는 또 다른 사람과의 거리, 생활운은 하루 리듬을 담당한다. 각각 다른 장면과 다른 행동을 고른다. 한마디는 조언 목록을 또 읽는 대신 기억할 한 문장으로 닫는다.`,
 premium:`[프리미엄 사주] 재물은 들어오는 기회와 실제 남는 돈을 구분하고, 직업은 어디에서 무슨 능력을 쓰면 좋을지 말한다. 직장이나 가게 운영을 당연시하지 않는다. 계산 근거가 뒷받침하면 익숙한 직업이나 역할 두세 가지를 예로 들고, 맡게 될 일과 잘 맞을 조건을 설명한다. 예를 들어 배움이 중심이면 남에게 설명하거나 지식을 다루는 일, 표현이 중심이면 눈에 보이는 결과를 만들고 반응을 받는 일, 책임이 중심이면 약속과 품질을 꾸준히 챙기는 일 중 근거에 맞는 방향만 골라 구체화한다. 필요하면 예시는 바꾼다. 실제 직업·성공을 예측하지 않는다. 상대에게 보내는 신호, 가족 생활, 도움을 받을 조건은 다른 편에서 다룬다. 기간은 계산 그대로 두되 올해 결론과 월별 설명은 같은 말을 복사하지 말고 준비·선택·점검·보류 중 의미 있는 다음 단계로 이어 간다.`,
 tarot:`[타로] 첫 문장은 손님이 고른 질문에 사람이 바로 답하듯 쓴다. 세 카드의 자리와 정·역방향을 각각 해석한다. 카드마다 왜 다른 역할을 하는지 말하고, 카드 연결 편은 앞 내용을 다시 나열하지 말고 세 장 사이에 무엇이 바뀌었는지 설명한다. 주의점은 잘못 짚기 쉬운 신호, 마지막은 질문자가 할 수 있는 한 가지다. 같은 질문에서도 첫 카드부터 막히는 상황, 가운데에서 방향이 바뀌는 상황, 마지막 카드가 새 가능성을 여는 상황은 첫 결론과 행동을 다르게 간다. 역방향을 자동으로 실패로 보지 말고 카드 자체의 의미로 한 번 더 확인한다.`,
 couple:`[커플 궁합] 첫 번째 사람과 두 번째 사람은 각자 다른 계산 근거를 먼저 본다. 요약은 두 사람 사이에 생기는 특징 하나, 끌림은 상대에게 처음 눈길이 가는 이유, 표현은 무엇을 애정이나 배려로 받아들이는지, 대화는 의견이 오가는 방식, 갈등은 어떤 기대가 어긋나는지, 회복은 그 장면에서 이어서 할 말이나 행동을 맡는다. 단지 ‘한 사람은 말하면서 생각하고 다른 사람은 생각하고 말한다’를 이름만 바꿔 모든 항목에 넣지 않는다. 속도·기대·표현의 차이 중 실제 두 사람의 자료에 있는 것을 골라, 장마다 새로운 내용을 준다. 활동은 함께 해볼 일, 마지막 조언은 상대에게 직접 할 수 있는 한마디로 끝낸다. 친구·썸·연인·부부 선택과 연령을 그대로 반영하고 상대방 마음이나 과거 관계는 지어내지 않는다.`,
 annual:`[신년운세] 첫 줄에서 언제 어떤 일에 힘을 써 볼지 쉽게 말한다. 월별로 새 일을 시작하는 달, 하던 일을 키우는 달, 관계에서 다가가거나 기다려 볼 달을 달리한다. 관심 달은 계산과 월별 원문이 뒷받침할 때만 뽑는다. 같은 달을 모든 주제로 돌려 쓰지 않는다. 계절은 흐름이 바뀌는 이유, 월별은 그 달에만 해당하는 선택을 맡는다. 좋아하는 사람이 있다면 어떤 때 자연스럽게 마음을 전해 볼 수 있는지 이야기하되 답이나 결과를 정해주지 않는다.`
};
const tarotCases={
 "역정정":"막혔던 이유는 과거에 두고 지금 들어온 변화가 무엇인지 읽되, 미래가 풀린다고 자동 판정하지 않는다.",
 "정역정":"중간 카드가 바꾸는 조건을 짚고, 처음에 잘되던 방식을 그대로 반복해도 될지 살핀다.",
 "정정역":"마지막 카드가 보여주는 걸림돌이나 속도 조절 조건을 먼저 밝혀 지금 할 일과 나중 할 일을 구분한다.",
 "정정정":"세 카드의 차이를 찾아 이어지는 방향인지 전환인지 보여준다. 긍정이라 가정하지 않는다.",
 "역역정":"과거와 현재의 어려움이 같은지 구별하고, 마지막 카드가 보여주는 변화가 있다면 어떤 조건에서 가능한지 말한다.",
 "역정역":"나아진 부분과 다시 걸릴 부분을 따로 말한다. 처음 막힌 이유가 돌아온다고 가정하지 않는다.",
 "정역역":"지금과 이후의 불확실성을 나눠 보고, 더 기다릴지 다른 행동을 할지 카드별 차이로 정한다.",
 "역역역":"막힘이 반복되는지, 각각 이유가 다른지 설명한다. 가장 먼저 바꿀 수 있는 한 곳만 고른다.",
};
export function readingCases(kind,evidence={}){
 if(kind==="tarot"){
  const direction=(evidence.cards??[]).map(c=>c.reversed?"역":"정").join("");
  return tarotCases[direction]?[tarotCases[direction]]:[];
 }
 let keys=[];
 if(kind==="saju")keys=cycleKeys(evidence.todayCycle);
 if(kind==="annual")keys=[...new Set((evidence.timing?.months??[])
  .flatMap(month=>(month.segments??[]).flatMap(segment=>cycleKeys(segment.interaction))))];
 if(kind==="premium")keys=(evidence.profiles?.[0]?.themes?Object.entries(evidence.profiles[0].themes):[])
  .filter(([k,v])=>cases[k]&&v.length).sort((a,b)=>b[1].length-a[1].length).map(([k])=>k);
 if(kind==="couple"){
  const day=evidence.comparison?.daySeat;
  if(day?.same)keys.push("autonomy");
  keys.push(...cycleKeys({daySeatRelations:day?.relations}));
  if(evidence.comparison?.dayStemCombination)keys.push("ease");
 }
 return [...new Set(keys)].slice(0,3).map(key=>cases[key].join(" / "));
}
export function customerEditorial({kind,evidence={},validationBaseline}){
 if(validationBaseline||!instructions[kind])return "";
 const examples=readingCases(kind,evidence);
 return "\n"+common+"\n"+instructions[kind]+(examples.length?"\n[현재 단서와 연결해 비교할 소재]\n"+examples.map(x=>"· "+x).join("\n"):"");
}
