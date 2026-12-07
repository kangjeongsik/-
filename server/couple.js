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

export function demoCoupleSections({charts, evidence, labels}) {
  const {shared, distinct, relationship}=evidence.comparison;
  const sharedText=shared.join(" · ")||"없음";
  const distinctText=distinct.map(keys=>keys.join(" · ")||"없음");
  const profile=chart=>chart.dayElement
    ? `태어난 날의 중심 기운인 일간에서 ${chart.dayElement}이 확인됩니다. 이 오행을 ${images[chart.dayElement]}의 이미지로 읽어 볼 수 있습니다.`
    : "출생 시각의 범위 안에서 일간이 달라져, 태어난 날의 중심 오행을 확정하기 어렵습니다.";
  const minor=Boolean(evidence.relationshipScope)||evidence.relationshipType==="친구";
  const examples={
    summary:[`${relationship} 두 사람에게 함께 보이는 오행은 ${sharedText}입니다. 이 화면에서는 입력으로 계산한 결과와 리포트의 읽기 순서를 확인할 수 있습니다.`,
      "같은 오행이 어느 쪽에서도 비슷한 모습으로 드러나는지, 서로 다른 기운은 함께 결정하는 순간 어떤 도움을 줄 수 있는지 이야기해 보세요."],
    first:[profile(charts[0]),`첫 번째 사람의 원국에서만 확인된 오행은 ${distinctText[0]}입니다. 새로운 약속을 잡을 때 먼저 날짜를 확정하는 편인지, 하고 싶은 일을 먼저 떠올리는 편인지 각자의 경험을 기준으로 살펴보세요.`],
    second:[profile(charts[1]),`두 번째 사람의 원국에서만 확인된 오행은 ${distinctText[1]}입니다. 예상과 달라진 일정에서 계획을 다시 정하는 일과 분위기를 돌보는 일 중 어느 쪽을 먼저 챙기는지 돌아보세요.`],
    attraction:["둘이 같은 상황에서 비슷한 것을 중요하게 여기면 설명을 줄여도 편안할 수 있습니다. 처음에는 평소 생각해 보지 않던 선택을 상대가 자연스럽게 하는 모습이 더 인상적으로 남기도 합니다.",
      `함께 확인된 오행 ${sharedText}은 편안함을, 한쪽에만 나타나는 기운은 낯설지만 새로웠던 순간을 떠올리는 대화 소재로 써 보세요.`],
    elements:[relationship,`같이 확인된 오행은 ${sharedText}입니다. 각자에게만 보이는 오행은 첫 번째 사람 ${distinctText[0]}, 두 번째 사람 ${distinctText[1]}입니다. 시각이 비어 있으면 막대가 집계하는 기둥 수도 달라질 수 있습니다.`],
    emotion:["마음을 전할 때 짧은 안부가 편할 수도 있고, 함께 시간을 정하는 행동이 더 크게 느껴질 수도 있습니다. 같은 친절도 받는 사람에 따라 의미가 달라집니다.",
      "이번 주에 먼저 떠오른 고마운 행동을 하나씩 말해 보세요. 다음에 비슷한 순간이 오면 어떤 표현을 해 주면 좋을지도 구체적으로 부탁해 보세요."],
    communication:["메시지를 보내기 전에 혼자 정리할 시간이 필요한 사람과, 상대의 반응을 듣는 동안 생각이 정리되는 사람은 대화 시작점이 다를 수 있습니다.",
      "답을 재촉하기 전에 지금 바로 이야기할 수 있는지 먼저 묻고, 시간이 필요하다면 다시 이야기할 시점을 함께 정해 보세요."],
    strengths:[`첫 번째 사람에게만 나타난 오행은 ${distinctText[0]}, 두 번째 사람에게만 나타난 오행은 ${distinctText[1]}입니다. 이 차이를 함께 맡을 일을 고르는 계기로 삼아 보세요.`,
      "예를 들어 처음 가는 장소에서 한 사람은 동선을 살피고, 다른 사람은 같이 먹고 싶은 것을 정할 수 있습니다. 다음번에는 역할을 바꿔 보는 것도 좋습니다."],
    conflict:["연락이 짧아지거나 약속이 갑자기 바뀌면 각자 가장 먼저 눈에 들어오는 것이 다를 수 있습니다. 한 사람은 일정이 불편해졌다고 느끼고 다른 사람은 함께 정하지 않았다는 점이 마음에 걸릴 수 있습니다.",
      "어떤 부분이 힘들었는지 상황, 행동, 느낀 점 순서로 설명해 보세요. 설명을 듣기 전에는 상대가 일부러 그랬다고 해석할 근거가 부족합니다."],
    recovery:["감정이 커졌다면 다툼을 한 번에 해결하려고 애쓰기보다 다시 이야기할 시간을 정해 잠시 쉬어 보세요.",
      "돌아와서는 상대가 말한 한 가지를 내 말로 확인하고, 다음번에 바꿀 행동을 각자 하나씩 정해 보세요. 약속이 너무 크면 다음 주 생활에서 가능한 크기로 줄여 보세요."],
    marriage:minor?["신뢰는 비밀을 지키거나 작은 약속을 지키는 경험이 쌓일 때 생깁니다.","혼자 있고 싶은 시간과 함께 있고 싶은 시간을 각각 말하고, 서로의 다른 일정도 존중해 보세요."]:
      ["함께 지내는 시간이 늘어나면 정서적인 친밀감과 집안일, 휴식 시간 같은 생활의 합의가 따로 필요할 수 있습니다.","하루 중 집중할 시간과 함께 있고 싶은 시간을 적어 비교해 보세요. 약속 하나를 일주일만 시험한 뒤 각자의 부담을 확인하는 방법도 있습니다."],
    economy:minor?["같은 선택지를 보더라도 한 사람은 즐거움을, 다른 사람은 시간이나 준비를 먼저 고려할 수 있습니다.","다음 활동 후보를 하나씩 내고 각자 양보하기 어려운 조건을 적어 보세요. 둘 다 편한 범위 안에서 고르면 서로가 존중받았는지 알아차리기 쉽습니다."]:
      ["함께 돈을 쓸 때 경험을 먼저 고르는 사람과 남길 금액부터 생각하는 사람은 같은 지출도 다르게 느낄 수 있습니다.","공동 지출을 정하기 전에 꼭 필요한 항목과 각자가 자유롭게 선택할 수 있는 항목을 나눠 적어 보세요. 금액이 커지면 서로에게 미리 알릴 기준을 정할 수 있습니다."],
    activities:[shared.length?`함께 보이는 ${images[shared[0]]}의 이미지를 빌려 산책하며 마음에 드는 장면을 한 장씩 사진에 담아 보세요.`:"둘 다 처음 해보는 짧은 활동을 하나 골라 보세요. 각자 먼저 눈에 들어오는 것이 무엇인지 자연스럽게 알 수 있습니다.",
      "활동을 마친 뒤 한 사람씩 다음에도 해보고 싶은 부분과 바꾸고 싶은 부분을 말해 보세요. 같은 장소에서도 서로 기억한 장면이 다를 수 있습니다."],
    advice:["상대가 알아차려 주길 바랐던 것을 짧게 직접 말해 보세요. 부탁을 들은 사람은 바로 답하기 전에 이해한 내용을 되짚어 줄 수 있습니다.",
      "평소 잘하고 있는 일도 하나 짚어 주세요. 구체적인 고마움은 다음에 서로가 바라는 행동을 알아보는 데 도움이 됩니다."],
    story:["함께 만든 기억의 뜻은 시간이 지나며 달라질 수 있습니다. 오늘 기억하고 싶은 장면을 서로 하나씩 골라 이 체험의 마지막 페이지에 남겨 보세요.",
      "다음에 함께 기록하고 싶은 일이 있다면 작게 약속해 보세요. 중요한 것은 둘 다 편안한 속도로 그 장면을 만들어 가는 일입니다."]
  };
  return Object.entries(labels).map(([key,title])=>({key,title,body:examples[key].join("\n\n")}));
}
