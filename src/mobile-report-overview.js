const labels={money:"재물운",business:"사업운",work:"직장운",love:"애정운",people:"인간관계운",life:"건강·생활운"};

export function overviewRows(overview){
  if(!overview)return [];
  const {timeFlow,domains}=overview;
  const luck=[["색상",overview.color],["숫자",overview.number],["시간",overview.hour],["방향",overview.direction],
    ["아이템",overview.item]].filter(([,value])=>value!=null).map(([key,value])=>key+" "+value);
  return [
    ["핵심 메시지",[overview.verdict,overview.hook].filter(Boolean).join(" · ")],
    ["키워드",overview.keywords?.join(" · ")],
    ["오전",timeFlow?.morning],["오후",timeFlow?.afternoon],["저녁",timeFlow?.evening],
    ...Object.entries(domains??{}).map(([key,value])=>[labels[key]??key,value.line]),
    ["기대해 볼 흐름",overview.opportunity],["조심하면 좋은 부분",overview.caution],
    ["오늘의 행운 표식",luck.join(" · ")],["기억할 한마디",overview.closing??overview.message]
  ].filter(([,value])=>value);
}
