import {mirrorChapters,mirrorTopics} from "./face-mirror-copy.js";
import {faceModelStory} from "./face-model-story.js";
import {sourcedFaceVoiceSceneLimit} from "./sourced-face-consultation.js";

const edition="mirror-v1";
const count=value=>Array.from(value).length;
const shared={
  forehead:"“어떤 부분부터 내가 직접 해봐도 될까?” 새로 배우는 날에는 잘하는 모습을 보여 주기보다, 내 손으로 처음 해 보는 한 가지를 남겨 보세요.",
  browCenter:"“어디서부터 막혔는지 같이 봐줄래?” 한 가지를 콕 짚어 물으면, 막연히 어렵다고 할 때보다 곁에 있는 사람이 손을 내밀기 쉬워져요.",
  brows:"“내가 들어줄까, 같이 방법을 찾아볼까?” 가까운 사람이 고민을 꺼내면 답을 서둘러 말하기 전에 먼저 물어보세요.",
  eyes:"“우리 둘 다 놓치고 싶지 않은 건 뭘까?” 의견이 다를 때 같은 마음인 부분부터 하나 찾으면, 그다음 얘기가 한결 쉬워져요.",
  nose:"“이걸 다음 주에도 갖고 싶을까?” 당장 사고 싶은 게 있다면 이름을 적어 두세요. 마음이 바뀌었을 때, 무엇이 달라졌는지도 같이 살펴보세요.",
  chin:"“우리 다음에도 이거 같이 하자.” 즐거운 시간이 끝날 때 딱 한마디를 보태 보세요. 오래 가는 즐거움이 꼭 거창하게 시작되진 않아요."
};
const reflection={
  forehead:"조금 서툴러도 끝나고 나서 한 번 더 궁금해진 게 있었나요? 잘해 보이고 싶은 마음과 더 배우고 싶은 마음은 그때 갈려요.",
  browCenter:"누군가 도와줄까 하고 물을 때, 설명하는 시간이 더 걸릴 것 같아 그냥 혼자 하겠다고 대답한 적 있나요?",
  brows:"내 편을 들어줬으면 했는데 고칠 점부터 알려줘서 섭섭했던 날이 있죠. 같은 말도 언제 듣느냐에 따라 다르게 들려요.",
  eyes:"둘 다 즐거운 하루를 보내고 싶은데, 한 사람은 여러 곳에 가고 싶고 다른 한 사람은 한 곳에 오래 있고 싶다면 어떻게 할까요?",
  nose:"꼭 갖고 싶었던 물건이 막상 생기고 나니 금세 시들해진 적 있나요? 반대로 별생각 없이 골랐는데 오래 아끼게 된 건 뭔가요?",
  chin:"오래전 즐거웠던 날을 떠올려 보세요. 어디에 갔는지보다 누구랑 어떤 얘기를 하며 웃었는지가 먼저 생각나기도 하죠."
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
function chapter(g,adult,young,story){
  const copy=!young&&(adult||g.region!=="eyes")&&!g.disputed&&!g.tentative&&mirrorChapters[g.region];
  // A specific historical interpretation must never be introduced by a single cue.
  if(copy&&(g.region!=="eyes"||g.rule==="long-clear-eyes")&&
    (g.region!=="browCenter"||g.caseId==="clear-gap")&&
    (g.region!=="forehead"||g.caseId==="covered-curve")&&
    (g.region!=="chin"||g.caseId==="rounded-soft")){
    const limit=g.region==="forehead"?"이 사진만으로 이마 전체의 크기는 짐작하지 않을게요. ":"";
    return {...copy,tradition:limit+copy.tradition};
  }
  // Keep the existing age/feature-specific library for other cues. Give each
  // passage its own concrete question instead of replaying the QR explanation.
  const interpretation=g.interpretation||g.context||g.meaning;
  const scene=story?.beats[g.region]||reflection[g.region];
  const answer=shared[g.region];
  return {tradition:g.meaning,scene,answer,interpretation,practice:g.practice,
    detail:g.meaning,extra:[scene,answer].join(" ")};
}
function topics(cards,groups,adult){
  const nose=groups.find(g=>g.region==="nose");
  const career=groups.some(g=>g.rule==="long-clear-eyes"&&!g.disputed);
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
    if(key==="money"&&nose){
      first="전통에서 재백궁이라 부른 코에는 재물을 담는 곳간 이야기가 따라와요. 모양이 앞으로 모을 돈을 정해 주지는 않아요. 곳간이 가득 찬 날보다 한 계절이 지나고도 얼마나 남았는지를 생각해 보세요.";
    }
    if(key==="work"&&!career){
      first=c.interpretation;
      second="지금 하는 일에서 누가 시키지 않아도 손이 먼저 가는 부분이 있나요? 다음 업무를 고를 때 그 일을 실제로 얼마나 자주 할 수 있는지, 먼저 해 본 사람에게 물어보세요.";
    }
    return {...c,title:entry.title,interpretation:first+"\n\n"+second};
  });
}

export function mirrorReading(source,audience){
  const {groups,digest,plan}=source;
  const adult=audience==="adult",young=audience==="child"||audience==="teen";
  const story=(adult||audience==="teen")?faceModelStory(groups,audience):null;
  const arc=story&&story.id!=="align"?
    {intro:story.focus+" "+story.open,headline:story.focus,close:story.end}:
    young?discovery:companion;
  if(groups.some(g=>!Object.hasOwn(shared,g.region)))return source;
  const scenes=[],cards=[],details=[];
  function say(anchor,label,text,focus=true){
    let line="";
    function emit(){
      if(line)scenes.push({anchor,label,text:line,stageFocus:anchor&&focus?[anchor]:[],paragraph:true,rate:.96,pause:570});
      line="";
    }
    for(const sentence of text.replace(/\s+/gu," ").trim().split(/(?<=[.!?])\s+/u)){
      if(count(line+" "+sentence)>sourcedFaceVoiceSceneLimit)emit();
      line+=(line?" ":"")+sentence;
    }
    emit();
  }
  say(groups[0].region,"오늘 거울에서 찾을 한마디",arc.intro+" 얼굴로 앞날을 맞히기보다, 옛 관상에 얽힌 이야기에서 내게 맞는 답을 골라보는 시간이에요.",false);
  for(const [i,g] of groups.entries()){
    const {tradition,scene,answer,interpretation,practice,detail,extra}=chapter(g,adult,young,story);
    say(g.region,g.title,g.observation+" "+tradition);
    const reading=interpretation&&interpretation!==tradition?interpretation:null;
    if(reading)say(g.region,g.title,reading);
    else if(scene!==tradition)say(g.region,g.title,scene);
    // Say one concrete example or application, not two stock passages per feature.
    say(g.region,g.title,reading?(practice||answer):answer);
    details.push({...g,mirrorDetail:detail+"\n\n"+extra});
    cards.push({id:"sourced-"+i,title:g.title,meaning:g.meaning,interpretation,practice,basis:g.observation,regions:[g.region]});
  }
  say(null,"오늘의 관상 이야기",arc.close);
  const total=scenes.reduce((n,s)=>n+count(s.text),0);
  if(total>2450||scenes.length>27||scenes.length<6||scenes.some(s=>count(s.text)>sourcedFaceVoiceSceneLimit))return source;
  const pacing=total>=1100?{guidedFacePacing:true,readingTargetMs:Math.min(234000,Math.max(180000,Math.round((total*150+scenes.length*420)/1000)*1000))}:{};
  return {groups:details,plan:{version:plan.version,title:plan.title,scenes,...pacing},
    digest:{...digest,edition,headline:arc.headline,cards:[...cards,...topics(digest.cards,groups,adult)]}};
}

// The public QR must not include the stored face report, evidence, geometry or
// authoring metadata. Reuse only observations already public in the sections.
export function publicMirrorFields(report,sections){
  const d=report?.faceDigest;
  if(report?.faceNarrationFlavor!=="source-first"||report.faceConsultationStatus!=="ready"||
    d?.edition!==edition||!Array.isArray(d.cards)||typeof d.headline!=="string")return {};
  const cards=d.cards.map(({id,title,interpretation,practice,regions,topicAnswer})=>{
    const card={id,title,interpretation};
    if(topicAnswer)return card;
    const basis=sections.find(s=>s.key===regions?.[0]&&s.visibility==="visible")?.observation;
    return {...card,practice,basis};
  });
  if(cards.some(c=>Object.values(c).some(value=>typeof value!=="string")))return {};
  return {faceConsultationStatus:"ready",faceDigest:{edition,headline:d.headline,cards}};
}
