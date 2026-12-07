export const readingReviewFlag="--reading-quality-review";
const modes=new Set(["candidate","candidate-year","baseline"]);
const topics={work:"일과 역할",money:"돈의 흐름",relationship:"관계와 대화"};
export function readingReview(value,{local=false,enabled=false,kind}={}){
  if(local&&enabled&&["saju","annual"].includes(kind)&&value?.mode==="candidate-year"&&value.plainLanguage===true)return {mode:"candidate-year",focus:"",plainLanguage:true};
  if(!local||!enabled||!["premium","face"].includes(kind)||!value||!modes.has(value.mode)||(kind==="face"&&value.mode==="candidate-year"))return null;
  return {mode:value.mode,focus:kind==="premium"&&Object.hasOwn(topics,value.focus)?value.focus:"",
    ...(kind==="premium"&&value.mode==="candidate-year"&&value.plainLanguage===true?{plainLanguage:true}:{})};
}
export function premiumReviewBlock(review,keys,currentYear){
  if(!["candidate","candidate-year"].includes(review?.mode)||!keys.includes("annual"))return "";
  const topic=topics[review.focus];
  return (review.mode==="candidate-year"&&Number.isInteger(currentYear)?"\n[기준 연도 고정] annual.headline과 첫 문단은 currentYearForOpening에 지정된 "+currentYear+"년 자체만 먼저 답한다. headline에 "+currentYear+"년을 한 번 쓰고, 다른 연도는 넣지 않는다. 본문 첫 문단도 이 해의 원국·대운·세운 근거를 쉬운 말로 연결한 후, 기존 highlights에서만 이후 주요 연도를 다른 주제로 나눠 설명한다. 대운 교체나 다음 해를 올해로 둔갑시키지 않는다. 같은 관심사라도 현재 연도 계산에서 가장 두드러진 단서 하나를 골라 어떤 상황에서 차이가 나는지 구분한다. 근거가 다르면 생활 장면의 소재만 바꾸지 말고 결론도 바꾼다. 책임과 권한을 확인하라는 말을 일 선택의 기본 답으로 반복하지 않는다. ":"")+"\n[올해 흐름 비교판] annual.headline은 고객 입장에서 올해 달라지는 핵심 한 줄. 다음 본문은 한 호흡으로 이어지는 상담으로 쓴다. "+
    (topic?"선택한 관심사("+topic+")에 대한 첫 답을 첫 두 문장에 자연스럽게 둔다. 다른 시기와 계산값을 바꾸는 선택은 아니다. ":"특정 관심사를 추정하지 말고 올해의 대표 변화부터 말한다. ")+
    "한 생활 장면을 예로 들고, 다음 문장은 그 장면에 어떤 대비나 변화가 생길지를 이어 푼다. 결말은 첫 질문의 답으로 돌아온다. 숫자·날짜·연령·십성은 제공된 계산 정보만 사용한다. "+
    "예시는 '만약 …라면'처럼 사실과 분리한다. 고객 이름만 바꿔도 말이 통할 만큼 일반적이면 근거에서 다시 쓴다. 명리 용어를 첫 문장에 나열하지 말고 설명 뒤 쉬운 뜻과 함께 붙인다. "+
    "각 문단은 그 부분만 읽어도 완결되고, 전체는 같은 이야기를 진전시킨다. 반드시·보장·실제 과거 사건처럼 단정하지 않는다. 다른 항목과 기존 출력 스키마·분량은 유지한다.";
}
export function faceReviewBlock(review){
  if(review?.mode!=="candidate")return "";
  return "\n[관상 비교판 문체] 첫 장면은 보이는 단서 하나로 시작한다. 뒤 장면은 그 단서로 시작한 이야기를 이어 받아, 확인된 다른 부위가 있으면 관찰을 연결하고 전통의 문화적 비유를 한 장면으로 풀어준다. "+
    "같은 주제의 중간 장면에서는 매번 '이 부위는'으로 다시 시작하지 않는다. 대사 단독으로도 뜻이 통하고 앞뒤 장면을 이어 읽으면 이야기가 진전돼야 한다. "+
    "끝은 첫 단서나 비유로 돌아와 한 문장으로 맺는다. 사진을 바꿨을 때 먼저 보이는 단서가 달라졌다면 예시와 결론도 거기에 맞춘다. 단정적 성격·미래 판단이 아니라 전통문화 이야기임을 명확히 한다. "+
    "evidence·가시성·부위 강조 규칙은 전부 유지한다. 확인할 수 없는 부위는 대사와 화면에 추가하지 않는다. 기존 스키마와 분량을 바꾸지 않는다.";
}
export function validateReviewYear(review,annual,year){
  if(review?.mode!=="candidate-year")return;
  const seen=String(annual?.headline??"").match(/20\d{2}년/gu)??[];
  const paragraph=String(annual?.body??"").split(/\r?\n\s*\r?\n/u)[0];
  const bodyYears=paragraph.match(/20\d{2}년/gu)??[];
  if(!Number.isInteger(year)||seen.length!==1||seen[0]!==year+"년"||bodyYears.some(value=>value!==year+"년"))
    throw Object.assign(Error("report_title_or_period_mismatch"),{sectionKeys:["annual"]});
}
export function customerReadingText(text, enabled=false){
  if(!enabled||typeof text!=="string")return text;
  return text.replace(/(^\s*|[.!?]\s+|\n[ \t]*)(?:제공된 직업 후보 중[ \t]+)(?=현재[ \t]+[가-힣]{2}[ \t]+대운(?:은|에는|에서|의))/gu,"$1");
}
export function unclearCustomerReading(text){
  if(typeof text!=="string")return undefined;
  return text.match(/(?:그\s*영향(?:은|이)\s*(?:당장은\s*)?(?:뒤에|뒤늦게|나중에)\s*(?:보[일이]|드러[날나]|나타[날나])|원래\s*약속(?:에서|마다)\s*무엇을\s*(?:먼저\s*)?(?:뺄지|뺄\s*것인지)|(?:그\s*)?(?:관계의\s*엇갈림|생활\s*조정)\s*신호|(?:생활|현실)에서\s*나타나는\s*단서|(?:역량|자원이)\s*제\s*몫을\s*합니다|한\s*번에\s*넘길\s*단위로\s*줄여|그\s*(?:기준|범위)를\s*판별하는\s*(?:기준|신호))/u)?.[0];
}

const naturalKoreanReading="\n[한 번 듣고 이해되는 문장] 한국어로 옆 사람에게 이야기하듯 쓴다. 한 문장에 중심 생각 하나만 넣고, 조건과 결과가 길게 이어지면 두 문장으로 나눈다. 꼭 필요한 사람이 누구이고 무엇을 하는지, 무엇이 달라지는지 바로 밝힌다. ‘그 영향은 뒤에 나타납니다’라고 돌려 말하지 말고 예컨대 ‘부탁을 바로 받아주면 저녁에 하려던 일을 미뤄야 할 수도 있어요’처럼 실제 달라지는 일을 말한다. ‘원래 약속에서 무엇을 뺄지 정하세요’ 같은 업무 지시 대신 상황에 맞게 ‘갑자기 중요한 일이 생기면, 지금 해야 할 일부터 정해 보세요’처럼 바로 이해되는 말로 쓴다. 이 문장들을 정답처럼 반복하지 않는다. 문단 순서는 어떤 일이 쉽게 느껴지는지나 조심할 때를 먼저, 생활 속 예 하나를 다음에, 도움이 될 행동을 필요할 때만 마지막에 둔다. 문장마다 ‘확인하세요’, ‘기준’, ‘단서’를 되풀이하지 않는다. 편마다 일을 처리하는 예를 넣지 않는다. 성향 편은 마음과 반응, 가족 편은 집에서 실제로 오가는 말이나 약속, 인연 편은 상대와 주고받는 행동을 다룬다. 시기 편도 일만 있는 삶처럼 쓰지 말고 관심사와 계산이 뒷받침할 때 가까운 사람, 여가나 배움, 가족 일정, 돈 걱정 같은 구체적인 변화를 다룬다. 실제 경험이나 상태라고 단정하지 말고 짧고 부드럽게 말한다. 기존 분량은 추상 문장이 아니라 서로 다른 생활 장면과 관찰로 채운다.";

const plainOpeningAndFlow="\n[첫 문장: 한 번에 뜻이 들어오는 말] 모든 편의 headline과 본문 첫 문장, 대운·해·달별 제목과 첫 문장은 따로 들어도 무슨 상황인지 바로 알아야 한다. 이름이나 앞 문장이 없어도 뜻이 통하게 쓴다. 예컨대 이직이라면 ‘연봉만 보지 말고 야근이 얼마나 잦은지도 물어보세요’, 부업이라면 ‘받는 돈뿐 아니라 퇴근 뒤에 몇 시간을 써야 하는지도 보세요’처럼 상황에 맞는 말로 쓴다. 이직과 부업을 바꾸거나 예문을 복사하지 않는다. 날짜로 이야기를 시작하지 말고, 정확한 날짜는 시기 표시에 그대로 두되 본문에서는 주어진 시기를 ‘10대 후반’처럼 말할 수 있을 때만 일상어로 읽어 준다. 성향은 사람의 반응부터, 조언은 실제 선택부터 말한다. 첫 문장에 이유까지 억지로 넣지 말고 두 번째 문장으로 이어간다. 첫 문장의 핵심은 뒤에서 그대로 되풀이하지 않는다. ‘시간을 내준다’, ‘경험을 건넬 형태’, ‘힘을 쓰는 방향’처럼 해석이 필요한 표현이나 ‘이제 살펴봅니다’ 같은 소개로 시작하지 않는다. 예시가 구체적이어도 고객이 겪은 사실로 단정하거나 근거 없는 숫자나 직업을 만들지 않는다. 정기 일정이나 장기 약속을 잡기 전에 달력을 보고 감당할 수 있는지 생각하라는 뜻이면, 다음 주에도 시간을 낼 수 있을지 살펴보라고 쓴다. 실제로 작은 일을 한 번 해보라는 조언과 혼동하지 않는다. 미리 생각해 보라는 상황에 시험해 보라는 말을 쓰지 않는다. 반대로 직접 해보고 판단할 상황은 무엇을 어떻게 한 번 해볼지 구체적으로 말한다. 계산과 기간은 바꾸지 않는다.\n[단어와 문단을 끝까지 읽어 보기] 이 기준은 모든 출생정보와 모든 편에 적용하고 소재·결론·표현을 복사하지 않는다. 문단마다 해석에서 생활 장면으로, 그 장면에서 이유나 다음 행동으로 한 걸음씩 이어 간다. 두 번째 문장이 첫 줄을 바꿔 말할 뿐이면 대신 첫 줄이 성립하는 이유나 구체적인 결과를 쓴다. 다른 소재로 넘어갈 때에는 앞에서 나온 문제와 어떤 관계인지 먼저 밝혀 준다. 대화를 예로 들었다면 상대의 말을 인용하고 끝내지 말고 그 말에 어떻게 답하거나 무엇을 느낄 수 있는지까지 맺는다. 전문 용어를 뺐다고 끝내지 말고, 말뜻만 통하는 번역투나 추상적인 명사 뭉치가 남았는지 읽어 본다. 명리 근거가 달라지면 같은 조언에 다른 예시만 덧붙이지 말고, 무엇을 먼저 판단해야 할지부터 달리 고른다. 근거가 같다면 억지로 다르게 쓰지 않는다. 앞에서 예로 든 직업·관계·생활방식이 고객의 실제 상황이라고 단정하지 않는다.";
export function plainSajuWording(kind,review){
  return ["saju","annual"].includes(kind)&&review?.mode==="candidate-year"&&review.plainLanguage===true?naturalKoreanReading+plainOpeningAndFlow:"";
}

export function premiumCustomerVoice(review){
  if(review?.plainLanguage)return "\n[고객에게 들리는 말] 계산 자료는 해석을 고르는 데만 쓴다. 제목과 본문, 모든 시기별 설명에 글자 이름, 계산 용어, 한자, 운의 이름과 용어 풀이를 쓰지 않는다. 이전 지시에서 근거를 쓰라는 말은 전문 용어를 그대로 출력하라는 뜻이 아니다. 결론부터 생활어로 말한다. 시기는 이미 계산한 표시용 날짜만 쓰고, 달이나 해가 바뀌며 생활에서 달라지는 점을 설명한다. ‘잘될 거예요’처럼 누구에게나 들어맞는 말로 대체하지 않는다."+naturalKoreanReading+plainOpeningAndFlow;
  return review?.mode==="candidate-year"
    ?"\n[상담 문체] 계산 근거를 상담받는 분에게 직접 설명한다. 제공된 직업 후보, 주어진 자료, 입력값, 스키마 같은 작성 과정이나 후보 목록은 언급하지 않는다. 예를 들어 '제공된 직업 후보 중 현재 정사 대운은' 대신 '현재 정사 대운에는'으로 시작해 실제로 확인되는 명리 근거, 생활 속 장면, 행동을 연결한다. 날짜·근거·조언의 뜻을 바꾸지 않는다."
    :"";
}

const decisionOwners={
  summary:"스스로 압박을 받는 순간에 보이는 반응과 그 반응을 알아차리는 기준",
  blessings:"이미 가진 자원과 그 자원이 힘을 내는 환경",
  wealth:"현금이 들어오고 나가는 속도, 지출·손실 한도, 실제로 남는 몫",
  career:"어떤 역할과 업무 조건에서 역량이 살아나는지, 직장과 독립에서 달라지는 재량·협업",
  past:"지나온 선택이나 경험 중 지금 다시 활용할 한 가지",
  love:"서로 알아가는 대화에서 상대의 반응을 관찰하고 내 뜻을 확인하는 방식",
  family:"함께 사는 경우 생활·돌봄·휴식의 몫을 의논하는 방식",
  benefactors:"도움이 되는 피드백이나 소개를 서로 주고받는 방식",
  closing:"시간이 지나도 쓸 수 있는 기준 하나; 앞 편의 해결 행동을 요약하지 말고 더 넓게 연결",
  decade:"장기간 꾸준히 준비할 힘과 대운이 바뀔 때 점검할 조건",
  annual:"올해 흐름이 들어온 현실 장면과 지금 할 첫 행동",
  monthly:"먼저 움직일 시기와 보류할 시기, 월별로 달라지는 행동"
};
export function premiumChapterBoundaries(review,keys,prior={}){
  if(review?.mode!=="candidate-year")return "";
  const owners=keys.filter(k=>Object.hasOwn(decisionOwners,k)).map(k=>k+": "+decisionOwners[k]).join("\n");
  const used=Object.entries(prior).filter(([k,v])=>!keys.includes(k)&&typeof v?.headline==="string")
    .map(([k,v])=>k+": "+v.headline.trim().slice(0,115)).join("\n");
  return "\n[편마다 다른 질문에 답하기]\n"+owners+
    "\n같은 명리 근거는 실제로 여러 영역에 걸칠 수 있지만, 조언은 편마다 다른 상황·행동·확인 기준으로 끝낸다. 동사를 바꾸는 것만으로 새 조언이 되지 않는다."+
    "\n재물 편이 다루는 수입·비용·손실 점검을 직업 편의 결론에서 반복하지 않는다. 직업 편은 재량·협업·역량 중 근거가 설명하는 한 가지에 집중한다. 일정이나 조건이 문제라면 먼저 확인할 내용을, 적성이 문제라면 스스로 해 볼 일을 제안한다. 모든 경우에 작은 업무를 맡아 보라고 하지 않는다. 직책이나 업종이 보통 무엇인지 추정하지 않는다."+
    "\n연애 편은 상대와 나 사이 대화 한 장면, 생활·가족 편은 시간과 돌봄의 분담, 귀인 편은 오가는 의견이 어떤 도움을 주는지 구분한다. 어느 편이든 사업 시작, 직장인, 연애·결혼·자녀를 이미 있는 사실로 쓰지 않는다."+
    "\n각 편의 마지막 조언을 바꿔 넣어도 자연스럽다면 그 편이 답해야 할 질문으로 돌아가 행동을 다시 고른다."+
    (used?"\n이미 다른 편에서 답한 핵심(검토용이며 고객에게 노출하지 않는다. 같은 행동은 반복하지 않는다):\n"+used:"");
}

export function premiumCareerGrounding(review,keys){
  return review?.mode==="candidate-year"&&keys.includes("career")
    ?"\n[직업운의 근거와 행동] 원국에서 일할 때 반복되는 방식과 현재 시기에서 평소와 달라지는 조건을 각각 하나씩 읽고, 서로 어떤 영향을 주는지 먼저 설명한다. 둘이 완전히 같으면 억지로 대비하지 않는다. 직함·소속보다, 이번 고민에서 어느 능력 또는 제약을 먼저 확인할지가 결론이다. '작은 일을 맡고 완료 기준이나 결정권을 합의하라'를 기본 답으로 쓰지 않는다. 예를 들어 관찰·학습이 해석의 중심이라면 정보를 어떻게 얻고 판별할지, 표현·성과물이 중심이라면 무엇을 만들어 누구의 반응을 볼지, 규정·책임이 중심이라면 어떤 운영 조건을 직접 확인할지 생각한다. 자료나 사례를 보여 달라고 묻는 행동만으로는 대개 부족하다. 역량을 확인하는 흐름이면 받은 자료로 직접 해볼 작은 실험과 관찰 결과를 제안하고, 책임 환경을 확인하는 흐름이면 상대나 조직이 실제로 약속을 지키는지를 확인할 방법을 제안한다. 증거에 따라 직접 해보기, 다른 사람 반응 비교, 과거 경험 분석, 실제 조건 조회 중 하나가 먼저일 수 있다. 이는 선택지일 뿐, 실제 구조에 없는 단서를 추가하지 않는다. 행동은 누구에게 무엇을 할지, 판단 기준은 무엇이 관찰되면 선택을 바꿀지로 구체화한다. 직장이나 사업을 이미 하고 있다고 쓰지 않는다."
    :"";
}

export function premiumMonthlyBridge(timing,months){
  return {
    currentReadingYear:timing.years[0]?.year??null,
    monthSegments:months.map(m=>({key:m.key,displayLabel:m.label,segments:(m.segments??[]).map(segment=>{
      const year=timing.years.find(y=>y.starts<=segment.starts&&segment.starts<y.endsAt);
      return {starts:segment.starts,readingYear:year?.year??null,readingYearKey:year?.key??null,
        seasonalYear:segment.seasonalYear,monthSignal:segment.interaction?.stemGod??null};
    })}))
  };
}
export function premiumMonthlyContinuity(review,keys){
  return review?.mode==="candidate-year"&&keys.includes("annual")&&keys.includes("monthly")
    ?"\n[올해와 월별 연결] annual은 currentReadingYear의 질문과 기준을 설명하고, monthly 첫 문단은 그 결론을 그대로 반복하지 않고 지금부터 어떤 순서로 확인할지 알려준다. monthly 첫 문단은 annual에서 고른 생활 문제 또는 판단 기준을 짧게 다시 지목해, 그 문제를 이후 어떤 순서로 살필지 이어 준다. 예: 올해 기준을 맞춰 재작업을 줄이는 이야기였다면 월별 첫 문단을 새 고객 수요나 이직 이야기로 시작하지 않는다. 같은 말을 되풀이하는 것이 아니라 다음 단계의 실험, 관찰, 보류 조건을 말한다. 월별 각 highlight는 그 달의 계산된 월 단서로 다른 행동 하나와 결과를 판별하는 기준을 적는다. 적어도 첫 번째와 마지막 highlight는 연간 질문에서 출발한 같은 생활 문제로 돌아오되 다른 행동을 한다. 같은 체크리스트를 달마다 바꿔 부르지 않는다. 월이 다음 세운에 속하면 올해 세운이 계속되는 이유로 쓰지 말고, 달의 단서가 바뀐 점을 설명하고 올해에서 이어지는 것은 고객의 목표나 준비뿐이라고 구분한다. 두 세운에 걸치는 달은 한 세운으로 단정하지 않는다. 특정 월이 무조건 좋다거나 성과를 보장한다고 쓰지 않는다. 월별 소제목이나 본문에 수치 날짜를 임의로 넣지 않는다. 제공된 월 키와 날짜 표기를 더하거나 바꾸지 않는다. 각 월의 권장 행동은 준비·시도·점검·보류 중 문맥에 맞는 역할을 하되, 역할의 순서와 개수를 기계적으로 고정하지 않는다."
    :"";
}

export const sajuWordingVersion="plain-v1";
export function paidSajuReview({kind,enabled,paid,saved}){
  if(!paid||!["premium","saju","annual"].includes(kind))return null;
  // An accepted partial stays on its original contract, including after rollback.
  if(saved?.draftVersion?saved.sajuWording!==sajuWordingVersion:!enabled)return null;
  return {mode:"candidate-year",focus:"",plainLanguage:true};
}