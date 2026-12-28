import {premiumSpokenFlowVersion,premiumSpokenGuidance,premiumSpokenTargets} from "./premium-spoken-flow.js";
import {premiumCareerGuidance} from "./premium-career-flow.js";
import {compactPremiumChapters,compactPremiumVersion} from "../src/premium-compact.js";
import {contextualRules,minorRule} from "./trend-context.js";
import {customerReadingText,premiumCustomerVoice,premiumChapterBoundaries,premiumCareerGrounding,premiumMonthlyBridge,premiumMonthlyContinuity,premiumReviewBlock,unclearCustomerReading} from "./reading-quality-review.js";
import {customerEditorial} from "./customer-editorial.js";
import {lifeWindows} from "./talent-destiny.js";
import {premiumAnswerBenchmarks} from "./premium-answer-benchmarks.js";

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
const natalOpeningCue="첫 문장은 ‘태어날 때부터 ○○한 기질을 지닌 분으로 읽혀요’처럼 개인의 기질을 먼저 말한다. 출생 날짜로 계산된 태어난 날과 계절의 기운을 기준으로, 자료에서 확인되는 목·화·토·금·수 중 주요 기운 두 가지 안팎이 어떻게 어우러지는지 설명한다. 출생시간이 확실하면 시각에서 더해지는 기운을 구분해 풀고, 모르면 시각에 따른 기질을 추측하지 말고 날짜에서 확인되는 특징만 설명한다. 기운의 이름과 의미를 연결해 생각의 속도, 판단하는 방식, 에너지를 쓰는 방식 중 실제로 해당되는 특징을 구체적으로 말한다. 첫인상과 가까운 사람이 보는 모습의 비교, 타고난 재능과 직업·재물·미래 조언은 이 장에서 다루지 않는다. 첫 장 본문은 위 순서대로 세 문단으로 나누고, 문단 사이에는 빈 줄을 넣는다. 한 문장이 너무 길지 않게 하며, 계산값이나 달력 정보를 새로 꾸미지 않는다. 기운의 개수만으로 강약을 단정하지 않는다. 쉬운 말 모드에서는 ‘나무의 기운’, ‘불의 기운’, ‘흙의 기운’, ‘쇠의 기운’, ‘물의 기운’처럼 풀어 말한다.";
const talentActionCue="둘째 장은 나의 성격, 강점, 단점을 종합한다. 첫 장에서 설명한 태어난 날·계절·시각이나 오행을 다시 길게 설명하지 말고, 그 기질이 실제 선택에서 드러나는 성격으로 연결한다. 첫 문단은 어떤 상황에 어떤 반응을 보이는 성격인지, 두 번째는 같은 성향을 잘 쓸 때 무슨 일을 어떻게 해내며 어떤 결과가 남는지, 세 번째는 같은 성향이 과해졌을 때 어떤 판단이나 행동이 불편을 만드는지를 쓴다. 세 문단은 빈 줄로 구분한다. 한 장면을 이어 가도 좋다. 강점과 단점은 같은 기질의 양면으로 연결하되, 그 사람이 과거에 실제로 겪은 일인 것처럼 쓰지 않는다. 제목에서 강점과 단점의 핵심을 쉬운 말로 함께 짚되, 예시로 든 약속이나 나들이에 묶이지 않도록 다른 상황에도 적용되는 능력과 주의할 점을 먼저 말한다. 각 문단의 첫 문장에는 그 문단의 성격·강점·단점을 먼저 답하고 사례나 부연은 뒤에 둔다. 약속, 나들이, 모임 일정은 필수 소재가 아니다. 자료에 맞는 범위에서 복잡한 정보 정리, 서로 다른 의견 조율, 계획이 틀어졌을 때의 우선순위 판단, 배운 내용을 다시 쓰기 좋게 만드는 장면 중 가장 잘 설명되는 상황을 고른다. 성격·강점·단점 전체를 그 예 하나로 좁히지 말고, 예는 해당 능력을 보여주는 데만 쓴다. 실제 직업이나 경험을 전제하지 않는다. 몰입할 때 마음이 편하다는 설명만으로 끝내지 말고 실제로 무엇을 더 잘 해내거나 무엇이 어려워지는지 보여 준다. 앞 장 표현, 직업이나 돈·미래 조언은 여기서 반복하지 않는다.";
const pastStoryCue="셋째 장은 1장의 타고난 기질과 2장의 성격·강점·단점이 지나온 시기마다 어떻게 쓰이는 방식으로 달라졌는지 들려준다. 계산 자료 past와 targetLife에 실린 과거 구간을 오래된 순서로 쓴다. 과거 구간이 둘이면 첫 문단은 앞 구간에서 그 기질로 무엇을 직접 해보고 배웠을지, 둘째 문단은 뒤 구간에서 그 기질이 무엇을 새로 판단하거나 고치는 강점으로 넓어지고 무엇까지 떠안기 쉬웠는지 구체적인 생활 예로 풀어 준다. 셋째 문단은 두 구간의 차이를 한 문장으로 먼저 짚고 지금 써먹을 기준 하나로 맺는다. 예는 계산 근거와 그때의 나이에 맞춰 배움, 활동, 일, 관계나 생활에서 고르며, 약속이나 단일 소재에 묶지 않는다. 실제로 겪은 사건이나 직업을 단정하지 않는다. 시기가 하나면 첫 두 문단을 그 시기 안의 시작과 변화에 쓴다. 계산 구간이 없으면 날짜·나이를 추정하지 않고 태어난 기질에서 이어지는 성장 과정만 설명한다. 문단은 빈 줄로 분리하고 각 첫 문장에 그 문단의 핵심을 먼저 답한다. 날짜와 기간 표시는 화면이 계산값으로 붙이므로 본문에서 임의 날짜를 쓰지 않는다.";
const currentCrossroadsCue="현재의 갈림길 화면은 현재 대운에 해당하는 highlights 본문의 첫 두 문장만 읽는다. 첫 문장은 앞 장을 한 구절로만 이어 받아 ‘지금 무엇을 키우고 무엇을 덜어야 하는지’를 계산 근거에 맞춰 직접 말한다. 둘째 문장은 고객이 지금 해볼 행동 하나를 구체적으로 말한다. 두 문장을 합쳐 110자 안팎으로 쓰고, 첫 문단을 거기서 끝낸다. 그 뒤 문단은 QR 상세 풀이에 남으므로 해당 선택 기준이 중요한 이유, 해당될 만한 생활 예, 무리하면 부담이 되는 조건을 구체화한다. 예를 들어 본인이 빠지면 멈추는 일을 다른 사람도 한 번 해보게 만드는 식으로 설명할 수 있지만, 근거에 맞을 때만 일·학업·관계·생활 중 알맞은 사례를 선택한다. 실제 직업이나 환경을 단정하지 않는다. 현재 대운의 정확한 기간은 화면의 계산값을 그대로 쓰므로 문장에 다시 적지 않는다. 이 현재 대운 전용 규칙을 다음 대운이나 연도·월별 해석에 그대로 적용하지 않는다.";
const doorReadingLead="상담에서는 해당 본문의 첫 문단만 짧게 읽는다. 첫 문장은 정답처럼 두루뭉술하게 말하지 말고 이 분야의 핵심을 직접 답한다. 둘째 문장에는 생활 속에서 확인할 기준이나 바로 해볼 행동 하나를 담는다. 두 문장을 합해 110자 안팎으로 마치고 빈 줄로 나눈 뒤, 근거와 예외·상세 사례는 QR용 후속 문단에 쓴다.";
const doorCues={
  "wealth": "재물의 길. 계산 근거를 바탕으로 돈이 붙기 쉬운 일의 유형과 남기 어려운 지점을 먼저 직접 답한다. 사주에 맞으면 신규 매출의 크기보다 다시 돈을 내는 이유를 확인하는 흐름을 풀고, 예로 재구매나 재의뢰에서 비용과 내 시간을 빼도 남는지를 보여준다. 모든 사람에게 재구매 사례를 강제하지 말고 생활과 일의 형태에 맞춘다. 돈이 들어오는 경로와 지키는 기준을 구분하며 이익을 보장하거나 실제 재산을 단정하지 않는다.",
  "career": "전환의 길. 사주에서 잘 발휘되는 능력으로 어떤 일과 역할이 어울리는지 구체적으로 먼저 답한다. 직장과 사업을 비교할 때는 직함·소속 대신 실제 바꿀 수 있는 범위, 스스로 맡는 책임, 현재 생활 조건을 살핀다. 문제를 찾아 작업 순서를 고치는 능력이 근거에 맞으면 그 역할을 구체화하고, 이직이면 실제 결정권, 사업이면 작은 유료 시범처럼 각 선택을 검증할 기준을 제시한다. 직업·창업 의사·은퇴 여부를 가정하지 않는다. 재물 편의 매출 이야기를 다시 쓰지 않는다.",
  "love": "인연의 길 중 가까운 관계. 그 사람의 기질이 가까운 사람에게 도움과 부담으로 각각 어떻게 느껴질 수 있는지 말한다. 해결책이 빠른 성향이 근거에 맞으면 상대가 의견을 듣고 싶은지 아니면 먼저 이야기를 마치고 싶은지 물어보는 장면처럼 실제로 꺼낼 수 있는 한 문장을 쓴다. 결혼·자녀·상대의 감정을 단정하지 않는다. 인연 편 전체를 연애나 모임 약속에만 묶지 않는다.",
  "benefactors": "인연의 길 중 도움 되는 인연. 사주에 맞춰 곁에 두면 좋은 사람을 알아보는 실제 행동을 말한다. 예를 들어 내 말에 맞장구만 치는지, 놓친 점을 제때 구체적으로 말하고 자기 몫을 끝까지 해내는지 작은 협업에서 확인하는 식이다. 특정 사람이 나타난다고 보장하지 않고 가까운 사람과의 대화 조언이나 직업 편의 사례를 반복하지 않는다."
};
const corridorYearCue="시간의 회랑의 연도별 세부 항목은 제목에서 그 시기의 역할을 직접 말한다. 첫 문단은 두 문장으로 쓴다. 첫 문장은 그해 언제 무엇을 어떻게 할지, 둘째 문장은 눈으로 확인할 수 있는 진행·보류 기준이나 대안을 말한다. 상세 근거와 예는 QR용 뒷문단에 둔다. 해마다 같은 조언을 반복하지 않는다. 계산된 재물 후보 연도의 대표 시기는 화면에서 한 문장으로 먼저 안내하므로 본문에서 시기나 운세 강도를 반복하지 않는다. 바로 이어서 저축·비용·수입 중 그 나이와 생활에 맞는 구체 행동과 확인 조건을 준다. 예를 들어 자영업이라면 실제 결제액에서 직접비를 빼고 들인 시간도 비교해 남는 일을 하나 고른다. 다음 점검에도 돈을 내는 재의뢰가 있고 비용을 빼도 남으면 작은 범위부터 늘리고, 아니면 확장을 미룬다는 식으로 말한다. 직장인은 보상이나 고정지출 등 맞는 기준으로 바꾼다. 직업·매출·재산을 지어내거나 투자·대출·수익을 운세로 권하거나 보장하지 않는다.";
const corridorNextCue="다음 대운 풀이의 첫 문단은 두 문장으로 쓴다. 지금과 달라지는 선택 기준 하나와 그 변화를 작게 시험할 행동 하나를 말한다. 기간은 계산값을 화면에 표시하므로 반복하지 않는다. 근거와 예외는 QR용 뒷문단에 둔다.";
const closingLifeCue="미래의 정상, 마지막 풀이. 앞에서 확인한 타고난 강점 한 가지를 한 문장으로 짚고, 그 강점을 앞으로 어떤 삶에 쓸지 결정할 질문 하나를 남긴다. 예를 들어 ‘이 일을 잘해낸 뒤에, 나는 어떤 하루를 보내고 싶은가?’처럼 성과뿐 아니라 평소의 생활을 떠올리게 한다. 선택의 답이 마음에 들지 않으면 목표를 포기하라고 하지 말고 목표에 이르는 방식부터 바꿔 볼 수 있다고 따뜻하고 직접적으로 맺는다. 질문의 표현과 앞에 짚는 성향은 해당 사주와 나이에 맞춘다. 재물·직업·인연의 앞선 조언을 요약하거나 새 과제를 내지 말고, 건강·수명·성공을 예언하지 않는다. 본문은 이 질문을 다른 생활에도 써 보는 짧은 예나 깊은 해석까지 QR에 남긴다.";
const summitFinalLineCue="미래의 정상 마지막 장면에 쓰는 closing.headline은 듣는 순간 자기 이야기라고 느낄 만한 한 문장으로 쓴다. 그 사람의 사주에서 확인한 구체 강점 한 가지를, 앞으로 그 힘을 어디에 쓸지에 대한 뜻밖이지만 자연스러운 한 번의 전환으로 마무리한다. 명언이나 격언을 인용하지 말고 조언을 세 가지 나열하거나 앞 장을 다시 요약하지 않는다. ‘당신은 할 수 있어요’처럼 누구에게나 하는 격려, 과장, 성공 보장, 운명을 단정하는 문구는 피한다. 한글 기준 45~80자 안팎의 한국어 한 문장만 쓴다. 화면과 음성이 이 한마디만 전하고 바로 QR 화면으로 넘어간다. closing.body에는 기존대로 충분한 QR 상세 풀이를 별도로 보존한다. 본문 첫 문장이 그대로 제목을 반복하지 않게 한다.";
const everydayChapters={
  summary:["나는 어떤 사람일까?",natalOpeningCue],
  blessings:["나의 성격·강점·단점",talentActionCue],
  wealth:["돈을 벌고 지키는 방법",doorCues.wealth],
  career:["나에게 맞는 일과 일하는 방식",doorCues.career],
  love:["좋아하는 사람과 가까워지는 법",doorCues.love],
  family:["가족과 함께 지내는 법","시간이 어긋날 때, 쉬고 싶을 때, 서운함이 생길 때 중 하나를 골라 실제로 꺼낼 수 있는 말을 들려준다. 결혼·자녀 유무를 사실로 가정하지 않는다."],
  benefactors:["나에게 도움이 되는 사람",doorCues.benefactors],
  past:["지나온 시간에서 배운 것",pastStoryCue],
  decade:["지금과 다음 시기의 변화","지금 키울 것과 다음 시기에 덜거나 새로 챙길 것을 대비한다. 중요한 때가 나오면 날짜 뒤에 어떤 생활이 달라지는지 말한다. 정해진 성공이나 황금기를 약속하지 않는다."],
  annual:["앞으로 10년의 흐름과 중요한 해","첫 문단에서 올해를 먼저 말한다. 골라낸 해를 두고 서로 다른 생활 변화나 선택을 알려 준다. 해마다 같은 일 처리법을 말하지 않는다."],
  monthly:["앞으로 12개월의 흐름과 중요한 달","첫 문단은 12개월의 큰 흐름을 이야기하고, 골라낸 달은 지금 해볼 한 가지나 잠깐 멈출 이유를 들려준다. 업무뿐 아니라 가족·여가·일상의 시간도 살핀다."],
  closing:["앞으로 어떻게 살아가면 좋을까?",closingLifeCue]
};
export const compactTitlesFor=(stage,plainLanguage=false)=>({...titles,...(plainLanguage?
  Object.fromEntries(Object.entries(everydayChapters).map(([k,[title]])=>[k,title])):{}),
  ...(["child","teen"].includes(stage)?(plainLanguage?youthEverydayTitles:youthTitles):laterTitles[stage])});
// Match the clinical vocabulary itself, not harmless words such as 합의, 책임 or 배우자.
const technicalWords=/(?:[\p{Script=Han}]|천간|지장간|십성|명리|일간|(?<![가-힣])일지(?!라도|도|만큼)|월간|월지|월주|년간|연간지|년지|년주|(?<![가-힣])시지|시주|시진|일주(?!일)|원국|(?:[축미자오묘유인신사해진술])(?:과|와)\s*(?:[축미자오묘유인신사해진술])(?:[이가은는]|\s|$)|[갑을병정무기경신임계][자축인묘진사오미신유술해](?:년|월|일지|\s*(?:대운|세운))|축미충|삼합|반합|육합|합화|해살|형살|충살|형충파해|화개|홍염|역마살|정관|편관|편재|정재|비견|겁재|편인|정인|식신|상관(?=격|이 드러|의 기운|은 드러|으로 읽)|절입|입춘|신강|신약|대운|세운(?!\s+(?:계획|목표|기준|원칙|가설|전략|약속|일정|방향|예산|규칙))|월운|용신|희신|오행)/u;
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
  summary:natalOpeningCue,
  blessings:talentActionCue,
  wealth:doorCues.wealth,
  career:doorCues.career,
  love:doorCues.love,
  family:"결혼·자녀 유무나 출산을 단정하지 않는다. 관계를 선택한 경우의 역할, 대화와 돌봄을 조건별로 설명한다.",
  benefactors:doorCues.benefactors,
  past:pastStoryCue,
  decade:"현재 대운의 의미, 현재 위치, 주목 분야와 기회, 유리한 행동, 위험한 판단, 다음 대운 전 준비를 먼저 구체화한다. 다음 대운의 변화와 중요한 분야를 구분한다. 제공된 황금기 후보가 있으면 시기와 근거, 활용 조건을 설명하고 후보가 없으면 만들지 않는다.",
  annual:"제공된 중요 연도만 다룬다. 전환이 중요한 명리 근거, 바뀔 주제, 기회 활용법, 신중할 판단을 현재·다음 대운과 연결한다.",
  monthly:"12개월 전체 흐름과 조언을 본문 첫 문단에 둔다. 지정된 중요 시기마다 기회·주의·집중·준비 중 적절한 역할과 분야, 선정 근거, 해야 할 일, 피할 판단, 실천 행동을 쓴다.",
  closing:closingLifeCue
};
const support=new Set(["천간합","육합","삼합","반합"]);
const caution=new Set(["충","형","파","해"]);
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
  const wealthYear=candidates.wealth?.find(item=>timing.years.some(entry=>entry.key===item.key));
  const years=select(timing.years,4,entry=>
    (next&&entry.starts<=next.starts&&next.starts<entry.endsAt?18:0)+(entry===timing.years[0]?10:0)+
    (entry.key===wealthYear?.key?14:0)+(notable.has(entry.key)?5:0));
  const months=select(timing.months,4);
  return {current,next,years,months,candidates,
    past:timing.periods.filter(period=>period.endsAt<=prepared.today+" "+timing.referenceTime).slice(-2)};
}
const record=properties=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const string={type:"string"};

export function compactRequest(prepared,group,focus,targets=premiumSpokenTargets){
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
  const spoken=prepared.premiumSpokenFlow===premiumSpokenFlowVersion&&group.keys.some(k=>Object.hasOwn(premiumSpokenTargets,k));
  const spokenGroupBodyMax=spoken&&group.id!=="timing"?group.keys.reduce((sum,key)=>sum+(premiumSpokenTargets[key]??540),0):0;
  const sectionSize=key=>spoken&&Object.hasOwn(targets,key)?("약 "+targets[key]+"자"):(focusLength[key]??"약 410–460자");
  const template=group.keys.map(key=>sectionTitles[key]+" · "+sectionSize(key)+" · "+
    ((youth?youthCues[key]:undefined)??(key==="career"&&["mature","older"].includes(stage)
      ?"현재 직업이나 은퇴 여부를 전제하지 말고, 본인이 선택할 경험 활용·새 배움·독립 활동·협업 중 해당 명리 근거로 확인할 한 가지를 제안한다.":cues[key]))).join("\n");
  const instructions=`당신은 전통 명리 상담을 쓰는 한국어 상담가다. ${spoken?"전체 12편 중 지정된 항목만 작성한다. 분량은 최종 조판되는 본문(공백과 줄바꿈 포함, 유니코드 코드 포인트 단위) 기준으로 아래 각 편의 목표를 따른다. 제목과 구분선은 늘이지 말고 시기 세 편은 완성본 본문의 약 3분의 1로 맞춘다.":"전체 12편 약 6,000–8,000자 중 지정된 항목만 작성한다."}
제목별 분량은 body와 highlights 본문을 합산한다. ${spoken?"시기 세 항목은 각 편의 목표 안에서 큰 흐름과 세부 시기를 구분하고 나머지 항목의 결론을 반복하지 않는다.":"시기 세 항목은 합계 약 3,000자이며 나머지 항목의 결론을 반복하지 않는다."}${spokenGroupBodyMax?"\n[그룹 분량] 이번 요청의 지정된 편들은 조판 본문 합계 "+spokenGroupBodyMax+"자 이내로 맞춘다. 줄일 부분은 복습과 중복 문장이다."+(group.keys.includes("career")?" 직업 편의 기존 문체와 필수 근거를 그대로 유지한다.":""):""}
headline은 해당 항목의 개인별 발견 한 문장이다. 먼저 쉬운 말로 설명하고 필요할 때만 명리 용어를 덧붙인다.
근거가 되는 원국·오행·관계·십성 신호와 현실의 상황을 연결하고 관찰할 기준이나 가능한 행동을 제안한다.
확정적 미래·재물·건강 예언이나 보장을 피한다. 직업, 결혼 여부, 자녀, 실제 과거 경험을 추정해 사실처럼 쓰지 않는다.
시점별 생애주기를 고려한다. 출생 시간이 불명확하면 정확한 대운 경계를 꾸며내지 않는다.
highlights에는 계산 자료에 있는 키만 사용한다. body는 전체 흐름과 연결을 쓰고 highlights는 개별 시기의 차이와 행동을 쓴다. 날짜와 시기는 화면에서 계산값으로 표시한다.
${contextualRules}
${prepared.adaptation?.minor?minorRule:""}
${template}${group.keys.some(key=>Object.hasOwn(doorCues,key))?"\n재물·전환·인연 중 요청된 편의 공통 상담 도입 규칙: "+doorReadingLead:""}${group.keys.includes("decade")&&focus.current?"\n현재 구간 "+focus.current.key+" 전용: "+currentCrossroadsCue:""}${group.keys.includes("annual")?"\n시간의 회랑 연도별 기준: "+corridorYearCue:""}${group.keys.includes("decade")&&focus.next?"\n다음 구간 "+focus.next.key+" 전용: "+corridorNextCue:""}${group.keys.includes("closing")?"\n미래의 정상 한마디: "+summitFinalLineCue:""}\n${premiumAnswerBenchmarks(group.keys)}`;
  const relevant=group.id==="timing"?[...periods,...focus.years,...focus.months]:group.id==="identity"?focus.past:[];
  const targetLife=Object.fromEntries(relevant.map(entry=>[entry.key,
    lifeWindows(prepared.charts[0].solarDate,entry.displayStarts??entry.starts,entry.endsAt)]));
  const yearOpening=prepared.readingReview?.mode==="candidate-year"&&group.keys.includes("annual")?timing.years[0]:undefined;
  const proposed=prepared.reviewTimingLength;
  const reviewBudget=!spoken&&yearOpening&&proposed&&["decade","annual","monthly"].every(k=>Number.isInteger(proposed[k])&&proposed[k]>=500&&proposed[k]<=1600)
    ?"\n[비교 테스트 분량] 각 편의 body와 highlights headline 및 body 글자 수 총합(공백 포함, 화면이 붙이는 연도·월 라벨 제외)을 지켜라. decade "+proposed.decade+"자, annual "+proposed.annual+"자, monthly "+proposed.monthly+"자. 각 총합은 목표에서 30자 이내로 맞춘다. 본문은 요약하고 행동 장면은 구체적으로 쓴다."
    :"";
  const retryGuide={
    response_token_limit:"같은 항목을 유지하되 도입의 반복을 덜어 응답 한도 안에서 JSON을 끝낸다.",
    response_invalid_json:"지정된 JSON 구조로만 응답하고 모든 값을 완성한다.",
    missing_sections:"요청된 제목·본문·세부 항목 키를 빠짐없이 작성한다.",
    length_outside_target:spoken?"요청한 편의 화면 표시 목표에 맞춘다. 계산 근거와 세부 시기 키는 보존한다.":"각 비시기 편 본문은 공백 포함 420~450자로 맞추고 요청된 편만 작성한다.",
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
  const shortFilm=prepared.filmEdition?
    "\n[영상과 QR] QR 본문은 생략하지 않는다. 각 편의 첫 문장에는 예시·직종을 전제하지 않는 개인의 핵심 답을 쓴다. 두 번째 문장은 고객이 확인해볼 구체적인 행동 한 가지다. 둘을 100자 안팎으로 작성한다. 탄생·강점·과거의 각 문단은 독립된 첫 문장(45~80자)을 두고 그 뒤에 예시를 둔다. 시간 편의 각 핵심 문장은 60자 안팎으로 먼저 답하고, QR에는 이유와 다음 행동을 남긴다. 직업 편은 직종명이 아닌 잘 쓰는 능력과 그 능력을 발휘할 환경부터 말한다. 마무리 제목은 앞 문장을 되풀이하지 않는 한 문장이다."+
    (group.keys.includes("monthly")?" 월별은 12개월의 큰 흐름과 계산된 핵심 월을 구분한다. 모든 달을 개별 설명했다고 말하지 않는다.":""):
    "";
  const timingPacing=!spoken&&prepared.filmEdition&&group.id==="timing"?
    "\n[QR 시기편 분량] 모든 세부 시기·핵심 근거·행동은 그대로 포함한다. 큰 흐름 본문은 220~270자, 각 세부 제목은 약 30자. 세부 본문은 decade 각각 250~275자, annual 각각 125~145자, monthly 각각 150~170자를 목표로 한다. 앞편과 세부 항목 사이에 반복을 만들지 않는다.":"";
  return {schema,instructions:instructions+guidance+customerEditorial(prepared)+shortFilm+timingPacing+reviewBudget+premiumCareerGuidance(prepared,group.keys)+(!spoken&&timingRetry?
    "\n직전 시도 분량에 적용할 교정: "+timingRetry+". 길게 나온 편은 도입과 반복되는 문장을 덜고 모든 세부 키와 각 핵심 근거·행동은 남긴다. 잰 분량과 목표는 참고이며, 날짜·월 라벨·조판을 본문에 쓰지 않는다."
    :"")+(retryGuide?"\n"+retryGuide:"")+(prepared.premiumSpokenFlow===premiumSpokenFlowVersion?premiumSpokenGuidance(group.keys,targets):""),input:{...evidence,charts:natalCharts,
    ...(yearOpening?{currentYearForOpening:yearOpening,monthlyBridge:premiumMonthlyBridge(timing,focus.months)}:{}),life,today:prepared.today,
    ...(relevant.length?{targetLife}:{}),
    ...(group.id==="identity"?{past:focus.past}:{}),
    ...(group.id==="timing"?{...windows,candidates:focus.candidates,transitionDays:timing.transitionDays,
      birthTimeUnknown:prepared.charts[0].timeUnknown,unknownLuck:timing.unknownLuck,timeBasis:timing.basis}:{}),
    ...(group.id==="relationships"?{support:focus.candidates.support,relationship:focus.candidates.relationship}: {})}};
}

function checked(value,customerVoice,plainLanguage,sectionKey){
  const headline=customerReadingText(value?.headline?.trim(),customerVoice),body=customerReadingText(value?.body?.trim(),customerVoice);
  if(!headline||size(headline)>115||!body||size(body)<45)throw Object.assign(Error("missing_sections"),{validationRule:!headline?"headline_empty":size(headline)>115?"headline_long":!body?"body_empty":"body_short"});
  if(plainLanguage){
    const term=premiumJargonHit(headline)??premiumJargonHit(body);
    if(term)throw Object.assign(Error("report_plain_jargon"),{term,sectionKeys:[sectionKey]});
    const unclear=unclearCustomerReading(headline)??unclearCustomerReading(body);
    if(unclear)throw Object.assign(Error("report_plain_unclear"),{term:unclear,sectionKeys:[sectionKey]});
  }
  if(/(?:반드시|무조건)\s*(?:부자가|성공|결혼|출산|완치)|수익을\s*보장/u.test(headline+" "+body))throw Error("report_unfounded_prediction");
  return {headline,body};
}
export function compactReport(sections,focus,{complete=true,customerVoice=false,plainLanguage=false,lifeStage,timingRetried=false,timingEdited=false,premiumSpokenFlow}={}){
  const periods=[focus.current,focus.next].filter(Boolean);
  const windows={decade:periods,annual:focus.years,monthly:focus.months};
  const timingNotes={};
  const sectionTitles=compactTitlesFor(lifeStage,plainLanguage);
  const result=compactPremiumChapters.flatMap(([key])=>{
    const title=plainLanguage&&premiumSpokenFlow===premiumSpokenFlowVersion?
      key==="annual"?"앞으로 중요한 해의 흐름":key==="decade"&&!periods.length?"지금부터의 삶의 방향":sectionTitles[key]:sectionTitles[key];
    if(!sections[key])return [];
    const section=checked(sections[key],customerVoice,plainLanguage,key);
    const notes=(windows[key]??[]).map(item=>{
      const highlight=sections[key].highlights?.[item.key];
      const note=checked(highlight,customerVoice,plainLanguage,key);
      if(key==="monthly"&&["기회","주의","집중","준비"].includes(highlight.focus))note.focus=highlight.focus;
      timingNotes[item.key]=note;
      const label=item.label??(item.year?item.year+"년":
        (item.key===focus.current?.key?(plainLanguage?"지금의 흐름":"현재 대운"):(plainLanguage?"다음 시기의 흐름":"다음 대운"))+" · "+item.startYear+"–"+item.endYear+"년");
      // The rendered year label already supplies the topic. Keep stored notes/voice intact.
      const displayBody=key==="annual"&&typeof note.body==="string"&&Number.isInteger(item.year)&&label===item.year+"\uB144"
        ?note.body.replace(new RegExp("^"+label+"\uC740\\s+(?=\\S)","u"),"")
        :note.body;
      return [[label,note.focus].filter(Boolean).join(" · "),note.headline,displayBody].join("\n");
    });
    return [{key,title,...section,body:[section.body,...notes].join("\n\n")}];
  });
  const lengthWarnings=[];
  if(complete){
    if(result.length!==12)throw Error("missing_sections");
    const bodySize=result.reduce((sum,section)=>sum+size(section.body),0);
    const focusSize=result.filter(section=>Object.hasOwn(windows,section.key)).reduce((sum,section)=>sum+size(section.body),0);
    // Generated month/year labels are included in the visible size. After one real
    // correction, allow a narrow upper margin rather than hide a complete chapter set.
    const upperTimingShare=timingEdited?.48:timingRetried?.465:.46;
    const spoken=premiumSpokenFlow===premiumSpokenFlowVersion;
    if(spoken&&bodySize>4900)lengthWarnings.push({code:"length_warning",bodySize,target:4900});
    if(spoken&&(focusSize/bodySize<.28||focusSize/bodySize>.46))lengthWarnings.push({code:"timing_share_warning",bodySize,focusSize,focusRatio:focusSize/bodySize});
    if(spoken?(bodySize<3450):
      (bodySize<6000||bodySize>8000||focusSize/bodySize<.39||focusSize/bodySize>upperTimingShare))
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
  return {mode:"ai",schemaVersion:compactPremiumVersion,...(plainLanguage?{plainLanguage:true}:{}),sections:result,timingNotes,...(lengthWarnings.length?{lengthWarnings}:{}),
    timingSelection:{periods:periods.map(item=>item.key),years:focus.years.map(item=>item.key),months:focus.months.map(item=>item.key)}};
}
