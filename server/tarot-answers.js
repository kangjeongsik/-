import {cardAnswerPairs} from "./tarot-answer-bank.js";
import {tarotDepthFor,tarotCardCue} from "./tarot-depth-copy.js";
import {tarotQuestion} from "../src/tarot-question-bank.js";
import {tarotQuestionMedia} from "../src/tarot-door-media.js";
import {questionCardMeaning,questionCardCue} from "./tarot-question-context.js";

// The selector can pick only a focus and a next step. All words shown to customers
// are editorial copy. A model never writes or paraphrases a sentence in this path.
const topics={
 love:{subject:"연애운", open:"마음을 표현해 보세요.",wait:"지금은 고백보다 상대의 반응을 먼저 보세요.",care:"관계를 서두르지 말고 두 사람의 속도를 맞춰보세요.", sign:"상대도 먼저 연락하거나 다음 만남을 제안하는지", falseSign:"말 한마디를 상대의 확답처럼 읽는 것", steps:["상대가 편하게 거절할 수 있는 가벼운 제안부터 해보세요.","운을 시험하듯 고백하기보다, 서로 편하게 함께한 순간이 있었는지 돌아보세요."]},
 crush:{subject:"짝사랑", open:"호감이 있다면 먼저 표현해 보세요.",wait:"지금 고백하는 건 좋은 생각이 아니에요.",care:"고백부터 하기보다 둘이 편하게 대화할 기회를 만들어 보세요.",sign:"상대도 대화를 이어가거나 먼저 질문하는지",falseSign:"친절을 곧바로 호감이라고 단정하는 것",steps:["둘이 좋아하는 주제로 먼저 말을 걸어보세요.","다음 만남을 가볍게 제안한 뒤 상대의 답을 기다려 보세요."]},
 reunion:{subject:"재회운",open:"다시 말을 건넬 여지는 있어요.",wait:"지금 연락한다고 관계가 나아질 때는 아니에요.",care:"전에 멀어진 이유가 달라졌는지 먼저 확인하세요.",sign:"그때 해결하지 못했던 문제에 서로 다르게 행동할 수 있는지",falseSign:"그리움만으로 예전 문제도 해결됐다고 넘기는 것",steps:["상대가 연락을 원하지 않았다면 그 의사를 그대로 존중하세요.","다시 이어지고 싶다면 예전과 다르게 할 수 있는 것 하나를 먼저 정리해 보세요."]},
 money:{subject:"재물운",open:"돈이 들어올 가능성에 무게가 실려요.",wait:"지금은 새로 돈을 쓰거나 넣기보다 지키는 게 먼저예요.",care:"돈이 오갈 수는 있어도 실제로 얼마가 남는지부터 보세요.",sign:"받을 돈의 액수와 입금일이 정해졌는지",falseSign:"아직 받지 않은 돈을 이미 들어온 것처럼 계산하는 것",steps:["아직 받지 못한 돈이 있다면 받을 날짜부터 확인해 보세요.","다음 지출 하나를 정해두고, 결제 전에 그 돈을 써서 얻는 게 뭔지 따져보세요."]},
 work:{subject:"직장운",open:"일에서 한 걸음 앞에 나서도 좋아요.",wait:"지금은 일을 더 떠맡기보다 맡은 범위를 정리하세요.",care:"일을 시작하기 전에 책임과 권한을 나눠두세요.",sign:"누가 결정하고 어디까지 맡는지가 분명한지",falseSign:"말로만 합의한 업무 범위가 끝까지 유지될 거라고 보는 것",steps:["새 역할을 제안받으면 기대하는 결과와 기한을 먼저 물어보세요.","상대에게 바로 대답하기 어렵다면 내가 맡을 수 있는 범위부터 적어보세요."]},
 study:{subject:"학업·시험운",open:"지금은 해본 것을 직접 시험해 보기 좋아요.",wait:"새 범위를 늘리기보다 자주 틀린 곳부터 정리하세요.",care:"시간을 늘리기 전에 공부 방법이 맞는지 확인하세요.",sign:"틀렸던 문제를 이유까지 설명할 수 있는지",falseSign:"오래 앉아 있었다는 이유로 실력이 늘었다고 보는 것",steps:["틀린 문제를 한 종류만 골라 이유부터 설명해 보세요.","새 교재를 펴기보다 지난번 막힌 문제 하나를 다시 풀어보세요."]},
 business:{subject:"사업운",open:"큰 확장보다 돈을 받고 작은 거래부터 한 번 끝내보세요.",wait:"지금 규모를 키우는 건 좋은 선택이 아니에요.",care:"관심을 보이는 말과 실제 돈을 내는 반응을 구분하세요.",sign:"유료 주문이 끝까지 진행되거나 고객이 다시 찾는지",falseSign:"칭찬과 문의가 늘어난 것을 실제 매출로 여기는 것",steps:["한 가지 상품이나 서비스만 골라 유료 주문을 한 건 끝내보세요.","드는 돈과 받는 돈을 한 건 기준으로 써 보고, 남는 금액부터 확인하세요."]},
 relationships:{subject:"인간관계운",open:"먼저 대화를 열어도 좋아요.",wait:"지금 설득하려 하기보다 한발 물러나세요.",care:"참고 넘기기보다 지킬 선을 짧게 말하세요.",sign:"상대도 약속을 지키거나 먼저 조율하려 하는지",falseSign:"내가 계속 맞춰줘야만 관계가 유지되는 걸 당연하게 여기는 것",steps:["불편했던 일이 있다면 추측 대신 어떤 행동이 불편했는지 말해보세요.","한 번 들어주기 어려운 부탁은 이유를 길게 설명하기보다 가능한 범위만 전하세요."]},
 career:{subject:"진로·이직운",open:"관심 있는 방향을 실제로 한 번 시험해 보세요.",wait:"지금 바로 그만두거나 방향을 확 바꾸기보다는 준비가 먼저예요.",care:"직함이 멋진지보다 그 일을 매일 할 수 있는지 보세요.",sign:"실제로 맡을 일과 내가 해온 경험이 맞닿는지",falseSign:"지금 답답하다는 이유만으로 새 자리가 무조건 낫다고 보는 것",steps:["관심 있는 일에서 하루 동안 실제로 하는 일을 찾아보세요.","잘한 일 하나를 구체적인 결과와 함께 정리해 지원 여부를 판단해 보세요."]},
 general:{subject:"종합운",open:"미뤄둔 일 하나는 시작해도 좋아요.",wait:"지금은 벌이기보다 막힌 곳부터 풀어야 해요.",care:"두 가지를 다 잡기보다 지금 중요한 하나부터 정하세요.",sign:"작게 움직였을 때 부담은 줄고 원하는 변화는 보이는지",falseSign:"기대가 커졌다는 이유로 바로 큰 약속을 하는 것",steps:["이번 주에 끝낼 수 있는 일 한 가지를 골라보세요.","계획에서 빠져도 괜찮은 약속 하나를 지우고 여유를 남기세요."]}
};
export const tarotChoiceSchema={type:"object",properties:{nextAction:{type:"string",enum:["first","second"]},emphasis:{type:"string",enum:["present","direction"]}},required:["nextAction","emphasis"],additionalProperties:false};
export const tarotChoiceInstructions="검토된 카드 해석을 고객이 고른 질문에 적용한다. 질문이 있으면 주제 전체가 아니라 그 질문의 상황과 판단 기준에 맞는 행동을 고른다. 카드 슈트가 다른 분야를 떠올리게 해도 질문과 무관한 지출·업무·연애 조언을 끼워 넣지 않는다. 주어진 선택 항목 중 하나씩 코드만 고른다. past·present·direction 순서와 카드·방향은 변경하지 않는다. 상대 마음, 확정 수익이나 미래 사건을 추정하지 않는다. 문장을 작성하지 않는다.";
const studyCardCopy={
 "1-6":[
  "공부하고 싶은 게 많을수록, 지금 끝낼 범위 하나부터 정하세요. 이것저것 조금씩 보는 것보다 한 단원을 마치는 게 더 도움 돼요.",
  "책이나 강의를 더 찾기보다 손에 있는 교재에서 한 단원부터 끝내세요. 선택지를 줄여야 공부가 앞으로 나갑니다."
 ],
 "2-2":[
  "기대보다 낮은 점수가 마음에 걸렸다면, 점수와 실수를 나눠서 보세요. 실수한 이유를 알아야 다음에 바꿀 게 보입니다.",
  "지난 시험이 아쉬웠다면 그 점수에 매달리지 마세요. 오답에서 자꾸 틀리는 유형 하나를 골라 왜 막혔는지 짚어볼 때예요."
 ],
 "1-3":[
  "익숙한 공부가 지루해졌다면 읽는 분량을 늘리지 마세요. 같은 내용이라도 문제를 먼저 풀어보면 막히는 지점이 드러납니다.",
  "읽는 공부에서 직접 푸는 공부로 넘어가 보세요. 책을 덮고 비슷한 문제를 풀어 보면 아는 것과 익숙하기만 한 것이 구분돼요."
 ]
};
function entry(card,key,question){
 const pair=cardAnswerPairs[card.id];if(!pair)throw Error("invalid_tarot_card");
 const n=card.reversed?1:0;
 let copy=(key==="study"?studyCardCopy[card.id]?.[n]:null)??pair[n];
 if(card.id==="1-1"&&!["love","crush"].includes(key))
   copy=card.reversed?"서로 기대하는 게 어긋날 수 있어요. 중요한 일을 정하기 전에 상대가 원하는 것도 직접 확인하세요.":"혼자 밀기보다 뜻이 맞는 사람과 손잡으세요. 서로 같은 조건을 원하는지 확인하면 좋은 협력이 될 수 있어요.";
 if(["love","crush"].includes(key)&&card.id==="1-1")copy=card.reversed?"관심이나 노력의 방향이 서로 다를 수 있어요. 내 마음만큼 상대도 편하게 다가오는지 먼저 보세요.":"서로 호감이 오갔다면 먼저 마음을 표현해도 좋아요. 답을 재촉하지 말고 상대가 편하게 생각할 여지를 주세요.";
 if(key!=="money"&&card.id==="3-13"&&!card.reversed)
  copy="한 번에 판을 키우기보다 이미 쌓은 능력부터 쓰세요. 오래 유지할 수 있는 선택에 힘이 실려요.";
 if(!["money","business"].includes(key)&&card.id==="M21"&&!card.reversed)
  copy="하던 일을 끝까지 마무리하세요. 새로운 일로 넘어가기 전에 지금 결과를 내 손에 쥐는 쪽이 좋아요.";
 if(question)copy=questionCardMeaning(key,question.id,card,copy);
 return {card,copy,state:pair[n+2],label:card.name+" "+(card.reversed?"역방향":"정방향")};
}
const advice=(topic,state)=>state==="o"?topic.open:state==="w"?topic.wait:topic.care;
export function tarotChoiceInput(prepared){
 const key=prepared.evidence.topicKey,topic=topics[key]??topics.general;
 const focus=tarotQuestion(key,prepared.evidence.questionId);
 return {topic:topic.subject,...(focus?{question:focus.title,questionContext:{past:focus.past,present:focus.present,direction:focus.direction}}:{}),cards:prepared.cards.map((c,i)=>{const a=entry(c,key,focus);return {position:["past","present","direction"][i],card:a.label,meaning:a.copy};}),options:{first:focus?.doors[0].title??topic.steps[0],second:focus?.doors[1].title??topic.steps[1],emphasis:["present","direction"]}};
}

const doorIds=["advance","refine","pause"];
const sentences=new Intl.Segmenter("ko",{granularity:"sentence"});
function selectedQuestionStory(prepared,focus,entries,key,mode){
 const [p,c,f]=entries;
 const cue=entry=>questionCardCue(key,entry.card,tarotCardCue(entry));
 const paragraphBreak=String.fromCharCode(10,10);
 const sections={
   summary:focus.title+" 세 장을 따라, 지금 고를 수 있는 길을 찾아볼게요.",
   past:p.label+"부터 볼게요. "+p.copy+paragraphBreak+focus.past+" "+cue(p),
   present:c.label+"에서 지금 살펴볼 단서가 보여요. "+c.copy+paragraphBreak+focus.present+" "+cue(c),
   direction:f.label+"이 비추는 다음 장면이에요. "+f.copy+paragraphBreak+focus.direction+" "+cue(f),
   connection:p.label+"은 지난 선택을 돌아보게 하고, "+c.label+"은 지금 확인할 점을 짚어줘요. "+f.label+"은 어디에서부터 움직여 볼지 보여줘요. 세 장을 읽고 나면 같은 질문 안에서도 선택의 여지가 보입니다.",
   caution:"세 길 중 어느 것도 자동으로 좋은 결과를 약속하진 않아요. 지금 가장 바꾸고 싶은 것과 그대로 지키고 싶은 것을 하나씩 떠올려 보세요.",
   advice:"처음에 고른 질문으로 돌아와 볼게요. 지금의 나에게 가장 필요한 길은 어느 쪽인가요?"
 };
 const media=tarotQuestionMedia(key,focus.id);
 const tarotEndings=focus.doors.map(({title,body},i)=>{
   const card=[f,c,p][i];
   const route={id:doorIds[i],title,media:media?.[i]};
   const [first,...rest]=Array.from(sentences.segment(body),part=>part.segment.trim()).filter(Boolean);
   const studyTrio=key==="study"&&p.card.id==="1-6"&&c.card.id==="2-2"&&f.card.id==="1-3"&&[p,c,f].every(e=>e.card.reversed);
   if(studyTrio&&focus.id==="exam"&&i===1)return {...route,
     body:"지금은 새 문제집보다, 이미 놓친 점수부터 되찾으세요. 소드 3 역방향은 지난 점수를 곱씹는 대신 어디서 틀렸는지 보라는 카드예요. 오늘 자주 틀린 유형 세 문제를 골라 해설 없이 다시 푸세요. 시험장에 가져갈 건 더 많은 페이지가 아니라, 이제 안 틀릴 한 가지예요."};
   const principle=sentences.segment(card.copy)[Symbol.iterator]().next().value?.segment.trim();
   return {...route,body:[first,card.label+"의 조언도 여기서 써볼 수 있어요. "+principle,...rest].join(" ")};
 });
 return {mode,editorialVersion:"card-answers-v2",tarotQuestion:{id:focus.id,title:focus.title},tarotEndings,
   overview:{hook:sections.summary,opportunity:focus.direction,caution:sections.caution,closing:sections.advice},
   sections:Object.entries(prepared.labels).map(([key,title])=>({key,title,body:sections[key]}))};
}

export function composeTarotAnswers(prepared,choice={},mode="demo"){
 const key=prepared.evidence.topicKey,topic=topics[key]??topics.general;
 const focus=tarotQuestion(key,prepared.evidence.questionId),[p,c,f]=prepared.cards.map(o=>entry(o,key,focus));
 if(focus)return selectedQuestionStory(prepared,focus,[p,c,f],key,mode);
 const chosen=choice.emphasis==="present"?c:f;
 const tip=topic.steps[choice.nextAction==="second"?1:0];
 const forward=advice(topic,f.state);
 const bothOpen=c.state==="o"&&f.state==="o";
 const verdict=bothOpen?"유리함":f.state==="w"||c.state==="w"?"신중함":"조건부 가능";
 const hook=f.state==="w"?topic.subject+"은 한 박자 쉬어가는 편이 낫겠어요.":bothOpen?topic.subject+"에서 직접 움직일 만한 흐름이 잡혔어요.":topic.subject+"에서는 지금 확인한 사실이 다음 선택을 가릅니다.";
 const concrete=key==="money"?(f.state==="o"?"카드는 수입 쪽에 힘을 실어 주지만, 아직 확정된 돈은 아니에요.":"크게 늘리는 것보다 내 통장에서 새는 돈을 막는 게 더 도움이 되는 흐름이에요."):(
   key==="business"&&f.state==="o"?"가능성을 보여주는 건 좋은 말의 개수가 아니라 실제로 완료된 한 건이에요.":"앞으로의 카드는 방향을 보여줘요. 무엇이 달라졌는지는 행동을 보고 판단하세요.");
 const futureLead=["love","crush"].includes(key)&&f.card.id==="1-1"&&!f.card.reversed?"고백해 보세요. 컵 2 카드가 그렇게 이야기하네요.":
   ["love","crush"].includes(key)&&f.card.id==="1-1"&&f.card.reversed?"지금 고백하는 건 좋은 생각이 아니라고 컵 2 카드가 이야기하네요.":forward;
 const cautionLead=key==="money"?"받기로 한 돈이 있어도, 실제로 들어오기 전에는 그 돈을 쓸 계획을 잡지 마세요.":"조심할 점은 "+topic.falseSign+"이에요.";
 const studyPractice=key==="study"&&f.card.id==="1-3"&&f.card.reversed;
 const futureDetail=key==="business"&&f.card.id==="M21"&&!f.card.reversed?"세계 정방향은 일을 끝내고 결과를 확인하는 카드예요. 계획을 더 키우기보다, 실제 고객 한 명에게 제공을 끝내고 그 반응을 보세요.":f.label+"이 보여주는 포인트예요. "+f.copy;
 const pastDetail=key==="money"&&p.card.id==="3-13"&&p.card.reversed?"겉보기엔 큰 거래여도 비용과 뒤처리를 빼고 나면 남는 게 적을 수 있어요. 전에 그렇게 기대만큼 남지 않은 일이 있었다면, 이번엔 매출보다 순이익을 먼저 보세요.":p.copy;
 const presentDetail=key==="money"&&c.card.id==="1-8"&&!c.card.reversed?"받을 만한 성과는 있어요. 이미 마친 일에서 받을 대금이 있거나, 다시 연락해볼 거래가 있는지부터 살펴보세요.":c.copy;
 const futureCopy=key==="money"&&f.card.id==="M3"&&f.card.reversed?"사람이나 일에 계속 돈을 보태다 보면 정작 나한테 남는 게 줄 수 있어요. 새 비용이 생기면 바로 내기보다 꼭 필요한지 한 번 멈춰 보세요.":f.copy;
 const sections={
  summary:hook+"\n\n세 장 중 "+chosen.label+"에 특히 주목해 보세요. "+"지금 확인할 기준은 "+topic.sign+"입니다.",
  past:p.label+"부터 볼게요. "+pastDetail+"\n\n이 첫 장은 지난 경험이 지금의 선택에 어떤 영향을 주는지 돌아보게 해요. 예전의 선택을 무조건 되풀이할 필요는 없어요.",
  present:c.label+(c.state==="o"?"은 이제 챙길 수 있는 몫이 있다는 뜻이에요. ":c.state==="w"?"은 지금 속도를 늦추라는 뜻이에요. ":"은 지금 확인할 점을 짚어줘요. ")+presentDetail,
  direction:studyPractice?futureCopy+" "+f.label+"은 익숙한 방식에서 한 발 벗어나 보라는 카드예요.":futureLead+"\n\n"+futureDetail .replace(f.copy,futureCopy)+" "+concrete,
  connection:studyPractice&&c.card.id==="2-2"&&c.card.reversed?"공부법을 바꾸는 기준은 새 교재가 얼마나 좋아 보이느냐가 아니에요. 자주 틀렸던 유형을 책 없이 풀고 답의 이유까지 말할 수 있는지가 기준이에요.":key==="money"&&f.state==="w"?"지난 거래에서 기대와 실제로 남은 돈이 달랐다면, 이번엔 순서를 바꿔보세요. 받을 몫을 먼저 챙기고, 새로 나갈 돈은 그다음에 정하는 거예요.":"첫 장과 마지막 장의 차이를 보세요. 지난번처럼 바로 판단하기보다, 이번에는 "+topic.sign+" 직접 보고 결정하세요.",
  caution:key==="study"?"해설을 읽자마자 이해됐다고 해서 다음에도 풀 수 있는 건 아니에요. 답을 가리고 첫 줄부터 써볼 수 있는지 확인하세요.":cautionLead+" "+(f.state==="w"?"조건이 달라지기 전까지는 큰 결정을 밀어붙이지 마세요.":"좋은 흐름이라도 아직 확인하지 않은 것까지 좋다고 보지는 마세요."),
  advice:key==="study"?tip+" 오늘 틀린 문제 하나를 표시해 두고, 내일은 해설 없이 한 번 더 풀어보세요.":tip+" "+(key==="money"?"돈을 더 쓰기 전에, 들어올 돈과 이미 들어온 돈을 따로 적어보면 판단이 쉬워져요.":"말보다 행동에서 달라진 점이 있는지 보세요. 그게 다음 선택의 기준이 될 거예요.")
 };
 const paragraphBreak=String.fromCharCode(10,10);
 sections.past=sections.past.split(paragraphBreak)[0];
 for(const [role,card] of [["past",p],["present",c],["direction",f]]){
   sections[role]+=paragraphBreak+tarotDepthFor(key,role,card);
 }
 // The final report, on-screen film and TTS read the same approved wording.
 return {mode,editorialVersion:"card-answers-v2",overview:{verdict,hook,opportunity:tip,caution:cautionLead,closing:sections.advice},
   sections:Object.entries(prepared.labels).map(([key,title])=>({key,title,body:sections[key]}))};
}
