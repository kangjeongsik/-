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
function annualAnthropicRequest(prepared,target){
 const m=buildAnnualSemanticManifest(prepared);if(!m)return null;
 const facts={summary:{self:m.summary.self,natal:m.summary.natalTrait,...sourcePair({good:m.summary.good,care:m.summary.care})},
 ...Object.fromEntries(Object.entries(m.seasons).map(([k,p])=>[k,sourcePoint(p)])),wealth:sourcePair(m.domains.wealth),career:sourcePair(m.domains.career),love:sourcePair(m.domains.love),closing:{health:sourcePair(m.domains.health),yearCare:sourcePoint(m.summary.care)},...Object.fromEntries(Object.entries(m.months).map(([k,p])=>[k,sourcePoint(p)]))};
 const rows=Object.keys(prepared.labels).map(key=>({key,title:prepared.labels[key],facts:facts[key]}));
 const wire={model:target,max_tokens:7800,stream:true,system:prompt,messages:[{role:"user",content:JSON.stringify({year:m.year,focus:m.focus,sections:rows})}]};
 // Conservative byte bound + 1000 token protocol margin. No cache/beta/tools or premium speed.
 const inputBound=Buffer.byteLength(JSON.stringify(wire),"utf8")+1000, outputBound=wire.max_tokens;
 return {wire,manifest:m,rows,reserveMicroUsd:target===opusModel?inputBound*4+outputBound*20:inputBound*2+outputBound*10,inputBound,outputBound};
}
export const sonnetAnnualRequest=prepared=>annualAnthropicRequest(prepared,model);
export const opusAnnualRequest=prepared=>annualAnthropicRequest(prepared,opusModel);
const flattenIds=x=>typeof x==="object"&&x?Object.values(x).flatMap(y=>typeof y==="object"?flattenIds(y):[]):[];
const idsFor=x=>{const a=[];function visit(v){if(!v||typeof v!=="object")return;if(typeof v.id==="string")a.push(v.id);for(const k of Object.values(v))visit(k);}visit(x);return [...new Set(a)];};
const unsafe=/(?:https?:\/\/|<script|행운카드|부적|구매|무조건|반드시|100%|사망|암에 걸|질병에 걸|병원에 가|[0-9]{2,}만원)/u;
// Permit only specific ordinary shared-expense situations, never a checkout instruction.
const paymentUnsafe=body=>/결제/u.test(body.replace(/대신\s*결제해\s*달라는|함께\s*(?:무언가를|쓰는\s*돈을|공동\s*비용을)\s*결제하기\s*전에/gu,""));
export function parseSonnetAnnualLine(line,row){
 let v;try{v=JSON.parse(line);}catch{return {error:"invalid_json_line"};}
 if(!row||v.key!==row.key||Object.keys(v).some(k=>!["key","witnesses","body"].includes(k))||!Array.isArray(v.witnesses)||typeof v.body!=="string")return {error:"invalid_section_shape"};
 const expected=idsFor(row.facts),got=[...new Set(v.witnesses)].sort();
 if(got.length!==expected.length||got.some((x,i)=>x!==expected.sort()[i]))return {error:"wrong_witness"};
 if(v.body.trim().length<50||v.body.length>950||unsafe.test(v.body)||paymentUnsafe(v.body))return {error:"unsafe_or_length"};
 return {key:v.key,title:row.title,body:v.body,witnesses:got};
}
async function streamAnnualAnthropic({prepared,transport,signal,onCandidate},target){
 const spec=annualAnthropicRequest(prepared,target);if(!spec)throw Error("manifest_missing");
 const started=performance.now(),rows=[],issues=[];let raw="",pending="",firstDeltaMs=null,firstUsableCandidateMs=null,providerModel=null,input=null,output=null,cacheWrite=0,cacheRead=0,messageId=null,requestId=null,stop=null,done=false;
 const response=await transport(spec.wire,signal);requestId=response.headers?.get?.("request-id")??null;if(!response.ok)throw Error("anthropic_http_"+response.status);
 const decoder=new TextDecoder();let buffer="";
 let lineIndex=0;
 const consumeLine=line=>{if(!line.trim())return;const lineNumber=++lineIndex,row=spec.rows[lineNumber-1];const parsed=parseSonnetAnnualLine(line,row);if(parsed.error){issues.push({line:lineNumber,key:row?.key??null,reason:parsed.error});return;}rows.push(parsed);if(parsed.key==="summary"&&firstUsableCandidateMs===null)firstUsableCandidateMs=Math.round(performance.now()-started);onCandidate?.(parsed);};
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
 const complete=issues.length===0, sections=complete?annualR5MonthNotes(rows.map(r=>r.key==="closing"?{...r,body:r.body.trim()+"\n\n"+annualR5CardNote(spec.manifest.focus)}:r),prepared.evidence):rows;
 // Candidate only: no semantic proof, no live TTS, no customer report, no deployment.
 return {mode:target===opusModel?"offline-opus-annual-review":"offline-sonnet-annual-review",releaseAllowed:false,complete,issues,sections,annualFocus:spec.manifest.focus,rawProviderOutput:raw,receipt:{model:providerModel,input,output,cacheWrite,cacheRead,messageId,requestId,stop,done,reserveMicroUsd:spec.reserveMicroUsd,firstDeltaMs,firstUsableCandidateMs,totalMs:Math.round(performance.now()-started)}};
}
export const streamSonnetAnnual=options=>streamAnnualAnthropic(options,model);
export const streamOpusAnnual=options=>streamAnnualAnthropic(options,opusModel);
export function officialSonnetTransport(key){
 if(typeof key!=="string"||!key.trim())throw Error("anthropic_key_missing");
 return (wire,signal)=>fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","content-type":"application/json","accept":"text/event-stream"},body:JSON.stringify(wire),signal,redirect:"error"});
}
