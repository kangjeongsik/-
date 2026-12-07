const face={
  outline:["안면","얼굴 전체","촬영 사진에서 확인한 얼굴의 큰 윤곽"],
  forehead:["천정","이마","얼굴 위쪽의 중심"],
  browCenter:["인당","미간","두 눈썹 사이"],
  brows:["보수관","눈썹","눈썹의 방향과 굴곡"],
  eyes:["감찰관","눈매","눈의 윤곽과 방향"],
  nose:["재백궁","코","전통 관상에서 재물을 살피는 자리"],
  noseTip:["재백궁 · 준두","코끝","재물이 들어오는 곳간의 상징"],
  noseWings:["재백궁 · 난대와 정위","양쪽 콧방울","들어온 재물을 지키는 상징"],
  cheeks:["관골","양쪽 광대","일을 움직이는 힘과 권한의 상징"],
  lips:["출납관","입","말과 표현을 살피는 자리"],
  chin:["지각","턱","삶의 후반과 생활 기반의 상징"],
  balance:["삼정","얼굴의 세 구간","이마·중앙·아래턱의 구분"],
  peaks:["오악","얼굴의 다섯 자리","이마·코·광대·턱을 살피는 도식"]
};
const palm={
  fate:["운명선","손바닥 가운데 세로선","일의 흐름을 살피는 자리"],
  sun:["태양선","약지 아래 세로선","인정과 평판을 살피는 자리"],
  life:["생명선","엄지 밑을 감싸는 선","엄지 아래를 감싸는 주름"],
  head:["두뇌선","손바닥 가운데 가로선","선이 나아가는 방향을 살피는 자리"],
  heart:["감정선","손가락 아래 가로선","애정과 인연을 살피는 자리"],
  crossings:["교차","주름이 만나는 자리","두 선이 만나거나 갈라지는 지점"],
  mercury:["수성선","새끼손가락 아래 선","손바닥 바깥쪽의 보조선"],
  marriage:["결혼선","새끼손가락 아래 손날","손날 쪽의 짧은 주름"],
  mounts:["손바닥의 구","손바닥의 구역","손가락과 엄지 아래의 자리 구분"]
};

export function photoStageCue(kind,scene){
  const table=kind==="face"?face:palm;
  const keys=(Array.isArray(scene.stageFocus)?scene.stageFocus:[scene.anchor])
    .filter(key=>Object.hasOwn(table,key));
  const regions=[...new Set(keys)].slice(0,2);
  const details=regions.map(key=>{const [term,part,description]=table[key];return {key,term,part,description};});
  return {topic:scene.label,regions,details};
}

export function photoStageChapters(scenes){
  const chapters=[];
  for(const [index,scene] of scenes.entries()){
    if(chapters.at(-1)?.label!==scene.label)chapters.push({label:scene.label,start:index});
  }
  return chapters;
}

// Earlier lines stay visible, so an opening and a question can lead into the reply
// even while the reader is still catching up. A spoken line gets its own full duration.
export function photoStoryPause(scene,opening,spoken){
  if(scene.intro)return spoken?scene.pause:Math.max(4800,Array.from(scene.text).length*125);
  if(opening)return 2000;
  if(scene.text.trimEnd().endsWith("?")&&Array.from(scene.text).length<88)return 1700;
  if(spoken)return scene.pause;
  return Math.min(7500,Math.max(3200,Array.from(scene.text).length*95));
}

// Greetings belong to playback only, not to the interpretation or report.
export function photoStoryPlayback(kind,consultation){
  const opening=consultation.welcome??[{text:kind==="face"
    ?"어서 오세요. 긴장하지 마시고, 저랑 얼굴의 선을 한 군데씩 천천히 살펴보시지요."
    :"어서 오세요. 편히 계세요. 저랑 손바닥의 선부터 천천히 살펴보죠."}];
  const intro=opening.map(({text,stageFocus})=>({
    text,stageFocus:stageFocus??[],intro:true,label:"맞이 인사",rate:.91,pause:950
  }));
  return {...consultation,scenes:[...intro,...consultation.scenes]};
}

// Curated long-form previews get a reading plan. Short plans and live/legacy
// results without a target keep their current pacing rather than being stretched.
export function photoStoryCaptionSchedule(scenes,targetMs){
  if(!Number.isInteger(targetMs)||targetMs<240000||targetMs>300000||scenes.length<18)return null;
  const weights=scenes.map(({text})=>Array.from(text).length);
  if(weights.reduce((sum,weight)=>sum+weight,0)<1450)return null;
  const fixed=scenes.map(({text},index)=>scenes[index].intro?0:index===0?2000:weights[index]<=36&&text.trimEnd().endsWith("?")?1700:0);
  const remaining=targetMs-fixed.reduce((sum,delay)=>sum+delay,0);
  const variableWeight=weights.reduce((sum,weight,index)=>sum+(fixed[index]?0:weight),0);
  let used=0,weightUsed=0;
  return fixed.map((delay,index)=>{
    if(delay)return delay;
    weightUsed+=weights[index];
    const next=Math.round(remaining*weightUsed/variableWeight);
    const interval=next-used;
    used=next;
    return interval;
  });
}
