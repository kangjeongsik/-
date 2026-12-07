export const voices = [
  {id:"bomi",label:"보미 · 따뜻하고 차분한 목소리"},
  {id:"chungman",label:"충만 · 부드럽고 여운이 있는 목소리"},
  {id:"dahye",label:"다혜 · 또렷하고 안정적인 목소리"}
];

export const guidance = {
  "tarot": "어서 오세요. 당신의 마음이 이곳에 닿은 데에는 어떤 이야기가 숨어 있을까요? 지금부터 카드에 담긴 메시지를 함께 만나보겠습니다.",
  "welcome": "어서 오세요. 운명의 문에 오신 것을 환영합니다. 지금 당신에게 필요한 이야기를 함께 찾아볼까요?",
  "topics": "지금 당신의 마음을 가장 많이 채우고 있는 것은 무엇인가요? 가장 궁금한 이야기를 선택해 주세요.",
  "cards": "잠시 마음을 가라앉히고, 당신의 질문을 떠올려 보세요. 그리고 마음이 이끄는 세 장의 카드를 선택해 주세요.",
  "reveal": "첫 번째 카드는 지나온 시간의 이야기를, 두 번째 카드는 지금 당신의 모습을, 마지막 카드는 앞으로 나아갈 방향에 대한 메시지를 담고 있습니다.",
  "tarotWait": "당신이 선택한 세 장의 카드가 하나의 이야기로 이어지고 있습니다. 잠시만 기다려 주세요.",
  "tarotResult": "이제 당신을 위한 이야기가 준비되었습니다. 카드가 전하는 메시지를 천천히 만나보세요.",
  "saju": "오늘 하루, 어떤 선택이 당신에게 힘이 되어 줄까요? 태어난 날의 기운과 오늘의 흐름을 함께 살펴보겠습니다.",
  "sajuWait": "오늘의 흐름을 살피고 있습니다. 당신의 일상에 도움이 될 작은 선택을 정리해 드릴게요.",
  "sajuResult": "오늘의 이야기가 준비되었습니다. 하루의 흐름과 지금 실천할 수 있는 작은 선택을 만나보세요.",
  "premium": "태어난 순간부터 이어진 삶의 흐름을 돌아봅니다. 당신이 가진 힘과 앞으로 살펴볼 가능성을 한 권에 담겠습니다.",
  "premiumWait": "태어난 순간의 기록을 차분히 펼치고 있습니다. 당신의 기질과 삶의 흐름을 한 장씩 정리하고 있어요.",
  "premiumResult": "당신의 운명서가 준비되었습니다. 가장 궁금한 장부터 천천히 펼쳐 보세요.",
  "couple": "두 분의 인연을 살펴보겠습니다. 서로에게 익숙한 점과 아직 발견하지 못한 차이를 함께 만나보세요.",
  "coupleWait": "두 분의 원국에서 서로 닮은 점과 보완할 수 있는 지점을 살피고 있습니다.",
  "coupleResult": "두 사람의 이야기가 준비되었습니다. 서로를 이해하는 데 도움이 될 대목을 함께 읽어 보세요.",
  "pay": "선택하신 상담과 금액을 확인해 주세요. 준비되시면 화면의 안내에 따라 다음 단계로 이동하실 수 있습니다.",
  "qr": "휴대폰 카메라로 화면의 코드를 비추면 오늘의 이야기를 간직하실 수 있습니다.",
  "finish": "오늘의 이야기가 당신의 내일에 작은 용기가 되기를 바랍니다. 당신의 모든 순간을 응원합니다."
};

export function guidanceClip(voice, cue){
  const id=voices.some(option=>option.id===voice)?voice:voices[0].id;
  return Object.hasOwn(guidance,cue)?`/fortune-voice/${id}/${cue}.mp3`:null;
}

export function guidanceForScreen(screen,kind){
  switch(screen){
    case "home": return "welcome";
    case "input": return kind;
    case "tarotTopics": return "topics";
    case "pay": return "pay";
    case "tarotReveal": return "reveal";
    case "loading": return kind&&`${kind}Wait`;
    case "result": return kind&&`${kind}Result`;
    default: return null;
  }
}
