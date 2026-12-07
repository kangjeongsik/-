export const personalizationRules="예상 학년은 실제 재학 여부가 아니다. 직업 후보의 명리 근거와 필요한 역량, 나이에 맞는 활동을 연결한다. 성별로 직업, 결혼 의사, 경제 및 가족 역할을 가정하지 않는다. 건강은 생활 리듬과 활동을 중심으로 다루며 질병, 장기 이상, 수명, 사망, 치료를 예측하거나 권하지 않는다.";
export const educationPolicies={
  KR:{starts:"03-01",entryOffset:7,source:"https://www.law.go.kr/lsLawLinkInfo.do?chrClsCd=010202&lsJoLnkSeq=900319249"}
};

const schoolTopics=[
  "학교 진입과 놀이형 탐색","흥미·학습 습관·친구","흥미·학습 습관·다양한 활동",
  "흥미·학습 습관·친구","과목별 흥미와 자기주도 학습","과목별 흥미와 자기주도 학습",
  "중학교 진입과 과목별 학습","새 환경 적응·공부 방식·재능·교우","관심 과목·학습 방향·진로·또래",
  "고교 진학·과목 선택·진로","과목 선택·학업 방향·재능 구체화","학과·취업·전문성·미래 직업",
  "진학·취업·대안 경로·새 환경","고교 이후 진학·취업·대안 경로"
];

export function schoolContext(birth,asOf,country="KR"){
  const policy=educationPolicies[country];
  if(!policy)return null;
  const academicYear=Number(asOf.slice(0,4))-Number(asOf.slice(5)<policy.starts);
  const grade=academicYear-Number(birth.slice(0,4))-policy.entryOffset+1;
  if(grade<0||grade>13)return null;
  const label=grade===0?"초등학교 입학 전":grade<=6?`초등학교 ${grade}학년`:grade<=9?
    `중학교 ${grade-6}학년`:grade<=12?`고등학교 ${grade-9}학년`:"일반적인 고교 졸업 연령";
  return {academicYear,grade,label,focus:schoolTopics[grade],estimated:true};
}

const adultFocus=[
  [22,"전공·진로·사회 진출·독립·연애"],[25,"취업 탐색·전문성·경제적 독립"],
  [29,"직업·재물·이직·창업·인연"],[34,"직업 성취·자산 형성·결혼·가족 관계"],
  [39,"경력 발전·이직·사업·애정·인생 방향"],[44,"직업 전환·사업·재물·부부 및 가족 관계"],
  [49,"인생 전환·수익원 탐색·경제활동·가족 관계"],[54,"경력 재설계·제2의 직업·노후·생활 리듬"],
  [59,"은퇴 준비 가능성·재취업·전문성 활용·재물"],[64,"새로운 도전·사회활동·디지털 배움"],
  [74,"경험 활용·창작·취미·교류·생활 리듬"],[Infinity,"삶의 만족·활력·새로운 배움·가족과 인연"]
];

export const talentCatalog={
  version:"2026.11.30",reviewed:"2026-11-30",source:"https://www.career.go.kr/",
  domains:[
    ["language","언어·인문","국어·영어·역사",["reflection","expression"],"같은 사건을 두 관점으로 다시 쓰고 발표하기",[
      ["작가·통역사·외교 및 국제 비즈니스","독해·언어 전환·맥락 설명"],["교사·교육 콘텐츠 개발자","쉬운 설명·학습 자료 구성"]]],
    ["logic","수리·논리","수학·정보",["reflection","responsibility"],"같은 문제를 그림과 식으로 풀고 풀잇법 비교하기",[
      ["데이터 과학자·스포츠 분석가","가설·통계·데이터 시각화"],["AI 개발자·AI 서비스 기획자","문제 정의·논리 검증·프로토타입"]]],
    ["science","과학·기술","과학·정보·기술",["reflection","expression","responsibility"],"조건 하나만 바꿔 결과를 기록하고 이유 설명하기",[
      ["로봇 엔지니어·자동화 전문가·반도체 연구원","실험 설계·코딩·오류 추적"],["과학자·연구원·의사·약사","관찰·자료 검증·과학적 설명"],["전기·건축·정비·스마트 설비 전문가","도면 읽기·원인 진단·안전 절차"]]],
    ["arts","예술·창작","미술·음악·국어·정보",["expression","resources"],"같은 주제를 영상이나 그림으로 만들고 전달 차이 비교하기",[
      ["유튜버·스트리머·영상 크리에이터","영상 구성·편집·반응 분석"],["웹툰 작가·디자이너·음악가·3D 아티스트","표현·구성·반복 제작"],["게임 개발자·게임 기획자","규칙 설계·사용자 경험·테스트"]]],
    ["motion","운동·신체 활동","체육·무용",["autonomy","responsibility"],"짧은 동작이나 팀 전술을 반복하고 달라지는 점 기록하기",[
      ["운동선수·스포츠 지도자","훈련 기록·기술 반복·전술 이해"],["프로게이머·e스포츠 운영자","경기 복기·팀 전략·대회 운영"]]],
    ["social","소통·사회","사회·국어·토론",["autonomy","resources","responsibility"],"모둠에서 서로 다른 의견을 요약하고 진행 역할 바꿔 보기",[
      ["기업가·마케터·브랜드 기획자","관찰·제안·작은 시장 실험"],["상담 전문가·교사","경청·질문 설계·피드백"]]]
  ]
};

export function personalFocus(birth,asOf,age){
  const school=schoolContext(birth,asOf);
  return {school,focus:age>=19?adultFocus.find(([limit])=>age<=limit)[1]:
    school?.focus??"놀이형 탐구·관심 활동·친구 관계"};
}

export function lifeAt(birth,date){
  const day=date.slice(0,10);
  const age=Number(day.slice(0,4))-Number(birth.slice(0,4))-Number(day.slice(5)<birth.slice(5));
  if(age<0)return null;
  const {school,focus}=personalFocus(birth,day,age);
  const band=adultFocus.findIndex(([limit])=>age<=limit);
  return {age,stage:age>=19?`adult${band+1}`:school?.label??"영유아",focus};
}

export function lifeWindows(birth,start,end){
  if(!start||!end)return [];
  const first=start.slice(0,10),last=end.slice(0,10);
  const points=new Set([first]);
  const birthYear=Number(birth.slice(0,4));
  const since=Number(first.slice(0,4)),until=Number(last.slice(0,4));
  for(let year=since;year<=until;year++){
    const schoolStart=year+"-03-01";
    if(year-birthYear<=19&&schoolStart>first&&schoolStart<last)points.add(schoolStart);
  }
  for(const age of [19,...adultFocus.slice(0,-1).map(([limit])=>limit+1)]){
    const year=birthYear+age;
    const birthday=year+birth.slice(4);
    const date=new Date(birthday).toISOString().slice(0,10);
    if(date>first&&date<last)points.add(date);
  }
  const windows=[];
  for(const date of [...points].sort()){
    const life=lifeAt(birth,date);
    if(life&&life.stage!==windows.at(-1)?.stage)windows.push({from:date,...life});
  }
  return windows;
}

export function talentExploration(themes={},interestIds=[]){
  const interests=new Set(Array.isArray(interestIds)?interestIds.slice(0,6):[]);
  const options=talentCatalog.domains.map(([id,title,subjects,signals,exercise,roles])=>{
    const anchors=signals.flatMap(signal=>(themes[signal]??[]).map(({place,layer,role})=>({place,layer,role})));
    const score=signals.reduce((sum,signal)=>sum+Number((themes[signal]??[]).some(x=>x.layer==="천간"||x.layer==="본기")),0);
    const distinct=new Map(anchors.map(anchor=>[`${anchor.place} ${anchor.layer} ${anchor.role}`,anchor]));
    return {id,title,subjects,exercise,roles,anchors:[...distinct.values()].slice(0,3),score,interest:interests.has(id)};
  });
  const ranked=options.filter(x=>x.anchors.length)
    .sort((a,b)=>Number(b.interest)-Number(a.interest)||b.score-a.score||b.anchors.length-a.anchors.length);
  const careers=ranked.slice(0,5).map(({id,roles,anchors,exercise})=>({
    domain:id,options:roles,anchor:anchors[0],exercise
  }));
  return {domains:options.map(({roles,score,...domain})=>domain),careers,highlights:ranked.slice(0,3).map(({id})=>id)};
}

const ownership={
  summary:"첫인상과 내면의 작동 방식",blessings:"재능을 꺼내는 방법과 보완할 기운",
  wealth:"돈을 벌고 축적하는 방식",career:"일의 환경·전문성·직업 탐색",love:"마음 표현·관계 가치·갈등과 상호 보완·가까운 인연",
  family:"가족과 정서적 거리",benefactors:"도움을 주고받는 인연의 구체적 유형",
  past:"지나온 시기별 운의 주제. 각 시기는 구체적 경험 가능성으로 풀고, 읽힙니다·해석됩니다·살펴보세요 같은 정형 문구를 반복하지 않는다.",decade:"현재와 다음 대운이 수년간 바꾸는 역할·환경과 선택 기준. 특정 연도의 사건이나 실천 조언은 다루지 않는다.",
  annual:"올해와 내년에 각각 강해지는 구체적인 선택·행동·주의점. 대운의 장기 성향을 다시 설명하지 않는다.",
  monthly:"열두 달의 연결과 변곡",closing:"지금 간직할 마지막 통찰"
};

export function sectionPlan(keys,person,facts,baselineWording=false){
  const historical={past:"지나온 시기별 운의 주제",decade:"현재와 다음 대운의 바뀌는 주제",annual:"올해와 내년 각각의 명리 차이"};
  const fields=keys.filter(key=>Object.hasOwn(ownership,key)).map(key=>[key,key==="wealth"&&person.age<19?"재능을 발견하는 실제 활동과 기질":key==="love"&&person.age<19?
    "친구와 가까워지는 방식·감정 반응·갈등과 협업":(baselineWording?historical[key]:undefined)??ownership[key]]);
  const reveal=[
    ["summary","첫 발견","원국에서 안팎의 반응이 달라지는 순간"],
    ["blessings","가능성","타고난 힘이 실제로 쓰이는 장면"],
    ["past","발자취","당시의 운에서 달라지기 쉬웠던 성장 주제"],
    ["annual","갈림길","올해에서 내년으로 바뀌는 관심사"],
    ["wealth","발견","기회 앞에서 무엇을 알아보는가"],
    ["career","발휘","그 힘이 바깥 활동으로 옮겨가는 방식"],
    ["love","교차","친밀해질 때 마음을 주고받는 방식"],
    ["decade","전환","현재와 다음 구간에서 운의 작용이 달라지는 대목"],
    ["closing","여운","앞 내용을 요약하는 대신 앞으로 가져갈 하나의 관점"]
  ];
  return {fields,story:reveal.filter(([key])=>keys.includes(key)),
    ...(fields.length?{otherTopics:Object.keys(ownership).filter(key=>!keys.includes(key))}:
      {detailBrief:"각 구간의 계산 근거와 고유 주제를 연결한다."}),
    focus:person.focus,...(facts.years?.length?{compare:"연도별 간지·십성·일지 작용을 대조하고 다른 점을 정의한다."}:{}),
    ...(keys.includes("decade")?{compare:"현재 대운과 다음 대운의 간지·십성·원국 관계를 대조한다."}:{})};
}

const concepts=[/경청|귀\s*기울|끝까지\s*듣/u,/존중|인정해|받아들이/u,/대화|이야기|말을\s*꺼내/u,
  /감정|속마음|서운/u,/약속|일정|시간을\s*정/u,/역할|분담|나눠\s*맡/u,
  /책임|담당/u,/지출|비용|나가는\s*돈/u,/기준|조건|원칙/u,/정리|기록|적어\s*두/u,
  /한\s*걸음|작게\s*시작|작은\s*시도/u,/확인|점검|살피/u,/먼저|앞서/u];

export function adviceSignature(sentence){
  if(!/보세요|하세요|해\s*두|좋습니다|도움이|권합니다|해\s*보/u.test(sentence))return "";
  const matches=concepts.flatMap((pattern,i)=>pattern.test(sentence)?[i]:[]);
  return matches.length>=4?matches.join(","):"";
}

