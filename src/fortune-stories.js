// Historical references: Metropolitan Museum of Art, Before Fortune-Telling;
// National Museum of Korea, 십이지도; Korea Heritage Service, 유성룡 비망기입 대통력.
// Legends and dramatizations are labelled in the scenes.
import { middleChapters } from "./fortune-story-chapters.js";

const scene = (title, art, effect, caption) => ({title,art,effect,caption});
const tale = (type, scenes) => ({type,scenes});
const history = "기록으로 만나는 이야기";
const legend = "전설로 전해지는 이야기";
const symbol = "전통의 상징으로 엮은 이야기";
const fiction = "상징을 빌린 창작 이야기";

export const storyIntros={
  saju:"지금 고객님의 소중한 출생 정보를 바탕으로 사주를 풀이하고 있습니다. 결과가 완성되는 동안 사주에 얽힌 흥미로운 이야기 하나를 들려드리겠습니다.",
  tarot:"지금 당신이 선택한 세 장의 카드를 바탕으로 타로를 해석하고 있습니다. 기다리시는 동안 타로에 숨겨진 신비로운 이야기를 들려드리겠습니다.",
  couple:"두 분의 사주를 바탕으로 인연의 흐름을 살펴보고 있습니다. 기다리시는 동안 관계에 얽힌 이야기를 들려드릴게요.",
  premium:"태어난 순간과 시간이 흐르며 생기는 변화를 함께 살펴보고 있습니다. 기다리시는 동안 한 편의 이야기를 들려드릴게요."
};

const outlines={
 saju:[
  tale(legend,[
   scene("열두 동물의 강","attract","orbit","한 전설에서는 열두 동물이 정해진 날 한곳에 모이기 위해 강을 건넜다고 합니다. 물살을 본 쥐는 먼저 발을 떼는 소를 바라봅니다."),
   scene("소의 등에 탄 쥐","premium","orbit","쥐는 소의 등에 올라 강을 건넙니다. 물가가 가까워지자 등에서 뛰어내려 누구보다 먼저 목적지에 닿습니다."),
   scene("첫 번째 자리","saju","elements","그렇게 쥐가 첫째, 소가 둘째가 되었다고 전설은 끝납니다. 실제 기록에서 십이지는 해와 시간, 방위를 기록하는 데도 쓰였습니다.")
  ]),
  tale(history,[
   scene("그늘로 읽던 시간","saju","orbit","조선에서는 오목한 그릇에 생긴 그림자의 위치로 시간을 읽는 앙부일구가 쓰였습니다. 해가 움직이면 그림자도 눈금 위를 건넜습니다."),
   scene("기억에 남은 한때","attract","elements","전통 시간 표기에는 열두 가지 이름이 있었습니다. 명리에서는 그중 태어난 시간에 해당하는 글자를 해와 달, 날의 글자 곁에 놓아 사주를 읽습니다.")
  ]),
  tale(history,[
   scene("궁에서 찍어낸 달력","premium","orbit","조선 관상감은 한 해의 날짜를 담은 책력을 발행했습니다. 유성룡이 쓰던 대통력 한 권에는 날짜 아래에 그가 따로 남긴 기록이 있습니다."),
   scene("날짜가 삶을 담을 때","saju","elements","달력은 나라가 공유하는 시간표이면서 누군가의 하루를 남기는 종이이기도 했습니다. 명리에서 태어난 해, 달, 날, 시간 역시 한 사람의 시작을 기록하는 방식입니다.")
  ]),
  tale(fiction,[
   scene("같은 달에 태어난 둘","couple","balance","이야기 속 두 아이는 같은 달, 다른 날에 태어났습니다. 어른들은 두 아이가 어느새 서로 다른 방식으로 낯선 일을 맞이한다는 걸 알아차렸습니다."),
   scene("한 장의 달력, 다른 시작","saju","elements","같은 계절이라도 날과 시간이 다르면 명리의 글자 조합이 달라집니다. 그 집에서는 달력을 펼칠 때마다, 같은 달에 시작된 두 개의 이야기를 떠올렸습니다.")
  ]),
  tale(symbol,[
   scene("햇빛이 길어지는 자리","attract","balance","정오의 마당을 떠올려 보세요. 아침에 돌담에 붙었던 그늘은 짧아지고, 따뜻한 빛은 마당 가운데까지 다가옵니다."),
   scene("그늘이 돌아오는 때","saju","elements","그렇다고 그늘이 사라진 건 아닙니다. 명리에서 음과 양은 좋은 쪽과 나쁜 쪽을 고르는 말보다, 서로 다른 성질이 시간에 따라 자리를 바꾸는 모습을 읽는 언어에 가깝습니다.")
  ])
 ],
 tarot:[
  tale(history,[
   scene("북이탈리아에 도착한 카드","tarot","shuffle","15세기 북이탈리아에서 컵과 검, 막대와 동전을 그린 카드에 특별한 패가 더해졌습니다. 사람들은 그 패를 들고 카드 놀이를 했습니다."),
   scene("놀이판 밖으로","cards/back","flip","세월이 지나 같은 카드가 새로운 자리에 놓입니다. 메트로폴리탄 미술관은 오늘날 타로와 점술의 연관이 19세기에 널리 퍼졌다고 설명합니다."),
   scene("지금, 질문 앞에 놓인 카드","cards/major-17","flip","한때 승패를 가르던 그림은 이제 질문을 돌아보는 상징이 되기도 합니다. 원래의 놀이와 오늘의 해석은 같은 그림이 지나온 서로 다른 시간입니다.")
  ]),
  tale(symbol,[
   scene("바보가 길을 나서다","cards/major-0","flip","바보 카드를 출발점으로 읽는 이야기에서는, 여행자가 길을 다 알지 못한 상태로 첫발을 내딛습니다."),
   scene("멈춘 자리에서 보는 것","cards/major-12","flip","여행은 내내 앞으로만 달리지 않습니다. 매달린 사람의 상징처럼, 멈춰서 방향을 바꾸어 보았을 때에야 보이는 길도 있습니다."),
   scene("다시 나서는 발걸음","cards/major-19","flip","돌아보니 여행자가 얻은 것은 정해진 결말이 아니라, 어제와는 다른 눈으로 다음 걸음을 고를 수 있게 된 일이었습니다.")
  ]),
  tale(symbol,[
   scene("높은 곳에 닿은 바퀴","cards/major-10","flip","운명의 수레바퀴를 가만히 보면, 어제 아래에 있던 부분이 오늘 위로 옵니다. 이 카드는 상황이 한 자리에 고정되지 않는다는 상징으로 읽힙니다."),
   scene("돌아가는 중에 고르는 것","cards/major-1","flip","바퀴를 영원히 붙잡을 수는 없지만, 돌아갈 때 손에 있는 것을 어떻게 쓸지는 고를 수 있습니다. 수레바퀴의 이야기는 변화 앞에 놓인 그 선택에서 닫힙니다.")
  ]),
  tale(symbol,[
   scene("달빛 아래 잠깐 멈추다","cards/major-18","flip","달빛 속에서는 익숙한 길도 다른 모양으로 보입니다. 타로에서 달은 정보가 부족할 때 불안과 실제 신호를 구별하기 어려운 상황을 떠올리게 합니다."),
   scene("별빛이 남긴 방향","cards/major-17","flip","별은 길 전체를 밝혀 주지 않아도 방향을 가늠하게 합니다. 달에서 별로 이어지는 이 이야기는, 다 알 수 없는 때에도 한 걸음은 볼 수 있다는 상징으로 끝납니다.")
  ]),
  tale(symbol,[
   scene("카드가 거꾸로 놓인 순간","cards/major-19","flip","밝고 명료한 태양의 카드가 거꾸로 나왔다고 해서 그 빛이 사라지는 건 아닙니다. 역방향을 읽는 방식은 독자와 전통에 따라 다릅니다."),
   scene("시간이 걸려 닿는 빛","tarot","shuffle","어떤 해석에서는 같은 힘이 늦게 드러나거나 안쪽으로 향하는지 살핍니다. 카드의 방향은 이야기를 닫는 판정 대신, 같은 질문을 다르게 보는 단서가 됩니다.")
  ])
 ],
 couple:[
  tale(fiction,[scene("두 사람이 같은 문에 서다","couple","balance","한 사람은 문을 열고 바로 이야기를 꺼냈고, 다른 사람은 차를 내온 뒤에야 입을 열었습니다. 둘은 한동안 그 차이를 마음의 크기로 오해했습니다."),scene("차가 식기 전에","premium","orbit","어느 날 먼저 말을 꺼낸 사람이 차 한 모금을 기다렸습니다. 그 작은 기다림 덕분에, 늦게 시작한 이야기가 더 멀리 갈 수 있었습니다.")]),
  tale(fiction,[scene("하나의 약속, 다른 시계","saju","orbit","두 사람은 같은 약속을 기억했지만 한 사람에게는 함께 보내는 시간이, 다른 사람에게는 약속을 지킨다는 사실이 더 중요했습니다."),scene("시간을 다시 맞추다","couple","balance","서로 무엇을 기다렸는지 이야기하자, 맞고 틀림을 따지던 대화는 둘이 다음 약속을 어떻게 정할지에 관한 이야기로 바뀌었습니다.")]),
  tale(fiction,[scene("봄날의 우산","attract","orbit","비가 쏟아질 때 한 사람은 우산을 펴고 다른 사람은 비를 피할 처마부터 찾았습니다. 둘 다 상대를 먼저 생각했지만, 손이 향한 자리는 달랐습니다."),scene("처마 아래에서","couple","balance","나란히 서고 나서야 두 사람은 선택이 달라도 같은 마음에서 출발할 수 있다는 걸 알아챘습니다.")]),
  tale(symbol,[scene("달과 해가 만나는 경계","couple","balance","음양 이야기는 서로 다른 성질을 관계 속에서 봅니다. 새벽처럼 어둠과 밝음이 한 자리에 섞이는 때도 있습니다."),scene("서로를 바꾸지 않아도","attract","elements","조화를 읽는 일은 한쪽을 다른 쪽처럼 만드는 작업과 다릅니다. 두 사람에게도 각자의 속도를 잃지 않고 함께 머물 자리가 있는지 살필 수 있습니다.")]),
  tale(fiction,[scene("건너지 못한 작은 다리","premium","orbit","다리 중간에서 멈춘 두 사람은 저쪽으로 먼저 건너야 길이 열린다고 생각했습니다. 그래서 둘 다 한동안 기다리기만 했습니다."),scene("한 걸음씩","couple","balance","마침내 둘은 동시에 한 걸음을 옮겼습니다. 멀리 돌아갈 필요 없이, 서로 어떤 신호를 기다리고 있었는지만 알면 되는 순간이었습니다.")])
 ],
 premium:[
  tale(fiction,[scene("닫힌 겨울 정원","premium","orbit","정원사는 겨울 정원을 바라보며 한 철이 끝났다고 생각했습니다. 그런데 흙을 만져 보니 뿌리는 땅속에 남아 있었습니다."),scene("겉으로 보이지 않는 철","saju","elements","그는 겨울을 비어 있는 계절로만 보지 않게 됐습니다. 준비가 겉으로 드러나는 때와 준비를 쌓는 때가 번갈아 온다는 것을 배웠습니다.")]),
  tale(symbol,[scene("긴 물결, 짧은 파문","attract","orbit","한 사람이 강가에서 큰 물결과 작은 파문이 함께 움직이는 모습을 보았습니다. 어느 쪽도 다른 쪽의 시간을 지우지 않았습니다."),scene("여러 해와 한 해","saju","elements","전통 명리에서는 여러 해의 흐름을 대운, 한 해의 흐름을 세운이라 부릅니다. 두 길이의 시간을 함께 놓고 보면 같은 시기도 다른 눈으로 살필 수 있습니다.")]),
  tale(fiction,[scene("갈림길의 등잔","premium","orbit","한 여행자가 갈림길에서 작은 등잔을 켰습니다. 등잔은 멀리 있는 목적지는 비추지 못했지만, 바로 앞의 돌과 발밑의 흙은 보여주었습니다."),scene("내다보는 일과 걷는 일","cards/major-17","flip","그는 갈 길 전부를 한 번에 알 필요는 없다고 생각했습니다. 눈앞의 한 걸음을 보고 움직이자, 다음에 볼 수 있는 거리도 조금씩 넓어졌습니다.")]),
  tale(fiction,[scene("여름에 모은 조각들","saju","elements","장인은 남들이 쓸모없다고 한 작은 나무 조각들을 보관했습니다. 한동안 그 조각들은 작업대 한쪽에 자리를 차지하기만 했습니다."),scene("가을에 맞아든 조각","premium","orbit","뒤늦게 들어온 주문에 그 조각들이 꼭 맞았습니다. 전환점은 갑자기 생긴 일처럼 보였지만, 오래 쌓인 준비가 쓰일 자리를 만난 것이기도 했습니다.")]),
  tale(symbol,[scene("빠른 물, 깊은 물","attract","orbit","상류에서는 물이 바위 사이를 세차게 흐르다가 넓은 곳에 닿으면 느려집니다. 느린 물 역시 앞으로 나아갑니다."),scene("내가 건너는 구간","premium","orbit","운세에서 삶의 주기를 돌아보는 일은 무엇을 더 밀어붙일지, 무엇을 한동안 지켜볼지 묻는 일입니다. 강이 넓어질 때와 좁아질 때의 노 젓는 법은 조금씩 다릅니다.")])
 ]
};

export const stories=Object.fromEntries(Object.entries(outlines).map(([kind,list])=>[kind,list.map((story,index)=>({
  type:story.type,
  scenes:[story.scenes[0],...middleChapters[kind][index],...story.scenes.slice(1)]
}))]));

const nextInMemory=new Map();
export function nextStoryIndex(kind,storage){
  const count=stories[kind].length;
  const key=`fortune-story-next-${kind}`;
  let current=nextInMemory.get(kind)??0;
  try{
    const stored=storage?.getItem(key);
    if(stored!==null&&stored!==undefined&&/^\d+$/.test(stored)){
      const value=Number(stored);
      if(Number.isSafeInteger(value))current=value%count;
    }
    storage?.setItem(key,String((current+1)%count));
  }catch{/* Keep advancing in this session if storage is unavailable. */}
  nextInMemory.set(kind,(current+1)%count);
  return current;
}

