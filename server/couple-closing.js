const roles=["autonomy","expression","resources","responsibility","reflection"];
// Each pair has two authored alternatives. A/B follow the roles in the key,
// not genders or input order.
const pairs={
  "autonomy:autonomy":["A, B, 두 분 다 자기 의견은 확실하죠. 굳이 같은 답을 낼 필요는 없어요. ‘나는 이렇게 생각해. 너는?’까지가 한 문장입니다.","A, B, 각자 잘 결정하는 건 장점이죠. 둘의 일까지 혼자 결정하면 그때부턴 공동 일정이 아니라 각자 일정표예요."],
  "autonomy:expression":["A, 결론을 빨리 내도 B에게 생각을 한 번 말해 보세요. 두 분은 결론보다 ‘왜 그렇게 골랐어?’에서 이야기가 더 잘 풀리는 조합이거든요.","B, A가 단호하게 말해도 생각이 딱 고정됐다고 보지 마세요. ‘다른 방법도 하나 들어볼래?’면 A도 짧게 답할 수 있잖아요."],
  "autonomy:resources":["A, B가 조건부터 묻는다고 반대부터 한다고 생각하면 손해예요. ‘뭐가 되면 괜찮아?’ 하고 물으면 같이 할 방법이 먼저 보이죠.","A와 B는 되고 안 되는 걸 빨리 구분해요. 둘이서 고를 땐 A가 하고 싶은 이유 하나, B가 꼭 필요한 조건 하나만 꺼내면 됩니다."],
  "autonomy:responsibility":["A, B에게 하나하나 허락받으라는 뜻은 아니에요. 둘의 일이라면 ‘나 이쪽으로 생각 중인데 너는?’이면 충분하죠.","B, A와 뜻이 다를 때 지켜야 할 약속만 먼저 짚으세요. 나머지까지 같은 방식으로 할 필요는 없잖아요."],
  "autonomy:reflection":["A, 결론이 바로 나와도 B에게 그 속도를 요구하진 마세요. ‘생각해 보고 말해 줘’가 두 분 사이엔 제일 빠른 길일 수도 있어요.","B, 답이 아직 안 나왔으면 A에게 그렇게 말해도 돼요. ‘싫어’와 ‘생각 중이야’는 듣는 사람한텐 꽤 다른 말이거든요."],
  "expression:expression":["A, B, 두 분 다 이야기를 잘하는 건 장점인데요. 마지막 한 마디까지 둘 다 하면 상대 얘기를 언제 듣죠? 오늘은 먼저 끝까지 들어준 쪽이 이기는 걸로요.","A, B, 내 얘기도 재밌지만 한 번쯤 상대 얘기에 ‘그래서?’ 하고 물어보세요. 이 조합에 필요한 건 더 재밌는 얘기가 아니라 한 번 더 들어주는 귀예요."],
  "expression:resources":["A가 아이디어를 내고 B가 ‘어떻게?’를 묻는다면요? 그건 분위기를 깨는 말이 아니라 정말 같이 해볼 수 있는지 볼 기회예요.","B, A가 신난 얘기를 꺼내면 일단 ‘좋은데?’부터 들려주세요. 되는지 안 되는지는 그 다음에 따져도 늦지 않아요."],
  "expression:responsibility":["A, B가 해 준 게 당연해 보일수록 고맙다고 한 번 더 말해 주세요. 두 분 사이에서는 큰 말보다 ‘그거 챙겨줘서 고마워’가 더 잘 들려요.","B, 해 주는 마음도 좋지만 가끔은 A에게 ‘네가 편했으면 했어’라고 말해 보세요. 설명 한 줄이면 서로 마음을 맞히는 수고가 줄죠."],
  "expression:reflection":["A, B가 말이 없다고 답까지 대신 내지는 마세요. ‘어떻게 생각해?’ 하고 잠깐 기다려 주세요. 먼저 말하는 만큼 끝까지 들어주는 것도 재주거든요.","B, A에게 완벽하게 정리해서 말할 필요는 없어요. ‘나도 그 말 좋았어’처럼 좋은 건 먼저 말해도 틀리지 않거든요."],
  "resources:resources":["A, B, 두 분 다 따져보고 결정하는 편이죠. 그럼 서로 고마웠던 건 아끼지 마세요. 먼저 말하는 쪽도 밑지는 게 아닙니다.","A, B, 현실적인 두 분도 오늘은 ‘나는 이게 더 좋아’도 하나씩 들려주세요. 좋은 이유까지 꼭 실속일 필요는 없잖아요."],
  "resources:responsibility":["A는 지금 가능한 걸 살피고 B는 나중까지 지킬 걸 살피죠. 둘 다 맞아요. 크게 정했다가 못 지키는 것보다 둘이 해낼 만큼만 정하세요.","A, B, 합의할 건 다 합의했으면 ‘그럼 우리 둘 중 누구 마음에는 들어?’도 한번 물어보세요. 두 분한테 제일 중요한 거니까요."],
  "resources:reflection":["A는 ‘할 수 있어?’를, B는 ‘왜 하고 싶어?’를 먼저 묻죠. 말이 엇갈리면 질문을 바꿔 들어 보세요. 서로 다른 걱정을 한 겁니다.","A, 가능한 방법을 찾기 전에 B에게 뭐가 제일 좋은지 먼저 물어보세요. 해답부터 잘 골랐는데 질문이 달랐다면 아깝잖아요."],
  "responsibility:responsibility":["A, B, 약속 잘 지키는 사람끼리 만나면 믿음은 든든하죠. 다만 ‘상대도 알아주겠지’는 약속이 아니니까 고마운 건 직접 말해 주세요.","A, B, 둘 다 잘하려고만 하면 마음에도 할 일이 늘어요. 상대가 애쓴 걸 먼저 하나만 짚어 주세요. 두 분 다 이미 충분히 하고 있을 수 있어요."],
  "responsibility:reflection":["A, B가 아직 생각 중이라면 해결책을 먼저 주기보다 ‘끝까지 들어볼게’부터 해 보세요. 꼭 고쳐 달라고 꺼낸 말은 아닐 수 있거든요.","B, A에게 ‘지금은 해결책보다 들어주는 게 좋아’라고 먼저 말해 주세요. 잘 도와주려는 사람에게는 그게 제일 친절한 길잡이예요."],
  "reflection:reflection":["A, B, 둘 다 생각을 깊게 하시니 모를 리 없다고요? 말 안 한 건 상대도 몰라요. 오늘은 좋았던 것 하나만 먼저 말해 주세요.","A, B, 잘 말하려고 기다리다 서로 먼저 말 못 할 수도 있죠. 멋진 한 문장이 아니어도, 진심은 먼저 말한 사람이 전하는 거예요."]
};
const placeWeight={"년주":1,"월주":3,"일주":4,"시주":1};
const layerWeight={"천간":2,"본기":2,"중기":1,"여기":0};
function preferred(profile){
  const ranked=roles.map(key=>{
    const signals=profile?.themes?.[key]??[];
    const seen=new Set();
    return [key,signals.reduce((score,{place,layer,role})=>{
      if(!Object.hasOwn(placeWeight,place)||!Object.hasOwn(layerWeight,layer)||!role)return score;
      const id=[place,layer,role].join("/");
      if(seen.has(id))return score;
      seen.add(id);
      return score+placeWeight[place]+layerWeight[layer];
    },0)];
  }).sort((a,b)=>b[1]-a[1]);
  if(!ranked[0][1])return null;
  const top=ranked.filter(([,score])=>score===ranked[0][1]);
  if(top.length===1)return top[0][0];
  return top.find(([key])=>profile?.themes[key]?.some(signal=>signal.place==="일주"&&signal.layer==="본기"&&signal.role===profile?.privateLife?.mainGod))?.[0]??null;
}
function safeName(value,fallback){
  return typeof value==="string"&&/^[\p{L}][\p{L} ]{0,17}$/u.test(value.trim())&&!/사람$/u.test(value.trim())?value.trim()+" 씨":fallback;
}
const teenClosings={
  "reflection:reflection": [
    "두 분 다 상대가 먼저 말해주길 기다리면 졸업식까지 가겠어요. 마음에 남은 말은 한 사람이 먼저 꺼내요.",
    "둘 다 고민만 하면 대화는 누가 시작해요? 멋진 말 말고 ‘오늘 재밌었어’면 충분해요."
  ],
  "expression:reflection": [
    "먼저 이야기하는 분, 이번에는 ‘넌 어땠어?’까지만 하고 잠깐 기다려 주세요. 질문하고 혼자 답하면 인터뷰가 아니라 독백이에요."
  ],
  "expression:expression": [
    "장난으로 마음을 전하는 날엔, 다섯 번 놀렸으면 한 번은 칭찬도 해요. 상대가 마음까지 알아서 번역해주는 건 아니거든요."
  ],
  "autonomy:autonomy": [
    "두 분 다 이기려고 하면 결승 진출자만 둘 남겠어요. 오늘은 상대 얘기 끝까지 들어주는 쪽이 이긴 걸로 해요."
  ],
  "responsibility:reflection": [
    "먼저 챙기는 분만 계속 말을 걸면 대화도 출석 체크가 되겠어요. 오늘은 기다리던 쪽이 먼저 인사해 봐요."
  ]
};
const youngClosings={
  "reflection:reflection": [
    "두 분 다 상대 반응만 살피면 밀당이 아니라 거리두기예요. 오늘은 먼저 말하는 쪽이 한 발 앞선 걸로 해요."
  ],
  "expression:reflection": [
    "‘됐어’가 ‘안 됐어’라는 뜻이면 자막이라도 달아주세요. 오늘은 ‘나 좀 서운했어’가 제일 빨라요."
  ],
  "expression:responsibility": [
    "이렇게 잘 챙겨주는 분 만났으면 업고 다니셔야겠어요. 챙겨주는 분도 ‘좋아해’ 정도는 말로 해주세요. 상대가 독심술까지 배울 순 없잖아요."
  ],
  "expression:resources": [
    "한 분은 ‘일단 가자’, 한 분은 ‘어딜 가는데?’네요. 장소는 한 분이 고르고, 출발은 다른 분이 맡으면 되겠어요."
  ],
  "autonomy:reflection": [
    "한 분은 벌써 출발이고 한 분은 아직 생각 중이네요. 마음에도 준비 시간이 있으니까, 출발 전에 한 번만 물어봐 주세요."
  ],
  "autonomy:autonomy": [
    "취향이 확실한 두 분, 데이트가 각자 자유 시간이 되기 전에 하나쯤은 같이 골라보세요."
  ]
};
const middleClosings={
  "responsibility:responsibility": [
    "두 분 다 각자 일정은 잘 챙기시니, 둘이 볼 날도 ‘시간 나면’ 말고 미리 잡아보세요. 이러다 애인이 미팅보다 만나기 어렵겠어요."
  ],
  "responsibility:reflection": [
    "해결사님, 오늘은 잠깐 쉬세요. ‘그랬구나’ 한마디면 될 일에 대책 회의까지 열 필요 없어요."
  ],
  "reflection:reflection": [
    "‘아무거나 좋아’가 두 번이면 아무것도 안 정해져요. 오늘은 눈치 말고 취향을 하나씩 보여주세요."
  ],
  "expression:responsibility": [
    "해준 건 많은데 ‘좋아해’만 품절이네요. 아껴뒀다가 뭐 하시려고요?"
  ],
  "resources:responsibility": [
    "두 분 다 챙겨주는 건 잘하시는데 티는 왜 이렇게 안 내세요? 좋은 연애를 비밀리에 운영하실 필요는 없잖아요."
  ],
  "autonomy:reflection": [
    "앞서가는 분, 뒤에서 놓친 걸 봐주는 분 놓치지 마세요. 혼자 먼저 가는 것보다, 다시 돌아와 찾는 게 더 힘들어요."
  ],
  "autonomy:autonomy": [
    "각자 알아서 잘하는 건 이미 검증됐어요. 오늘은 두 분이 같이 정하는 것도 한 번 보여주세요."
  ]
};
const fortyClosings={
  "expression:responsibility": [
    "그렇게 세심하게 챙겨주는 분이면 업고 다니셔야겠어요. 허리 걱정되시면 ‘고마워’부터 자주 하시고요."
  ],
  "resources:responsibility": [
    "말은 짧아도 해주는 건 많은 조합이네요. ‘좋아해’ 한마디만큼은 품절시키지 마세요."
  ],
  "autonomy:autonomy": [
    "혼자서도 잘하는 건 이미 검증됐어요. 이번엔 ‘우리 둘 다 좋은 거’ 하나만 골라보세요."
  ],
  "reflection:reflection": [
    "두 분 다 눈치가 빠르시지만, 눈치로는 확인 도장이 안 찍혀요. 마음에 든 건 지금 한마디씩 해주세요."
  ]
};
const calmClosings={
  "autonomy:reflection": "한 분이 잠깐 기다리고, 다른 분이 생각을 한마디 더 나누면 두 분이 같은 속도로 갈 수 있어요.",
  "expression:responsibility": "말과 행동이 서로 다른 방식으로 마음을 전하네요. 가끔 ‘덕분에 편했어’ 한마디가 오래 남습니다.",
  "resources:responsibility": "두 분 다 살뜰히 챙기는 분들이네요. 상대가 먼저 해준 일 하나를 짚어 고맙다고 해보세요.",
  "autonomy:autonomy": "살아온 방식이 달라도 괜찮아요. 맞추기 전에 상대에게 그 방식이 왜 편한지부터 들어보세요."
};
const general=[
  "A, B, 오늘 풀이에서 마음에 남은 말은 서로 다를 수 있어요. ‘나는 이 말이 좋았어’ 한 가지씩만 서로 들려주세요.",
  "A, B, 둘이 같은 답을 내야 잘 맞는 건 아니죠. 다른 생각을 말해도 상대가 들어주는지가 더 중요하니까요."
];

export const coupleClosingPairCount=Object.keys(pairs).length;
export function selectCoupleClosing(evidence,{ages}={}){
  const profiles=evidence?.profiles??[];
  const picks=profiles.slice(0,2).map(preferred);
  const sorted=[0,1].sort((x,y)=>roles.indexOf(picks[x])-roles.indexOf(picks[y]));
  const key=picks.length===2&&picks.every(Boolean)?sorted.map(i=>picks[i]).join(":"):"";
  const label=i=>safeName(evidence?.names?.[i],i===0?"첫 번째 분":"두 번째 분");
  const [A,B]=sorted.map(label);
  const [younger,older]=[0,1].sort((a,b)=>(ages?.[a]??0)-(ages?.[b]??0));
  const low=ages?.[younger],high=ages?.[older];
  const known=Array.isArray(ages)&&ages.length===2&&ages.every(age=>Number.isInteger(age)&&age>=0&&age<=120);
  const teens=known&&low>=13&&high<=19&&high-low<=2&&["연인","썸","친구"].includes(evidence?.relationshipType);
  const mature=known&&low>=20&&high>=50;
  const romance=known&&low>=20&&!evidence?.relationshipScope&&["연인","부부"].includes(evidence?.relationshipType);
  const seed=profiles.map(p=>p?.dayMaster??"").join("")+(evidence?.relationshipType??"");
  const counter=[...seed].reduce((sum,ch)=>sum+ch.codePointAt(0),0);
  const values={A,B};
  const render=line=>line.replace(/\b[AB]\b/gu,x=>values[x]);
  const choose=lines=>render(lines[counter%lines.length]);
  // Relationship and age never override explicit youth scope or absent chart evidence.
  if(teens&&key&&teenClosings[key])return choose(teenClosings[key]);
  if(!known||low<20||evidence?.relationshipScope)return choose(general);
  if(mature)return calmClosings[key]??"서로에게 익숙한 방식이 달라도 괜찮아요. 바꾸자고 말하기 전에 어떤 점이 편한지 먼저 물어보세요.";
  if(romance&&key){
    if(low<30&&high>=40&&picks[younger]==="responsibility"&&["autonomy","expression","reflection"].includes(picks[older])){
      return label(older)+", 이건 평생 업고 다니셔야겠어요. 이렇게 설레고 마음까지 편한 분, 아무 때나 만나는 거 아니거든요.";
    }
    if(low<30&&high>=40&&picks[younger]==="expression"&&["autonomy","responsibility","reflection"].includes(picks[older])){
      return label(older)+", 이런 분은 잘 챙겨주셔야겠어요. 좋아한다고 제때 말해주는 사람, 생각보다 귀하거든요.";
    }
    const bank=high<30?youngClosings:low>=40?fortyClosings:middleClosings;
    if(Object.hasOwn(bank,key))return choose(bank[key]);
  }
  return choose(pairs[key]??general);
}

export function attachCoupleClosing(prepared,report){
  if(prepared.kind!=="couple"||!report.sections?.some(section=>section.key==="advice"))return report;
  const ages=prepared.adaptation?.people?.map(person=>person.age);
  return {...report,editorialVersion:"couple-dialogue-v1",coupleClosingLine:selectCoupleClosing(prepared.evidence,{ages})};
}
