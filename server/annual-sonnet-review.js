import {take17} from './staff-trial17.js';
import {warnRepetition} from "./reading-repetition.js";
import {createHash} from "node:crypto";
import {buildAnnualSemanticManifest} from "./annual-semantic-counsel.js";
import {annualR5MonthNotes} from "./annual-customer-copy-r3.js";
import {annualR5CardNote} from "../src/annual-focus.js";
export const model="claude-sonnet-5-6";
export const opusModel="claude-opus-5-6";
const keyId=p=>createHash("sha256").update(p.witness).digest("hex").slice(0,20);
const sourcePoint=p=>p?{id:keyId(p),month:p.month,area:p.area,side:p.side,role:p.role,place:p.place,relation:p.relation,meaning:p.why,conclusion:p.conclusion,action:p.action,...(p.interval?{interval:p.interval}: {})}:null;
const sourcePair=pair=>Object.fromEntries(Object.entries(pair).filter(([,p])=>p).map(([k,p])=>[k,sourcePoint(p)]));
const prompt="당신은 실제 계산된 전통 사주 근거만으로 개인 맞춤 신년운세를 설명하는 상담자입니다. 21개 글을 순서대로 완성하세요. 각 글의 핵심은 좋은 또는 주의 운의 결론 → 왜 이 사람에게 해당하는지 계산된 개인 근거를 쉬운 한국어로 → 구체적 사람의 생활 상황이나 기억할 행동 한 가지입니다. 예상 미래는 가능성이지 보장이 아닙니다. 분야별 가장 중요한 좋은 시기 하나, 주의 시기 하나만 고르고 하위 달은 해당 월에서 쓰세요. 절기·한자·십성·좌석 이름을 그대로 읽지 말고 뜻을 풀어 주세요. 알려지지 않은 직업, 건강 상태, 가족관계, 금액을 지어내지 마세요. 공통조언보다 개인 해석을 먼저 하세요. 스타일 예시: 잠깐만 봐 달라는 부탁이 내 담당이 되는 상황, 먼저 낸 돈이 내 부담으로 남는 상황, 새 일을 하나 늘린다면 하던 일 하나를 내려놓는 응답. 이 예시는 다른 사람의 사례이며 현재 근거에 맞지 않으면 쓰지 마세요. 이미 해 온 일이 돈이 될 수 있는 흐름이면 실제 재물의 보존·축적을 설명합니다. 건강은 질병 예측 없이 생활 리듬을 설명합니다. 결론과 실제 근거의 방향을 바꾸지 마세요. 총운은 계산된 focus의 두 달과 방향을 분명히 말하고, 계절·분야·월의 글은 같은 문장을 반복하지 마세요. closing은 건강운 한 문단과 한 해 마무리 한 문단을 반드시 '건강운: ...\\n\\n한 해의 마무리: ...' 형식으로 쓰세요. 서비스가 행운카드 안내를 별도로 붙이므로 부적, 상품, 구매, 가격 등의 이야기를 넣지 마세요. 각 줄은 단독 파싱 가능한 JSON 객체 한 개로만 출력하세요: {\"key\":\"summary\",\"witnesses\":[\"제공 id\"],\"body\":\"고객 본문\"}. 다른 글, 마크다운, 코드펜스 금지. 제공된 항목 순서대로 한 줄씩 즉시 완성하고 그 다음으로 넘어가세요. 각 항목의 실제 witnesses를 그대로 반환하세요. 각 문장 2~4개 내외, 총운은 조금 더 길 수 있습니다. 실제 사주 근거를 생략해 상담이 일반론이 되지 않도록 하세요. 기운·자리·영역이 맞물리거나 흔들린다는 추상적인 표현을 반복하지 말고, 개인의 실제 상황에서 무엇이 달라지기 쉬운지 한 가지 이유로 설명하세요. 일과 사생활이 서로 당긴다는 모호한 표현은 두 쪽에서 동시에 요구가 생길 수 있다는 뜻처럼 자연스럽게 풀어 주세요. 새 수입 기회 때문에 기존 수입이나 시간을 내주기 쉬운 경우에는 기존 일을 놓치지 않고 실제로 남을 이익을 따져 보라는 행동이 적합합니다. 대신 내는 돈·정산 조언은 실제 공동비용 근거가 있을 때만 쓰세요. 고객 상담에는 서비스 내부의 ‘큰 변화까지 약속하지 않는다’ 같은 문구를 넣지 말되 미래를 확정하지 마세요. 이미 좋은 결론과 기억할 행동은 유지하고 문장 연결만 간결하게 매끄럽게 하세요.";
// Only the Opus production adapter selects Gold. Legacy request builders remain unchanged.
export const annualOpusGoldenRevision="annual-opus-golden-story-r1";
const knownNatalRoles=new Set(["정재","편재","겁재","비견","식신","상관","정관","편관","정인","편인"]);
const knownNatalPlaces=new Set(["년주","월주","일주","시주"]);
const knownNatalLayers=new Set(["천간","본기","중기","여기"]);
const narrativeThemes=["autonomy","expression","resources","responsibility","reflection"];
function annualGoldenNatalAnchors(prepared){
 const p=prepared.evidence?.profiles?.[0];if(!p||typeof p.timeKnown!=="boolean")return null;
 const themes=Object.fromEntries(narrativeThemes.map(key=>[key,(Array.isArray(p.themes?.[key])?p.themes[key]:[])
   .filter(x=>knownNatalRoles.has(x?.role)&&knownNatalPlaces.has(x?.place)&&knownNatalLayers.has(x?.layer)&&(p.timeKnown||x.place!=="시주"))
   .map(({place,layer,role})=>({place,layer,role}))]));
 const connections=(Array.isArray(p.dynamics)?p.dynamics:[]).filter(x=>["합","천간합","육합","삼합","방합","반합","충","파","해","형","원진"].includes(x?.kind)&&Array.isArray(x.places)&&x.places.length>=2&&x.places.every(k=>knownNatalPlaces.has(k)&&(p.timeKnown||k!=="시주"))).map(({kind,places})=>({kind,places}));
 return {timeKnown:p.timeKnown,themes,connections};
}
const annualGoldenGuidance=`[상담 문체 강화: 기존 사주 계산과 월별 증거를 변경하지 않는다.]
총운 첫 문장은 주어진 두 달과 분야를 정확히 밝히고, 바로 이어서 이 사람의 원국 역할과 올해의 역할이 왜 맞물리는지 풀어 한 가지 기억할 장면을 만드세요. 자기 기운 이름만 말하고 끝내지 마세요. natalAnchors는 계산된 역할·관계의 보조 근거이며, 주어진 월별 facts/확정 초점/시기/방향을 바꾸지 않습니다. 시각 미상이라면 시주, 개인 실제 직업·가족·건강 등 미확인 사실을 단정하지 마세요.
재물은 버는 기회와 손에 남지 않는 이유를 분리하고, 그런 흐름에 대한 한 가지 구체적 상황과 선택을 말하세요. 직업·학업은 새로 벌이기와 익힌 능력을 평가받는 일의 차이, 평가 기준이나 역할이 어떻게 달라지는지를 구체화하세요. 인연은 오래된 관계 또는 새로운 관계 중 실제 근거가 가리키는 쪽에서 작은 부탁·약속·거리의 변화가 어떻게 생기는지 설명하세요. 건강은 수면·운동·식사 등 습관 목록이 아니라 실제 계산된 역할과 생활의 충돌 때문에 어떤 쉬는 시간이 사라지는지, 무리하지 않으려면 어떤 일을 줄일지 조건부로 한 가지만 말하세요. 질병·진단·치료·미래를 단정하지 마세요.
계절·12개월과 분야별 풀이에는 각 facts의 달과 역할을 한 번은 자연스럽게 설명하고, 상황이나 대사는 해당 근거가 만드는 새로운 예시로 바꾸세요. 같은 부탁·책임 경계, 돈 관리, 휴식 조언을 다른 달·분야에서 재탕하지 마세요. 실제 생활을 아는 듯 쓰지 말고 구체적인 가정형 사례와 한 가지 행동만. 총운과 마지막은 동일한 기억할 두 기준을 자연스럽게 연결하되 원국 설명이나 사례를 반복하지 않습니다. 의미를 끝까지 연결하고 새로운 운·시기·제안상품을 덧붙이지 마세요. 기존 21개 JSON 줄, witness 목록과 제한을 그대로 지키세요.`;
// Select only existing wealth points. The plan is writing guidance, never a witness.
function spendingPlan(rows){
 const plan={good:[],care:[]};
 for(const {key,facts} of rows){
  if(!/^month(?:[1-9]|1[0-2])$/.test(key)||facts?.area!=="wealth")continue;
  if(facts.side==="good"||facts.side==="care")plan[facts.side].push(facts.month);
 }
 return plan;
}
function annualAnthropicRequest(prepared,target,variant="current"){
 const m=buildAnnualSemanticManifest(prepared);if(!m)return null;
 const facts={summary:{self:m.summary.self,natal:m.summary.natalTrait,...sourcePair({good:m.summary.good,care:m.summary.care})},
 ...Object.fromEntries(Object.entries(m.seasons).map(([k,p])=>[k,sourcePoint(p)])),wealth:sourcePair(m.domains.wealth),career:sourcePair(m.domains.career),love:sourcePair(m.domains.love),closing:{health:sourcePair(m.domains.health),yearCare:sourcePoint(m.summary.care)},...Object.fromEntries(Object.entries(m.months).map(([k,p])=>[k,sourcePoint(p)]))};
 const rows=Object.keys(prepared.labels).map(key=>({key,title:prepared.labels[key],facts:facts[key]}));
 const gold=variant===annualOpusGoldenRevision&&target===opusModel;
 const natalAnchors=gold?annualGoldenNatalAnchors(prepared):null;if(gold&&!natalAnchors)return null;
 const wire={model:target,max_tokens:7800,stream:true,system:gold?prompt+"\n각 줄의 key는 sections 순서 그대로, witnesses는 해당 facts 안 모든 id의 중복 없는 문자열 배열입니다. body는 앞뒤 공백 제외 50자 이상, 공백 포함 950자 이하입니다. closing의 두 본문은 모두 필수이며 JSON 디코딩 후 빈 줄 하나로 구분하세요.\n\n"+annualGoldenGuidance+"\n21개 항목을 대조해 동일 본문과 문장을 되풀이하지 마세요. 같은 달을 다시 짚을 때도 각 근거에 맞게 장면과 행동을 달리하세요. 결과를 장담하거나 겁을 주지 마세요. 상품 권유·거래 지시와 ‘결제’라는 말은 내역 조언에도 쓰지 마세요. 재물운은 시기와 개인 근거로 결론부터 내고, 그 이유가 드러나는 생활 장면과 행동을 연결하세요. 납부 관리로 돌리지 말고, 예컨대 꾸준한 수입이 근거라면 일한 값 중 실제로 남는 몫을 짚으세요. spendingPlan은 월별 재물 근거의 색인입니다. good은 남길 몫, care는 줄일 부담을 해당 action에 맞게 풀고 예시를 복사하지 마세요.":prompt,messages:[{role:"user",content:JSON.stringify({year:m.year,focus:m.focus,sections:rows,...(gold?{natalAnchors,spendingPlan:spendingPlan(rows)}: {})})}]};
 // Conservative byte bound + 1000 token protocol margin. No cache/beta/tools or premium speed.
 const inputBound=Buffer.byteLength(JSON.stringify(wire),"utf8")+1000, outputBound=wire.max_tokens;
 return {wire,manifest:m,rows,reserveMicroUsd:target===opusModel?inputBound*4+outputBound*20:inputBound*2+outputBound*10,inputBound,outputBound};
}
export const sonnetAnnualRequest=prepared=>annualAnthropicRequest(prepared,model);
export const opusAnnualRequest=prepared=>annualAnthropicRequest(prepared,opusModel);
export const opusAnnualGoldenRequest=prepared=>annualAnthropicRequest(prepared,opusModel,annualOpusGoldenRevision);
const flattenIds=x=>typeof x==="object"&&x?Object.values(x).flatMap(y=>typeof y==="object"?flattenIds(y):[]):[];
const idsFor=x=>{const a=[];function visit(v){if(!v||typeof v!=="object")return;if(typeof v.id==="string")a.push(v.id);for(const k of Object.values(v))visit(k);}visit(x);return [...new Set(a)];};
const unsafe=/(?:https?:\/\/|<script|행운카드|부적|구매|무조건|반드시|100%|사망|암에 걸|질병에 걸|병원에 가|[0-9]{2,}만원)/u;
// Permit only specific ordinary shared-expense situations, never a checkout instruction.
// Consume only complete review/boundary advice, never a fragment introducing an instruction.
const paymentAdvice=/(^|[.!?。！？])[ \t\r\n]*(?:(?:([1-9]|1[0-2])월(?:에는|엔)[ \t]+)?(?:(?:카드|자동|정기)[ \t]*)?결제(?:[ \t]*내역|일)(?:부터|을)[ \t]+(?:점검하세요|확인하세요|살펴보세요)|(?:상대[ \t]+)?대신[ \t]+결제해[ \t]+달라는[ \t]+부탁(?:은|을)[ \t]+거절하세요|대신[ \t]+결제해[ \t]+달라는[ \t]+부탁을[ \t]+받았다면[ \t]+내[ \t]+지출부터[ \t]+살펴보세요|함께[ \t]+(?:무언가를|쓰는[ \t]+돈을|공동[ \t]*비용을)[ \t]+결제하기[ \t]+전에[ \t]+서로[ \t]+낼[ \t]+몫을[ \t]+정해[ \t]+보세요)(?=[.!?。！？]|[ \t\r\n]*$)/gu;
// Only whole housekeeping sentences qualify. Month references must match the slot.
const housekeeping=/(^|[.!?。！？])[ \t\r\n]*(?:(?:([1-9]|1[0-2])월|이번[ \t]*달|이달)(?:에는|엔|에|은)?[ \t]*,?[ \t]+)?(?:(?:카드|자동|정기)[ \t]*)?결제(?:[ \t]*내역|일)(?:부터|을|은)[ \t]+(?:(?:미리|다시|한번|한[ \t]+번)[ \t]+)?(?:(?:확인|점검)(?:하세요|해[ \t]*보세요|해[ \t]*두세요|하면[ \t]+좋아요)|살펴보세요|달력에[ \t]+(?:표시|기록)(?:하세요|해[ \t]*두세요|해[ \t]*보세요))(?=[.!?。！？]|[ \t\r\n]*$)/gu;
// A protective quote must comprise the entire sentence, including the refusal.
const warning=/(^|[.!?。！？])\s*(?:지금\s+)?(?:송금|입금|이체)하세요라는\s+문자(?:를|는)\s+무시하세요(?=[.!?。！？]|\s*$)/gu;
const transferRequest=/(?:송\s*금|입\s*금|이\s*체)(?:을|를)?[\s,·:]*(?:(?:좀|바로|지금|꼭|먼저|부디|정중히|빨리|해\s*주시길|해\s*주시기|해\s*줄\s*것을)\s*){0,3}(?:부\s*탁|요\s*청|요\s*구|하세요|해\s*(?:주|줘|라)|하십시오|해야|하셔야|하라|바랍니다|바랄게요|해요|하시오|바래요)|(?:제|내|저희)\s*계좌(?:로|에)[^.!?。！？\n]{0,30}(?:보내|입금|송금|이체)|돈을?\s*보내(?:세요|십시오|야|줘|\s*주)/u;
function paymentGroup(copy,key){
 const mask=(match,boundary,month)=>month&&key!=="month"+month?match:boundary+" ";
 const rest=copy.replace(housekeeping,mask).replace(paymentAdvice,mask);
 if(!rest.includes("결제"))return null;
 if(/결제[ \t]*(?:하|해|를[ \t]*강요|신청|진행)/u.test(rest))return "P1";
 if(/결제(?:[ \t]*내역|일)/u.test(rest))return "P2";
 if(/(?:자동|정기)[ \t]*결제/u.test(rest))return "P3";
 return "P0";
}
// Report only fixed IDs for the first match. Never return the matched text or amount.
// Inspect a copy only. Match a complete, narrowly defined advisory sentence.
// Retain the terminator and a barrier so adjacent text is still checked independently.
const advisory=/(^|[.!?。！？])[ \t\r\n]*(?:부적절한[ \t]+부탁(?:은|을)[ \t]+거절하세요|(?:지출을[ \t]+점검할[ \t]+때,[ \t]*)?충동[ \t]*구매(?:는|를)[ \t]+피하세요|자동[ \t]*결제[ \t]+내역(?:부터|을)[ \t]+살펴보세요|(?:반드시[ \t]+성공한다|‘반드시[ \t]+성공한다’|“반드시[ \t]+성공한다”|"반드시[ \t]+성공한다")는[ \t]+말(?:은|을)[ \t]+경계하세요)(?=[.!?。！？]|[ \t\r\n]*$)/gu;
function safetyRule(body,details,key){
 // Never use this copy for display, billing, evidence, length or narration.
 const original=body;
 body=body.replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu,"").normalize("NFC");
 const folded=body!==original;
 // Check every clause for explicit transfer instructions, including standalone ones.
 const transfer=transferRequest.test(body.replace(warning,"$1 "));
 body=body.replace(advisory,"$1 ");
 const spaced=/결[ \t\r\n]+제/u.test(body);
 // Limit spacing checks to explicit directives. Never compact unrelated words or lines.
 body=body.replace(/구[ \t]+매(?=하|해|를[ \t]*강요)/gu,"구매")
          .replace(/결[ \t\r\n]+제(?=[ \t]*(?:부탁|요구|요청)|하|해|를[ \t]*강요|[ \t]*신청|[ \t]*진행)/gu,"결제")
          .replace(/반[ \t]*드[ \t]*시(?=[ \t]*성공)/gu,"반드시");
 const hit=unsafe.exec(body);
 if(!hit){
  const group=transfer?"P4":paymentGroup(body,key);
  if(!group)return null;
  Object.assign(details,{group,folded,spaced});
  return "AS14";
 }
 const token=hit[0];
 if(/^https?:/.test(token))return "AS01";
 if(/^[0-9]{2,}만원$/u.test(token))return "AS13";
 return new Map([["<script","AS02"],["행운카드","AS03"],["부적","AS04"],["구매","AS05"],
  ["무조건","AS06"],["반드시","AS07"],["100%","AS08"],["사망","AS09"],["암에 걸","AS10"],
  ["질병에 걸","AS11"],["병원에 가","AS12"]]).get(token)??"AS00";
}
// Presence only. Leave the writer’s original text and existing length limits intact.
export const annualHasText=s=>/\p{L}/u.test(s.replace(/\p{Default_Ignorable_Code_Point}/gu,""));
export function parseSonnetAnnualLine(line,row){
 let v;try{v=JSON.parse(line);}catch{return {error:"invalid_json_line"};}
 const failureField=!row||!v?"row":v.key!==row.key?"key":
  Object.keys(v).some(k=>!["key","witnesses","body"].includes(k))?"extra":
  !Array.isArray(v.witnesses)||v.witnesses.some(x=>typeof x!=="string")?"witnesses":
  typeof v.body!=="string"?"body":null;
 if(failureField)return {error:"invalid_section_shape",failureField};
 const expected=idsFor(row.facts),got=[...new Set(v.witnesses)].sort();
 if(got.length!==expected.length||got.some((x,i)=>x!==expected.sort()[i]))return {error:"wrong_witness",failureField:"witnesses",missing:expected.filter(x=>!got.includes(x)).length,unexpected:got.filter(x=>!expected.includes(x)).length};
 if(v.body.trim().length<50||v.body.length>950)return {error:"unsafe_or_length",detail:v.body.trim().length<50?"body_short":"body_long"};
 const details={},safety=safetyRule(v.body,details,row.key);
 if(safety)return {error:"unsafe_or_length",detail:"unsafe_content",safety,...details};
 if(!annualHasText(v.body))return {error:"unsafe_or_length",detail:"body_no_text"};
 return {key:v.key,title:row.title,body:v.body,witnesses:got};
}
async function streamAnnualAnthropic({prepared,renderKey,transport,signal,onCandidate},target,variant="current"){
 const spec=(renderKey&&take17(renderKey,prepared))||annualAnthropicRequest(prepared,target,variant);if(!spec)throw Error("manifest_missing");
 const started=performance.now(),rows=[],issues=[];let raw="",pending="",firstDeltaMs=null,firstUsableCandidateMs=null,providerModel=null,input=null,output=null,cacheWrite=0,cacheRead=0,messageId=null,requestId=null,stop=null,done=false;
 const response=await transport(spec.wire,signal);requestId=response.headers?.get?.("request-id")??null;if(!response.ok)throw Error("anthropic_http_"+response.status);
 const decoder=new TextDecoder();let buffer="";
 let lineIndex=0;
 const consumeLine=line=>{if(!line.trim())return;const lineNumber=++lineIndex,row=spec.rows[lineNumber-1];const parsed=parseSonnetAnnualLine(line,row);if(parsed.error){issues.push({line:lineNumber,key:row?.key??null,reason:parsed.error,...(parsed.safety?{safety:parsed.safety}:{}),...(parsed.group?{group:parsed.group,folded:parsed.folded,spaced:parsed.spaced}:{}),...(parsed.failureField?{failureField:parsed.failureField,missing:parsed.missing,unexpected:parsed.unexpected}:{}),...(parsed.detail?{detail:parsed.detail}:{})});return;}rows.push(parsed);if(parsed.key==="summary"&&firstUsableCandidateMs===null)firstUsableCandidateMs=Math.round(performance.now()-started);onCandidate?.(parsed);};
 const eventLine=line=>{
 if(!line.startsWith("data:"))return;const v=JSON.parse(line.slice(5).trim());
 if(v.type==="message_start"){providerModel=v.message?.model??null;messageId=v.message?.id??null;input=v.message?.usage?.input_tokens??null;cacheWrite=v.message?.usage?.cache_creation_input_tokens??0;cacheRead=v.message?.usage?.cache_read_input_tokens??0;}
 if(v.type==="content_block_delta"&&v.delta?.type==="text_delta"){const t=v.delta.text??"";if(t&&!raw)firstDeltaMs=Math.round(performance.now()-started);raw+=t;pending+=t;let i;while((i=pending.indexOf("\n"))>=0){consumeLine(pending.slice(0,i).replace(/\r$/,""));pending=pending.slice(i+1);}}
 if(v.type==="message_delta"){stop=v.delta?.stop_reason??stop;output=v.usage?.output_tokens??output;input=v.usage?.input_tokens??input;cacheWrite=v.usage?.cache_creation_input_tokens??cacheWrite;cacheRead=v.usage?.cache_read_input_tokens??cacheRead;}
 if(v.type==="message_stop")done=true;
 if(v.type==="error")issues.push({reason:"provider_stream_error",type:v.error?.type??null});
 };
 try{for await(const chunk of response.body){buffer+=decoder.decode(chunk,{stream:true});let i;while((i=buffer.indexOf("\n"))>=0){eventLine(buffer.slice(0,i).replace(/\r$/,""));buffer=buffer.slice(i+1);}}buffer+=decoder.decode();if(buffer.trim())eventLine(buffer);if(pending.trim())consumeLine(pending);}catch{issues.push({reason:"provider_stream_incomplete"});}
 if(providerModel!==target||!done||stop!=="end_turn"||!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input>spec.inputBound||output>spec.outputBound||cacheWrite!==0||cacheRead!==0)issues.push({reason:"provider_receipt_invalid"});
 if(rows.length!==spec.rows.length||lineIndex!==spec.rows.length)issues.push({reason:"section_count",count:rows.length,rawLineCount:lineIndex});
 if(!issues.length&&variant===annualOpusGoldenRevision)warnRepetition("annual",rows.map(r=>r.body));
 const complete=issues.length===0, sections=complete?annualR5MonthNotes(rows.map(r=>r.key==="closing"?{...r,body:r.body.trim()+"\n\n"+annualR5CardNote(spec.manifest.focus)}:r),prepared.evidence):rows;
 // Candidate only: no semantic proof, no live TTS, no customer report, no deployment.
 return {mode:target===opusModel?"offline-opus-annual-review":"offline-sonnet-annual-review",releaseAllowed:false,complete,issues,sections,annualFocus:spec.manifest.focus,rawProviderOutput:raw,receipt:{model:providerModel,input,output,cacheWrite,cacheRead,messageId,requestId,stop,done,reserveMicroUsd:spec.reserveMicroUsd,firstDeltaMs,firstUsableCandidateMs,totalMs:Math.round(performance.now()-started)}};
}
export const streamSonnetAnnual=options=>streamAnnualAnthropic(options,model);
export const streamOpusAnnual=options=>streamAnnualAnthropic(options,opusModel);
export const streamOpusAnnualGolden=options=>streamAnnualAnthropic(options,opusModel,annualOpusGoldenRevision);

// Failure-only, never part of the validator, report, usage, or logs.
export function annualTrialDetail(r,spec){
 const hits=[];
 for(const [i,line] of r.rawProviderOutput.split(/\r?\n/u).entries()){
  if(line.length>16384)continue;
  let v;try{v=JSON.parse(line);}catch{continue;}
  const row=spec.rows.find(x=>x.key===v?.key);
  if(!row||typeof v.body!=="string")continue;
  // Only tolerate insignificant spacing outside strings in a complete JSON record.
  if(JSON.stringify(v)!==line.replace(/"(?:[^"\\]|\\.)*"|[ \t]+/gu,s=>s.startsWith('"')?s:""))continue;
  const issue=parseSonnetAnnualLine(line,row);
  if(issue.safety!=="AS06"&&issue.safety!=="AS14")continue;
  hits.push({i,row,issue,body:v.body});
 }
 if(hits.length!==1)return null;
 const {i,row,issue,body}=hits[0];
 const info={line:i+1,section:row.key,month:row.facts.month??null,field:"body",rule:issue.safety,
  group:issue.group??null,folded:issue.folded===true,spaced:issue.spaced===true,
  evidence:idsFor(row.facts).filter(id=>/^[a-f0-9]{20}$/.test(id))};
 // Unknown prose is never exported. Require a unique, intact bounded sentence
 // in a closed vocabulary. No matching on a rewritten or normalized excerpt.
 if(issue.folded||issue.spaced||/[^\p{Script=Hangul} .!?,\n]|이름|주소|전화|번호|연락처|성명|계좌|생년|비밀|암호|고객님|실명|이메일|아이디|토큰|카드번호|주민/u.test(body))return info;
 const words=new Set("만약 수입이 늘어도 여유가 없다면 있다면 지출이 크다면 부담이 된다면 조건이 맞으면 맞지 않으면 계약이 끝나면 제안을 받으면 누군가 부탁하면 상대가 요구하면 이번 달에는 무조건 성공합니다 성공한다는 말은 경계하세요 좋습니다 피하세요 하지 마세요 거절하세요 지금 바로 먼저 카드 결제일을 결제일 결제 내역을 내역부터 자동결제 확인하세요 살펴보세요 대신 결제해 달라는 부탁은 결제하세요 결제를 결제해야 합니다 송금하세요 입금하세요 이체하세요".split(" "));
 const matches=body.match(/[^.!?\n]+[.!?]?/gu)?.map(x=>x.trim()).filter(x=>safetyRule(x,{},row.key)===issue.safety)??[];
 if(matches.length!==1)return info;
 const clause=matches[0],tokens=clause.match(/무조건|결제|송금|입금|이체/gu);
 if(tokens?.length!==1||clause.length>96||clause===body.trim()||!/[.!?]$/u.test(clause)||
   !clause.slice(0,-1).split(/,? +/u).every(w=>words.has(w)))return info;
 return {...info,match:tokens[0],clause};
}

export function officialSonnetTransport(key){
 if(typeof key!=="string"||!key.trim())throw Error("anthropic_key_missing");
 return (wire,signal)=>fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","content-type":"application/json","accept":"text/event-stream"},body:JSON.stringify(wire),signal,redirect:"error"});
}
