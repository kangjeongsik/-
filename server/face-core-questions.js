import {faceCareerStory} from "./face-career-story.js";
import {faceMainInterestStories} from "./face-main-interest-stories.js";

// Cultural reading prompts, not decisions about income or career suitability.
// Sources: Shenxiang quanbian, Physiognomy / Official Position / Wealth
// sections of Twelve Palaces, and the verse mapping face locations to ages.
const workPrompts={
 people:"사람을 만나 하는 일이 궁금하다면, 안내·교육·상담을 생각해 볼 수 있어요. 처음 듣는 사람에게 설명해 보고, 상대가 이해하는 과정이 즐거운지 살펴보세요.",
 operations:"운영이나 돈 관리가 궁금하다면, 매장 운영·재고·정산을 생각해 볼 수 있어요. 작은 행사의 비용과 준비물을 맡아 보면서, 숫자를 맞추는 일과 현장을 조율하는 일 중 뭐가 더 잘 맞는지 비교해 보세요.",
 making:"만드는 일이 궁금하다면, 기획·디자인·제작을 생각해 볼 수 있어요. 작은 결과물을 하나 만들어 보여 주고, 아이디어를 내는 쪽과 끝까지 다듬는 쪽 중 어디에 더 재미를 느끼는지 보세요."
};
const ageWork={
 child:"얼굴로 커서 어떤 일이 잘 맞을지 정할 수는 없어요. 친구에게 놀이 규칙을 알려주는 것과 새 놀이를 만드는 것 중 어느 쪽이 더 재미있는지 떠올려 보세요.",
 teen:"얼굴로 어울리는 직업을 정하진 않아요. 동아리나 조별 활동에서 친구에게 설명하기, 일정 챙기기, 결과물 만들기 중 어떤 역할이 즐거웠는지 떠올려 보세요."
};
export function faceCoreQuestions(groups,{workInterest,audience,lively=false,hook,businessFocus=false}={}){
 const young=Object.hasOwn(ageWork,audience);
 const find=key=>groups.find(g=>g.region===key);
 const nose=find("nose"),brows=find("brows"),chin=find("chin");
 const anchored=(g,key,value)=>g?.evidence.some(f=>f.feature===key&&f.value===value);
 const fullNose=nose?.rule==="full-straight-nose";
 const upturned=nose?.rule==="upturned-nostrils";
 const longBrow=brows?.rule==="brows-past-eye-corners";
 const alignedBrow=anchored(brows,"tails","aligned");
 const openingSeen=anchored(nose,"openings","clearly_visible");
 const openingQuiet=anchored(nose,"openings","not_clearly_visible");
 const chinCopy=chin?.observation??"";
 const roundChin=/턱끝.{0,18}둥글/u.test(chinCopy)&&!/둥글지 않/u.test(chinCopy);
 const jawWide=roundChin&&/아래턱.{0,14}양옆으로.{0,8}넓/u.test(chinCopy);
 const jawNarrows=roundChin&&/턱선.{0,23}갈수록.{0,10}좁아/u.test(chinCopy);
 const noseStory=fullNose?
   "옛 관상은 곧고 높은 콧대와 도톰한 코끝이 함께 보일 때, 재물이 넉넉히 쌓이는 모습에 빗댔어요. 어느 한 부분이 아니라 세 특징이 함께 있을 때 붙이는 풀이예요.":
   upturned?"옛 관상은 콧구멍이 위를 향해 드러난 모양을, 들어온 재물을 모아 두기 어려운 모습에 빗댔어요. 둥근 코끝만 보고 붙이는 풀이는 아니에요.":null;
 const verdict=noseStory??(longBrow?
   "옛 관상은 눈썹 끝이 눈꼬리 바깥까지 이어지는 모습을 형제자매가 화목하게 지내는 상징으로 읽었어요. 눈썹 숱이 많다는 뜻과는 달라요.":
   alignedBrow?"이 사진의 눈썹 끝은 눈꼬리와 나란해요. 옛 책이 말한 ‘눈썹이 눈보다 긴 관상’에 해당하지 않아서, 그 모양에 붙인 형제자매 풀이를 가져오지 않았어요.":
   jawWide?"옛 관상에서는 턱으로 나이 든 뒤의 삶을 이야기했어요. 사진을 보니 턱끝은 둥글고 아래턱은 양옆으로 넓게 이어져요. 옛 책에서 주변의 도움을 상징한 건 넓은 턱이 아니라, 둥글면서 살집이 있는 턱이었어요.":
   jawNarrows?"옛 관상에서는 턱으로 나이 든 뒤의 삶을 이야기했어요. 이 사진에선 턱선이 아래로 갈수록 좁아지다가 끝에서 둥글게 모여요. 옛 책에서는 끝부분만 둥근 턱과 아래턱 전체가 둥글고 살집 있는 턱을 다르게 봤어요.":
   nose?.tentative?nose.tentative.view+" 옛 관상은 한 부위만 보고 결론을 내리지 않아서, 함께 봐야 할 부분은 뒤에서 설명할게요.":
   openingSeen?"옛 관상에서는 코로 재물운을 이야기했어요. 이 사진은 정면에서도 콧구멍이 보여요. 하지만 보이는 것과 위를 향한 건 달라요. 옛 책에서 돈을 모아 두기 어렵다는 비유를 쓴 건 위를 향한 경우였어요.":
   anchored(nose,"bridge","straight")?"옛 관상에서는 코로 재물운을 이야기했어요. 이 사진에서는 콧등이 곧아 보여요. 다만 옛 책에서 재물이 넉넉한 모습에 빗댄 건 콧대가 곧고 높은 데다 코끝도 도톰한 경우예요. 콧등이 곧다는 것만으로는 같은 풀이를 하지 않아요.":
   chin?"이 사진은 턱선을 중심으로 읽을 수 있어요. 옛 관상에서 턱은 인생 후반을 살피는 자리였지만, 턱끝 모양 하나만으로 길흉을 가르는 풀이는 하지 않아요.":
   "사진에서 확인한 부위는 옛 기록의 조건과 하나씩 대조했어요. 일부 특징만으로 들어맞는 관상 유형을 단정하지는 않아요.");
 const interest=Object.hasOwn(workPrompts,workInterest)?workPrompts[workInterest]:null;
 const exampleWithoutClaim=jawWide?
   "턱에서 본 옛 주제는 긴 시간 동안 생활을 받치는 일이에요. 요즘 일로 바꿔 생각해 본다면 시설 관리와 매장 운영처럼 매일 점검하고 돌보는 역할이 한 예예요.":
   jawNarrows?
   "턱에서 본 옛 주제는 나이가 들어서도 오래 이어갈 수 있는 일이에요. 예를 들면 익힌 기술로 물건을 고치거나, 해 온 일을 다른 사람에게 가르치는 방식이 있어요.":
   openingSeen||anchored(nose,"bridge","straight")?
   "코의 옛 이야기를 요즘 일에 빗댄다면, 물건을 파는 일과 장부를 보며 실제로 얼마가 남았는지 확인하는 일은 서로 다른 역할이에요.":
   "옛 관상에서 ‘일’은 직업보다 사회에서 맡는 역할에 가까웠어요. 같은 일을 할 때도 누군가에게 설명하는 쪽이 즐거운지, 자료를 정리하는 쪽이 즐거운지 떠올려 보세요.";
 const career=lively&&!young?faceCareerStory({workInterest,longBrow,fullNose,upturned,jawWide,jawNarrows,openingSeen,straightBridge:anchored(nose,"bridge","straight")}):null;
 const work=young?ageWork[audience]:interest?"옛 관상에서 말한 ‘일과 자리’는 오늘날의 직업 적성과는 달라요. "+interest:
   longBrow?
   "옛 책의 화목이라는 상징을 요즘 일에 빗댄다면 교육, 고객 상담처럼 사람 사이를 잇는 일을 예로 들 수 있어요. 그런 일을 할 때 재미를 느끼는지는 실제 경험으로 확인해 보세요.":
   fullNose||upturned?
   "이 얼굴에 붙인 옛 비유는 재물을 모으고 지키는 데 관한 이야기예요. 요즘 일로 옮긴다면 회계, 재고 관리, 매장 운영처럼 숫자와 자원을 관리하는 역할을 생각해 볼 수 있어요. 얼굴에서 직업 적성을 알아낸 건 아니에요.":
   "이 사진에선 특정 직종까지 연결할 만한 근거가 없어요. "+exampleWithoutClaim;
 const money=young?"옛 관상책에는 얼굴 부위마다 나이를 붙인 그림이 있어요. 코는 그 그림에서 어른이 된 뒤의 시기를 가리켜요. 그 그림이 언제 돈이 생길지 알려주는 건 아니에요.":nose?
   "옛 관상에서는 코를 중년과 연결했어요. 같은 책의 나이별 표는 코끝을 48세 자리에 놓았죠. "+(fullNose?
    "이 사진에선 재물을 모으는 상징이 그 자리에 해당해요. 48세부터 수입이 오른다는 예측은 아니에요.":
    upturned?"이 사진에선 ‘들어온 것을 지키기’를 떠올리는 상징에 가까워요. 그 나이에 손해를 본다는 예측은 아니에요.":
    openingSeen?"옛 그림에서 코끝이 어느 시기에 놓이는지는 볼 수 있지만, 이 사진으로 실제 수입이 달라지는 때를 정하진 않아요.":
    openingQuiet?"정면에선 콧구멍이 두드러지지 않아요. 다만 이 모습만으로 돈을 잘 모은다고 읽지는 않았어요.":
    "콧등을 읽을 수 있어도 이 사진의 코끝만으로 재물이 좋아지는 때를 정하진 않아요."):
   "옛 책은 중년의 재물을 코와 연결했어요. 이번 사진에서는 코의 자세한 모양을 확인하지 못해 그 풀이를 붙이지 않았어요.";
 const focus=businessFocus&&lively?faceMainInterestStories({nose,young,career,fullNose,upturned,openingSeen}):null;
 const cards=[
  {id:"face-answer-overview",title:hook?.title??"내 관상은 어떻게 읽힐까?",answer:hook?.line??verdict,region:hook?.region??(noseStory?"nose":alignedBrow||longBrow?"brows":jawWide||jawNarrows?"chin":nose?.tentative||openingSeen||anchored(nose,"bridge","straight")?"nose":chin?"chin":groups[0].region)},
  {id:"face-answer-work",title:young?"어떤 활동에 흥미가 있을까?":career?"다른 직업으로 하루를 살아본다면":"어떤 일과 연결해 볼까?",answer:career?.text??work,region:career?(career.region??groups[0].region):young||interest?groups[0].region:longBrow?"brows":fullNose||upturned?"nose":jawWide||jawNarrows?"chin":openingSeen||anchored(nose,"bridge","straight")?"nose":find("forehead")?"forehead":groups[0].region},
  {id:"face-answer-money",title:lively&&!young&&nose?"옛 관상책은 왜 코끝에 숫자를 붙였을까?":"재물운은 어느 시기를 볼까?",answer:lively&&!young&&nose?"옛 관상책에는 얼굴을 달력처럼 보는 그림이 있어요. 코끝 옆에 적힌 숫자는 48세예요. 돈이 들어오는 날짜가 아니라, 그 시기 이야기를 얼굴 어디서 읽는지 알려 주는 표식이에요. "+(fullNose?"오늘의 재물 비유에서 핵심은 그 숫자보다, 곧고 높은 콧대와 도톰한 코끝이 함께 보인다는 점이에요.":upturned?"이 사진에서 읽은 건 재물을 남겨 두는 이야기예요. 48세에 손해를 본다는 뜻은 아니에요.":"이 사진에선 코의 모양을 읽었지, 수입이 언제 달라질지는 읽지 않았어요."):money,region:nose?"nose":groups[0].region},
 ];
 if(!focus)return cards;
 const [overview,careerCard,oldMoney]=cards;
 const moneyCard={...oldMoney,...focus.money,answer:focus.money.answer+(nose?" 옛 그림의 코끝에 붙은 48세는 수입이 달라지는 날짜가 아니에요.":"")};
 return [overview,moneyCard,careerCard,focus.business];
}
