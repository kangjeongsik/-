// A provisional reading is never written into the confirmed rule field.
const has=(g,k,v)=>g.evidence.some(x=>x.feature===k&&x.value===v);
const positive=(seen,pattern,against)=>pattern.test(seen)&&!against.test(seen);
const directions={
 "store-near":{
  observation:"사진상으로는 콧대가 곧고 높게 이어지고, 코끝도 도톰한 쪽에 가까워 보여요. 이 각도에서는 코끝의 도톰함까지 확실히 구분되지는 않아요.",
  copy:"보이는 쪽을 따라 풀어보면, 옛 관상에서 말한 ‘곳간에 재물을 차곡차곡 모으는 모습’에 더 가까워요. 한 번에 큰돈이 들어오는 그림보다는, 들어온 몫을 남겨 쌓아가는 이야기예요.",
 },
 "watch-near":{
  observation:"사진상으로는 코끝 아래쪽 선이 위로 이어지는 쪽에 가까워 보여요. 이 각도에서는 방향을 확실히 구분하기는 어려워요.",
  copy:"이 모양에 가깝다면, 옛 관상에서는 돈을 얼마나 벌느냐 못지않게 번 돈을 지키는 쪽을 살폈어요. 안 좋은 일이 생긴다는 뜻이 아니라, 들어온 돈이 어디에 쓰이는지 돌아보는 풀이예요.",
 },
 "straight-outline":{
  observation:"사진상으로는 콧등이 비교적 곧게 이어지는 쪽으로 보여요.",
  copy:"옛 관상에서는 곧게 이어지는 콧대를 재물을 살필 때 보는 단서 가운데 하나로 삼았어요. 코끝과 높이까지 맞아야 ‘재물이 넉넉히 쌓인다’는 풀이가 되지만, 여기서는 확인되는 콧등을 따라 ‘한 번에 벌기보다 들어온 몫을 챙기는 쪽’으로 읽어볼게요.",
 },
 "tip-outline":{
  observation:"사진상으로는 코끝이 도톰한 쪽에 가까워 보여요.",
  copy:"도톰한 코끝은 옛 관상에서 곳간에 재물이 쌓이는 모습을 읽을 때 살피던 한 가지 단서예요. 콧대까지 함께 읽은 풀이는 아니니, 여기서는 많이 번다는 뜻보다 들어온 것을 모아 두는 쪽으로 이어볼게요.",
 },
};
function withDirection(g,id,known){
 const d=directions[id];
 return {...g,observation:d.observation,context:d.copy,readingAngle:id,
  readingCertainty:known?"visible-part":"leaning"};
}
export function facePhotoLean(g,primary,review,section){
 if(g.region!=="nose"||g.rule||!section||section.visibility!=="visible")return g;
 if(primary?.view!=="front"||review?.view!=="front"||primary.noseCoverage!=="clear"||review.noseCoverage!=="clear")return g;
 const p=primary.nose??{},r=review.nose??{},seen=String(section.observation??"");
 const reliable=seen&&!/가려|심한 그림자|조명 때문|각도 때문에 보이지|흐릿/u.test(seen);
 const one=(key,value)=>(p[key]===value&&r[key]==="unclear")||(p[key]==="unclear"&&r[key]===value);
 if(!g.disputed&&reliable&&has(g,"bridge","straight")&&has(g,"bridgeProfile","prominent")&&one("tip","full")&&
    p.tipDirection!=="upturned"&&r.tipDirection!=="upturned"&&
    positive(seen,/코끝.{0,18}(?:도톰|두툼)/u,/(?:도톰|두툼).{0,9}(?:않|아니)|코끝.{0,15}(?:얇|납작)/u))return withDirection(g,"store-near",false);
 if(!g.disputed&&reliable&&has(g,"openings","clearly_visible")&&one("tipDirection","upturned")&&
    p.tip!=="full"&&r.tip!=="full"&&positive(seen,/(?:코끝|코 아래).{0,23}(?:위를 향|위로 이어|위로 들)/u,
      /향하지|들리지|보이지만.{0,24}방향.{0,12}(?:불분명|어려)|향.{0,9}(?:않|아니)/u))return withDirection(g,"watch-near",false);
 if(has(g,"bridge","straight"))return withDirection(g,"straight-outline",true);
 if(g.tentative&&!g.disputed&&/도톰/u.test(g.tentative.view))return withDirection(g,"tip-outline",false);
 // No directional inference from an opening that is merely visible, opposing passes, or a hidden area.
 return g;
}
