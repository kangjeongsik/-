export const annualWaitingClips=Object.freeze([
  {id:"waiting-story",file:"waiting-story-long"},
  {id:"m03",file:"m03"},
  {id:"m06",file:"m06"},
  {id:"m11",file:"m11"}
]);

// Editorial beats are not estimates of AI progress.
export const annualWaitBeatTimes=Object.freeze([0,7500,15000,24000,33000,55000,68000]);
export function annualWaitBeat(year,index,opening,failed=false,early=false,complete=false){
  if(failed)return {tag:"분석을 멈췄어요",title:"풀이를 끝까지 불러오지 못했어요.",detail:"같은 접수에서 이어서 받으실 수 있어요."};
  if(early&&opening)return {tag:"먼저 읽는 요약",title:"한 해의 첫 풀이가 도착했어요.",
    detail:complete?"전체 풀이가 준비됐어요. 곧 본편이 시작됩니다.":"전체 풀이를 작성하고 있어요. 준비되면 본편이 자동으로 시작됩니다.",preview:opening};
  if(index>=annualWaitBeatTimes.length-1)return {
    tag:"분석이 진행 중이에요",title:opening?"한 해의 첫 문장을 찾았어요.":"상담 작성에 시간이 더 걸리고 있어요.",
    detail:"아직 완성된 풀이를 받지 못했어요. 준비되는 대로 자동으로 이어집니다.",preview:opening
  };
  const beats=[
    ["프롤로그","빛이 새어 나오는 문","문 너머로 "+year+"년의 첫 풍경이 펼쳐집니다."],
    ["한 해의 시작","눈 위의 첫 발자국","아직 아무도 걷지 않은 눈길에 첫 발자국이 남습니다."],
    ["계절의 전환","바람이 바뀌는 자리","벚꽃길을 지나자 바다가 펼쳐집니다."],
    ["풍경의 전환","파도 너머로","높은 파도를 지나면 고요한 들판이 나타납니다."],
    ["다음 장면을 기다리며","계절은 같은 자리에서 멈추지 않아요","한겨울의 불빛을 지나 다시 봄길로 이어집니다."],
    ["상담 준비 중","풀이를 작성하고 있어요.","잠시만 기다려 주세요."]
  ];
  const [tag,title,detail]=beats[Math.min(beats.length-1,Math.max(0,index))];
  return {tag,title,detail};
}
