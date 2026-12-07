const families = {
  autonomy: ["비견", "겁재"],
  expression: ["식신", "상관"],
  resources: ["정재", "편재"],
  responsibility: ["정관", "편관"],
  reflection: ["정인", "편인"]
};

export function consultationProfile(chart) {
  const signals = chart.tenGods.flatMap(pillar => {
    if (!pillar) return [];
    return [
      ...(pillar.stem && pillar.stem !== "일간" ? [{place:pillar.pillar, layer:"천간", role:pillar.stem}] : []),
      ...pillar.branch.map(entry => ({place:pillar.pillar, layer:entry.role, role:entry.god}))
    ];
  });
  return {
    timeKnown: !chart.timeUnknown,
    dayMaster: chart.dayMaster,
    distribution: chart.counts,
    pillars: chart.pillars,
    season: chart.analysis.season,
    roots: chart.analysis.strength,
    privateLife: chart.analysis.daySeat,
    dynamics: chart.analysis.connections,
    supportingSymbols: chart.analysis.stars,
    themes: Object.fromEntries(Object.entries(families).map(([key, roles]) =>
      [key, signals.filter(signal => roles.includes(signal.role))])),
  };
}

export const premiumWriting = {
  summary:"운명의 시작. 첫 문단은 고객이 자신의 이야기에 들어오는 개인별 도입이다. 일간이 확인되면 실제 일간의 이름과 자연의 이미지를 짧게 풀고 월령·통근과 만나 생기는 개인차로 잇는다. 일간을 확인하기 어렵다면 확인된 오행 또는 월령으로 시작한다. 관계나 생활 조언으로 갑자기 시작하지 않는다. 첫인상과 속마음은 뒤에서 구체화한다. 고객 이름이 있으면 도입에 자연스럽게 한 번 부른다.",
  blessings:"당신 안에 숨겨진 힘. 확인된 역할과 통근이 서로 받치는 가운데 잘 자라는 재능과 잠재력을 해석한다. 무엇을 할 때 강점이 발휘되고 같은 힘이 언제 약점으로 변하는지, 어떤 환경에서 성취 성향이 살아나는지 구체적으로 대비한다.",
  family:"일지와 여러 역할의 관계에서 오래 함께 살 때의 정서적 교류와 갈등, 어울리는 배우자 성향, 자녀나 어린 가족을 대하는 태도, 가족 관계가 부각되는 시기를 풀이한다. 혼인·임신·자녀 수를 추정하지 않는다.",
  benefactors:"무엇을 알아보는 사람에게 도움을 받기 쉬운지, 어떤 관계에서 신뢰를 얻고 놓치는지, 인연이 넓어지는 후보 시기를 설명한다.",
  past:"인생의 계절. 확인된 대운에서 초년·중년·후반에 서로 다른 주제가 어떻게 이어지는지 설명한다. 이미 지난 구간과 앞으로 남은 구간을 구분한다. 지나온 경험이나 앞으로의 사건을 사실처럼 지어내지 않는다.",
  monthly:"현재 월부터 12개월의 변화를 비교해 기억할 흐름을 한 문단으로 소개한다. 세부 월별 해석을 복사하지 않는다.",
  closing:"미래의 정상. 첫 문단은 계산 근거로 드러나는 가까운 미래의 방향이다. 현재의 기질이 중년과 이후에 어떤 경험과 관계의 질로 깊어질지, 확인된 대운 근거에 따라 설명한다. 태어난 기운을 보완하는 태도와 상징을 하나 제안한다. 기운의 부재 자체를 약점으로 해석하거나 효능, 수명, 건강 결과를 말하지 않는다. 개인별 종합 이야기로 마무리한다.",
  chart:"밖에서 처음 마주하는 인상과 그 인상 뒤에 숨은 욕구를 해석한다.",
  elements:"혼자 결정할 때와 타인이 관여할 때 무엇이 달라지는지 보여준다.",
  personality:"속으로 인정받고 싶은 지점, 자존심이 상하는 계기, 화가 났을 때 드러나는 행동을 구체적으로 그린다.",
  strengths:"타고난 강점, 가까운 사람이 보는 모습, 스스로 인정하기 어려운 약점을 연결한다.",
  wealth:"재성, 식상과 비겁의 균형에서 수입이 들어오는 통로, 축적형과 기회형, 횡재 해석의 한계, 돈이 새기 쉬운 행동을 설명한다. 재물 후보의 대운과 세운을 구분하고 충·형 등이 겹치는 구간의 주의점을 설명한다.",
  career:"직장과 독립 환경에서 발휘하는 역량, 리더십·창업·동업의 편차, 일을 발견하는 감각, 능력을 쓰기 좋은 구체적인 직무 환경과 사회적 인정의 계산 시기를 연결한다.",
  love:"끌림에서 애정 표현, 질투와 자존심, 권태와 갈등으로 이어지는 반응을 살피고 배우자 인연과 어울리는 상대의 성향을 설명한다.",
  relationships:"가까워지는 방식, 갈등의 계기와 오래 남는 관계를 묘사한다.",
  lifestyle:"어떤 만남이나 관계에서 귀인에 해당하는 도움을 받아들이기 쉬운지, 어떤 관계에서는 기회를 놓치기 쉬운지 설명한다.",
  lifetime:"초년·중년·후반을 관통하는 주제의 변화와 반복되는 전환 양상을 설명한다. 실제 과거 사건은 전제하지 않는다.",
  decade:"빛나는 순간. 분야별 후보가 왜 눈에 띄는지 원국과 운의 관련 십성·합을 연결한다. 유리하게 볼 여지와 변화·마찰이 함께 보이는 이유를 구분한다. 고객에게는 해당 분야의 후보가 어떤 의미인지 설명한다. 후보가 없는 분야는 임의의 전성기를 만들지 않는다.",
  annual:"지금 서 있는 자리. 진행 중인 대운과 첫 두 절기 해(현재와 다음)의 세운을 중심으로 풀이한다. 재물·일·인연 가운데 두 해에서 특히 다른 주제가 있다면 대비한다.",
  planning:"계산 자료가 뒷받침하는 앞으로 3년·5년·10년 구간의 차이를 서술한다. 어느 분야가 달라지는지 구분한다.",
  advice:"이 고객에게만 남길 수 있는 문장을 쓴다. 가장 큰 강점, 돌아오기 쉬운 약점, 앞으로 다시 힘이 실리는 방향으로 마무리한다."
};

export function writingBrief(key, title) {
  if (premiumWriting[key]) return premiumWriting[key]+
    " 첫 문단은 이 장만의 핵심 결론 2~4문장이다. 이어서 독립된 관찰 3~5개를 각 '### 소제목'과 2~4문장으로 작성한다. 제목을 첫 문장에서 반복하지 않는다.";
  if (/^month\d+$/u.test(key)) return "해당 월의 흐름을 첫 문장에서 설명한다. 절입 전후가 둘 다 포함되면 두 흐름을 구별한다. 재물, 일과 사업, 애정, 인맥, 기회와 주의를 월별로 독립해서 풀어 쓴다.";
  if (/^year\d+$/u.test(key)) return "해당 해의 흐름을 첫 문장에서 설명한다. 원국·대운·세운이 맞물리는 그 해의 재물, 일·사업, 애정·가족, 인복, 변화와 기회, 주의를 각각 설명한다. followingCycle이 있으면 뒤이은 부분 구간의 다른 특징을 짚는다.";
  if (/^period\d+$/u.test(key)) return "해당 대운의 흐름을 첫 문장에서 설명한다. 재물, 성취, 인연, 변화 가운데 확인되는 기회와 힘이 부딪히는 영역을 대비한다.";
  return title;
}
