// Documentary-style reveals. The photo fact is the hook, not a claim about the person.
export function faceStoryHook(groups){
 const nose=groups.find(g=>g.region==="nose"), brow=groups.find(g=>g.region==="brows"), chin=groups.find(g=>g.region==="chin");
 const has=(g,k,v)=>g?.evidence.some(f=>f.feature===k&&f.value===v);
 const chinTip=chin?.observation.match(/(?:^|\. )(턱끝[은이] [^.]{0,32}둥글[^.]*\.)/u)?.[1];
 if(nose?.rule==="full-straight-nose")return {region:"nose",title:"재물 풀이의 세 가지 열쇠",line:"코끝만 보고는 이 풀이가 나오지 않아요. 곧고 높은 콧대, 그리고 도톰한 코끝. 옛 관상책이 곳간 이야기를 꺼낸 건 이 세 가지 특징이 함께 보일 때예요."};
 if(nose?.rule==="upturned-nostrils")return {region:"nose",title:"코끝 아래, 재물 이야기의 반전",line:"이번 재물 이야기에서 눈여겨볼 건 오똑한 콧대가 아니라 코끝 바로 아래예요. 옛 관상책은 콧구멍이 위를 향해 드러난 모습을, 들어온 재물을 모아 두기 어려운 곳간에 빗댔어요."};
 if(brow?.rule==="brows-past-eye-corners")return {region:"brows",title:"눈썹 숱이 아니라, 눈꼬리 바깥",line:"눈썹이 진하면 옛 책에서도 긴 눈썹으로 봤을까요? 의외로 기준은 숱이 아니라 눈꼬리예요. 이 사진처럼 눈썹 끝이 그 선을 넘어왔을 때, 옛 책은 형제자매가 화목한 장면을 떠올렸어요."};
 if(nose?.tentative)return {region:"nose",title:"사진에서 먼저 눈에 띄는 코의 단서",line:nose.tentative.view+" 옛 관상에서 재물 풀이를 고르려면 코끝과 콧대를 함께 봐야 해요. 첫눈에 들어온 단서와 마지막에 남는 풀이는 다를 수 있어요."};
 if(has(nose,"openings","clearly_visible"))return {region:"nose",title:"보이는 콧구멍, 들린 코끝?",line:"옛 관상에서 재물 풀이를 가르는 건 콧구멍이 보이느냐가 아니라 어느 쪽을 향하느냐예요. 이 사진에서는 코 아래 입구가 보여요. 하지만 그 모습만으로 위를 향한다는 풀이까지 가진 않아요."};
 if(chinTip&&!/않|아니|모호|비교|듯|가려/u.test(chinTip))return {region:"chin",title:"둥근 턱끝이 전부는 아니에요",line:"턱끝이 둥글면 아래턱 전체도 둥글다고 느끼기 쉬워요. 이 사진에서 먼저 눈에 띄는 건 턱끝의 둥근 선이에요. 옛 관상에서는 턱끝 한 점과 양옆으로 이어지는 아래턱을 따로 봤어요."};
 if(has(brow,"tails","aligned"))return {region:"brows",title:"눈썹 길이를 가르는 눈꼬리 한 줄",line:"여기서 한번 눈꼬리 위로 가상의 선을 그어 보세요. 이 사진의 눈썹 끝은 그 선과 나란해요. 옛 책이 길다고 본 건 숱이 많은 눈썹이 아니라 그 선을 넘어선 눈썹이에요."};
 if(has(nose,"bridge","straight"))return {region:"nose",title:"곧은 콧등만으론 열리지 않는 곳간",line:"이 사진에서 먼저 드러나는 건 곧은 콧등이에요. 그런데 옛 관상에서 재물이 넉넉하다는 비유의 열쇠가 그것 하나였다면 훨씬 쉬웠겠죠. 코끝의 도톰함과 콧대의 높이까지 같이 보는 풀이예요."};
 return null;
}
export function faceStoryClosing(groups,hook){
 const confirmed=groups.filter(g=>!g.disputed&&!g.tentative);
 const specific={
 nose:g=>g.evidence.some(f=>f.feature==="bridge"&&f.value==="straight")?"곧게 내려오는 콧등":g.evidence.some(f=>f.feature==="openings"&&f.value==="clearly_visible")?"정면에서 보이는 코 아래 입구":null,
 brows:g=>g.rule==="brows-past-eye-corners"?"눈꼬리를 넘어가는 눈썹 끝":g.evidence.some(f=>f.feature==="tails"&&f.value==="aligned")?"눈꼬리와 나란한 눈썹 끝":null,
 chin:g=>/(?:^|\. )턱끝[은이] [^.]{0,22}둥글/u.test(g.observation)&&!/둥글지 않|둥글다고 보기 어렵/u.test(g.observation)?"턱끝의 둥근 선":null
 };
 const selected=confirmed.flatMap(g=>{const label=specific[g.region]?.(g);return label?[[g.region,label]]:[];});
 if(selected.length<2)return null;
 const ordered=[...selected].sort((a,b)=>Number(b[0]===hook?.region)-Number(a[0]===hook?.region));
 const [[region,first],[,second]]=ordered;
 return [first+" 그리고 "+second+". 다음번에 사진을 볼 때는 이 두 곳을 먼저 찾아보세요. 막연히 닮았다 싶었던 얼굴도, 어느 선에서 이야기가 달라지는지 눈에 들어올 거예요.",region,"다시 보면 가장 재미있는 두 곳"];
}
