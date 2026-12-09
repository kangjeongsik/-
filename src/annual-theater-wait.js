export const annualWaitingClips=Object.freeze([
  {id:"waiting-story",file:"waiting-story-long"},
  {id:"m03",file:"m03"},
  {id:"m06",file:"m06"},
  {id:"m11",file:"m11"}
]);

// Editorial beats are not estimates of AI progress.
export const annualWaitBeatTimes=Object.freeze([0,7500,15000,24000,33000,55000,68000]);
export function annualWaitBeat(year,index,opening,failed=false){
  if(failed)return {tag:"분석을 멈췄어요",title:"풀이를 끝까지 불러오지 못했어요.",detail:"같은 접수에서 이어서 받으실 수 있어요."};
  if(index>=annualWaitBeatTimes.length-1)return {
    tag:"분석이 진행 중이에요",title:opening?"한 해의 첫 문장을 찾았어요.":"상담 작성에 시간이 더 걸리고 있어요.",
    detail:"아직 완성된 풀이를 받지 못했어요. 준비되는 대로 자동으로 이어집니다.",preview:opening
  };
  const beats=[
    ["프롤로그","빛이 새어 나오는 문","문 너머에는 "+year+"년이 펼쳐집니다. 먼 훗날보다 먼저, 한 해의 첫 풍경부터 만나볼까요?"],
    ["한 해의 시작","눈 위의 첫 발자국","아무도 걷지 않은 길이라면, 올해 가장 먼저 내디디고 싶은 한 걸음은 무엇인가요?"],
    ["계절의 전환","바람이 바뀌는 자리","벚꽃길을 지나 바다가 열립니다. 새로 시작할 일과 조금 더 기다릴 일을 떠올려 보세요."],
    ["한 해의 갈림길","속도를 늦춰야 보이는 것","높은 파도를 지나면 들판이 나타납니다. 가장 빠른 길보다 오래 걸어갈 수 있는 쪽은 어디일까요?"],
    ["다음 장면을 기다리며","계절은 같은 자리에서 멈추지 않아요","한겨울의 불빛을 지나 다시 봄길로 이어집니다. 상담에서는 열두 달 중 기억할 달부터 들려드려요."],
    ["풀이를 준비하고 있어요","완성되면 당신의 이야기가 이어집니다.","직접 듣고 싶은 이야기 하나를 떠올려 보세요. 나머지 월별 풀이는 마지막에 QR로 받을 수 있어요."]
  ];
  const [tag,title,detail]=beats[Math.min(beats.length-1,Math.max(0,index))];
  return {tag,title,detail};
}
