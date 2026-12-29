import {compactGroups,compactRequest,compactReport,premiumFocus} from "./premium-compact-r31-candidate.js";
import {premiumSpokenFlowVersion,premiumSpokenTargets} from "./premium-spoken-flow.js";
import {computedPremiumYear,premiumVisibleTargets} from "./premium-cost-preview-r31.js";
import {officialSonnetTransport} from "./annual-sonnet-review.js";

// The production Opus adapter also uses this R3.1 request.
export const premiumClaudeCandidate="premium-opus-standalone-r3.1";
const roles=[{model:"claude-opus-5-6",keys:["summary","blessings","past","wealth","career","love","family","benefactors","decade","annual","monthly","closing"],maxTokens:10000,inputRate:4,outputRate:20}];
const size=s=>Array.from(s).length;
const spokenRule=p=>({complete:false,premiumSpokenFlow:premiumSpokenFlowVersion,customerVoice:true,plainLanguage:true,lifeStage:p.adaptation?.people?.[0]?.stage});
// One writer uses a distinct role for each chapter.
const roleSheet="한 상담자가 열두 장을 일관되게 씁니다. 재물 장만 금액·공동 비용·대가·저축을 구체적으로 담당하고, 연운은 계산된 해마다 다른 실제 운의 방향과 왜 그런지, 월운은 그 달에 유독 달라지는 상황·좋거나 조심할 결과를 담당하세요. 가까운 사이의 갈등이 계산된 달이라면 돈/몫 조언을 반복하지 말고 관계나 약속의 엇갈림을 풀어 주세요. 인연은 감정·대화, 가족은 돌봄, 귀인은 행동을 도와주는 유형, 직업은 실제 강점과 2~3가지 다른 직업 유형에 집중하세요. 구체적인 행동은 각 장 하나만 기억하게 하고 다른 장의 조언을 말만 바꿔 반복하지 마세요. 마지막 장은 앞에서 말한 가장 중요한 기회·주의·행동을 2~3개로 연결해 기억시키고 새 일반론을 덧붙이지 않아요.";
const factualLimits="태어난 생년월일에 보이는 기운과 태어난 시각까지 확정된 기운을 구분하세요. 태어난 시각이 없으면 특정 기운의 부재나 행동 성향을 단정하지 말고, 실제 확인된 개인 근거가 있는 결론만 말하세요. 물·나무·흙의 비유를 길게 늘어놓지 말고 생활에서 어떻게 드러나는지 한 장면으로 설명하세요. 시기 초반과 후반은 실제 계산된 전환 구간이 있는 경우에만 말하고 없는 날짜나 과거 사건은 추정하지 마세요. 몸의 리듬과 쉬어야 할 때는 확인되는 시기/근거와 연결해 구체적이고 짧게, 병명·발병 예언 없이 말하세요. 귀인은 칭찬보다 실제 첫걸음을 돕는 유형처럼 근거와 현실 장면을 연결하지만, 예시는 모든 사람에게 고정하지 마세요.";
const common=`당신은 따뜻하고 직접적인 한국어 사주 상담자입니다. 결론 먼저, 이 사람의 실제 타고난 기운/계산 근거를 쉬운 말로, 실제로 있을 법한 상황과 핵심 행동 하나로 연결하세요. 운세는 해석이지 미래나 질병을 보장하지 않습니다. 출생시각 미상인 경우 장기 운의 시작·끝이나 시주를 만들어내지 마세요. 주어진 현재 연도·선택 시기·라벨의 의미를 유지하며 거꾸로 날짜를 만들지 마세요. 날짜와 라벨은 앱이 표시하므로 하이라이트 본문/제목에 불필요하게 날짜를 반복하지 마세요. 직업군은 적성의 예시이지 직업을 단정하지 않습니다.
각 장의 역할을 나누세요: 성향은 놀랄 만큼 개인적인 발견, 타고난 복은 그 성향과 다른 실제 강점/기회, 과거는 배움과 전환의 차이(실제 사건 단정 금지), 재물은 돈이 들어오고 남는 방식/위험, 인연은 가까운 관계에서 일어나는 특징, 가족은 돌봄, 귀인은 실제로 맞는 도움의 유형, 장기 흐름은 확인 가능한 장래 방향, 연운은 각 해의 가장 다른 운, 월운은 한 달의 가장 중요한 변화, 마무리는 앞선 결과 중 기억할 핵심 2~3개. 건강은 생활 리듬과 과로 대비만 구체적으로 짚되 질병 예언 금지. 다른 장에서 할 말을 반복하지 말고 '시간·범위·대가' 같은 만능 조언을 각각 다른 운에 나열하지 마세요. 자연스러운 존댓말, 연결되는 문장, 짧은 예시를 사용하세요.
입력의 schema는 장별 데이터 필드만 정의합니다. 아래 출력 형식이 기존 group instructions의 JSON 외곽 형식을 대신합니다. 한 장당 JSON 한 줄만 출력: {"key":"장키","headline":"핵심 결론","body":"상담 본문","highlights":{...}}. highlights는 해당 schema에 존재할 때만, 계산된 키 전부를 그대로 사용. 코드블록·도입문·마크다운·추가 키 금지. 각 장의 화면 분량은 본문+선택 하이라이트 제목·본문+자동 날짜/기간 라벨+줄바꿈을 합산하며 아래 목표보다 길어지지 않도록 여백을 남깁니다. 12장 합계 목표는 4600자이며 4900자 초과는 편집 경고입니다. 분량을 맞추려고 필수 장이나 근거를 생략하지 마세요. 명리 근거를 빼서 줄이지 말고 같은 의미를 주는 설명을 합쳐 간결하게 쓰세요.`;
function reconcilePeriods({timing:t,profiles,today}){
 const rows=t?.periods,at=t?.years?.[0]?.displayStarts;
 if(!profiles?.[0]?.timeKnown||!Array.isArray(rows)||!rows.length||typeof at!=="string"||
    at!==today+" "+t.referenceTime||Object.isFrozen(t))return;
 if(!rows.every((p,i)=>p?.key==="period"+(i+1)&&typeof p.starts==="string"&&typeof p.endsAt==="string"&&
   p.starts<p.endsAt&&(!i||rows[i-1].endsAt===p.starts)))return;
 const current=rows.find(p=>p.starts<=at&&at<p.endsAt)?.key??null;
 const next=rows.find(p=>p.starts>at)?.key??null;
 if(t.current!==current||t.next!==next)Object.assign(t,{current,next});
}
export function premiumClaudeSpecs(prepared){
 if(prepared.kind!=="premium"||!prepared.compactPremium||prepared.premiumSpokenFlow!==premiumSpokenFlowVersion)throw Error("premium_candidate_only");
 reconcilePeriods(prepared.evidence);
 const focus=premiumFocus(prepared);
 return roles.map(role=>{
  const targets=Object.fromEntries(role.keys.map(k=>[k,premiumVisibleTargets[k]-(k==="career"?30:["summary","wealth","decade","annual","monthly","closing"].includes(k)?20:0)]));
  const groups=compactGroups.flatMap(g=>{const keys=g.keys.filter(k=>role.keys.includes(k));if(!keys.length)return [];
   const {instructions,input,schema}=compactRequest({...prepared,filmEdition:"highlights-5m-v1"},{...g,keys},focus,targets);
   return [{id:g.id,keys,instructions,input,schema:schema.properties.sections.properties}];});
  const system=common+"\n"+roleSheet+"\n"+factualLimits+"\nYou are the sole writer of all 12 sections. Use the requested order. Preserve a warm direct spoken Korean consultation, with one unique personal observation per chapter. The first five must provide character, strengths, past context, wealth and 2–3 grounded career types. Career must explain how different strengths fit different real roles, not repeat the opening. Give 2027 explicit calculated wealth evidence and the concrete chance or caution, not a generic opportunity; money retention belongs in wealth. Explain selected months using the supplied date and factual relationship, distinguish what actually changes. Do not repeat achievement, improving explanations, rest/sleep or similar advice in multiple chapters. For known unknown birth time, no invented hour, ages or decade dates. Avoid jargon and excessive analogies. Closing identifies the two or three truly memorable opportunities, cautions and actions without new claims. Write Korean, not English. The 4600-character target includes all display labels. Above 4900 is an editorial warning only. Career body target 470, never beyond 540: retain 2–3 types and distinct rationale, one short action only; omit extra closing advice if already stated. Each time-window body target 100–130 Korean characters before automatic labels; avoid repeating general direction or supplying a second example for the same lesson. Write a short rather than long transition sentence. Use a headline of 1–115 characters and at least 45 characters of body text for each chapter and each required highlight. Begin with summary directly.";
  const wire={model:role.model,max_tokens:role.maxTokens,stream:true,system,messages:[{role:"user",content:JSON.stringify({requestedOrder:role.keys,targets,visibleTarget:Object.values(targets).reduce((a,b)=>a+b,0),groups})}]};
  const inputBound=Buffer.byteLength(JSON.stringify(wire),"utf8")+4096, outputBound=wire.max_tokens;
  const reserveMicroUsd=Math.ceil(1.1*(inputBound*role.inputRate+outputBound*role.outputRate));
  return {...role,wire,inputBound,outputBound,reserveMicroUsd,windows:Object.fromEntries(groups.flatMap(g=>Object.entries(g.schema).map(([key,s])=>[key,Object.keys(s.properties.highlights?.properties??{})])))};
 });
}
function checkLine(line,spec,prepared,focus,book){
 const v=JSON.parse(line),key=v?.key;
 if(!spec.keys.includes(key)||Object.hasOwn(book,key)||Object.keys(v).some(k=>!["key","headline","body","highlights"].includes(k)))throw Error("premium_claude_shape");
 const {key:_,...s}=v;
 if(typeof s.headline!=="string"||typeof s.body!=="string")throw Error("premium_claude_shape");
 const expected=spec.windows[key],actual=Object.keys(s.highlights??{});
 if(actual.length!==expected.length||expected.some(k=>!actual.includes(k))||!expected.length&&s.highlights!==undefined)throw Error("premium_claude_windows");
 for(const h of Object.values(s.highlights??{}))if(!h||typeof h.headline!=="string"||typeof h.body!=="string"||Object.keys(h).some(k=>!["headline","body",...(key==="monthly"?["focus"]:[])].includes(k)))throw Error("premium_claude_shape");
 const ready=key==="annual"?computedPremiumYear(s,prepared.evidence.timing.years[0].year,prepared.readingReview):s;
 const section=compactReport({[key]:ready},focus,spokenRule(prepared)).sections[0];
 if(!section)throw Error("premium_claude_shape");
 // Avoid accepting a collapsed career/body chapter even if aggregate size is valid.
 const target=premiumSpokenTargets[key];if(!["annual","monthly","decade"].includes(key)&&(size(section.body)<(target?Math.max(200,target-85):380)))throw Error("length_outside_target");
 const limit=target?target+80:540;return {key,ready,section,lengthWarning:!["annual","monthly","decade"].includes(key)&&size(section.body)>limit?{code:"length_warning",section:key,bodySize:size(section.body),target:limit}:null};
}
// Never log provider text, arbitrary exception messages or unrecognized chapter keys.
const diagnosticRules=new Set(["headline_empty","headline_long","body_empty","body_short","invalid_json","premium_claude_shape","premium_claude_windows","missing_sections","report_plain_jargon","report_plain_unclear","report_unfounded_prediction","report_title_or_period_mismatch","repeated_content","length_outside_target","opening_checkpoint_failed","provider_response_failed","provider_receipt_invalid","provider_stream_error","provider_response_limit"]);
function failureSummary(first,spec,book,receipt,firstChapterMs){
 const missing=spec.keys.filter(k=>!Object.hasOwn(book,k));
 const rule=first?.validationRule??first?.reason;
 return {rule:diagnosticRules.has(rule)?rule:"unclassified",
  section:spec.keys.includes(first?.section)?first.section:!first?.lineRejected&&missing.length===1?missing[0]:null,
  missingCount:missing.length,stop:["end_turn","max_tokens","stop_sequence","refusal","pause_turn","tool_use"].includes(receipt?.stop)?receipt.stop:"unknown",
  output:Number.isSafeInteger(receipt?.output)&&receipt.output>=0?receipt.output:null,cap:spec.outputBound,firstChapterMs};
}
export async function validatePremiumClaudeStreams({prepared,transport,approveMicroUsd=0,signal,onOpening}){
 const specs=premiumClaudeSpecs(prepared),gross=specs.reduce((a,b)=>a+b.reserveMicroUsd,0),focus=premiumFocus(prepared),started=performance.now();
 if(!Number.isSafeInteger(approveMicroUsd)||gross>approveMicroUsd)throw Error("premium_claude_budget");
 const book={},raw=[],issues=[],warnings=[];let firstOpeningMs=null,openingTask=null;
 async function run(spec){
  const receipt={model:spec.model,reserveMicroUsd:spec.reserveMicroUsd,input:null,output:null,firstDeltaMs:null,elapsedMs:null};let text="",lineBuffer="",sseBuffer="",done=false,stop=null,seenModel=null,cacheWrite=0,cacheRead=0;const t=performance.now(),decoder=new TextDecoder();
  const accept=line=>{if(!line.trim())return;try{const {key,ready,lengthWarning}=checkLine(line,spec,prepared,focus,book);if(lengthWarning)warnings.push(lengthWarning);book[key]=ready;
   if(firstOpeningMs===null&&seenModel===spec.model&&Number.isSafeInteger(receipt.input)&&receipt.input>=0&&receipt.input<=spec.inputBound&&cacheWrite===0&&cacheRead===0&&["summary","blessings","past","wealth","career"].every(k=>book[k])){const opening=compactReport(Object.fromEntries(["summary","blessings","past","wealth","career"].map(k=>[k,book[k]])),focus,spokenRule(prepared));firstOpeningMs=Math.round(performance.now()-started);if(onOpening)openingTask=Promise.resolve().then(()=>onOpening({...opening,filmEdition:"highlights-5m-v1"})).catch(()=>issues.push({reason:"opening_checkpoint_failed"}));}
   }catch(e){
    let section=null;
    try{const key=JSON.parse(line)?.key;if(spec.keys.includes(key))section=key;}catch{}
    issues.push({model:spec.model,reason:e.message,section,lineRejected:true,validationRule:e instanceof SyntaxError?"invalid_json":e.validationRule});
   }};
  const lines=()=>{let i;while((i=lineBuffer.indexOf("\n"))>=0){accept(lineBuffer.slice(0,i).replace(/\r$/,""));lineBuffer=lineBuffer.slice(i+1);}};
  const event=line=>{if(!line.startsWith("data:"))return;const v=JSON.parse(line.slice(5));if(v.type==="message_start"){seenModel=v.message.model;receipt.messageId=v.message.id;receipt.input=v.message.usage?.input_tokens;cacheWrite=v.message.usage?.cache_creation_input_tokens??0;cacheRead=v.message.usage?.cache_read_input_tokens??0;}if(v.type==="content_block_delta"&&v.delta?.type==="text_delta"){const delta=v.delta.text??"";if(delta&&!text)receipt.firstDeltaMs=Math.round(performance.now()-t);text+=delta;lineBuffer+=delta;if(Buffer.byteLength(text,"utf8")>128000)throw Error("provider_response_limit");lines();}if(v.type==="message_delta"){stop=v.delta?.stop_reason;receipt.input=v.usage?.input_tokens??receipt.input;receipt.output=v.usage?.output_tokens;cacheWrite=v.usage?.cache_creation_input_tokens??cacheWrite;cacheRead=v.usage?.cache_read_input_tokens??cacheRead;}if(v.type==="message_stop")done=true;if(v.type==="error")throw Error("provider_stream_error");};
  try{const response=await transport(spec.wire,signal);receipt.requestId=response.headers?.get?.("request-id")??null;if(!response.ok)throw Error("anthropic_http_"+response.status);
   for await(const chunk of response.body){sseBuffer+=decoder.decode(chunk,{stream:true});if(sseBuffer.length>262144)throw Error("provider_response_limit");let i;while((i=sseBuffer.indexOf("\n"))>=0){event(sseBuffer.slice(0,i).replace(/\r$/,""));sseBuffer=sseBuffer.slice(i+1);}}sseBuffer+=decoder.decode();if(sseBuffer.trim())event(sseBuffer);if(lineBuffer.trim())accept(lineBuffer);
   if(seenModel!==spec.model||!done||!Number.isSafeInteger(receipt.input)||receipt.input<0||receipt.input>spec.inputBound||!Number.isSafeInteger(receipt.output)||receipt.output<0||receipt.output>spec.outputBound||cacheWrite!==0||cacheRead!==0)throw Error("provider_receipt_invalid");
   receipt.validBilling=true;receipt.estimatedUsd=(receipt.input*spec.inputRate+receipt.output*spec.outputRate)/1e6;if(stop!=="end_turn")throw Error("provider_response_failed");if(spec.keys.some(k=>!book[k]))throw Error("missing_sections");
  }catch(e){issues.push({model:spec.model,reason:e.message});}finally{receipt.elapsedMs=Math.round(performance.now()-t);receipt.stop=stop;receipt.returnedModel=seenModel;receipt.cacheRead=cacheRead;receipt.cacheWrite=cacheWrite;raw.push({receipt,text});}
 }
 await Promise.all(specs.map(run));await openingTask;let report=null;
 if(!issues.length)try{report=compactReport(book,focus,{...spokenRule(prepared),complete:true});}catch(e){issues.push({reason:e.message,reviewLength:e.reviewLength,section:e.sectionKeys?.[0]});}
 if(report&&warnings.length)report.lengthWarnings=[...(report.lengthWarnings??[]),...warnings];return {...(issues.length?{failureDiagnostic:failureSummary(issues[0],specs[0],book,raw[0]?.receipt,firstOpeningMs)}:{}),candidate:premiumClaudeCandidate,complete:!!report,releaseAllowed:false,report,book,raw,issues,editorialDiagnostics:premiumCounselOverlap(report?.sections??[]),grossReserveMicroUsd:gross,firstOpeningMs,totalMs:Math.round(performance.now()-started)};
}
// Nonblocking editorial signal: show possible repeated practical advice to a human reviewer.
// These signals never remove text, reject a report or claim semantic equivalence.
export function premiumCounselOverlap(sections){
 const clusters=[{kind:"shared_cost_roles",noun:/(?:공동\s*비용|돈|비용|금액|대가|각자\s*(?:낼\s*)?몫|내\s*몫)/u,action:/(?:정하|적어|나누|맞추|분명히|말하|글로|먼저)/u},{kind:"role_boundary",noun:/(?:내\s*몫|각자\s*몫|맡을\s*몫|역할|책임|부탁|범위|권한)/u,action:/(?:정하|나누|맞추|분명히|상[의이]하|다시\s*말하)/u}];
 return clusters.flatMap(cluster=>{const matches=sections.flatMap(s=>{const sentences=String(s.body??"").split(/(?<=[.!?])\s+|\n+/u).filter(t=>cluster.noun.test(t)&&cluster.action.test(t));return sentences.length?[{key:s.key,excerpt:sentences[0]}]:[];});return matches.length>=2?[{kind:cluster.kind,reviewOnly:true,matches}]:[];});
}
export {officialSonnetTransport as premiumClaudeTransport};
