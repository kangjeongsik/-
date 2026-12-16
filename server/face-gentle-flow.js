// Public phrasing only. The structured photo checks still decide which scenarios can be read.
export function faceGentle(copy){
 return typeof copy==="string"?copy
  .replace(/콧구멍(?:이|은)?(?= 위를 향)/gu,"코끝 아래쪽이")
  .replace(/콧구멍/gu,"코끝 아래쪽 윤곽")
  .replace(/코끝이 (?:위로 )?들렸는지/gu,"코끝 아래의 방향이 어떤지")
  .replace(/코끝이 위로 들(?:린|려 보이는)/gu,"코끝 아래의 선이 위를 향한")
  .replace(/들린 코끝/gu,"코끝 아래의 방향")
  .replace(/코 아래 입구/gu,"코끝 아래쪽의 선")
  .replace(/턱끝은 뾰족하지 않고 둥글어요/gu,"턱끝은 둥글게 이어져요")
  .replace(/턱선은 양쪽이 큰 각 없이 부드럽게 이어져요/gu,"양쪽 턱선은 부드럽게 이어져요")
  .replace(/눈이 찢어져|찢어진 눈/gu,"옆으로 이어지는 눈매")
  .replace(/(?:코가 )?들창코|주먹코|매부리코/gu,"코의 윤곽")
  :copy;
}
export function faceGentleGroup(group){
 const original=group.observation;
 if(group.region!=="nose")return {...group,observation:faceGentle(original),interpretation:faceGentle(group.interpretation),context:faceGentle(group.context)};
 const fact=(feature,value)=>group.evidence.some(f=>f.feature===feature&&f.value===value);
 const straight=fact("bridge","straight"), low=fact("bridgeProfile","low"), full=fact("tip","full");
 let observation=faceGentle(original);
 if(group.rule==="full-nose-openings")observation="사진에서 콧대가 곧고 높고, 코끝은 도톰해 보여요. 정면에서는 코끝 아래쪽 선도 위로 향해 보여요.";
 else if(group.rule==="full-straight-nose")observation="사진을 보면 콧대가 곧고 높게 이어져요. 코끝은 도톰하게 보여요.";
 else if(group.rule==="upturned-nostrils")observation="사진을 보면 코끝 아래쪽 선이 위로 이어져 보여요.";
 else if(group.tentative)observation=[straight?"사진에서 콧등은 비교적 곧아 보여요.":"",faceGentle(group.tentative.view)].filter(Boolean).join(" ");
 else if(straight||full||low||fact("openings","clearly_visible")||fact("openings","not_clearly_visible")){
   observation=[straight?"사진에서 콧등은 비교적 곧게 이어져요.":"",
     full?"코끝에 도톰한 선도 보여요.":"",
     low?"콧대는 완만하게 이어져 보여요.":"",
     !straight&&!full&&!low?(fact("openings","clearly_visible")?"사진에서 코끝과 그 아래쪽 윤곽을 볼 수 있어요.":"사진에서는 코끝을 중심으로 윤곽이 보여요."):""].filter(Boolean).join(" ");
 }
 const meaning="관상에서는 코를 재백궁이라고 해요. 옛날부터 돈이 들어오고 남는 흐름을 이야기하던 자리예요.";
 const interpretation=group.rule==="full-nose-openings"?group.interpretation:group.rule==="full-straight-nose"?"옛 관상책은 곧고 높은 콧대에 도톰한 코끝이 더해진 모습을, 재물을 한곳에 차곡차곡 쌓는 모습에 빗댔어요. 코끝만 보고 붙인 풀이가 아니라, 콧대까지 함께 본 결과예요.":group.rule==="upturned-nostrils"?"옛 관상책에서는 코끝 아래의 선이 위를 향하는 모양을, 들어온 돈을 모아 두는 데 더 신경 쓰는 이야기로 풀었어요. 실제로 돈을 잃는다는 뜻은 아니에요.":null;
 const context=interpretation?null:group.tentative?"옛 관상에서는 코끝과 콧대가 함께 만드는 모양을 보고 여러 재물 풀이를 나눴어요. 지금 사진에서는 보이는 쪽을 말씀드리고, 재물 풀이까지 정해 말하진 않을게요.":"옛 관상에서는 코끝 하나가 아니라 콧대부터 아래쪽까지 이어지는 모양을 함께 봤어요. 이 사진에선 보이는 윤곽을 짚고, 이어서 옛사람들이 재물을 어떤 비유로 이야기했는지 살펴볼게요.";
 return {...group,meaning,observation,interpretation,context};
}
