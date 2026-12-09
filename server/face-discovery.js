// Details from the Wealth and Siblings chapters of Shenxiang quanbian,
// Gujin tushu jicheng, Arts 631. This is historical cultural commentary,
// never a determination of a person's finances or family life.
export function selectFaceDiscovery(groups){
 const has=(g,f,value)=>g.evidence.some(item=>item.feature===f&&item.value===value);
 const offerings=[];
 for(const g of groups){
  if(g.region==="brows"&&g.rule==="brows-past-eye-corners"){
   offerings.push([50,g,"눈썹이 눈꼬리를 넘어가는 모양",
    "눈썹에서 본 건 숱이 아니라 끝이 닿는 자리예요. 사진에서 눈꼬리 바깥을 보면 어떤 차이를 읽은 건지 바로 알 수 있어요."]);
  }else if(g.region==="nose"&&g.rule==="full-straight-nose"){
   offerings.push([50,g,"코끝 하나로 정하지 않은 재물 풀이",
    "옛 책에는 코 주변을 곳간과 부엌에 빗댄 대목도 있어요. 코끝만 보면 놓치는 부분이 있어서 콧대까지 같이 살폈죠."]);
  }else if(g.region==="nose"&&g.rule==="upturned-nostrils"){
   offerings.push([50,g,"코끝 아래에서 확인한 옛 관상 기준",
    "옛 책은 코 주변을 곳간과 부엌에 빗댔어요. 이 경우엔 코끝의 둥글기보다 아래쪽 입구가 위를 향한다는 점이 풀이를 바꿔요."]);
  }else if(g.region==="brows"&&has(g,"tails","aligned")){
   offerings.push([40,g,"눈썹은 어디까지 와야 길다고 볼까?",
    "옛 책에서 눈썹 길이를 잴 때 기준은 눈꼬리였어요. 이 사진처럼 눈썹 끝이 눈꼬리와 나란하면, 눈꼬리를 넘어가는 눈썹에 붙였던 풀이는 해당하지 않아요."]);
  }else if(g.region==="nose"&&has(g,"openings","clearly_visible")){
   offerings.push([30,g,"콧구멍이 보이는 것과 코끝이 들린 것은 다르다",
    "이 사진에선 코 아래 입구가 보이지만, 어디를 향하는지까지는 다른 문제예요. 옛 책에서도 위를 향한 모양을 따로 봤어요."]);
  }else if(g.region==="nose"&&has(g,"openings","not_clearly_visible")){
   offerings.push([25,g,"정면에서 본 코 아래와 옛 곳간 이야기",
    "옛 책은 코 주변을 곳간과 부엌에 빗댔어요. 이 사진처럼 정면에서 콧구멍이 도드라지지 않는 모습과, 코 아래 입구가 위를 향해 드러나는 모습은 따로 봤어요."]);
  }else if(g.region==="nose"&&has(g,"bridge","straight")){
   offerings.push([20,g,"곧은 콧등만으로 재물 풀이를 하지 않는 이유",
    "이 사진에서 확인한 건 콧등이 곧다는 점이에요. 옛 책이 재물의 상징으로 본 건 곧기만 한 코가 아니라, 콧대가 높고 코끝도 도톰한 모양이었어요."]);
  }
 }
 const picked=offerings.sort((a,b)=>b[0]-a[0])[0];
 return picked?{region:picked[1].region,title:picked[2],text:picked[3]}:null;
}

// Include a second useful finding only when the exact visible outline earns it.
// The roundness here is the visual entry point, not evidence of real support.
// Text-only photo observations must explicitly describe the chin tip itself.
export function chinDetailFromPhoto(groups){
 const g=groups.find(item=>item.region==="chin");
 const sentences=(g?.observation??"").split(/(?<=\.)\s+/u);
 const chinTip=sentences.find(sentence=>/^턱끝[은이]\s/u.test(sentence));
 if(!chinTip||!/(?:둥글|둥근)/u.test(chinTip)||
   /(?:둥글|둥근).{0,15}(?:않|아니|보다|보이지|뾰족)/u.test(chinTip))return null;
 const wide=/아래턱[은이가]\s양옆으로\s넓어\s보여요/u.test(g.observation);
 return wide?
  {region:"chin",title:"아래턱이 넓은 것과 살집이 있는 건 달라요",
   text:"이 사진에선 둥근 턱끝에서 양옆으로 턱이 넓게 이어져요. 옛 책에선 턱이 둥글고 살집이 있는 모습을 도와주는 사람이 곁에 있는 장면에 빗댔어요. 사진에서 보이는 너비만으로는 그 풀이를 붙이지 않아요."}:
  {region:"chin",title:"둥근 턱끝과 아래턱 전체는 따로 봐요",
   text:"옛 책에는 아래턱 전체가 둥글고 살집도 있는 모습을, 곁에 도와주는 사람이 있는 모습에 빗댄 대목이 있어요. 여기서는 턱끝의 둥근 선을 확인한 거라, 그 풀이와는 구분해요."};
}
