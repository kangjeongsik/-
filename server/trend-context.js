import {personalFocus,talentExploration} from "./talent-destiny.js";
const sources={
  compass:"https://www.oecd.org/en/data/tools/oecd-learning-compass-2030.html",
  work:"https://www.ilo.org/publications/generative-ai-and-jobs-refined-global-index-occupational-exposure",
  learning:"https://www.oecd.org/en/publications/retaining-talent-at-all-ages_00dbdd06-en/full-report/component-8.html"
};
const reviewed="2026-11-29";
export const trendCatalog={version:"2026.11.1",referenceYear:2026,reviewed,updated:reviewed,entries:[
  {id:"design",category:"표현·창작",signals:["expression"],ages:[0,120],fields:["디지털 콘텐츠","시각 표현","공연·글쓰기"],skills:["이야기 구성","제작과 피드백"],sources:[sources.compass]},
  {id:"inquiry",category:"탐구·기술",signals:["reflection","expression"],ages:[0,120],fields:["과학 탐구","데이터 분석","로봇 제작"],skills:["가설과 관찰","자료 검증"],sources:[sources.compass]},
  {id:"people",category:"협업·인간 중심",signals:["autonomy","responsibility"],ages:[0,120],fields:["교육","지역 활동","서비스 디자인"],skills:["협력","다양한 관점 이해"],sources:[sources.compass,sources.learning]},
  {id:"automation",category:"직무 변화",signals:["responsibility","reflection"],ages:[19,69],fields:["업무 자동화","AI 보조 업무","품질 검토"],skills:["업무 과정 분석","자동 결과 검증"],sources:[sources.work]},
  {id:"enterprise",category:"경력·사업 전환",signals:["resources","autonomy"],ages:[19,120],fields:["독립 프로젝트","서비스 기획","지역 기반 활동"],skills:["작게 실험하기","경험의 전환"],sources:[sources.learning]},
  {id:"mentoring",category:"경험 전수와 배움",signals:["reflection","expression","responsibility"],ages:[50,120],fields:["멘토링","시민 교육","디지털 기록과 창작"],skills:["경험 구조화","협업","디지털 기초"],sources:[sources.learning]}
]};

const bands=[
  [13,"child",3,"어린이. 짧고 쉬운 문장으로 흥미·놀이형 탐구·학습·친구 관계를 다룬다."],
  [19,"teen",5,"청소년. 존중하는 쉬운 문장으로 재능·학업·진로 탐색·친구와 협업을 다룬다."],
  [30,"young",7,"청년. 경험의 폭, 실무 역량과 진로 선택을 중심으로 풀이한다."],
  [50,"mid",8,"중년. 전문성 활용, 경력 전환과 지속적인 배움을 중심으로 풀이한다."],
  [70,"mature",7,"장년. 경력 확장과 전환, 프로젝트, 경험 전수를 관심에 따라 탐색한다."],
  [Infinity,"older",5,"노년. 배움·창작·교류·멘토링·새 활동과 전문성 활용을 동등한 가능성으로 제시한다."]
];
export function civilAge(birth,asOf){
  return Number(asOf.slice(0,4))-Number(birth.slice(0,4))-Number(asOf.slice(5,10)<birth.slice(5,10));
}

export function consultationContext(kind,charts,asOf,timing,profiles,persons=[]){
  if(!charts.length)return null;
  const people=charts.map((chart,index)=>{
    const age=civilAge(chart.solarDate,asOf);
    const [,stage,years,guide]=bands.find(([limit])=>age<limit);
    const next=timing?.periods.find(item=>item.key===timing.next);
    const nextIn=next?Number(next.starts.slice(0,4))-Number(asOf.slice(0,4)):Infinity;
    const horizon=age<19?years:Math.max(5,Math.min(years,nextIn+1));
    const score=Object.fromEntries(Object.entries(profiles[index]?.themes??{}).map(([key,signals])=>
      [key,signals.reduce((count,signal)=>count+(signal.layer==="천간"?2:signal.layer==="본기"?1:0),0)]));
    const candidates=["premium","saju"].includes(kind)?trendCatalog.entries.flatMap((entry,i)=>{
      if(age<entry.ages[0]||age>entry.ages[1])return [];
      const strength=entry.signals.reduce((sum,key)=>sum+(score[key]??0),0);
      return strength>=3?[{entry,strength,i}]:[];
    }).sort((a,b)=>b.strength-a.strength||a.i-b.i).slice(0,kind==="premium"?2:1)
      .map(({entry})=>({fields:entry.fields,skills:entry.skills,signals:entry.signals.filter(key=>score[key]>0)})):[];
    return {age,stage,horizon,guide,candidates,...personalFocus(chart.solarDate,asOf,age),
      ...(kind==="premium"?{talent:talentExploration(profiles[index]?.themes,persons[index]?.interests)}:{})};
  });
  return {people,minor:people.some(person=>person.age<19)};
}

export const minorLabels={wealth:"재능 발견 · 잠재력",career:"학업운 · 진로운",love:"친구운과 마음 표현",family:"가족 및 보호자와의 관계",benefactors:"성장을 돕는 인연"};
export const contextualRules="나이만으로 재학·직업·소득·결혼·자녀·은퇴·건강을 추정하지 않는다. 사회 변화는 명리의 근거와 구분한다. 관련된 명리 신호를 설명한 경우에만 제공된 분야를 탐색 후보로 든다. 유행을 모든 장에 반복하거나 전망을 사실처럼 단정하지 않는다.";
export const minorRule="미성년 상담이다. 기존 필드명에 관계없이 학습·친구·가족·흥미 탐색으로 풀이한다. 배우자, 혼인, 출산, 취업·승진, 투자 수익, 성적과 입시 결과를 예측하지 않는다.";

