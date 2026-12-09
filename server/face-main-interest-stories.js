// Each analogy is a fictional scene inspired by the cultural chapter, never a
// judgment about the customer's income, career aptitude or business chances.
const moneyScenes={
 store:"같은 백만 원을 벌어도 돈 이야기는 두 가지예요. 오늘 백만 원을 판 사람과, 비용을 다 치르고도 몫을 남긴 사람. 옛 관상이 말한 ‘곳간이 찬다’를 오늘로 옮기면, 이 장면에서 눈길이 가는 건 두 번째예요.",
 care:"가게 문을 닫고 매출판을 보니 어제보다 더 많이 팔았어요. 그런데 팔 때마다 포장비와 배달비도 더 나갔죠. 옛 책의 ‘곳간’에 빗대면 재물 이야기는 장사가 잘된 순간보다, 다 치른 뒤 얼마가 남는지에서 시작돼요.",
 neutral:"한 가게는 손님이 줄을 섰고, 다른 가게는 단골이 조용히 다시 찾아왔어요. 누가 더 벌었는지는 그 장면만으론 모르죠. 옛 관상의 곳간 비유로 보면 들어온 돈, 쓴 돈, 끝에 남은 돈이 서로 다른 이야기예요."
};
const businessScenes={
 connect:[
  "작은 여행사를 맡았다고 상상해 보세요. 멋진 일정표를 만드는 일과, 길을 잃은 손님의 전화를 받아 여행을 다시 즐겁게 만드는 일은 달라요. 사장이라면 두 번째 장면도 내 일에 들어와요.",
  "회사에서는 일정표를 잘 만드는 기획자로 남을 수 있지만, 내 여행사에서는 그런 일까지 맡을지, 함께 맡아 줄 사람을 둘지도 정하게 돼요. 직접 기획할 때와 팀을 꾸릴 때, 어느 장면이 더 끌리세요?"
 ],
 craft:[
  "작은 공방을 연 모습도 그려볼까요. 회사에선 완성도를 높이는 작업이 내 몫이었다면, 이제는 주문이 밀려도 가장 잘 만드는 물건 한 가지를 제시간에 내놓는 일까지 내 몫이에요.",
  "하루 종일 물건을 만들 수 있는 날과, 오전에 주문을 받고 오후에 겨우 작업대에 앉는 날은 꽤 달라요. 만드는 재미와 내 이름으로 주문을 받는 재미 중 어느 쪽이 더 끌리세요?"
 ],
 maintain:[
  "오늘 하루 작은 가게 사장이 됐다고 상상해 보세요. 문을 열기 직전 장비가 멈췄어요. 직원이라면 문제를 알리고 맡은 일을 이어가지만, 사장이라면 손님을 먼저 안내할지, 오늘은 문을 늦게 열지 직접 정해야 해요.",
  "새 메뉴를 만드는 일과 바쁜 저녁에도 같은 맛을 내게 하는 일은 전혀 달라요. 사장이라면 눈에 띄는 아이디어 하나만큼이나 내일도 똑같이 돌아가는 가게가 반가운 날이 있어요."
 ],
 balance:[
  "퇴근 무렵 진열대에서 가장 잘 팔린 물건이 다 떨어졌어요. 회사의 매장 매니저라면 잘 팔린 이유를 찾아 다음 진열을 바꿀 수 있어요. 내 가게라면 한 박스를 더 들일지, 남은 돈을 내일 월세 몫으로 둘지도 직접 정해야 하죠.",
  "물건을 고르는 재미와 남은 돈을 챙기는 재미는 같지 않아요. 사장 역할을 상상할 때 ‘무엇을 팔까’보다 ‘어떤 결정을 내가 하고 싶을까’를 떠올리면 하루가 더 선명해져요."
 ],
 neutral:[
  "같은 빵집이라도 직원일 땐 오늘 구울 빵에 집중할 수 있지만, 내 가게라면 비 오는 날 몇 판을 더 구울지까지 내 선택이에요. 손으로 만드는 재미와 가게를 굴리는 재미가 갈라지는 순간이죠.",
  "어느 쪽이 더 잘된다는 이야기는 아니에요. 둘 중 하루를 골라 살아 본다면, 오븐 앞에서 실력을 보여주는 쪽과 문 앞에서 가게 전체를 살피는 쪽 중 어느 쪽이 더 끌리세요?"
 ]
};
export function faceMainInterestStories({nose,young,career,fullNose,upturned,openingSeen,workInterest}){
 if(young)return null;
 const hasMoney=Boolean(nose&&!nose.tentative&&!nose.disputed);
 const money=moneyScenes[fullNose?"store":upturned?"care":"neutral"];
 const sceneTheme=career?.theme==="curiosity"?"neutral":career?.theme??"neutral";
 const [opening,closer]=businessScenes[sceneTheme]??businessScenes.neutral;
 const moneyLead=fullNose?"옛 관상은 이 코의 조합을 재물이 쌓이는 곳간에 빗댔어요.":upturned?"옛 관상에선 코 아래가 위를 향해 드러난 모습을, 들어온 것을 모아 두기 어려운 곳간에 빗댔어요.":hasMoney&&openingSeen?"정면에서 보이는 코 아래 입구만으로는 재물 풀이를 정하지 않아요. 옛 관상의 곳간 비유만 빌려볼게요.":"재물 풀이를 확정하는 대신, 옛 관상의 곳간 이야기를 오늘의 생활에 빗대어 볼게요.";
 return {
  money:{title:"버는 돈과 남는 돈",answer:moneyLead+" "+money,region:hasMoney?"nose":null},
  business:{id:"face-answer-business",title:"내 가게를 연다면 어떤 사장일까?",answer:opening+" "+closer,region:null},
 };
}
