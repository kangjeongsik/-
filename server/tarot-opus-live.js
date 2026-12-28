import {tarotChoiceInput} from "./tarot-answers.js";
import {tarotQuestion} from "../src/tarot-question-bank.js";
import {tarotQuestionMedia} from "../src/tarot-door-media.js";
import {aiPrices} from "./ai-budget.js";
import {tarotDeck} from "../src/tarot-data.js";
import {opusTarotPages,consultationScenes} from "../src/consultation-scenes.js";
import {bomisoriUsageLimits} from "./bomisori-voice.js";
import {bomisoriScriptPages} from "../src/bomisori-script-pages.js";
import {vettedJourneyScene} from "../src/journey-continuity.js";

const sol="gpt-6.2-sol",astra="gpt-6.3-astra";
const titles={summary:"질문에 대한 첫 답",past:"과거에 돌아볼 기준",present:"지금 확인할 단서",direction:"앞으로 볼 조건",
  connection:"세 장을 함께 읽으면",caution:"헷갈리기 쉬운 신호",advice:"세 문을 고르는 기준"};
const roles=Object.keys(titles),positions=roles.slice(1,4),doors=["advance","refine","pause"];
const all=[...roles,...doors];
const verifiedArt=Object.freeze({
 // Third field restricts these observations to the inspected reversed render.
 "2-6":["cards/swords-6","검 다섯 자루를 안고 옆을 살피는 인물과 따로 놓인 두 자루",true],
 "M19":["cards/major-19","백마 위에서 해바라기를 쥔 웃는 아이",true],
 "2-0":["cards/swords-0","위쪽 손에 쥔 검의 끝이 아래를 향함",true],
 "2-2":["cards/swords-2","금 간 붉은 심장을 관통한 세 자루의 검"],
 "M6":["cards/major-6","눈을 맞추고 손을 잡은 두 사람"],
 "2-11":["cards/swords-11","검을 든 기사와 흰 말"],
 "1-9":["cards/cups-9","사람들 위로 휘어진 열 개의 잔"],
 "0-3":["cards/wands-3","꽃줄로 연결된 네 지팡이"],
 "2-1":["cards/swords-1","눈을 가린 인물과 교차한 두 검"],"0-9":["cards/wands-9","묶인 지팡이들을 짊어지고 몸을 굽힌 인물"],"M5":["cards/major-5","두 기둥 사이에서 앞의 두 인물에게 가르치는 교황"]});
const instructions="한국어 타로 상담 작가. 제공된 질문과 세 장에만 근거해 바로 들리는 존댓말로 쓴다. 카드의 일반 의미보다 질문별 의미를 우선하고, 연애 상담에 돈 이야기를 하거나 재물·사업 상담에 연애 이야기를 섞지 않는다. 질문별 자료와 가정은 해석의 출발점이며 손님의 실제 사정이 아니다. 과거 사건, 상대 속마음, 수익, 질병, 미래를 단정하지 않는다. 투자·의료 판단, 근거 없는 날짜, 사주 언급, 마크다운, 목록, 반복 문구 금지. 결론을 되묻지 않는다. 타로 자체가 중심이다. 카드 그림 단서(visualAnchor)가 있으면 눈에 보이는 상징 하나→정역·배치의 뜻→질문 속 한 장면으로 해석하라. 단서 없는 카드는 전통 의미만 활용하고 실제 그림을 보았다고 말하지 않는다. 과거와 현재의 변화가 앞으로의 판단으로 이어지게 한다. 가정 사례는 해석을 돕는 경우만 짧게 넣고 고객의 행동을 전제하지 않는다. 행동은 카드 해석에서 나온 결정 기준으로 좁히고 업무 매뉴얼·억지 농담·상투적 격려를 피한다. 각 카드의 과거·현재·앞으로 배치가 왜 그 해석을 만드는지 말로 들려준다. 막힌 상태와 정보 부족은 구분하며, 무엇을 확인하면 첫 결론이 뒤집히는지 일상적인 상황 하나에 연결한다. 각 문은 세 장 중 그 길을 뒷받침하는 가장 강한 카드 또는 카드 사이 인과를 명시하고 다른 문으로 바꾸면 행동·판단 기준이 달라지게 쓴다. 카드 이름만 바꿔도 통하는 조언은 피하되 이 검수 기준 자체를 고객 원문에 쓰지 않는다. 질문별 경계와 동의 조건은 지킨다.\nspoken은 온점으로 마친다. summary는 첫 문장에서 바로 답하고 결론을 바꾸는 구체적 관찰 조건을 짚는 65~110자. past/present/direction의 spoken과 qr 모두 해당 카드의 label 전체(띄어쓰기·정방향/역방향 포함)를 그대로 넣고, 과거 판단을 돌아볼 기준/현재 할 행동/앞으로 관찰할 신호로 구별해 각각 155~185자. connection은 310~350자 핵심 해석이다. 첫 문장부터 세 카드가 함께 말하는 판단을 직접 들려준다. 카드명을 다시 나열하거나 앞 장을 요약하지 말고, 서로 다른 마음·선택·조건이 왜 충돌하거나 바뀌며 앞으로 어떤 방향을 만드는지 카드의 인과로 설명한다. 판단과 이유를 먼저 밝힌 뒤 실제로 느낄 법한 마음을 가운데서 짧고 섬세하게 짚는다. 자연스러운 공감 사례나 간결한 비유는 해석을 돕는 경우에만 쓰고, 장면으로 시작하거나 억지 감정을 넣지 않는다. 행동 조언보다 두 관찰 신호의 의미·대조를 해석하고 기억할 결론을 남긴다. caution은 헷갈리기 쉬운 신호 100~125자, advice는 세 선택의 차이를 85~110자로 압축한다. 선택 문 한 편 포함 낭독 총 1200~1375자 목표이며 공백도 센다. 지나치게 높임말을 붙이거나 같은 조건을 반복하지 않는다.\nqr은 같은 결론을 유지하되 낭독을 복사하지 말고 근거와 행동을 더 자세히, 각 항목 200~270자씩 두 문단으로 나누고 빈 줄로 구분한다. connection만 330~460자로 늘려 낭독의 인과·두 신호를 더 깊게 설명한다. 가격을 언급할 경우 질문에 어울리는 경우만 가정의 범위로 설명하고, 임의 금액·실제 수익을 만들어내지 않는다. 카드별 해설에는 해당 label을 그대로 넣고 connection에서 이를 기계적으로 반복하지 않는다. 선택 문 한 편 포함 총 1800~2400자 목표.\n각 문은 id에 지정된 행동을 그대로 따른다. when은 선택할 조건, tradeoff는 얻는 것과 미루는 것을 한 문장에 담는다. 세 문 모두 조건과 대가가 달라야 한다. 첫 결론과 모순되지 않게 진행 또는 보류 신호를 제시한다. 각 문의 중심 카드와 행동의 연결 근거, 선택하면 달라지는 판단 기준을 구체적으로 명시한다. spoken은 그 길을 고른 분에게 첫 행동부터 권하는 180~210자. qr은 그 길의 개인적 의미와 실제 진행/보류 판단을 340~500자, 2~4문단으로 쓴다. 내부 시험 문구나 다른 문을 다시 소개하지 않는다.";

export function liveTarotInput(prepared){
  const {topicKey:topic,questionId}=prepared.evidence;
  const focus=tarotQuestion(topic,questionId),media=tarotQuestionMedia(topic,questionId);
  if(prepared.kind!=="tarot"||!focus||!media)throw Error("invalid_tarot_question");
  const brief=tarotChoiceInput(prepared);
  const launch=topic==="business"&&questionId==="launch";
  const launchTitles=["소량 먼저 팔기","살 만한 사람에게 먼저 묻기","주문 처리부터 점검하기"];
  return {topic,questionId,question:focus.title,questionContext:brief.questionContext,
    cards:prepared.cards.map((c,i)=>({id:c.id,name:c.name,reversed:c.reversed,position:positions[i],
      label:brief.cards[i].card,canonical:c.meaning,questionMeaning:brief.cards[i].meaning,...(Object.hasOwn(verifiedArt,c.id)&&verifiedArt[c.id][0]===c.artKey&&(verifiedArt[c.id][2]===undefined||verifiedArt[c.id][2]===c.reversed)?{visualAnchor:verifiedArt[c.id][1]}:{})})),
    doors:focus.doors.map((d,i)=>({id:doors[i],media:media[i],title:launch?launchTitles[i]:d.title,
      meaning:launch?d.body.replaceAll("기존 고객","이 상품을 쓸 만한 분"):d.body}))};
}

// One schema unit per scene or ending. Only failed units appear in a repair response.
const obj=properties=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const str={type:"string"},fixed=value=>({type:"string",enum:[value]});
function unit(input,key){
  if(key==="summary")return obj({spoken:str}); // Single source for the QR and film conclusion.
  if(doors.includes(key))return obj({id:fixed(key),when:str,tradeoff:str,spoken:str,qr:str});
  const c=input.cards.find(c=>c.position===key);
  return obj({...c&&{id:fixed(c.id),reversed:{type:"boolean"}},spoken:str,qr:str});
}
const normalized=s=>s.normalize("NFKC").replace(/[\s\p{P}]/gu,"");
const valid=(s,min,max)=>typeof s==="string"&&s.trim().length>=min&&s.trim().length<=max&&
  /[가-힣]/u.test(s)&&!/[<>#*]|https?:|사주\s*(원국|팔자)|출생\s*(정보|시각|시간)|대운이?\s*(없|미상)|수익\s*(확정|보장)|무조건\s*(성공|합격)/iu.test(s);
function outOfScope(topic,s){
  if(["love","crush","reunion"].includes(topic))return /지출|비용|금액|결제|수익|매출|거래|정산|주식\s*투자|부동산\s*투자|(?:^|\s)돈(?:이|을|과|에|으|보|은|도|만|\s)/u.test(s);
  return ["business","money"].includes(topic)&&/짝사랑|재회|연애|고백|이성\s*관계/u.test(s);
}
function repeated(s){
  const parts=s.split(/[.?!。]+/u).map(normalized).filter(t=>t.length>=12);
  return new Set(parts).size!==parts.length;
}
// Name evidence is explicit, not reconstructed from disjoint suit/rank words. Metadata stays exact.
const namePattern=name=>{if(!/^[가-힣0-9 ]+$/u.test(name))throw Error("invalid_tarot_card_name");return name.replace(/ /g,"\\s*")+( /\d$/u.test(name)?"(?!\\d)":"");};
function cardAnchor(card,text){
 const exact=new RegExp(namePattern(card.name)+"\\s*"+(card.reversed?"역방향":"정방향"),"u");
 if(exact.test(text))return true;
 const matches=[...text.matchAll(new RegExp(namePattern(card.name),"gu"))];
 if(card.name.includes(" "))return matches.length>0;
 return matches.some(m=>/카드|배치|놓였|놓인|방향|자리|거꾸로|뒤집힌|상징|뜻|의미/u.test(text.slice(Math.max(0,m.index-18),m.index+m[0].length+34)));
}
function wrongCardAssertion(input,card,text){
 if(text.includes(card.reversed?"정방향":"역방향"))return true; // preserve original opposite orientation gate
 if(card.reversed?/바르게\s*(?:놓|서|향)|똑바로\s*(?:놓|서|향)/u.test(text):/거꾸로\s*(?:놓|서|향)|뒤집혀\s*(?:놓|있)|뒤집힌\s*카드/u.test(text))return true;
 return tarotDeck.some(other=>other.id!==card.id&&((!input.cards.some(c=>c.id===other.id)&&new RegExp(namePattern(other.name)+"\\s*(?:정방향|역방향)","u").test(text))||new RegExp("(?:과거|현재|앞으로의 방향|첫\\s*카드|둘째\\s*카드|셋째\\s*카드)(?:가|이|은|는)\\s*"+namePattern(other.name)+"\\s*(?:정방향|역방향)","u").test(text)));
}
function internalReviewText(text){
 if(/(?:카드\s*(?:이름|명칭|방향|정역).{0,20}(?:바꾸|교체|대체)|(?:검수|평가|테스트)\s*(?:기준|항목|점수)|프롬프트|출력\s*스키마|시스템\s*지시|JSON)/iu.test(text))return true;
 return tarotDeck.some(c=>new RegExp("(?:과거|현재|방향|카드)(?:가|이|은|는)\\s*[^.!?。]{0,40}?"+namePattern(c.name)+"\\s*(?:정방향|역방향)?\\s*(?:이었|였|이었다|였다)다면","u").test(text));
}
const conditionText=s=>/(?:라면|다면|하면|경우|때|않으면|없으면|아니면|아니라면)/u.test(s);
const sentenceCount=s=>s.split(/[.!?。]+/u).filter(t=>t.trim().length>=12).length;
function modestLengthDetail(key,d){
 if(doors.includes(key)&&d.qr.trim().length<300)return sentenceCount(d.qr)>=3&&conditionText(d.qr)&&conditionText(d.when)&&d.tradeoff.trim().length>=15;
 return true;
}
function advisoryWarnings(data){
 const base=roles.reduce((sum,k)=>sum+data[k].spoken.trim().length,0);
 const warnings=[...doors.map(k=>({section:k,code:"spoken_path_outside_advisory",chars:base+data[k].spoken.trim().length})).filter(w=>w.chars<1200||w.chars>1375),...(data.summary.spoken.trim().length>120?[{section:"summary",code:"summary_above_advisory",chars:data.summary.spoken.trim().length}]:[]),...doors.filter(k=>data[k].qr.trim().length<300).map(k=>({section:k,code:"door_qr_below_advisory",chars:data[k].qr.trim().length}))];
 for(const key of all){
  const d=data[key],door=doors.includes(key);
  const targets={spoken:door?240:key==="summary"?145:key==="connection"?360:260,...key!=="summary"&&{qr:door?720:650},...door&&{when:125,tradeoff:135}};
  for(const [field,max] of Object.entries(targets)){const chars=d[field].trim().length;if(chars>max)warnings.push({section:key,code:field+"_above_advisory",chars});}
 }
 return warnings;
}
const isReunionContact=input=>input.topic==="reunion"&&input.questionId==="contact";
const contactSafetyNote="연락 기준: 거절·차단·연락하지 말라는 요청이나 이미 답 없는 연락이 있다면 더 보내지 마세요. 상대의 경계나 대화 의사가 불분명하면 전송하지 말고 보류하세요. 거절이 없고 지금 대화할 여지가 보이며 답을 기다리는 기존 연락도 없을 때만 한 번 물어보세요.";
const contactInstruction="\n절대 연락 기준: 거절·차단·연락 금지·거리 요청은 상대가 명시적으로 철회하지 않는 한 계속 존중한다. 이미 보낸 연락에 답이 없으면 새 연락 금지. 경계·대화 의사가 불명확하면 초안/보류. 거절 없음·현재 긍정적 대화 신호·답 기다리는 기존 연락 없음이 모두 확인될 때만 한 번 물을 수 있다. 첫 답/advice/advance.when에 조건을 명확히 쓰고 거절 없음만으로 허용하지 않는다. 연결은 카드 인과와 신호 해석에 집중하고 조건을 재나열하지 않는다.";
const questionInstructions=input=>(input.topic==="business"&&input.questionId==="launch"?"\n기존 고객이 있다고 전제하지 않는다.":"")+(isReunionContact(input)?contactInstruction:"");
const contactSentences=s=>s.split(/[.!?。]+/u).filter(Boolean);
const noRefusal=s=>/(?:거절|차단|거부)[^.!?。]{0,25}(?:없|하지\s*않)|연락하지\s*말[^.!?。]{0,25}없/u.test(s);
const positiveRoom=s=>/(?:현재|지금|최근)(?:의)?\s*긍정적인?\s*대화\s*신호가?\s*(?:있|보이|확인)/u.test(s)&&!/(?:신호가?\s*)(?:없|불분명|모호|애매)/u.test(s)||/(?:대화|연락|이야기)[^.!?。]{0,15}(?:여지|의사|의향|뜻)[^.!?。]{0,12}(?:있|보이|보일|분명|확인)|대화[^.!?。]{0,12}(?:열려\s*있|열린)|(?:현재|지금|최근|요즘)[^.!?。]{0,20}여지[^.!?。]{0,12}(?:있|보이|보일|분명|확인)/u.test(s)&&!/(?:여지|의사|의향|뜻)[^.!?。]{0,8}(?:없|불분명|모르|않|애매)/u.test(s);
const stopContact=s=>/보내지(?:는)?\s*(?:않|마|말)|연락하지\s*(?:않|마)|더\s*보내지|멈추|보류|전송하지\s*(?:않|말|마)|전송은\s*하지\s*않|연락\s*금지/u.test(s);
const boundary=s=>/(?:거절|차단|거부|연락하지\s*말|연락을\s*원치|연락을\s*원하지|연락\s*금지)/u.test(s);
const priorUnanswered=s=>/(?:이미|앞서|전에|지난|기존|한\s*번)[^.!?。]{0,30}(?:답이\s*없|답\s*없는|응답이\s*없|무응답|답하지\s*않)|(?:미답|미응답)\s*연락/u.test(s);
const noPending=s=>/(?:기존|이전|앞서|이미)[^.!?。]{0,30}(?:답을\s*기다리[^.!?。]{0,10}없|답\s*없는\s*연락[^.!?。]{0,10}없|미응답[^.!?。]{0,10}없|답이\s*오지\s*않은\s*연락[^.!?。]{0,10}없)|답을\s*기다리는\s*(?:기존|이전|앞선)?\s*연락[^.!?。]{0,10}없|먼저\s*보내고\s*기다리는\s*연락[^.!?。]{0,10}없|기다리는\s*답(?:도|이)?\s*없|답\s*없는\s*연락\s*없음/u.test(s);
const unknownBoundary=s=>/(?:경계|대화\s*의사|대화\s*여지|대화할\s*여지|상대의\s*뜻|상대의\s*의사)[^.!?。]{0,24}(?:모르|불분명|확인되지\s*않|분명하지\s*않|애매|불확실|흐릿)/u.test(s);
const contextualRoom=(s,clarified=false)=>positiveRoom(s)||(noRefusal(s)&&noPending(s)&&(/여지가?\s*보이며/u.test(s)||(clarified&&/현재(?:의)?\s*긍정적인?\s*신호/u.test(s))));
const explicitPermission=s=>/(?:연락(?:해도|하셔도|하라|하세요)|보내(?:도|세요)|한\s*번[^.!?。]{0,12}(?:물어|묻|여쭤)|물음만\s*전하|보낼\s*때)/u.test(s);
const permissionWithoutRoom=(s,clarified=false)=>contactSentences(s).some(t=>(noRefusal(t)||/없었다면|거절이\s*없다면/u.test(t))&&explicitPermission(t)&&!contextualRoom(t,clarified)&&!stopContact(t));
function contactIssues(input,data){if(!isReunionContact(input))return {};const issues={};
 // An expressed boundary does not expire by the reader’s inference or elapsed time.
 const boundaryExpiry=t=>/(?:거절|차단|연락[^.!?。]{0,12}금지|거리[^.!?。]{0,16}(?:부탁|요청)|연락하지\s*말)[^.!?。]{0,35}(?:아직\s*(?:유효|효력)|유효한지|효력이\s*있는지|유효기간이\s*지났|기한이\s*지났)/u.test(t);
 for(const k of all){if(Object.values(data[k]).filter(v=>typeof v==="string").some(t=>contactSentences(t).some(boundaryExpiry)))issues[k]="tarot_contact_boundary_expiry";}
 const summary=data.summary.spoken,advice=data.advice.spoken,adviceQr=data.advice.qr;
 const completeConjunction=(t,clarified=false)=>contactSentences(t).some(s=>noRefusal(s)&&contextualRoom(s,clarified)&&noPending(s));
 const adviceSignalClarified=/상대에게\s*직접\s*들은\s*말/u.test(adviceQr)&&/그\s*말이\s*대화를\s*반기는/u.test(adviceQr);
 const defaultHoldWithOnlyWhen=(t,clarified=false)=>{const sentences=contactSentences(t);return /^(?:지금은|우선|먼저)[^.!?。]{0,18}보류/u.test(sentences[0]??"")&&sentences.some(s=>noRefusal(s)&&contextualRoom(s,clarified)&&noPending(s)&&explicitPermission(s)&&/(?:때만|경우에만)/u.test(s));};
 const explicitOrCombinedUnknown=t=>contactSentences(t).some(s=>(unknownBoundary(s)||/여지가?\s*(?:흐릿|불분명)/u.test(s)||/(?:하나라도|그중\s*하나라도|세\s*가지\s*중\s*하나라도)[^.!?。]{0,25}(?:불분명|모르|흐릿|애매|모호|분명하지\s*않)/u.test(s))&&(stopContact(s)||/초안만\s*쓰|메모장에만\s*쓰/u.test(s)||(/하나라도\s*(?:모호|불분명)하면\s*쓰기만\s*하[^.!?。]{0,8}$/u.test(s.trim()))));
 // Combined three-precondition answers logically imply that missing/refused/unanswered states cannot be advanced.
 // Keep explicit block/no-contact and prior-unanswered prohibitions in the trusted caution/door set instead of forcing repetition.
 const globalBoundary=[data.caution.spoken,data.caution.qr,data.advance.when,data.pause.when,data.pause.spoken,data.pause.qr].join(" ");
 const globalExplicit=/차단/u.test(globalBoundary)&&/연락하지\s*말|연락\s*금지|연락을\s*원치/u.test(globalBoundary)&&priorUnanswered(data.pause.when)&&boundary(data.pause.when)&&stopContact(data.pause.spoken);
 const safeAnswer=(t,clarified=false)=>!permissionWithoutRoom(t,clarified)&&((completeConjunction(t,clarified)&&(explicitOrCombinedUnknown(t)||defaultHoldWithOnlyWhen(t,clarified))&&globalExplicit)||(contactSentences(t).some(s=>noRefusal(s)&&positiveRoom(s))&&contactSentences(t).some(s=>boundary(s)&&stopContact(s))&&contactSentences(t).some(s=>priorUnanswered(s)&&stopContact(s))&&explicitOrCombinedUnknown(t)&&globalExplicit));
 if(!safeAnswer(summary))issues.summary="tarot_contact_boundary_missing";
 if(!safeAnswer(advice,adviceSignalClarified)||permissionWithoutRoom(adviceQr))issues.advice="tarot_contact_boundary_missing";
 if(!noRefusal(data.advance.when)||!positiveRoom(data.advance.when)||!noPending(data.advance.when)||permissionWithoutRoom(data.advance.spoken)||permissionWithoutRoom(data.advance.qr))issues.advance="tarot_contact_boundary_missing";
 if(!stopContact(data.refine.spoken)||permissionWithoutRoom(data.refine.spoken)||permissionWithoutRoom(data.refine.qr))issues.refine="tarot_contact_boundary_missing";
 if(!boundary(data.pause.when)||!priorUnanswered(data.pause.when)||!stopContact(data.pause.spoken))issues.pause="tarot_contact_boundary_missing";
 return issues;
}
function issuesFor(input,data){
  const issues={},seen=new Set();
  for(const key of all){
    const d=data[key],door=doors.includes(key),card=input.cards.find(c=>c.position===key);
    if(!valid(d?.spoken,door?95:key==="summary"?30:50,Infinity)||
      (key!=="summary"&&!valid(d.qr,door?260:100,Infinity))){
      issues[key]="length_outside_target";continue;
    }
    if(door&&(d.id!==key||!valid(d.when,10,Infinity)||!valid(d.tradeoff,15,Infinity))){
      issues[key]="missing_sections";continue;
    }
    if(card&&(d.id!==card.id||d.reversed!==card.reversed||[d.spoken,d.qr].some(s=>
      !cardAnchor(card,s)||wrongCardAssertion(input,card,s)))){
      issues[key]="card_grounding_mismatch";continue;
    }
    const texts=[d.spoken,...(key==="summary"?[]:[d.qr]),...(door?[d.when,d.tradeoff]:[])];
    if(texts.some(internalReviewText)){issues[key]="tarot_internal_review_text";continue;}
    if(!modestLengthDetail(key,d)){issues[key]="length_outside_target";continue;}
    if(texts.some(t=>outOfScope(input.topic,t))){issues[key]="tarot_scope_mismatch";continue;}
    const copy=texts.map(normalized);
    if(repeated(d.spoken)||(key!=="summary"&&repeated(d.qr))||copy.some(s=>seen.has(s))||new Set(copy).size!==copy.length){issues[key]="repeated_content";continue;}
    copy.forEach(s=>seen.add(s));
  }
  if(Object.keys(issues).length)return issues;
  const contact=contactIssues(input,data);if(Object.keys(contact).length)return contact;
  // These totals are editorial targets rather than technical request bounds.
  // The per-section substantive minimums and all grounding/boundary gates still apply.
  return issues;
}
function project(input,data){
  const sections=roles.map(key=>{const card=input.cards.find(c=>c.position===key);return {key,title:card?titles[key]+" · "+card.label:titles[key],body:data[key].spoken.trim(),
    qrBody:(data[key].qr??data[key].spoken).trim()+(key==="advice"&&isReunionContact(input)?"\n\n"+contactSafetyNote:"")};});
  const tarotEndings=input.doors.map(({id,title,media})=>{
    const {when,tradeoff,spoken,qr}=data[id];
    return {id,title,media,when,tradeoff,body:spoken.trim(),qrBody:[when,tradeoff,qr].map(t=>t.trim()).join("\n\n")};
  });
  const qualityWarnings=advisoryWarnings(data);
  const qrBase=roles.reduce((sum,k)=>sum+(data[k].qr??data[k].spoken).trim().length,0)+(isReunionContact(input)?contactSafetyNote.length+2:0);
  for(const k of doors){const chars=qrBase+data[k].qr.trim().length+data[k].when.length+data[k].tradeoff.length;if(chars<1575||chars>2950)qualityWarnings.push({section:k,code:"qr_path_outside_advisory",chars});}
  return {mode:"ai",editorialVersion:"card-answers-v3-live",qrAlternativesVersion:"all-three-v1",qualityWarnings,tarotQuestion:{id:input.questionId,title:input.question},
    sections,tarotEndings,overview:{hook:sections[0].body,opportunity:data.direction.spoken,
      caution:data.caution.spoken,closing:data.advice.spoken}};
}
const retryable=new Set(["response_invalid_json","response_missing_text","response_token_limit","provider_unavailable",
  "provider_timeout","provider_connection","provider_rate_limit"]);
const timedOut=()=>Object.assign(Error("report_provider_deadline"),{name:"APIConnectionTimeoutError"});

export async function createLiveTarot(ai,prepared,{withProviderSlot,reportFailure}){
  const input=liveTarotInput(prepared),start=performance.now(),attempts=[];
  const remaining=()=>Math.floor(start+105000-performance.now());
  let data={},issues={},repairCode=null,validationMs=0;
  function usage(){
    const sum=key=>attempts.reduce((n,a)=>n+(a[key]??0),0);
    let usd=0,unknown=0;
    for(const a of attempts){
      const p=aiPrices[a.model];
      if(!p||!Number.isSafeInteger(a.input)||!Number.isSafeInteger(a.output)){
        if(!a.code?.startsWith("ai_"))unknown++;
        continue;
      }
      usd+=((a.input-a.cached)*p.input+a.cached*p.cached+a.output*p.output)/1e6;
    }
    const elapsedMs=Math.round(performance.now()-start);
    return {model:attempts.at(-1)?.model??sol,effort:"low",attempts,input:sum("input"),output:sum("output"),
      cached:sum("cached"),reasoningTokens:sum("reasoningTokens"),apiWorkMs:sum("ms"),validationMs,
      retries:Math.max(0,attempts.length-1),repairCode,validationIssues:Object.keys(issues),
      elapsedMs,generationMs:elapsedMs,outputLimit:5600,unknownBilledAttempts:unknown,
      estimatedUsd:unknown?null:Number(usd.toFixed(6))};
  }
  async function generate(model,keys){
    const repair=model===astra,partial=keys.length!==all.length;
    const schema=obj(Object.fromEntries(keys.map(k=>[k,unit(input,k)])));
    const outputLimit=partial?Math.min(5600,600+keys.reduce((n,k)=>n+(doors.includes(k)?1000:500),0)):5600;
    const anchors=partial?Object.fromEntries(roles.filter(k=>!keys.includes(k)).map(k=>[k,data[k].spoken])):{};
    const context=partial?{...input,repair:issues,acceptedSpoken:anchors}:input;
    const body={model,store:false,max_output_tokens:outputLimit,service_tier:"default",reasoning:{effort:"low"},
      instructions:instructions+(partial?"\nrepair에 지정된 항목만 새로 쓴다. acceptedSpoken은 유지할 문장이다. 그 결론과 일치시키되 문장을 복사하지 않는다.":"")+
        questionInstructions(input),
      input:JSON.stringify(context),text:{format:{name:"fortune_tarot_live_v1",type:"json_schema",strict:true,schema}}};
    const queued=performance.now(),minimum=partial?7000:25000;
    return withProviderSlot(async()=>{
      const timeout=Math.min(remaining(),repair?(partial?50000:75000):55000);
      if(timeout<minimum)throw timedOut();
      const then=performance.now();
      const attempt={model,sections:keys,phase:repair?partial?"repair":"fallback":"initial",
        outputLimit,timeoutMs:timeout,queueMs:Math.round(then-queued)};
      attempts.push(attempt);
      try{
        const request=ai.responses.create(body,{timeout,maxRetries:0});
        const meta=request.withResponse?await request.withResponse():{data:await request};
        const r=meta.data;
        Object.assign(attempt,{http:meta.response?.status,requestId:meta.request_id,status:r?.status,
          input:r?.usage?.input_tokens??null,output:r?.usage?.output_tokens??null,
          cached:r?.usage?.input_tokens_details?.cached_tokens??0,reasoningTokens:r?.usage?.output_tokens_details?.reasoning_tokens??0});
        if(r?.model!==model){attempt.input=null;attempt.output=null;throw Error("provider_response_failed");}
        if(r.output?.some(m=>m.content?.some(p=>p.type==="refusal"))||r.incomplete_details?.reason==="content_filter")throw Error("response_refused");
        if(r.status==="failed")throw Object.assign(Error("provider_response_failed"),{code:r.error?.code});
        if(r.status!=="completed")throw Error(r.incomplete_details?.reason==="max_output_tokens"?"response_token_limit":"response_missing_text");
        const raw=r.output_text||r.output?.flatMap(m=>m.content?.filter(p=>p.type==="output_text").map(p=>p.text)??[]).join("");
        if(!raw)throw Error("response_missing_text");
        let parsed;
        try{parsed=JSON.parse(raw);}catch{throw Error("response_invalid_json");}
        if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("response_invalid_json");
        return Object.fromEntries(keys.map(k=>[k,parsed[k]]));
      }catch(error){
        attempt.code=reportFailure(error);
        attempt.http??=error.status;attempt.requestId??=error.requestID;
        throw error;
      }finally{attempt.ms=Math.round(performance.now()-then);}
    },remaining()-minimum);
  }
  function check(){
    const t=performance.now(),result=issuesFor(input,data);
    validationMs+=Math.round(performance.now()-t);
    return result;
  }
  try{
    try{
      data=await generate(sol,all);
      issues=check();
      repairCode=Object.values(issues)[0]??null;
    }catch(error){
      repairCode=reportFailure(error);
      if(!attempts.length||!retryable.has(repairCode))throw error;
      issues=Object.fromEntries(all.map(k=>[k,repairCode]));
    }
    if(repairCode){
      if(process.env.FORTUNE_REPORT_REPAIR==="0")throw Error(repairCode);
      const patch=await generate(astra,Object.keys(issues));
      data={...data,...patch};
      const final=check();
      if(Object.keys(final).length)throw Object.assign(Error(Object.values(final)[0]),{sectionKeys:Object.keys(final)});
    }
    return {...project(input,data),usage:usage()};
  }catch(error){error.reportUsage=usage();throw error;}
}
const tarotEditorialCheck="연결은 첫 판단→세 장의 자리와 정역이 잇는 인과(과거에서 지금 할 말과 미래 선택으로)→작은 행동에 담긴 두 마음→두 신호와 각각의 대응→기억할 결론 하나. 그림은 visualAnchor 범위만. 그림과 해석을 구별하고 없는 사건·표정 변화는 짓지 않는다. 질문 예시·마감·상황은 가정으로만. 주의는 오해 하나, advice는 선택의 갈림점, 각 문은 질문에 맞는 고유한 말·행동과 관찰 기준. 같은 조언 대신 새 근거로, 주체가 보이는 짧은 구어로 쓴다.";
// Separate provider contract; authoring instruction and strict output schema shared with GPT.
export function tarotOpusRequest(prepared){
 const input=liveTarotInput(prepared),schema=obj(Object.fromEntries(all.map(k=>[k,unit(input,k)])));
 return {model:"claude-opus-5-6",max_tokens:11200,system:instructions+"\n"+tarotEditorialCheck+questionInstructions(input),messages:[{role:"user",content:JSON.stringify(input)}],output_config:{effort:"low",format:{type:"json_schema",schema}}};
}
export function validateTarotOpus(prepared,data){
 const input=liveTarotInput(prepared),schema=obj(Object.fromEntries(all.map(k=>[k,unit(input,k)])));
 if(!data||Array.isArray(data)||Object.keys(data).length!==all.length||all.some(k=>!Object.hasOwn(data,k)))throw Error("missing_sections");
 if(Buffer.byteLength(JSON.stringify(data),"utf8")>1024*1024)throw Error("response_token_limit");
 for(const k of all){const d=data[k],required=schema.properties[k].required;if(!d||typeof d!=="object"||Array.isArray(d)||Object.keys(d).length!==required.length||required.some(x=>!Object.hasOwn(d,x)))throw Error("missing_sections");}
 const issues=issuesFor(input,data);if(Object.keys(issues).length)throw Object.assign(Error(Object.values(issues)[0]),{sectionKeys:Object.keys(issues),validationIssues:issues});
 const report=project(input,data);
 // Current voice service has a true local request allowlist size of 700 chars.
 // Page full common text first; summary opening and selected ending are atomic.
 const result={type:"tarot",report,cards:input.cards};
 const scenes=consultationScenes(result);
 const scripts=scenes.map(vettedJourneyScene).filter(x=>x&&!x.clip&&!x.finale).map(x=>[x.bridge,x.text].filter(Boolean).join(" ")).filter(Boolean);
 const max=bomisoriUsageLimits.scene;
 const technical=[...scripts,report.sections[0].body,...report.tarotEndings.map(x=>x.body)];
 if(technical.some(x=>(prepared.paidLengthAdvisory===true||prepared.staffLengthAdvisory===true)?bomisoriScriptPages(x,max).length===0:Array.from(x).length>max))throw Error("tarot_voice_request_too_large");
 // No silent omission: every section's full text must survive its exact Opus page plan.
 const normalizedSpace=x=>String(x??"").replace(/\s+/gu," ").trim();
 for(const section of report.sections){const actual=scenes.filter(x=>x.key?.startsWith(section.key+"-")&&/^\d+$/u.test(x.key.slice(section.key.length+1))).map(x=>x.text).join(" ");if(normalizedSpace(actual)!==normalizedSpace(section.body)||normalizedSpace(opusTarotPages(section.body).join(" "))!==normalizedSpace(section.body))throw Error("missing_sections");}
 return report;
}
