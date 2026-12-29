import {faceLifeContext} from "./face-life-context.js";
import {mirrorChapters,mirrorTopics} from "./face-mirror-copy.js";
import {faceObservationExemplars} from "./face-observation-exemplars.js";
import {faceModelStory} from "./face-model-story.js";
import {sourcedFaceVoiceSceneLimit} from "./sourced-face-consultation.js";

const edition="mirror-v1";
const flow="observation-first-v2";
const playNotice="관상은 전통의 상징을 즐기는 이야기예요. 얼굴로 실제 성격이나 앞날을 판단할 수 없어요.";
const previousFlow="symbol-first-v1";
const count=value=>Array.from(value).length;
// Keep the symbol, checked observation, interpretation and invitation separate.
// Only a verified rule may select a matched historical interpretation.
const symbols={
  forehead:"이마는 옛 관상에서 인생의 첫 장, 초년을 뜻해요.",
  browCenter:"미간은 옛 관상에서 여러 풀이가 만나는 자리, 명궁이에요.",
  brows:"눈썹은 옛 관상에서 형제자매의 인연을 그리는 선이에요.",
  eyes:"눈매로 옛사람들은 벼슬, 곧 여럿 사이에서 맡는 자리를 이야기했어요.",
  nose:"코는 전통 관상에서 재물운을 뜻하는 재백궁이에요. 이 사진의 코는 어떻게 풀이할까요?",
  chin:"턱은 옛 관상에서 인생의 뒷날을 받쳐 주는 자리예요."
};
const matched={
  forehead:{"roomy-forehead":[
    "가로와 세로가 함께 넉넉한 이마를 옛사람들은 초년에 여러 길이 열리는 모습에 빗댔어요. 여기서 재밌는 건 길이 하나가 아니라는 거예요. 처음 잘했던 일이 평생 하고 싶은 일과 꼭 같지는 않거든요.",
    "다음에는 늘 하던 일 옆에서 제일 궁금했던 역할을 딱 하루만 바꿔 맡아 보세요."
  ]},
  eyes:{"long-clear-eyes":[
    "가로로 긴 눈과 또렷한 경계, 이 둘이 만날 때 옛 관상에선 책임 있는 자리를 떠올렸어요. 그런데 직함을 가리고도 그 자리를 알아보는 방법이 있어요. 의견이 팽팽할 때 다들 누구 쪽을 돌아보는지 보는 거죠.",
    "그 시선이 내게 온다면 이렇게 물어보세요. “우리 둘 다 절대 놓치고 싶지 않은 게 뭐예요?”"
  ]},
  brows:{
    "brows-past-eye-corners":[
      "눈꼬리를 넘어 이어진 눈썹을 옛사람들은 서로 힘이 되는 인연에 빗댔어요. 어디까지 손을 뻗어 주느냐는 얘기죠. 때로는 대신 해주는 것보다, 상대가 혼자 해낼 때까지 옆을 지켜 주는 게 더 어려워요.",
      "다음에 부탁을 받으면 “내가 맡을까, 네 옆에서 같이 해 볼까?” 하고 먼저 물어보세요."
    ],
    "crescent-brows":[
      "고르게 휜 눈썹에서 옛 관상은 형제자매가 화목한 모습을 그렸어요. 부드럽게 휜 선처럼 관계에도 방향을 바꿀 틈이 있죠. 사이가 좋다는 게 매번 같은 생각을 한다는 뜻은 아니니까요.",
      "서운한 말이 들리면 바로 답하기 전에 “내가 이렇게 들었는데, 맞아?” 하고 되물어 보세요."
    ]
  },
  nose:{
    "full-nose-openings":[
      "전통 관상에선 곧고 높은 콧대와 도톰한 코끝을 재물이 들어오는 상징으로 읽었어요. 반면 위로 향한 코끝 아래쪽은 번 돈을 남기는 데 더 신경 쓰는 쪽으로 봤죠. 돈이 들어오는 흐름과 손에 남는 흐름을 따로 읽는 거예요.",
      "노후에 남길 몫을 먼저 떼어 두고, 남은 돈으로 한 달 지출 계획을 세워보세요."
    ],
    "full-straight-nose":[
      "전통 관상에서는 곧고 높은 콧대에 도톰한 코끝이 더해진 모습을 넉넉한 곳간에 빗댔어요. 큰돈이 한 번에 들어온다는 예고보다, 들어온 재물을 차곡차곡 쌓아 가는 쪽의 풀이예요.",
      "지난달 가장 많이 들어온 돈 중 오늘까지 남은 몫을 한번 찾아보세요."
    ],
    "upturned-nostrils":[
      "전통 관상에서는 코끝 아래쪽이 위로 향한 모습을 열린 곳간에 빗댔어요. 수입이 적다는 뜻이 아니라, 들어온 몫이 어디에 쓰이는지 살펴보고 남기는 데 더 신경 쓰라는 풀이예요.",
      "이번 달 자동 결제 중에 오늘 처음 본다면 다시 신청하지 않을 것 하나를 찾아보세요."
    ]
  },
  chin:{"round-full-chin":[
    "둥근 턱끝에 아래턱의 도톰함이 더해지면, 옛사람들은 훗날에도 서로 기댈 사람이 있는 장면을 그렸어요. 늘 누군가를 챙기던 사람이 하루쯤 쉬어도 빈자리를 채워 줄 사람이 있다는 뜻으로 읽어 볼게요.",
    "평소 혼자 도맡던 일 하나에 “다음엔 우리 번갈아 해 볼까?” 하고 제안해 보세요."
  ]}
};
// Modern metaphors for individual cues, not claims that a full rule matched.
const detailsByCue={
  forehead:{"covered-curve":[
    "머리카락에 가린 이마의 높이까지 짐작하지는 않을게요. 보이는 곡선을 따라 첫 장을 넘겨 보면, 초년이 꼭 어린 시절만은 아니에요. 어제까지 능숙했던 사람도 새 일을 시작하는 날엔 다시 첫날을 맞으니까요.",
    "새로운 일을 시작할 때 “첫 주가 끝나면 나 혼자 뭘 해 보고 싶지?” 하고 한 가지를 골라 보세요."
  ]},
  eyes:{long:[
    "옛 벼슬 풀이에는 길이뿐 아니라 눈의 맑은 경계도 필요해요. 여기서는 가로로 뻗은 선만 따라가 볼게요. 길게 놓인 식탁에서 양 끝의 말을 다 들은 사람은, 두 사람이 사실 같은 걸 원한다는 걸 먼저 알아차릴 수 있죠.",
    "말이 엇갈릴 때 “잠깐, 둘 다 이걸 원한 거 아니야?” 하고 같은 마음부터 짚어 보세요."
  ]},
  browCenter:{narrow:[
    "가까이 놓인 양쪽 끝을 보니, 귀인이 꼭 멀리서 찾아와야 할까 싶어요. 이 간격으로 누가 도와줄지 맞힐 순 없지만, 늘 곁에 있어서 오히려 부탁하기 어려웠던 한 사람은 떠올릴 수 있죠.",
    "그 사람에게 “답은 안 줘도 돼. 딱 오 분만 내 얘기 들어줄래?” 하고 물어보세요."
  ],"clear-gap":[
    "이 여백만으로 귀인이 나타날지는 알 수 없어요. 대신 여러 풀이가 모이는 이 빈자리를, 내 생각 말고도 다른 답이 들어올 틈으로 읽어 볼게요. 내 편만 들어주는 사람보다 놓친 걸 짚어 주는 한 사람이 떠오르지 않나요?",
    "그 사람에게 “내 생각에서 딱 한 군데만 고친다면 어디야?” 하고 물어보세요."
  ]},
  nose:{bridge:[
    "곧은 콧등 하나로 곳간이 얼마나 찰지는 몰라요. 옛 관상은 높이와 코끝까지 함께 봤거든요. 이 선을 돈이 오가는 길로 상상해 보세요. 한 번 들어온 돈이 매달 나갈 약속으로 바뀌는 순간, 다음 달의 여유가 달라져요.",
    "최근 새로 생긴 고정비 하나를 열두 달치로 바꿔 보세요. 그래도 같은 선택을 할까요?"
  ]},
  chin:{"rounded-soft":[
    "둥글게 이어진 턱선을 따라 뒷날을 그려 볼까요? 둥근 선에서 끝을 찾기 어렵듯이, 오래가는 인연에는 일이 끝나도 대화가 이어지는 순간이 있어요. 볼일이 사라지고도 목소리가 궁금한 사람이 있나요?",
    "그 사람에게 오늘은 용건 없이 딱 한 줄만 보내 보세요. “별일 없지? 오늘 문득 네 목소리가 듣고 싶었어.”"
  ],rounded:[
    "둥근 턱끝 하나로 말년의 복을 점치지는 않아요. 이 둥근 선을 다시 돌아오는 계절로 읽어 볼게요. 나이 들어서도 기다려지는 날은 큰 기념일보다 해마다 누군가와 함께하던 평범한 하루일지도 몰라요.",
    "다음 계절에도 같이 하고 싶은 작은 약속 하나를 달력에 남겨 보세요."
  ]}
};
const uncertainReading={
  nose:"사진에서 확실한 부분만으로는 옛 관상이 보던 코의 여러 조건을 함께 확인하기 어려워요. 재물운 대신 곳간의 비유만 빌릴게요. 들어온 몫과 나중까지 남은 몫 사이에는, 기억도 못 한 작은 지출이 숨어 있기도 해요.",
  brows:"눈썹 끝이 닿는 위치가 분명하지 않으면 길이에 얽힌 풀이는 잠시 접어 둘게요. 형제자매라는 상징에서 빌려 올 건 가까운 사이일수록 서로의 마음을 다 안다고 여기기 쉽다는 점이에요."
};
const invitations={
  forehead:"처음 맡는 일이라면 “여기서 제가 직접 해 볼 부분은 어디예요?”라고 물어보세요.",
  browCenter:"“어디서부터 막혔는지 여기 한 줄만 같이 봐줄래?” 이렇게 부탁의 크기를 줄여 보세요.",
  brows:"다음에 고민을 들으면 “내가 들어줄까, 같이 방법을 찾아볼까?” 하고 먼저 물어보세요.",
  eyes:"의견이 갈리면 두 사람이 각자 꼭 지키고 싶은 것 하나씩만 나란히 적어 보세요.",
  nose:"지난달 결제 중에 까맣게 잊고 있던 금액 하나를 찾아보세요.",
  chin:"오래 함께하고 싶은 사람과 다음 달에도 지킬 수 있는 작은 약속을 잡아 보세요."
};
// Brief readings also cover observations that did not match a named case.
// No extra role, wealth or character claim is invented from a single cue.
const limitedReading={
  forehead:"보이는 부분만으로 초년의 길흉을 가르진 않아요. 인생의 첫 장은 새로 배우는 날에도 열리니까요.",
  browCenter:"이 모습 하나로 귀인을 고를 수는 없죠. 명궁에 여러 풀이가 모이듯, 뜻밖의 질문 하나가 내 생각을 넓혀 주기도 해요.",
  brows:"보이는 선만으로 친한 사이라고 정할 수는 없어요. 인연을 잇는다는 건 서로 필요한 걸 묻는 일이기도 해요.",
  eyes:"이 모습만으로 옛 벼슬 풀이를 붙이긴 어려워요. 직함보다 의견이 갈릴 때 실제로 맡았던 역할을 떠올려 볼게요.",
  nose:"이 단서만으로 재물운을 읽기는 어려워요. 곳간에서 중요한 건 들어온 몫과 남은 몫의 차이예요.",
  chin:"보이는 윤곽만으로 노후를 점치진 않아요. 뒷날의 복을 시간이 흘러도 함께하고 싶은 사람으로 읽어 볼게요."
};
const briefAction={
  forehead:"처음 배울 일 하나를 골라 보세요.",
  browCenter:"막힌 곳 하나만 짚어 물어보세요.",
  brows:"듣길 바라는지 먼저 물어보세요.",
  eyes:"둘 다 바라는 걸 한 줄로 적어 보세요.",
  nose:"지난달에 남은 몫을 확인해 보세요.",
  chin:"다시 만날 날 하나를 잡아 보세요."
};
const companion={
  intro:"“그냥 내가 할게.” 이 말, 입 밖으로는 참 쉽게 나오죠. 그런데 그 뒤에 “왜 매번 나만 하지?”라는 생각이 따라온다면, 오늘 이야기를 한번 들어 보세요.",
  headline:"내가 꼭 필요한 순간이 아니어도, 곁에 남아 있으면 좋은 사람을 떠올려 보세요.",
  close:"처음에 “그냥 내가 할게”라는 말로 시작했죠. 오늘은 그 말을 딱 한 번만 바꿔 보세요. “우리 같이 할까?” 일은 조금 가벼워지고, 내 곁에 누가 있는지도 보이기 시작할 거예요."
};
const discovery={
  intro:"“나도 한 번 해볼래.” 요즘 이 말이 나올 만큼 마음이 끌린 게 있나요? 아직 모르겠다면 오늘 이야기를 들으며 한 장면을 골라 보세요.",
  headline:"잘했는지보다 끝나고도 다시 해보고 싶었는지 떠올려 보세요.",
  close:"처음에 해보고 싶은 게 있느냐고 물었죠. 한 가지라도 떠올랐다면 오늘 가까운 사람에게 이렇게 말해 보세요. “다음엔 나도 같이 해볼래.”"
};
function uncertain(g){
  return g.disputed||g.tentative||g.readingCertainty==="leaning";
}
const exemplarsByRule={
  "roomy-forehead":"wide-high","brows-past-eye-corners":"past","crescent-brows":"crescent",
  "long-clear-eyes":"long-clear","full-nose-openings":"full-nose-openings","full-straight-nose":"store",
  "upturned-nostrils":"watch","round-full-chin":"round-full"
};
export function selectFaceObservationExemplar(g){
  if(uncertain(g)||!g.observation?.trim())return null;
  const normalizedCase=g.region==="browCenter"&&g.observation==="두 눈썹의 안쪽 끝이 서로 가까워 보여요."?"narrow":
    g.region==="eyes"&&g.observation==="두 눈은 옆으로 길고, 눈꼬리가 크게 올라가거나 내려가지 않았어요."?"long":null;
  return faceObservationExemplars[g.region]?.[exemplarsByRule[g.rule]??g.caseId??normalizedCase]??null;
}
function chapter(g,adult,young){
  const key=g.region;
  const provisional=uncertain(g);
  // The speech normalizer also produces these two exact, checked phrasings.
  const cueId=g.caseId??(g.observation==="두 눈썹의 안쪽 끝이 서로 가까워 보여요."?"narrow":
    g.observation==="두 눈은 옆으로 길고, 눈꼬리가 크게 올라가거나 내려가지 않았어요."?"long":null);
  const cue=provisional?null:selectFaceObservationExemplar(g)??matched[key]?.[g.rule]??detailsByCue[key]?.[cueId];
  // Keep the existing verified interpretation for the remaining classified
  // cases. Never substitute an illustration for a missing interpretation.
  const interpretation=young&&g.rule==="full-nose-openings"?limitedReading.nose:provisional?uncertainReading[key]:
    (!young?cue?.[0]:null)??(g.interpretation||g.context);
  const reading=interpretation&&interpretation!==g.meaning&&count(interpretation)<=sourcedFaceVoiceSceneLimit?
    interpretation:limitedReading[key];
  const action=young?g.practice:provisional?null:cue?.[1]??(g.caseId||g.rule||g.readingAngle?g.practice:null);
  const practice=action&&count(action)<=90?action:invitations[key];
  const featured=key==="eyes"?g.rule==="long-clear-eyes":
    g.caseId&&g.caseId===({forehead:"covered-curve",browCenter:"clear-gap",chin:"rounded-soft"})[key];
  const extra=featured&&cue&&!young&&(adult||key!=="eyes")?mirrorChapters[key]:null;
  return {meaning:symbols[key],interpretation:reading,practice,
    detail:extra?[extra.detail,extra.extra].join("\n\n"):null};
}
function topics(cards,groups,adult,life){
  const nose=groups.find(g=>g.region==="nose"&&!uncertain(g));
  const career=groups.some(g=>g.rule==="long-clear-eyes"&&!uncertain(g));
  return cards.filter(c=>c.topicAnswer).map(c=>{
    const key=c.id.replace("face-answer-","");
    const entry=adult&&mirrorTopics[key];
    if(!entry){
      const extra={
        work:"가장 최근에 시간 가는 줄 몰랐던 순간을 떠올리세요. 그때 만들고 있었나요, 설명하고 있었나요, 아니면 누군가와 생각을 맞추고 있었나요?",
        money:"같은 값이라도 딱 하루 신났던 것과 지금까지 잘 쓰는 게 다를 수 있죠. 다음에 고를 때는 오래 두고 잘 쓴 게 무엇인지부터 떠올려 보세요.",
        later:"한참 뒤에도 해 보고 싶은 일을 오늘 십 분만 해 본다면 어떤 걸 고를까요?",
        business:"여럿이 함께 움직이는 날이라면 “이건 내가 챙길게. 너는 뭘 맡고 싶어?”라고 물어보세요."
      }[key];
      if(key==="work"&&cards.some(card=>card.id==="face-answer-business"))return {...c,title:"함께할 때 어떤 역할이 즐거울까?",interpretation:"무엇을 할지 정하는 날과 직접 해 보는 날, 어느 쪽이 더 기다려지나요? 계획을 짜는 즐거움과 손으로 완성하는 즐거움은 다를 수 있어요.\n\n"+extra};
      if(key==="business")return {...c,title:"함께하는 일을 이끈다면?",interpretation:"함께하는 사람이 스스로 정할 수 있는 일이 하나도 없다면, 모든 질문은 결국 한 사람에게 모이겠죠. 내 손을 덜어 줄 사람을 찾기 전에 다른 사람에게 선택할 기회를 줬는지 돌아보세요.\n\n"+extra};
      return extra?{...c,interpretation:c.interpretation+"\n\n"+extra}:c;
    }
    let first=entry.first,second=entry.second;
    if(key==="money"&&nose?.rule==="full-nose-openings"){
      first=matched.nose["full-nose-openings"][0];
      second=matched.nose["full-nose-openings"][1];
    }else if(key==="money"&&nose){
      first="전통에서 재백궁이라 부른 코에는 재물을 담는 곳간 이야기가 따라와요. 모양이 앞으로 모을 돈을 정해 주지는 않아요. 곳간이 가득 찬 날보다 한 계절이 지나고도 얼마나 남았는지를 생각해 보세요.";
    }
    if(key==="work"&&!career){
      first=c.interpretation;
      second="지금 하는 일에서 누가 시키지 않아도 손이 먼저 가는 부분이 있나요? 다음 업무를 고를 때 그 일을 실제로 얼마나 자주 할 수 있는지, 먼저 해 본 사람에게 물어보세요.";
    }
    return {...c,title:entry.title,interpretation:first+"\n\n"+(life?.topic[key]??second)};
  });
}

export function mirrorReading(source,audience,stage,{angleLimited=false}={}){
  const {groups,digest,plan}=source;
  const adult=audience==="adult",young=audience==="child"||audience==="teen";
  const story=(adult||audience==="teen")?faceModelStory(groups.filter(g=>!uncertain(g)),audience):null;
  const life=adult?faceLifeContext(stage):null;
  const baseArc=story&&story.id!=="align"?
    {intro:story.focus+" "+story.open,headline:story.focus,close:story.end}:
    young?discovery:companion;
  const arc=life?{intro:baseArc.intro+" "+life.arc.intro,headline:life.arc.headline,close:life.arc.close}:baseArc;
  if(groups.some(g=>!Object.hasOwn(symbols,g.region)))return source;
  const scenes=[],cards=[],details=[];
  function say(anchor,label,text,focus=true){
    let line="";
    function emit(){
      if(line)scenes.push({anchor,label,text:line,stageFocus:anchor&&focus?[anchor]:[],paragraph:true,rate:.96,pause:570});
      line="";
    }
    for(const sentence of text.replace(/\s+/gu," ").trim().split(/(?<=[.!?])\s+/u)){
      if(count(line+" "+sentence)>sourcedFaceVoiceSceneLimit)emit();
      // Spoken normalization can expand one verified sentence beyond the clip limit.
      if(count(sentence)>sourcedFaceVoiceSceneLimit){
        for(const word of sentence.split(" ")){
          if(line&&count(line+" "+word)>sourcedFaceVoiceSceneLimit)emit();
          line+=(line?" ":"")+word;
        }
      }else line+=(line?" ":"")+sentence;
    }
    emit();
  }
  const chapters=groups.map(g=>chapter(g,adult,young));
  function assemble(compact){
    scenes.length=cards.length=details.length=0;
    const start=[compact?life?.arc.intro:arc.intro,playNotice].filter(Boolean).join(" ");
    say(groups[0].region,"오늘 거울에서 찾을 한마디",angleLimited?"사진 각도 때문에 또렷이 보이는 부위만 살펴볼게요. 정면 모양은 짐작하지 않아요. "+start:start,false);
    for(const [i,g] of groups.entries()){
      const {meaning,detail}=chapters[i];
      const combined=!young&&!uncertain(g)&&g.rule==="full-nose-openings";
      const interpretation=compact&&combined?
        "곧고 높은 콧대와 도톰한 코끝은 재물이 들어오는 상징으로, 위로 향한 코끝 아래는 번 돈을 남기는 데 신경 쓰는 상징으로 읽어요.":
        compact&&!young&&selectFaceObservationExemplar(g)?
        selectFaceObservationExemplar(g)[0].split(/(?<=[.!?])\s+/u)[0]:
        compact?limitedReading[g.region]:chapters[i].interpretation;
      const practice=life?.action[g.region]??(compact&&!combined&&!selectFaceObservationExemplar(g)?briefAction[g.region]:chapters[i].practice);
      // One continuous shot for the symbol and visible evidence, then a full
      // beat for the meaning and exactly one short application to close.
      say(g.region,g.title,g.observation+" "+meaning);
      if(compact)say(g.region,g.title,interpretation+" "+practice);
      else{
        say(g.region,g.title,interpretation);
        say(g.region,g.title,practice);
      }
      details.push({...g,mirrorDetail:[meaning,interpretation,practice,detail].filter(Boolean).join("\n\n")});
      cards.push({id:"sourced-"+i,title:g.title,meaning,interpretation,practice,basis:g.observation,regions:[g.region]});
    }
    say(null,"오늘의 관상 이야기",compact&&!life?arc.headline:arc.close);
    return scenes.reduce((n,s)=>n+count(s.text),0);
  }
  let total=assemble(false);
  // Never fall back to a legacy examples-only script when evidence runs long.
  if(total>2450||scenes.length>27)total=assemble(true);
  if(total>2450||scenes.length>27||scenes.length<6||scenes.some(s=>count(s.text)>sourcedFaceVoiceSceneLimit))
    throw Error("photo_retake");
  const pacing=total>=1100?{guidedFacePacing:true,readingTargetMs:Math.min(234000,Math.max(180000,Math.round((total*150+scenes.length*420)/1000)*1000))}:{};
  return {groups:details,plan:{version:plan.version,title:plan.title,scenes,...pacing},
    digest:{...digest,edition,flow,headline:arc.headline+" "+playNotice,cards:[...cards,...topics(digest.cards,groups,adult,life)]}};
}

// The public QR must not include the stored face report, evidence, geometry or
// authoring metadata. Reuse only observations already public in the sections.
export function publicMirrorFields(report,sections){
  const d=report?.faceDigest;
  if(report?.faceNarrationFlavor!=="source-first"||report.faceConsultationStatus!=="ready"||
    d?.edition!==edition||!Array.isArray(d.cards)||typeof d.headline!=="string")return {};
  const supported=d.flow===flow||d.flow===previousFlow;
  const cards=d.cards.map(({id,title,interpretation,practice,regions,topicAnswer})=>{
    const card={id,title,interpretation};
    if(topicAnswer)return card;
    const basis=sections.find(s=>s.key===regions?.[0]&&s.visibility==="visible")?.observation;
    const meaning=supported&&Object.hasOwn(symbols,regions?.[0])?(d.flow===previousFlow&&regions[0]==="nose"?"코는 옛 관상에서 재물을 담아 두는 곳간, 재백궁이에요.":symbols[regions[0]]):null;
    return {...card,practice,basis,...(meaning?{meaning}:{})};
  });
  if(cards.some(c=>Object.values(c).some(value=>typeof value!=="string")))return {};
  return {faceConsultationStatus:"ready",faceDigest:{edition,...(supported?{flow:d.flow}:{}),headline:d.headline,cards}};
}
