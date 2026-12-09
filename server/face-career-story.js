// These short scenes are creative transpositions or requested interests,
// not occupations inferred from appearance.
const roles={
 connect:{
  lead:"옛 관상에서 사람 사이의 화목을 떠올린 대목을, 오늘의 일로 한 번 옮겨볼게요.",
  jobs:["행사 기획자로 여러 사람의 의견을 모아 한 자리를 만드는 모습","박물관 해설사로 처음 보는 작품을 손님에게 쉽게 풀어주는 모습","교육 담당자로 처음 온 사람이 긴장을 풀고 제자리를 찾게 돕는 모습"]
 },
 balance:{
  lead:"옛 관상의 곳간 이야기를 오늘의 일로 옮겨볼게요. 돈을 들어오게 하는 일과 남겨 두는 일, 재미가 꽤 달라요.",
  jobs:["상품기획자로 손님이 집어 들 물건을 고르는 모습","매장 매니저로 진열과 재고를 맞추는 모습","회계 담당자로 장부를 보고 무엇이 실제로 남았는지 찾아내는 모습"]
 },
 maintain:{
  lead:"옛 관상에서 턱으로 읽던 ‘생활의 바탕’을 일의 장면으로 옮겨볼게요.",
  jobs:["시설 관리자로 문 열기 전에 멈춘 장비를 점검하는 모습","공연 무대감독으로 공연 시작 전 조명과 동선을 맞추는 모습","물류 운영 담당자로 주문이 몰려도 출고 순서를 지키는 모습"]
 },
 craft:{
  lead:"옛 관상에서 턱과 연결한 ‘오래 남는 것’을 오늘의 일로 바꿔볼게요.",
  jobs:["가구 복원가로 오래된 물건을 다시 쓸 수 있게 고치는 모습","공방 강사로 내 손에 익은 기술을 처음 온 사람에게 가르치는 모습","전시 제작자로 아이디어를 사람들이 직접 볼 수 있게 만드는 모습"]
 },
 curiosity:{
  lead:"이번엔 사진의 모양으로 고르는 대신, 서로 다른 세 가지 일을 놓고 상상해 볼게요.",
  jobs:["여행 기획자로 낯선 동네에서 재미있는 길을 찾아내는 모습","전시 제작자로 아이디어를 직접 만져 볼 수 있게 만드는 모습","매장 매니저로 손님이 다시 오고 싶은 가게를 만드는 모습"]
 }
};
const interestTheme={people:"connect",operations:"balance",making:"craft"};
export function faceCareerStory({workInterest,longBrow,fullNose,upturned,jawWide,jawNarrows,openingSeen,straightBridge}){
 const picked=Object.hasOwn(interestTheme,workInterest)?interestTheme[workInterest]:null;
 const theme=picked??(longBrow?"connect":fullNose||upturned?"balance":jawWide?"maintain":jawNarrows?"craft":openingSeen||straightBridge?"balance":"curiosity");
 const region=picked?null:theme==="connect"?"brows":theme==="balance"?"nose":theme==="maintain"||theme==="craft"?"chin":null;
 const {lead,jobs:[first,second,third]}=roles[theme];
 const opener=picked?"말씀해 주신 관심사를 따라, 다른 일을 해봤다면 어떤 모습이었을지 그려볼게요.":lead;
 return {region,theme,text:opener+" "+first+"이나, "+second+"도 어울릴 수 있어요. "+third+"도 떠올라요. 이 셋 중 하나로 하루를 살아본다면, 어느 쪽 이야기가 가장 궁금하세요?"};
}
