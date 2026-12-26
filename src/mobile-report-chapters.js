const group=(id,title,description,keys)=>({id,title,description,keys});
const chapters={
  saju:[
    group("today","오늘의 흐름","요약과 종합운부터 볼 수 있어요.",["summary","today","advice"]),
    group("work-money","돈과 하는 일","재물, 사업, 직장에 관한 풀이예요.",["money","business","work"]),
    group("everyday","가까운 사람과 일상","마음 표현, 사람들과의 관계, 생활을 살펴봐요.",["love","people","life"]),
    group("background","풀이의 바탕","내 성향과 사주에서 본 근거를 읽어요.",["personality","chart"]),
  ],
  tarot:[
    group("answer","질문에 대한 답","고른 질문과 세 카드의 큰 흐름을 읽어요.",["summary","answer"]),
    group("cards","세 카드의 이야기","과거와 현재, 앞으로의 가능성을 차례로 볼 수 있어요.",["past","present","direction","connection"]),
    group("choice","카드가 남기는 질문","마지막으로 카드가 건넨 질문과 조언을 읽어요.",["caution","advice","choice","choices","closing"]),
    group("ending","내가 선택한 문","상담에서 직접 고른 문에 담긴 메시지예요.",["selected-door"]),
    group("alternative-endings","나머지 선택의 이야기","현장에서 듣지 않은 선택의 해석도 읽을 수 있어요.",[/^alternative-door-(advance|refine|pause)$/u]),
  ],
  couple:[
    group("people","두 사람의 성향","각자의 성향과 함께 있을 때의 특징을 읽어요.",["summary","first","second","elements","strengths"]),
    group("heart","마음이 가까워질 때","끌림, 마음 표현과 대화 방식이 담겨 있어요.",["attraction","emotion","communication"]),
    group("repair","마음이 어긋날 때","갈등이 시작되는 순간과 다시 말을 잇는 방법을 읽어요.",["conflict","recovery","advice"]),
    group("together","함께 쌓아가는 관계","같이 해볼 일과 오래 지내며 맞춰갈 점을 살펴봐요.",["marriage","economy","activities","story","closing"]),
  ],
  premium:[
    group("character","나를 이해하는 첫 장","타고난 성향, 강점과 풀이의 근거예요.",["summary","chart","elements","personality","blessings","strengths"]),
    group("work-money","일과 재물","어떤 일을 해볼지, 재물 흐름은 어떤지 살펴봐요.",["wealth","career"]),
    group("people","사람과 인연","매력, 가까운 사람, 도움을 주고받는 관계를 읽어요.",["love","family","benefactors","relationships","lifestyle"]),
    group("life","인생의 큰 흐름","지나온 때와 앞으로의 긴 흐름을 살펴봐요.",["past","lifetime","decade",/^period[1-9]\d*$/u]),
    group("years","해마다 달라지는 흐름","올해와 앞으로 여러 해의 흐름을 볼 수 있어요.",["annual","planning",/^year[1-9]\d*$/u]),
    group("months","다가오는 달의 흐름","월별 기회와 주의할 점을 살펴봐요.",["monthly",/^month[1-9]\d*$/u]),
    group("closing","마지막으로 읽을 이야기","인생 총평과 마지막 조언을 읽어요.",["closing","advice"]),
  ],
  face:[
    group("overall","얼굴 전체를 먼저 보기","전체 모습과 전통 관상에서 보는 기준이 담겨 있어요.",["story","balance","peaks","outline"]),
    group("upper","이마·눈썹·눈","사진에서 살펴본 얼굴 위쪽을 모았어요.",["forehead","browCenter","brows","eyes"]),
    group("lower","코·광대·입·턱","사진에서 살펴본 얼굴 가운데와 아래쪽을 모았어요.",["nose","cheeks","lips","mouth","chin"]),
    group("tradition","관상 종합 해설","사진에서 확인한 모습과 전통 해설을 구분해 읽어요.",["summary"]),
  ],
  palm:[
    group("overall","손바닥 전체를 먼저 보기","손의 모양과 선을 살피는 전통 기준을 알아봐요.",["story","form"]),
    group("main-lines","손바닥의 주요 선","사진에서 어느 부분까지 확인됐는지 살펴봐요.",["life","head","heart","fate"]),
    group("other-marks","그 밖의 선과 손바닥 구역","가는 선과 선이 만나는 곳을 함께 읽어요.",["sun","mercury","marriage","mounts","crossings"]),
    group("tradition","손금 종합 해설","사진에서 확인한 모습과 전통 해설을 구분해 읽어요.",["summary"]),
  ],
};

const other=group("other","그 밖의 풀이","다른 장에 속하지 않은 항목을 모았어요.",[]);
const all=group("all","전체 풀이","리포트에 담긴 순서대로 읽을 수 있어요.",[]);

export function mobileReportChapters(kind,sections){
  if(!Array.isArray(sections))return [];
  const configured=Object.hasOwn(chapters,kind)?chapters[kind]:null;
  const groups=configured?[...configured,other]:[all];
  const output=groups.map(({id,title,description})=>({id,title,description,items:[]}));
  sections.forEach((section,index)=>{
    if(section===null||typeof section!=="object"||Array.isArray(section))return;
    const key=typeof section.key==="string"?section.key:"";
    const match=configured?.findIndex(({keys})=>keys.some(rule=>typeof rule==="string"?rule===key:rule.test(key)))??-1;
    const label=typeof section.title==="string"&&section.title.trim()?section.title:
      typeof section.headline==="string"&&section.headline.trim()?section.headline:`풀이 ${index+1}`;
    output[match<0?output.length-1:match].items.push({section,index,label});
  });
  return output.filter(({items})=>items.length);
}
