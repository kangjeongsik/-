import {compactPremiumChapters,compactPremiumVersion} from "../src/premium-compact.js";
import {contextualRules,minorRule} from "./trend-context.js";
import {customerReadingText,premiumCustomerVoice,premiumChapterBoundaries,premiumCareerGrounding,premiumMonthlyBridge,premiumMonthlyContinuity,premiumReviewBlock,unclearCustomerReading} from "./reading-quality-review.js";
import {customerEditorial} from "./customer-editorial.js";
import {lifeWindows} from "./talent-destiny.js";

const titles=Object.fromEntries(compactPremiumChapters);
const youthTitles={wealth:"재능 발견과 자원 활용",career:"학업과 관심사 탐색",love:"친구와 마음 표현",family:"가족과 지내는 방법",benefactors:"성장을 돕는 인연",past:"지나온 경험과 지금의 나",decade:"지금부터 자라나는 힘",closing:"앞으로 키우고 싶은 나의 힘"};
const youthEverydayTitles={...youthTitles,wealth:"내가 좋아하고 잘하는 것",career:"공부와 좋아하는 것 찾기",
  love:"친구에게 내 마음을 표현하는 법",benefactors:"배울 때 힘이 되는 사람",decade:"앞으로 조금씩 키울 힘"};
const youthCues={
  wealth:"돈을 버는 계획보다 시간·도구·도움을 골라 쓰는 장면을 다룬다.",
  career:"혼자 하는 탐구와 모둠 활동 등 배움 환경을 비교해 직접 해볼 활동과 차이를 알아보는 기준을 준다.",
  love:"또래와 서로 관심사를 나누거나 의견이 다를 때 자신의 뜻을 전하는 예시를 든다.",
  family:"보호자나 가족과 생활 시간·도움을 의논하는 현재 장면을 다룬다.",
  closing:"앞으로 자라면서도 써 볼 수 있는 습관이나 질문 한 가지로 맺는다."
};
const laterTitles={
  mature:{career:"경험을 살리는 새로운 일과 활동",closing:"앞으로의 활동과 삶의 흐름"},
  older:{career:"배움·창작과 경험을 나누는 방법",love:"교류와 가까운 인연",closing:"앞으로 이어갈 배움과 교류"}
};
const everydayChapters={
  summary:["나는 어떤 사람일까?","처음 보는 나와 가까운 사람이 보는 내가 어떻게 다른지 하나의 일상 장면으로 풀어 준다. 일을 잘하는 방법보다 자연스럽게 나오는 마음과 행동을 이야기한다."],
  blessings:["나의 강점과 키우고 싶은 점","남보다 낫다는 말 대신, 무엇이 나를 편하게 해 주고 어떤 환경에서 장점이 잘 나오는지를 설명한다. 직업 선택과는 다른 질문에 답한다."],
  wealth:["돈을 벌고 지키는 방법","돈이 들어오거나 나가는 한 장면에서 무엇을 살펴야 할지 말한다. 돈을 번다고 단정하거나 업무 지시서처럼 세 가지 점검을 나열하지 않는다."],
  career:["나에게 맞는 일과 일하는 방식","소속이나 직함보다 어떤 일을 할 때 힘이 나고 어떤 환경에서는 쉽게 지치는지 두 상황을 비교한다. 사업이나 직장을 선택하라고 밀어붙이지 않는다."],
  love:["좋아하는 사람과 가까워지는 법","마음을 어떻게 표현하고 어떤 말을 들으면 편한지 다룬다. 누구와 결혼할지나 집안일을 어떻게 나눌지까지 넘어가지 않는다."],
  family:["가족과 함께 지내는 법","시간이 어긋날 때, 쉬고 싶을 때, 서운함이 생길 때 중 하나를 골라 실제로 꺼낼 수 있는 말을 들려준다. 결혼·자녀 유무를 사실로 가정하지 않는다."],
  benefactors:["나에게 도움이 되는 사람","무슨 조언을 해 주는지가 아니라, 어떤 모습에서 곁에 둘 사람을 알아볼 수 있는지 설명한다. 직업 편의 초안·시험·개선 이야기를 다시 쓰지 않는다."],
  past:["지나온 시간에서 배운 것","실제 사건을 추측하지 않는다. 이전의 관심사나 바뀐 환경을 돌아보면 지금도 도움이 될 습관 하나를 무엇에서 찾을지 말한다."],
  decade:["지금과 다음 시기의 변화","지금 키울 것과 다음 시기에 덜거나 새로 챙길 것을 대비한다. 중요한 때가 나오면 날짜 뒤에 어떤 생활이 달라지는지 말한다. 정해진 성공이나 황금기를 약속하지 않는다."],
  annual:["앞으로 10년의 흐름과 중요한 해","첫 문단에서 올해를 먼저 말한다. 골라낸 해를 두고 서로 다른 생활 변화나 선택을 알려 준다. 해마다 같은 일 처리법을 말하지 않는다."],
  monthly:["앞으로 12개월의 흐름과 중요한 달","첫 문단은 12개월의 큰 흐름을 이야기하고, 골라낸 달은 지금 해볼 한 가지나 잠깐 멈출 이유를 들려준다. 업무뿐 아니라 가족·여가·일상의 시간도 살핀다."],
  closing:["앞으로 어떻게 살아가면 좋을까?","앞 편 조언을 요약하거나 과제를 더 내지 말고, 나이가 들며 달라져도 지켜볼 삶의 기준 하나로 따뜻하게 마무리한다."]
};
export const compactTitlesFor=(stage,plainLanguage=false)=>({...titles,...(plainLanguage?
  Object.fromEntries(Object.entries(everydayChapters).map(([k,[title]])=>[k,title])):{}),
  ...(["child","teen"].includes(stage)?(plainLanguage?youthEverydayTitles:youthTitles):laterTitles[stage])});
// Match the clinical vocabulary itself, not harmless words such as 합의, 책임 or 배우자.
const technicalWords=/(?:[\p{Script=Han}]|천간|지장간|십성|명리|일간|(?<![가-힣])일지(?!라도|도|만큼)|월간|월지|월주|년간|연간지|년지|년주|시지|시주|시진|일주(?!일)|원국|(?:[축미자오묘유인신사해진술])(?:과|와)\s*(?:[축미자오묘유인신사해진술])(?:[이가은는]|\s|$)|[갑을병정무기경신임계][자축인묘진사오미신유술해](?:년|월|일지|\s*(?:대운|세운))|축미충|삼합|반합|육합|합화|해살|형살|충살|형충파해|화개|홍염|역마살|정관|편관|편재|정재|비견|겁재|편인|정인|식신|상관(?=격|이 드러|의 기운|은 드러|으로 읽)|절입|입춘|신강|신약|대운|세운|월운|용신|희신|오행)/u;
const premiumJargonHit=text=>typeof text==="string"?text.match(technicalWords)?.[0]:undefined;
export const hasPremiumJargon=text=>Boolean(premiumJargonHit(text));
export const compactGroups=[
  {id:"identity",keys:["summary","blessings","past","wealth","career"],tokens:3100},
  {id:"relationships",keys:["love","family","benefactors","closing"],tokens:2500},
  {id:"timing",keys:["decade","annual","monthly"],tokens:5300}
];
const size=value=>Array.from(value).length;
const focusLength={decade:"약 1,000자",annual:"약 900자",monthly:"약 1,050자"};
const cues={
  summary:"겉으로 보이는 태도와 판단할 때 작동하는 속기준을 다른 일상 장면으로 보여준다.",
  blessings:"기댈 수 있는 자원과 의식적으로 보완할 환경을 구분하고 작은 습관을 제안한다.",
  wealth:"돈의 크기를 예언하지 말고 벌기·지키기·손실 판단의 행동을 나눈다. 실제 재산이나 투자 성과를 단정하지 않는다.",
  career:"직장과 사업을 조건별로 비교한다. 자율성, 협업, 책임, 수입 변동을 판단할 확인 기준을 준다.",
  love:"끌리는 방식과 상대가 체감할 대화 행동을 구체화한다. 외모나 상대 마음을 단정하지 않는다.",
  family:"결혼·자녀 유무나 출산을 단정하지 않는다. 관계를 선택한 경우의 역할, 대화와 돌봄을 조건별로 설명한다.",
  benefactors:"도움을 주고받기 쉬운 사람의 행동과 만남의 환경을 설명한다. 특정 인물이 나타난다고 보장하지 않는다.",
  past:"계산상 주요한 과거 전환 1~2개를 짧게 짚고 지금에 연결한다. 겪은 경험처럼 쓰지 않는다.",
  decade:"현재 대운의 의미, 현재 위치, 주목 분야와 기회, 유리한 행동, 위험한 판단, 다음 대운 전 준비를 먼저 구체화한다. 다음 대운의 변화와 중요한 분야를 구분한다. 제공된 황금기 후보가 있으면 시기와 근거, 활용 조건을 설명하고 후보가 없으면 만들지 않는다.",
  annual:"제공된 중요 연도만 다룬다. 전환이 중요한 명리 근거, 바뀔 주제, 기회 활용법, 신중할 판단을 현재·다음 대운과 연결한다.",
  monthly:"12개월 전체 흐름과 조언을 본문 첫 문단에 둔다. 지정된 중요 시기마다 기회·주의·집중·준비 중 적절한 역할과 분야, 선정 근거, 해야 할 일, 피할 판단, 실천 행동을 쓴다.",
  closing:"생애 후반 관점을 제시하고 지금부터 유지할 한 가지 기준으로 맺는다. 건강·수명·성공을 단정하지 않는다."
};
const support=new Set(["천간합","육합","삼합","반합"]);
const caution=new Set(["충","형","파","해"]);
const adultWorkGuidance={
  career:"세 방향을 구분한다: 현재 자리에서 역할·근무 조건을 안정시키는 경우, 이직에 필요한 경험을 준비하는 경우와 실제 지원이 맞는 경우, 기존 수입을 끊지 않고 작은 규모로 사업 수요를 시험하는 경우. 어느 쪽이 맞는지는 제공 근거와 확인할 현실 조건을 연결해 말하고, 직무군은 근거로 설명할 수 있는 것만 제안한다. 직함만 나열하지 말고 어떤 일·자율성·협업 환경에서 계산상 강점이 드러나는지와 이를 실제로 확인할 장면을 들려준다.",
  wealth:"근로·사업에서 버는 돈은 기존 보수나 단가를 바꿀 여지, 새 수입원을 시험할 여지, 고정비·수입 변동을 감당해야 할 경우로 구분한다. 해당 근거가 있을 때만 무엇이 다를지 말하고, 수익 규모나 투자 성과는 예언하거나 보장하지 않는다."
};
const timingPrinciple="시기마다 그 키의 계산 근거와 targetLife의 당시 나이·생활 단계를 먼저 확인한다. 가장 다른 생활 변화 하나를 골라 「왜 이 시기인지 → 앞뒤 시기와 무엇이 다른지 → 그때 놓치지 않을 기준」으로, 다정하지만 분명하게 말한다. 다른 시기에 그대로 붙여도 자연스러운 결론(기록하기·차근차근 준비하기 등)은 다시 쓴다. 계산 자료에 없는 시점이나 분야는 덧붙이지 않는다.";
const timingHook="첫 문장은 듣는 사람이 바로 알아들을 판단부터 말한다. 실제로 겪었다고 단정하지 말고, 해당 근거가 있을 때만 ‘요즘 일이 막혀 있다면, 같은 제안을 한 번 더 하는 것보다 상대가 결정을 미루는 이유부터 확인할 때입니다’처럼 막힌 지점과 다른 시도를 짚는다. 권하는 선택 하나, 지금 미룰 선택 하나, 판단을 바꿀 신호 하나를 비교한다. 「좋을 수 있으니 잘 살펴보세요」로 끝내지 말고, 증거가 있는 행동은 「먼저 바꾸세요」「지금은 미루세요」로 분명하게 말한다. 확신은 선택의 순서에만 두고 실제 사건·수익·건강 결과는 단정하지 않는다. 예시 문장은 답변에 복사하지 않는다.";
const timingExamples={
  decade:"예시 방향(복사 금지): 지금과 다음의 근거가 역할의 확대에서 정리로 바뀐다면, 지금은 맡을 일의 범위를 넓힐 조건, 다음은 역할을 덜어도 유지되는 활동을 대비한다. 지금의 근거로 막히는 이유와 바꿔 볼 조치를, 다음 시기의 별도 근거로 다시 시도할 조건과 풀린 신호를 구분한다. 근거가 한쪽뿐이면 다른 쪽은 시기나 사건을 꾸며 메우지 않는다. 생애 단계에 맞춰 역할 자체를 바꾼다.",
  annual:"예시 대비(해당 근거가 있을 때만, 복사 금지): 수입 기회라면 기존 일의 보수 조건을 바꿀 때인지 새 수입원을 비교할 때인지 구분한다. 관계의 변화라면 새 책임을 맡기 전 역할을 맞출 때인지, 이미 가까운 사이에서 연락·만남의 방식부터 바꿀 때인지 구분한다. 건강은 「[근거가 확인된 시기]에는 일정을 더 늘리기보다 잠자는 시간을 먼저 지키세요」처럼 시기·전통 풀이의 이유 한 줄·생활 대안을 앞에 둔다. 토 등 요소 변화는 해당 기간의 자료가 그 변화를 뒷받침할 때만 언급하며, 감기·질환·발병·회복·수명이나 의학적 인과는 예측하지 않는다. 근거가 맞는 시기에만 현 직장 안정, 이직 준비, 실제 지원, 소규모 사업 시험을 구분한다. 수입 기회 시기와 고정비·수입 공백을 조심할 시기가 다르면 그 차이를 설명한다. 근거가 약하면 시점을 찍지 않는다. 보수 조건이면 단가나 업무 범위가 실제로 합의되는지, 사업 시험이면 문의보다 유료 수요가 확인되는지처럼 분야에 맞는 전환 신호를 준다. 관계는 누가 무엇을 결정할지, 건강은 어떤 생활 리듬이 깨질 때 조정할지로 바로 말한다. 수입 증가·투자 성과·사건은 보장하지 않는다.",
  monthly:"예시 방향(복사 금지): 연간 주제와 이어도 달마다 다른 행동을 말한다. 앞선 달에 일정 조정이 맞다면 다음 달은 실제로 달라진 부담을 보고 유지 여부를 정하는 식이다. 앞선 달의 행동을 새 달의 조언처럼 반복하지 않는다."
};

function signals(entry){
  return [...(entry.interaction?.natalRelations??[]),...(entry.decades??[])].flatMap(item=>item.relations??[]);
}
function rank(entry){
  const tags=entry.segments?.flatMap(signals)??signals(entry);
  return new Set(tags.filter(tag=>support.has(tag)||caution.has(tag))).size;
}
function select(entries,limit,priority=()=>0){
  const ranked=entries.map((entry,index)=>({entry,index,score:priority(entry)+rank(entry)}));
  return ranked.sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,limit)
    .sort((a,b)=>a.index-b.index).map(({entry})=>entry);
}
export function premiumFocus(prepared){
  const {timing}=prepared.evidence;
  const current=timing.periods.find(period=>period.key===timing.current);
  const next=timing.periods.find(period=>period.key===timing.next);
  const candidates=Object.fromEntries(Object.entries(timing.candidates).map(([field,items])=>[field,items.slice(0,3)]));
  const notable=new Set(Object.values(candidates).flat().map(item=>item.key));
  const years=select(timing.years,4,entry=>
    (next&&entry.starts<=next.starts&&next.starts<entry.endsAt?12:0)+(notable.has(entry.key)?5:0));
  const months=select(timing.months,4);
  return {current,next,years,months,candidates,
    past:timing.periods.filter(period=>period.endsAt<=prepared.today+" "+timing.referenceTime).slice(-2)};
}
const record=properties=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const string={type:"string"};

export function compactRequest(prepared,group,focus){
  const {timing,charts,...evidence}=prepared.evidence;
  // Role-sized input: timing windows are already selected below; never send all luck periods twice.
  const natalCharts=charts.map(({luck,...chart})=>chart);
  const {talent,...context}=prepared.adaptation?.people?.[0]??{};
  const life=group.id==="identity"?prepared.adaptation?.people?.[0]:context;
  const stage=prepared.adaptation?.people?.[0]?.stage;
  const sectionTitles=compactTitlesFor(stage,prepared.readingReview?.plainLanguage);
  const youth=prepared.adaptation?.minor;
  const periods=[focus.current,focus.next].filter(Boolean);
  const windows={decade:periods,annual:focus.years,monthly:focus.months};
  const schema=record({sections:record(Object.fromEntries(group.keys.map(key=>{
    const windowsForChapter=windows[key];
    return [key,record({headline:string,body:string,
      ...(windowsForChapter?.length?{highlights:record(Object.fromEntries(windowsForChapter.map(item=>[item.key,record({
        headline:string,body:string,...(key==="monthly"?{focus:{type:"string",enum:["기회","주의","집중","준비"]}}:{})
      })])))}:{})})];
  })))});
  const template=group.keys.map(key=>sectionTitles[key]+" · "+(focusLength[key]??"약 410–460자")+" · "+
    ((youth?youthCues[key]:undefined)??(key==="career"&&["mature","older"].includes(stage)
      ?"현재 직업이나 은퇴 여부를 전제하지 말고, 본인이 선택할 경험 활용·새 배움·독립 활동·협업 중 해당 명리 근거로 확인할 한 가지를 제안한다.":cues[key]))).join("\n");
  const instructions=`당신은 전통 명리 상담을 쓰는 한국어 상담가다. 전체 12편 약 6,000–8,000자 중 지정된 항목만 작성한다.
제목별 분량은 body와 highlights 본문을 합산한다. 시기 세 항목은 합계 약 3,000자이며 나머지 항목의 결론을 반복하지 않는다.
headline은 해당 항목의 개인별 발견 한 문장이다. 먼저 쉬운 말로 설명하고 필요할 때만 명리 용어를 덧붙인다.
근거가 되는 원국·오행·관계·십성 신호와 현실의 상황을 연결하고 관찰할 기준이나 가능한 행동을 제안한다.
확정적 미래·재물·건강 예언이나 보장을 피한다. 직업, 결혼 여부, 자녀, 실제 과거 경험을 추정해 사실처럼 쓰지 않는다.
시점별 생애주기를 고려한다. 출생 시간이 불명확하면 정확한 대운 경계를 꾸며내지 않는다.
highlights에는 계산 자료에 있는 키만 사용한다. body는 전체 흐름과 연결을 쓰고 highlights는 개별 시기의 차이와 행동을 쓴다. 날짜와 시기는 화면에서 계산값으로 표시한다.
${contextualRules}
${prepared.adaptation?.minor?minorRule:""}
${template}`;
  const relevant=group.id==="timing"?[...periods,...focus.years,...focus.months]:group.id==="identity"?focus.past:[];
  const targetLife=Object.fromEntries(relevant.map(entry=>[entry.key,
    lifeWindows(prepared.charts[0].solarDate,entry.displayStarts??entry.starts,entry.endsAt)]));
  const yearOpening=prepared.readingReview?.mode==="candidate-year"&&group.keys.includes("annual")?timing.years[0]:undefined;
  const proposed=prepared.reviewTimingLength;
  const reviewBudget=yearOpening&&proposed&&["decade","annual","monthly"].every(k=>Number.isInteger(proposed[k])&&proposed[k]>=500&&proposed[k]<=1600)
    ?"\n[비교 테스트 분량] 각 편의 body와 highlights headline 및 body 글자 수 총합(공백 포함, 화면이 붙이는 연도·월 라벨 제외)을 지켜라. decade "+proposed.decade+"자, annual "+proposed.annual+"자, monthly "+proposed.monthly+"자. 각 총합은 목표에서 30자 이내로 맞춘다. 본문은 요약하고 행동 장면은 구체적으로 쓴다."
    :"";
  const retryGuide={
    response_token_limit:"같은 항목을 유지하되 도입의 반복을 덜어 응답 한도 안에서 JSON을 끝낸다.",
    response_invalid_json:"지정된 JSON 구조로만 응답하고 모든 값을 완성한다.",
    missing_sections:"요청된 제목·본문·세부 항목 키를 빠짐없이 작성한다.",
    length_outside_target:"각 비시기 편 본문은 공백 포함 420~450자로 맞추고 요청된 편만 작성한다.",
    report_title_or_period_mismatch:"올해 운세 제목과 첫 문단은 계산 자료의 대상 연도를 그대로 사용한다.",
    report_unfounded_prediction:"확정적으로 들리는 사건·성공·재물·건강 표현은 쓰지 않는다. 금지된 표현을 부정형으로 인용하는 대신 생활에서 확인할 조건과 행동만 직접 말한다.",
    repeated_content:"이미 통과한 장과 같은 문장이 없어야 한다. 같은 근거를 쓰더라도 이 장의 고유 상황·행동을 새로 설명한다.",
    report_plain_jargon:"직전 문안은 고객에게 계산 용어가 노출되어 통과하지 못했다. 제목·본문·세부 풀이에서 한자와 명리 단어를 전부 빼고, 날짜·조건과 실천 행동을 일상 표현으로 다시 쓴다.",
    report_plain_unclear:"직전 문안에 듣고도 바로 뜻이 전해지지 않는 구절이 있다. 그 구절의 문장 전체를 다시 쓴다. 무엇이 일어나는지와 지금 할 행동을 쉬운 동사로 분명히 하되, 원문 해석과 시기는 그대로 둔다."
  }[prepared.compactRetryReason];
  const previous=prepared.reviewTimingPrevious;
  const timingRetry=previous&&proposed?["decade","annual","monthly"].map(key=>{
    const delta=proposed[key]-previous[key];
    return key+": 직전 표시 분량에서 "+Math.abs(delta)+"자 "+(delta<0?"줄이기":"늘리기");
  }).join(", "):"";
  const review=prepared.readingReview;
  const youthSpace=youth?"\n현재는 학습·학교 또는 방과 후 활동·또래·가족의 장면으로만 다룬다. 성인 역할을 비유로도 들지 않는다. 제공된 시기에서 이미 성인인 미래 구간만 그 나이에 맞는 배움과 일 탐색을 별도로 다룰 수 있다. 어린이는 관심과 놀이 실험, 청소년은 선택과 탐색에 중점을 둔다. 같은 행동을 다른 편에 반복하지 않는다.":"";
  const everyday=review?.plainLanguage;
  const plainTiming=Number.isInteger(yearOpening?.year)?
    "\n올해 항목 제목에는 "+yearOpening.year+"년만 한 번 쓴다. 첫 문단은 그해의 생활 문제와 첫 행동에만 답한다. 다른 해는 세부 기간에서 다룬다. 월별 첫 문단은 그 생활 문제를 이어받아, 이후 달마다 다른 행동과 판별 기준을 제안한다. 2월 초 경계 전후에 분석 기준 연도가 달라질 수 있으니 계산 자료를 따른다. 이 변화를 말하더라도 달력·명리 용어를 풀어 설명하지 말고 실제로 달라질 상황만 짚는다.":"";
  const priorHeadlines=Object.entries(prepared.reviewPriorSections??{}).map(([k,v])=>[k,v.headline]);
  const guidance=(everyday?plainTiming+"\n이전 편의 조언을 반복하지 말고 각 편만의 질문과 답을 남긴다. 직업 편에서는 어떤 환경이 역량을 쓰기 쉬운지, 어떤 경험으로 확인할지를 다룬다. 연애와 가족, 도움을 주는 사람을 별개로 풀이한다. "+(priorHeadlines.length?"이전 편의 결론: "+JSON.stringify(priorHeadlines):""):
    premiumReviewBlock(youth&&review?{...review,focus:""}:review,group.keys,yearOpening?.year)+
    (youth?"":premiumChapterBoundaries(review,group.keys,prepared.reviewPriorSections)+premiumCareerGrounding(review,group.keys))+
    premiumMonthlyContinuity(review,group.keys))
    +youthSpace+premiumCustomerVoice(review)
    +(everyday?"\n[각 편에서 달리 말할 내용]\n"+group.keys.map(k=>sectionTitles[k]+": "+(youth&&youthCues[k]?youthCues[k]:everydayChapters[k][1])).join("\n")+
      "\n문단을 닫는 조언을 다른 편에 그대로 옮겨도 자연스러우면, 그 편에서만 쓸 수 있는 생활 장면이나 다른 결론으로 고친다. 한 편을 들은 사람이 제목을 보지 않아도 무엇에 대한 이야기인지 알게 쓴다.":"")
    +(prepared.plainJargon?"\n고객에게 보이면 안 되는 직전 답변 속 표현: "+prepared.plainJargon+". 그대로 쓰거나 인용하지 않는다.":"");
  const timingGuidance=group.id==="timing"?
    "\n[시기별 풀이 점검]\n"+timingPrinciple+"\n"+timingHook+"\n"+group.keys.map(key=>timingExamples[key]).filter(Boolean).join("\n")+
    (youth?"\n현재 미성년이라면 수입·직책 예시는 쓰지 않고, 해당 시기의 배움·또래·가족·생활 리듬으로만 설명한다.":""):"";
  const workGuidance=youth?"":group.keys.map(key=>adultWorkGuidance[key]).filter(Boolean).join("\n");
  return {schema,instructions:instructions+timingGuidance+(workGuidance?"\n[직업·근로소득 구분]\n"+workGuidance:"")+guidance+customerEditorial(prepared)+reviewBudget+(timingRetry?
    "\n직전 시도 분량에 적용할 교정: "+timingRetry+". 길게 나온 편은 도입과 반복되는 문장을 덜고 모든 세부 키와 각 핵심 근거·행동은 남긴다. 잰 분량과 목표는 참고이며, 날짜·월 라벨·조판을 본문에 쓰지 않는다."
    :"")+(retryGuide?"\n"+retryGuide:""),input:{...evidence,charts:natalCharts,
    ...(yearOpening?{currentYearForOpening:yearOpening,monthlyBridge:premiumMonthlyBridge(timing,focus.months)}:{}),life,today:prepared.today,
    ...(relevant.length?{targetLife}:{}),
    ...(group.id==="identity"?{past:focus.past}:{}),
    ...(group.id==="timing"?{...windows,candidates:focus.candidates,transitionDays:timing.transitionDays,
      birthTimeUnknown:prepared.charts[0].timeUnknown,unknownLuck:timing.unknownLuck,timeBasis:timing.basis}:{}),
    ...(group.id==="relationships"?{support:focus.candidates.support,relationship:focus.candidates.relationship}: {})}};
}

function checked(value,customerVoice,plainLanguage,sectionKey){
  const headline=customerReadingText(value?.headline?.trim(),customerVoice),body=customerReadingText(value?.body?.trim(),customerVoice);
  if(!headline||size(headline)>115||!body||size(body)<45)throw Error("missing_sections");
  if(plainLanguage){
    const term=premiumJargonHit(headline)??premiumJargonHit(body);
    if(term)throw Object.assign(Error("report_plain_jargon"),{term,sectionKeys:[sectionKey]});
    const unclear=unclearCustomerReading(headline)??unclearCustomerReading(body);
    if(unclear)throw Object.assign(Error("report_plain_unclear"),{term:unclear,sectionKeys:[sectionKey]});
  }
  if(/(?:반드시|무조건)\s*(?:부자가|성공|결혼|출산|완치)|수익을\s*보장/u.test(headline+" "+body))throw Error("report_unfounded_prediction");
  return {headline,body};
}
export function compactReport(sections,focus,{complete=true,customerVoice=false,plainLanguage=false,lifeStage,timingRetried=false,timingEdited=false}={}){
  const periods=[focus.current,focus.next].filter(Boolean);
  const windows={decade:periods,annual:focus.years,monthly:focus.months};
  const timingNotes={};
  const sectionTitles=compactTitlesFor(lifeStage,plainLanguage);
  const result=compactPremiumChapters.flatMap(([key])=>{
    const title=sectionTitles[key];
    if(!sections[key])return [];
    const section=checked(sections[key],customerVoice,plainLanguage,key);
    const notes=(windows[key]??[]).map(item=>{
      const highlight=sections[key].highlights?.[item.key];
      const note=checked(highlight,customerVoice,plainLanguage,key);
      if(key==="monthly"&&["기회","주의","집중","준비"].includes(highlight.focus))note.focus=highlight.focus;
      timingNotes[item.key]=note;
      const label=item.label??(item.year?item.year+"년":
        (item.key===focus.current?.key?(plainLanguage?"지금의 흐름":"현재 대운"):(plainLanguage?"다음 시기의 흐름":"다음 대운"))+" · "+item.startYear+"–"+item.endYear+"년");
      return [[label,note.focus].filter(Boolean).join(" · "),note.headline,note.body].join("\n");
    });
    return [{key,title,...section,body:[section.body,...notes].join("\n\n")}];
  });
  if(complete){
    if(result.length!==12)throw Error("missing_sections");
    const bodySize=result.reduce((sum,section)=>sum+size(section.body),0);
    const focusSize=result.filter(section=>Object.hasOwn(windows,section.key)).reduce((sum,section)=>sum+size(section.body),0);
    // Generated month/year labels are included in the visible size. After one real
    // correction, allow a narrow upper margin rather than hide a complete chapter set.
    const upperTimingShare=timingEdited?.48:timingRetried?.465:.46;
    if(bodySize<6000||bodySize>8000||focusSize/bodySize<.39||focusSize/bodySize>upperTimingShare)
      throw Object.assign(Error("length_outside_target"),{reviewLength:{bodySize,focusSize,focusRatio:focusSize/bodySize,bySection:Object.fromEntries(result.map(({key,body})=>[key,size(body)]))}});
  }
  if(complete||plainLanguage){
    const sentences=new Map();
    for(const section of result)for(const text of section.body.split(/[.!?\n]+/u).map(text=>text.trim()).filter(text=>text.length>35)){
      const key=plainLanguage?text.normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,""):text;
      if(sentences.has(key))throw Object.assign(Error("repeated_content"),{sectionKeys:[sentences.get(key),section.key]});
      sentences.set(key,section.key);
    }
  }
  return {mode:"ai",schemaVersion:compactPremiumVersion,...(plainLanguage?{plainLanguage:true}:{}),sections:result,timingNotes,
    timingSelection:{periods:periods.map(item=>item.key),years:focus.years.map(item=>item.key),months:focus.months.map(item=>item.key)}};
}
