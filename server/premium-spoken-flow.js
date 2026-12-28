export const premiumSpokenFlowVersion="premium-spoken-flow-v1";

// Targets mirror the approved Korean reading's relative weight, not its fictional facts.
// Career is intentionally absent; its independently approved guidance stays authoritative.
export const premiumSpokenTargets=Object.freeze({
  summary:410,blessings:300,wealth:440,love:320,family:320,benefactors:290,past:290,
  decade:360,annual:630,monthly:540,closing:350
});
const role={
  summary:"타고난 성향을 먼저 답하고, 계산된 날과 계절의 기운이 그 성향으로 이어지는 이유를 쉬운 말로 푼다. 강단이 강점인 때와 고집으로 보일 때를 같은 설명 안에서 구분한다.",
  blessings:"의견이나 선택이 갈릴 때 드러나는 강점과 그 강점이 지나쳤을 때의 약점을 다룬다. 첫 장의 오행 설명은 다시 하지 않는다.",
  wealth:"무엇이 보상을 받는지와 어디서 시간이나 돈이 새기 쉬운지를 서로 다른 문단에 둔다. 필요하면 한 가지 상황만 넣고, 수입이나 재산을 사실처럼 말하지 않는다.",
  love:"가까운 관계에서 같은 성향이 어떻게 매력과 부담이 되는지 말한다. 필요한 경우 짧은 대화 한 번만 넣는다.",
  family:"가족을 돕는 마음과 당연한 역할이 생기는 지점을 구분한다. 실제 가족 구성은 가정하지 않는다.",
  benefactors:"어떤 말보다 어떤 행동을 하는 사람이 도움이 되는지 짚는다. 배려나 연애 조언을 다시 쓰지 않는다.",
  past:"어떤 방식으로 배워 왔을지와 지금 드러나는 재능을 연결한다. 계산이 뒷받침하지 않는 사건이나 경력은 지어내지 않는다.",
  decade:"지금과 다음 시기의 선택 기준이 얼만큼 다른지 직접 대비한다. 주어진 세부 구간을 유지하되, 경계나 시점을 지어내지 않는다.",
  annual:"제공된 해는 하나도 빼지 않는다. 해마다 서로 다른 변화와 확인 기준을 짧게 풀고, 화면이 붙이는 연도는 되풀이하지 않는다.",
  monthly:"12개월의 방향과 계산으로 뽑은 달을 구분한다. 제공된 달을 빠짐없이 쓰되 같은 행동을 여러 달에 반복하지 않는다.",
  closing:"앞에서 한 말을 정리해 늘이지 않는다. 이 사람에게 의미가 있는 구체적인 질문 한 가지로 자연스럽게 마무리한다."
};
export function premiumSpokenGuidance(keys,targets=premiumSpokenTargets){
  const active=keys.filter(key=>Object.hasOwn(premiumSpokenTargets,key));
  if(!active.length)return "";
  return "\n["+premiumSpokenFlowVersion+": 아래에 적힌 항목에만 적용]\n"+
    "기존 JSON 구조, 날짜 표시, 화면과 음성용 첫 문장, 근거·안전 규칙은 유지한다. 아래 항목의 기존 분량 지시만 이 목표가 대신한다. 직업(career)은 아래 문체·축약 규칙의 적용 대상이 아니며, 기존에 승인한 직업 전용 풀이·분량을 그대로 따른다.\n"+
    "먼저 이 사람에게 해당하는 풀이를 짧고 분명하게 말하고, 해당하는 계산 근거가 현실에서 어떤 모습으로 드러나는지 이어서 설명한다. 상황이나 제안은 이해를 돕는 경우에만 ‘가령’, ‘만약’, ‘그럴 때’처럼 문장 속에 자연스럽게 잇는다. ‘예시:’, ‘모범 답변:’, ‘모범 정답:’ 같은 라벨은 쓰지 않는다. 같은 성향이나 결론을 다른 말로 늘이지 않고, 장마다 새로운 발견을 하나 남긴다. 실제 인물 정보나 검토 사례의 생년월일·오행·연도를 가져오지 않는다.\n"+
    active.map(key=>key+" · 표시 본문과 필요한 세부 내용을 합쳐 약 "+targets[key]+"자 · "+role[key]).join("\n");
}
