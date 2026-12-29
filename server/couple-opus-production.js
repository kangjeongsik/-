import {outsideCoupleTiming} from "./couple-month-evidence.js";
import {createHash,randomUUID} from "node:crypto";
import {billingAdvisory,paidBillingPolicy,verifiedPaidBilling,providerFailureClass} from "./paid-billing-policy.js";
import {reserveBudget,settleBudget,budgetError,usec} from "./ai-budget.js";
import {validateReportText} from "./report.js";
import {reportSchema,validateEditorial} from "./report-editorial.js";
import {attachCoupleClosing} from "./couple-closing.js";
const KEYS=["summary","first","second","attraction","elements","emotion","communication","strengths","conflict","recovery","marriage","economy","activities","advice","story"];
const ROLES=["두 사람의 핵심 상호작용과 가장 아픈 점; 해결의 첫 질문","첫 번째 사람의 고유 성향·취향과 놓치기 쉬운 점; 실제 시각 확인 여부에 맞는 범위; 답장·돌봄 예시 반복 금지","두 번째 사람의 고유 기준·장점과 놓치기 쉬운 점; 실제 시각 확인 여부에 맞는 범위; 답장·돌봄 예시 반복 금지","처음 끌리는 매력이 익숙해질 때 약점으로 바뀌는 구체적 장면","확인된 두 사람의 오행 차이와 실제 일간 관계 방향 및 균형; 부족을 상대 책임으로 만들지 않기","애정 표현의 서로 다른 방식과 알아듣는 신호; 답변 지연을 주제로 삼지 않기","대화 속도 차이와 답할 시점을 정하는 실제 말","두 사람의 고유한 능력이 합쳐지는 사례와 실제 역할 설계; 돌봄 양의 반복 금지","싸움의 첫 신호, 양쪽 반응, 악순환과 중단의 한마디","다시 만날 시간을 명시하고 합의가 안 되면 대안","집안일의 기준·책임 분담·가족 경계 등 실제 공동생활 비교; 대화 속도 및 돌봄 거리 반복 금지","고정비·개인취미·공동생활비의 합의 방법과 우선권","동일한 구체적 관계 딜레마를 양쪽 시선으로 비교; 이미 다룬 답변 시차·돌봄·약속 미루기·취미 추천 금지","각자의 고유 장점이나 인정받고 싶은 지점을 짚는 새 한마디; 앞 장의 대화법을 반복하지 않기","확인 가능한 월운 단서 한 곳에서 관계 조언을 전하고 따뜻하게 매듭"];
const MAX_TOKENS=8500, MAX_INPUT_BOUND=25000;
const systemInstruction="15장 커플 궁합 오락 상담 원고를 한 번에 완성하세요. 계산은 다시 하지 말고 제공된 사실만 해석합니다. 각 장의 역할을 분리하고 제공된 정확한 구조의 JSON을 반환하세요. 한 장에 공백 제외 약 180~245자, 전체 약 3300~3600자 목표로 3~4문장씩 표현합니다. 글자수는 방향이지 본문을 자르거나 생략할 이유가 아닙니다. 장마다 새 발견, 구체적 생활 장면, 자기 선택 또는 말 한마디를 자연스럽게 넣되 같은 결론을 반복하지 마세요. 첫 줄부터 실제 상담처럼 말하고 명리 용어는 생활 언어를 먼저 설명하고 꼭 필요한 근거를 덧붙입니다. 출생 시각이 미상인 사람은 비교 및 오행 부족/강약을 확인된 여섯 글자 범위에서만 말하고 단정하지 않습니다. 이미 일어난 사건, 속마음, 성격, 결혼, 건강, 미래를 사실로 주장하지 말고 가능한 반응·예시·선택으로 말하세요. 한쪽 탓으로 몰지 않습니다. 핵심 통찰은 제공된 관계 오행과 개인별 분포에서 도출하세요. 제공된 실제 오행 관계의 방향과 각자의 분포만 설명하고 계산되지 않은 오행, 방향, 개수를 만들지 마세요. 성별에 따른 역할을 고정하지 않습니다. 지금 도와줄까, 아니면 그냥 들어줄까? 같은 실제 대화법과 돌아와 대화할 실천 시간(예: 20분 뒤, 저녁 8시)을 제시하세요. 이는 계산된 길한 시간이 아닙니다. 단, 문구를 여러 장에 복붙하지 않습니다. 마지막 세 장까지 반드시 남겨 두세요. 번호, 점수, 서론, 마크다운 표, 장황한 풀이 용어, 사과/추가 생성 안내 없이 한국어 문장과 각 장의 계산 근거 ID를 JSON에 반환합니다. relationshipType과 relationshipScope가 우선합니다. 친한 친구나 청소년에서는 결혼·동거·경제적 독립·성인 연애 지시를 하지 말고 신뢰, 친구 관계, 일상 약속과 공통 활동을 이야기하세요. 명리 월운 사실은 정확히 일지 또는 원국의 어떤 관계인지 좁혀 말하고, 관계 배열이 비어도 모든 기운이 없다고 말하지 마세요. relationshipTiming에 없는 연월의 월운을 추측하지 마세요. 시기를 짚을 때에는 목록의 연도와 월을 함께 쓰세요. 월운은 제공된 연·월과 그 달 대표 시점의 계산 관계로만 설명합니다. 정확한 날짜(월·일, 날짜 문자열, 기념일이나 표본일 포함), 예측 시간·확률·퍼센트·궁합 점수 또는 성공 점수는 긍정·부정·예시·인용 어느 형태로도 원고에 쓰지 마세요. 실제 대화 재개나 일상 활동을 권할 때의 20분 뒤, 저녁 8시 같은 실천 시간·기간은 날짜 예언과 다릅니다. 결혼·외도·임신·건강·재물 등 어떤 사건도 확정하거나 보장하지 마세요. 주제별 역할을 지키세요. 답변 시차와 답할 시간은 대화 장에서만, 다툼 뒤 재개 시각은 화해 장에서만 구체화하고, 다른 장에서는 돌봄·공간·기다림 문제를 되풀이하지 않습니다. 월운의 충 같은 용어는 먼저 일상의 어떤 차이를 조율하는 의미인지 쉬운 말로 설명하고, 필요할 때만 짧게 용어를 덧붙입니다. 오행 하나만으로 분위기를 따뜻하게 만든다거나 특정 행동·성격을 단정하지 말고 실제 계산된 관계 또는 배치가 뒷받침하는 해석만 씁니다. 경제 장은 제공된 재물 관련 근거 중 드러난 정재·편재가 둘 다 있다면 함께 설명하되 둘을 같은 뜻으로 섞지 말고, 없는 근거를 만들거나 개수로 재물의 좋고 나쁨을 단정하지 않습니다.";

export const coupleOpusModel="claude-opus-5-6",coupleOpusPolicy="couple-opus56-r1",coupleOpusFundScope="couple-opus-funded-v1";
export const coupleOpusOrderReserve=300000;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const fund=env=>usec(env.FORTUNE_COUPLE_OPUS_FUND_LIMIT_USD);
const credentials=(env,policy)=>Boolean(env.ANTHROPIC_API_KEY?.trim())&&(billingAdvisory(policy)||int(fund(env))&&fund(env)>=coupleOpusOrderReserve);
export const coupleOpusRequested=(env=process.env)=>env.FORTUNE_COUPLE_OPUS_ENABLED==="1";
export const coupleOpusConfigured=(env=process.env)=>coupleOpusRequested(env)&&credentials(env);
function pendingCouple(sales,ledger){ const funded=new Set(Object.values(ledger.entries??{}).filter(e=>e.scope===coupleOpusFundScope).map(e=>e.orderId)); return (sales??[]).filter(s=>s.productKey==="couple"&&s.reportModelAtPayment===coupleOpusModel&&s.couplePolicyAtPayment===coupleOpusPolicy&&!s.refund&&!s.cancellation&&!funded.has(s.orderId)).length; }
export function reserveStaffCoupleOpus(ledger,sales,work){if(pendingCouple(sales,ledger)>0)throw budgetError("ai_budget_exceeded");return work(ledger);}
export function coupleOpusPaymentReady({ledger,sales,policy},env=process.env){
 if(!coupleOpusRequested(env))return true;
 if(!credentials(env,policy)||!ledger||ledger.frozen||ledger.coupleOpusFrozen||!billingAdvisory(policy)&&(!int(policy?.orderLimit)||policy.orderLimit<coupleOpusOrderReserve)||!int(policy.maxInput)||policy.maxInput<MAX_INPUT_BOUND||!int(policy.maxOutput)||policy.maxOutput<MAX_TOKENS||!int(policy.attemptLimit)||policy.attemptLimit<1)return false;
 const used=ledger.scopes?.[coupleOpusFundScope]?.used??0;
 const pending=pendingCouple(sales,ledger);
 return int(used)&&(billingAdvisory(policy)||used+(pending+1)*coupleOpusOrderReserve<=fund(env));
}
export function coupleOpusAtPayment(product,env=process.env,policy){return product==="couple"&&coupleOpusRequested(env)&&credentials(env,policy)?{reportModelAtPayment:coupleOpusModel,couplePolicyAtPayment:coupleOpusPolicy}:null;}
export function coupleOpusForOrder({kind,mode,sale,rehearsal,resume,staffValidation=false},env=process.env){
 if(kind!=="couple"||mode!=="live")return false;
 if(rehearsal){if(!staffValidation||!coupleOpusRequested(env))return false;if(!credentials(env))throw budgetError("ai_key_missing");}
 else{if(sale?.reportModelAtPayment!==coupleOpusModel&&sale?.couplePolicyAtPayment!==coupleOpusPolicy)return false;if(sale.reportModelAtPayment!==coupleOpusModel||sale.couplePolicyAtPayment!==coupleOpusPolicy)throw budgetError("report_evidence_missing");if(!credentials(env,paidBillingPolicy({},verifiedPaidBilling(sale,{kind,mode,rehearsal,env}))))throw budgetError("ai_key_missing");}
 if(resume)throw budgetError("ai_attempt_limit");
 return true;
}
export function coupleOpusRequest(prepared,policy={}){
 if(prepared.kind!=="couple"||JSON.stringify(Object.keys(prepared.labels))!==JSON.stringify(KEYS))throw budgetError("report_evidence_missing");
 const e=prepared.evidence,input={profiles:e.profiles,names:e.names,comparison:e.comparison,relationshipType:e.relationshipType,relationshipScope:e.relationshipScope,relationshipTiming:e.relationshipTiming?.map(({month,interactions})=>({month,interactions})),lifeStage:prepared.adaptation?.people.map(({stage,guide})=>({stage,guide}))};
 const facts=JSON.stringify(input),schema=reportSchema(prepared,false);
 const request={model:coupleOpusModel,max_tokens:MAX_TOKENS,system:systemInstruction,messages:[{role:"user",content:"15개 항목의 역할: "+JSON.stringify(KEYS.map((key,i)=>({key,title:prepared.labels[key],role:ROLES[i]})))+"\n각 장 grounding에는 first_chart 또는 second_chart 중 실제 참고한 근거를 지정하세요. summary는 둘 다, first는 first_chart, second는 second_chart 필수입니다. first와 second 이외의 관계 관련 13개 장 모두 두 사람의 계산 근거가 필요하므로 두 ID를 모두 넣으세요.\n계산 사실 JSON:\n"+facts}],output_config:{effort:"medium",format:{type:"json_schema",schema}}};
 const inputBound=Buffer.byteLength(JSON.stringify(request),"utf8")+4096;
 const amount=Math.ceil(1.1*(inputBound*4+MAX_TOKENS*20));
 if(inputBound>MAX_INPUT_BOUND||!int(amount)||amount<1||!billingAdvisory(policy)&&amount>coupleOpusOrderReserve)throw budgetError("ai_input_limit");
 return {request,amount,inputBound,outputBound:MAX_TOKENS,factsSha:createHash("sha256").update(facts).digest("hex")};
}
function roleEdits({names,relationshipType},sections,grounding){
 if(!relationshipType||!Array.isArray(names)||names.length!==2||names.some(n=>typeof n!=="string"||!n.trim())||names[0]===names[1])return;
 const roles=[["첫 번째 사람",names[0]],["두 번째 사람",names[1]]];
 const edits={};
 for(const [i,key] of ["first","second"].entries()){
  const text=sections[key].trim(),other=roles[1-i];
  if(!grounding[key]?.includes(key+"_chart")||roles[i].some(s=>text.includes(s)))return;
  if(!other.some(s=>["은 ","는 ","님은 "].some(p=>text.startsWith(s+p))))return;
  const lead=text.split(/[.!?。！？]/u,1)[0];
  if(!/(?:수 있어요|수 있습니다|편입니다|편이에요|성향입니다)$/u.test(lead)||/면\s|때\s|경우|주세요|세요|다면|[“”"'‘’]/u.test(lead))return;
  const tail=text.replace(/^[^.!?。！？]+[.!?。！？](?:\s+|$)/u,"").trim();
  if((tail&&!/^(?:함께 |두 분이 |서로 )/u.test(tail))||other.some(s=>tail.includes(s)))return;
  edits[key]=tail||(i?"상대의 이야기를 들은 뒤 서로 이해한 점을 확인해 보세요.":"두 분이 각자 중요하게 여기는 점을 한 가지씩 말해 보세요.");
 }
 return edits;
}
export function validateCoupleOpus(prepared,parsed){
 if(!parsed||Object.keys(parsed).sort().join(",")!=="grounding,sections"||!parsed.sections||!parsed.grounding)throw budgetError("report_evidence_missing");
 for(const o of [parsed.sections,parsed.grounding])if(Object.keys(o).length!==KEYS.length||KEYS.some(k=>!Object.hasOwn(o,k)))throw budgetError("report_evidence_missing");
 if(Object.values(parsed.sections).some(v=>typeof v!=="string"||!v.trim()||/^(?:TODO|TBD|생략|추후\s*작성|\.\.\.|…|내용 없음)[.! ]*$/iu.test(v.trim())))throw budgetError("missing_sections");
 // Preserve the shared factual/duplication/editorial validators; word length remains an advisory, not release rejection.
 for(const k of KEYS.filter(k=>k!=="first"&&k!=="second"))if(!["first_chart","second_chart"].every(id=>parsed.grounding[k]?.includes?.(id)))throw budgetError("report_evidence_missing");
 const content=validateReportText(parsed.sections,prepared);
 const warnings=[];
 let verdict="blocked";
 try{
  validateEditorial(prepared,content.sections,undefined,parsed.grounding,warnings);
  const unsupported=content.sections.filter(s=>outsideCoupleTiming(s.body,prepared.evidence.relationshipTiming));
  if(unsupported.length)throw Object.assign(budgetError("report_unfounded_prediction"),{sectionKeys:unsupported.map(s=>s.key)});
  if(prepared.adaptation?.minor&&content.sections.some(s=>/(?:배우자와\s*결혼|혼인\s*(?:하게|합니다)|임신\s*(?:합니다|하게)|(?:입시|시험|취업|승진|수익)\s*(?:에|이|은|는)?\s*(?:확정|보장|반드시|합격합니다))/u.test(s.body)))throw budgetError("report_unfounded_prediction");
  const edits=roleEdits(prepared.evidence,parsed.sections,parsed.grounding);
  if(edits){
   for(const pair of [edits,{first:"각자 원하는 대화 방식을 한마디씩 나눠 보세요.",second:"함께 정한 약속을 서로 어떻게 이해했는지 확인해 보세요."}]){
    if(roleEdits(prepared.evidence,pair,parsed.grounding))continue;
    try{
     const fixed=validateCoupleOpus(prepared,{...parsed,sections:{...parsed.sections,...pair}});
     verdict="accepted";
     return fixed;
    }catch{/* Only the replacement failed. Keep the original validated path available. */}
   }
  }
  const result=attachCoupleClosing(prepared,{...content,mode:"ai"});
  verdict="accepted";
  return result;
 }finally{
  for(const warning of warnings){
   try{console.warn(JSON.stringify({...warning,severity:"warning",stage:"couple_opus_style",verdict,version:1}));}
   catch{/* A diagnostic sink failure must not change validation. */}
  }
 }
}
async function transportDefault(request,signal,key){
 const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",redirect:"error",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify(request),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(110000)]):AbortSignal.timeout(110000)});
 if(!r.ok)throw Object.assign(budgetError(providerFailureClass({status:r.status})??"provider_response_failed"),{status:r.status});
 if(!r.body||Number(r.headers.get("content-length"))>1024*1024)throw budgetError("provider_response_failed");
 const reader=r.body.getReader(),chunks=[];let length=0;
 try{for(;;){const v=await reader.read();if(v.done)break;length+=v.value.length;if(length>1024*1024)throw budgetError("provider_response_failed");chunks.push(v.value);}}finally{await reader.cancel().catch(()=>{});}
 return {payload:JSON.parse(Buffer.concat(chunks).toString("utf8")),requestId:r.headers.get("request-id")};
}
export async function createOpusCoupleReport({prepared,transaction,reserveTransaction=transaction,policy,transport,signal,env=process.env}){
 if(!credentials(env,policy)||typeof transaction!=="function"||!billingAdvisory(policy)&&(!int(policy?.orderLimit)||policy.orderLimit<coupleOpusOrderReserve)||!int(policy.attemptLimit)||policy.attemptLimit<1||!int(policy.maxInput)||!int(policy.maxOutput))throw budgetError("ai_budget_unconfigured");
 const spec=coupleOpusRequest(prepared,policy);
 if(spec.inputBound>policy.maxInput||spec.outputBound>policy.maxOutput)throw budgetError("ai_input_limit");
 const id=randomUUID();await reserveTransaction(ledger=>{if(ledger.coupleOpusFrozen)throw budgetError("ai_price_unverified");if((ledger.orders?.[policy.orderId]?.attempts??0)>=1)throw budgetError("ai_attempt_limit");return reserveBudget(ledger,{...policy,scope:coupleOpusFundScope,scopeLimit:fund(env),orderLimit:billingAdvisory(policy)?policy.orderLimit:Math.min(policy.orderLimit,coupleOpusOrderReserve),attemptLimit:1,id,amount:spec.amount});});
 let raw,requestId,actual=null,usage=null;
 const start=performance.now();
 try{
  ({payload:raw,requestId}=await (transport??((body,abort)=>transportDefault(body,abort,env.ANTHROPIC_API_KEY.trim())))(spec.request,signal));
  const u=raw?.usage,good=raw?.model===coupleOpusModel&&int(u?.input_tokens)&&int(u?.output_tokens)&&u.input_tokens<=spec.inputBound&&u.output_tokens<=spec.outputBound&&(u.cache_creation_input_tokens??0)===0&&(u.cache_read_input_tokens??0)===0;
  if(good)actual=Math.ceil(1.1*(u.input_tokens*4+u.output_tokens*20));
  await transaction(ledger=>{if(!good)ledger.coupleOpusFrozen=true;settleBudget(ledger,id,actual);});
 }catch(e){await transaction(ledger=>settleBudget(ledger,id,null));throw Object.assign(budgetError(providerFailureClass(e)??"provider_response_failed"),{reportUsage:{model:coupleOpusModel,provider:"anthropic",modelPolicy:coupleOpusPolicy,retries:0,unknownBilledAttempts:1,estimatedUsd:null,attempts:[{model:coupleOpusModel,input:null,output:null,requestId,code:"provider_usage_unverified"}]}});}
 const u=raw?.usage;usage={model:coupleOpusModel,provider:"anthropic",modelPolicy:coupleOpusPolicy,elapsedMs:Math.round(performance.now()-start),input:u?.input_tokens??0,output:u?.output_tokens??0,cached:0,retries:0,unknownBilledAttempts:actual===null?1:0,estimatedUsd:actual===null?null:(u.input_tokens*4+u.output_tokens*20)/1e6,attempts:[{model:coupleOpusModel,provider:"anthropic",requestId,input:u?.input_tokens??null,output:u?.output_tokens??null,cached:0,outputLimit:spec.outputBound,reserveMicroUsd:spec.amount}]};
 try{
  if(actual===null||raw.stop_reason!=="end_turn")throw budgetError("report_evidence_missing");
  const visible=raw.content?.filter(x=>x.type==="text");
  if(!visible?.length)throw budgetError("report_evidence_missing");
  const parsed=JSON.parse(visible.map(x=>x.text).join(""));
  return {...validateCoupleOpus(prepared,parsed),usage};
 }catch(e){throw Object.assign(e,{reportUsage:usage});}
}
