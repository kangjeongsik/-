// Customer reading derived from observed features only. The saved report is unchanged.
const topics={
  face:[
    {label:"버는 돈과 남는 돈",keys:["nose"],symbol:"옛 관상에서는 코를 돈이 드나드는 곳간에 비겼어요.",question:"그럼 곳간이 눈에 띄면, 안에 쌀이 가득하다는 뜻일까요?",answer:"곳간의 모양과 얼마나 잘 채워 두었는지는 다른 문제지요. 옛 풀이에서는 그래서 코끝과 콧방울을 나눠 봤습니다.",example:"이를테면 월급날엔 통장이 잠깐 부자가 됩니다. 카드값 나가는 날까지 부자여야 진짜 남는 거겠지요.",next:"재물이 들어오는 것과 내 손에 남는 것은 다르다는 이야기였습니다."},
    {label:"일을 맡는 것과 결정하는 것",keys:["cheeks","forehead"],symbol:"옛 관상에서 광대는 일을 움직일 때 쥔 권한에 비겼어요.",question:"같은 일을 맡았는데, 왜 어떤 때는 내 마음대로 할 수 있는 게 하나도 없을까요?",answer:"일을 맡는 것과 어디까지 정할 수 있는지는 다르니까요. 옛 풀이에서 말한 권한은 그 두 번째에 가깝습니다.",example:"가게에서 메뉴를 맡았어도 가격 하나 바꿀 때 매번 허락을 받아야 한다면, 일은 받았지만 열쇠는 못 받은 셈이지요.",next:"일이 버겁다면 일이 많아서인지, 직접 정할 수 있는 게 적어서인지 나눠 생각해 볼 만합니다."},
    {label:"눈치와 대화",keys:["eyes","lips","brows"],symbol:"옛 관상에서는 눈으로 살피고, 입으로 뜻을 전한다고 나눠 이야기했어요.",question:"상대 표정이 굳은 걸 봤어요. 그 순간, 마음까지 다 읽었다고 할 수 있을까요?",answer:"표정은 봤지만 이유는 아직 모르죠. 그다음은 눈의 일이 아니라 입의 일입니다.",example:"‘화났어?’ 하면 ‘아니’ 하고 끝날 수 있지요. ‘아까 내 말이 마음에 걸렸어?’ 묻는 편이 이야기를 열어 줍니다.",next:"눈으로 알아챈 것과 입으로 확인한 것, 그 사이에 오해가 줄어들 자리가 생깁니다."},
    {label:"오래 가는 생활의 바탕",keys:["chin"],symbol:"옛 관상에서는 턱을 생활의 끝자락을 받쳐 주는 바탕에 비겼어요.",question:"오래 가는 바탕이라면, 돈만 잘 모아 두면 될까요?",answer:"처음 이야기한 곳간도 필요하지만, 모아 둔 걸 편하게 쓸 시간과 함께 지낼 사람도 바탕이지요.",example:"달력에 일 약속만 빽빽하면, 정작 보고 싶던 사람은 다음 달에도 ‘나중에’ 만나게 되니까요.",next:"오늘 본 얼굴을 미래의 답안지보다, 지금 무엇을 챙기고 싶은지 떠올리는 그림으로 기억해 주세요."}
  ],
  palm:[
    {label:"일과 인정은 따로 온다",keys:["fate","sun"],symbol:"옛 손금 풀이에서 손 가운데 세로 주름은 일의 흐름, 약지 아래 주름은 그 일이 알려지는 모습에 비겼어요.",question:"일을 잘해 내는 것과, 누가 그 일을 알아주는 건 같은 걸까요?",answer:"다른 일이죠. 예를 들어 일을 고친 사람과 회의에서 그 일을 발표한 사람이 다르면 기억에 남는 이름도 달라집니다.",example:"잘한 일이 있다면 자랑부터 할 필요는 없어요. ‘이번에 손님 대기 시간을 줄였어요’처럼 달라진 점 하나만 말해도 충분하지요.",next:"무엇을 해냈는지와 그게 누구에게 전해졌는지를 따로 볼 만합니다."},
    {label:"같이 출발해도 길은 달라진다",keys:["crossings","head","life"],symbol:"옛 손금 풀이에서는 두 주름이 붙어서 시작하는지, 떨어져 시작하는지 나눠 살폈어요.",question:"출발이 비슷하다고 도착하는 곳도 같을까요?",answer:"꼭 그렇진 않지요. 주름을 볼 때도 시작한 자리와 그 뒤로 가는 방향은 따로 살핍니다.",example:"안정적인 일이 좋아서 시작했는데, 막상 해 보니 사람을 만나 설명하는 일이 더 재미있을 수 있잖아요. 첫 선택이 틀렸다는 뜻은 아니지요.",next:"처음 고른 이유와 지금 계속하는 이유가 같은지 한번 떠올려 보세요."},
    {label:"마음이 맞는 것과 생활을 맞추는 것",keys:["heart"],symbol:"옛 손금 풀이에서는 손가락 아래를 가로지르는 감정선을 애정과 인연에 비겼어요.",question:"마음이 맞으면 같이 사는 일도 저절로 맞춰질까요?",answer:"결혼식은 하루지만 설거지는 매일이죠. 처음 마음이 맞는 것과 매일 한 가지씩 맞춰 가는 건 다른 일입니다.",example:"‘왜 나만 해?’ 대신 ‘오늘은 네가 씻고 내가 닦을까?’라고 하면, 해명보다 해결부터 시작할 수 있지요.",next:"마음을 증명하라고 묻기보다, 오늘 같이 할 일 하나를 이야기해 보는 겁니다."}
  ]
};
const words=[
  [/콧대의 가운데가/gu,"콧대가"],[/발제/gu,"머리카락이 시작되는 선"],[/미간 중심/gu,"눈썹 사이 가운데"],
  [/사진상/gu,"사진에서"],[/치켜 올라가지 않습니다/gu,"많이 올라가 있지는 않네요"],
  [/닫힙니다/gu,"이어집니다"],[/경계/gu,"끝선"],[/윤곽/gu,"바깥선"],[/정면상/gu,"정면에서"]
];
function plain(text){
  let value=text.trim();
  for(const [pattern,replacement] of words)value=value.replace(pattern,replacement);
  const first=value.match(/^.+?(?:[.!?。](?=\s|$)|$)/u)?.[0]??value;
  return first.replace(/보입니다[.]?$/u,"보이네요.").replace(/있습니다[.]?$/u,"있네요.");
}
const uncertain=/미확인|판단하기 어렵|확인하기 어렵|구분하기 어렵|잘 보이지 않|가려져|확인할 수 없/u;
export function photoPlainReading(kind,sections){
  const byKey=new Map((Array.isArray(sections)?sections:[]).filter(s=>s?.visibility==="visible"&&
    typeof s.observation==="string"&&s.observation.trim()&&!uncertain.test(s.observation)).map(s=>[s.key,s.observation]));
  return (topics[kind]??[]).flatMap(topic=>{
    const evidence=topic.keys.filter(key=>byKey.has(key)).map(key=>({key,text:plain(byKey.get(key))}));
    if(!evidence.length)return [];
    // A missing neighbouring region does not become a finding.
    let symbol=topic.symbol;
    if(kind==="face"&&topic.keys[0]==="cheeks"&&!byKey.has("cheeks"))
      symbol="옛 관상에서는 이마를 일을 시작할 때 만나는 환경에 비겨 읽었어요. 환경이 일을 맡을 기회라면, 권한은 그 일을 어떻게 해 나갈 수 있느냐에 더 가깝지요.";
    if(kind==="palm"&&topic.keys[0]==="fate"&&evidence.length===1)
      symbol=evidence[0].key==="fate"?"옛 손금 풀이에서는 손 가운데 세로 주름을 일의 흐름에 비겼어요.":"옛 손금 풀이에서는 약지 아래 주름을 그 일이 알려지는 모습에 비겼어요.";
    return [{...topic,symbol,evidence}];
  });
}

export function photoPlainStory(kind,sections,hasFilmGreeting=false){
  const topics=photoPlainReading(kind,sections);
  if(!topics.length)return null;
  const scenes=topics.flatMap((topic,i)=>{
    const first=topic.evidence[0].key;
    const focus=(key,text)=>key==="nose"&&/코끝/u.test(text)?["noseTip"]:[key];
    const scene=(anchor,text,pause,stageFocus=focus(anchor,text))=>({
      anchor,label:topic.label,text,pause,stageFocus,rate:.93
    });
    return [
      ...topic.evidence.slice(0,2).map(({key,text},j)=>scene(key,
        j===0?(i===0?"그럼, 먼저 눈에 들어온 곳부터 볼까요? ":"이번에는 이쪽을 볼까요? ")+text:text,650)),
      scene(first,topic.symbol,800),scene(first,topic.question,1600),scene(first,topic.answer,900),
      scene(first,topic.example,1000),scene(first,topic.next,1550)
    ];
  });
  return {version:3,title:kind==="face"?"운명의 거울":"손금의 비밀",
    ...(hasFilmGreeting?{welcome:[]}:{}),scenes};
}
