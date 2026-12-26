import {tarotChoiceInput} from "./tarot-answers.js";
import {tarotQuestion} from "../src/tarot-question-bank.js";
import {tarotQuestionMedia} from "../src/tarot-door-media.js";
import {aiPrices} from "./ai-budget.js";

const sol="gpt-6.2-sol",astra="gpt-6.3-astra";
const titles={summary:"질문에 대한 첫 답",past:"과거에 돌아볼 기준",present:"지금 확인할 단서",direction:"앞으로 볼 조건",
  connection:"세 장을 함께 읽으면",caution:"헷갈리기 쉬운 신호",advice:"세 문을 고르는 기준"};
const roles=Object.keys(titles),positions=roles.slice(1,4),doors=["advance","refine","pause"];
const all=[...roles,...doors];
const instructions='한국어 타로 상담 작가. 제공된 질문과 세 장에만 근거해 바로 들리는 존댓말로 쓴다. 카드의 일반 의미보다 질문별 의미를 우선하고, 연애 상담에 돈 이야기를 하거나 재물·사업 상담에 연애 이야기를 섞지 않는다. 질문별 자료는 의미의 출발점이며 예문이나 가정은 손님의 실제 사정이 아니다. 과거 사건, 상대 속마음, 수익, 질병, 미래를 단정하지 않는다. 투자·의료 판단, 근거 없는 날짜, 사주 언급, 마크다운, 목록, 반복 문구 금지. 결론을 되묻지 않는다.\n'+
  'spoken은 온점으로 마친다. summary는 질문에 바로 답하는 조건부 결론 45~75자. past/present/direction은 각각 해당 카드 이름과 정방향 또는 역방향을 그대로 함께 넣고, 과거 판단을 돌아볼 기준/현재 할 행동/앞으로 관찰할 신호로 구별해 각각 110~140자. connection은 세 장을 종합해야만 보이는 판단 125~165자. caution은 혼동하기 쉬운 신호, advice는 세 선택의 기준을 65~100자씩. 선택 문 한 편 포함 낭독 총 750~950자 목표.\n'+
  'qr은 같은 결론을 유지하되 낭독을 복사하지 말고 근거와 행동을 더 자세히, 각 항목 200~270자씩 두 문단으로 나누고 빈 줄로 구분한다. 카드 해설에는 해당 카드명과 정역 방향을 함께 넣는다. 선택 문 한 편 포함 총 1800~2400자 목표.\n'+
  '각 문은 id에 지정된 행동을 그대로 따른다. when은 선택할 조건, tradeoff는 얻는 것과 미루는 것을 한 문장에 담는다. 세 문 모두 조건과 대가가 달라야 한다. spoken은 그 길을 고른 분에게 첫 행동부터 권하는 145~190자. qr은 점검 순서와 진행/보류 기준을 420~560자, 2~4문단으로 쓴다. 다른 문을 다시 소개하지 않는다.';

export function liveTarotInput(prepared){
  const {topicKey:topic,questionId}=prepared.evidence;
  const focus=tarotQuestion(topic,questionId),media=tarotQuestionMedia(topic,questionId);
  if(prepared.kind!=="tarot"||!focus||!media)throw Error("invalid_tarot_question");
  const brief=tarotChoiceInput(prepared);
  const launch=topic==="business"&&questionId==="launch";
  const launchTitles=["소량 먼저 팔기","살 만한 사람에게 먼저 묻기","주문 처리부터 점검하기"];
  return {topic,questionId,question:focus.title,questionContext:brief.questionContext,
    cards:prepared.cards.map((c,i)=>({id:c.id,name:c.name,reversed:c.reversed,position:positions[i],
      label:brief.cards[i].card,canonical:c.meaning,questionMeaning:brief.cards[i].meaning})),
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
  if(["love","crush","reunion"].includes(topic))return /지출|비용|금액|결제|수익|매출|거래|정산|(?:^|\s)돈(?:이|을|과|에|으|보|은|도|만|\s)/u.test(s);
  return ["business","money"].includes(topic)&&/짝사랑|재회|연애|고백|이성\s*관계/u.test(s);
}
function repeated(s){
  const parts=s.split(/[.?!。]+/u).map(normalized).filter(t=>t.length>=12);
  return new Set(parts).size!==parts.length;
}
function issuesFor(input,data,{lengthAdvisory=false,warnings=[]}={}){
  const issues={},seen=new Set();
  const checked=(s,min,max,key,field)=>{if(!lengthAdvisory)return valid(s,min,max);
    const meaningful=Math.max(8,Math.floor(min/2));if(!valid(s,meaningful,Infinity))return false;
    const chars=s.trim().length;if(chars<min||chars>max)warnings.push({section:key,field,code:"length_outside_target",chars,target:[min,max]});return true;};
  for(const key of all){
    const d=data[key],door=doors.includes(key),card=input.cards.find(c=>c.position===key);
    if(!checked(d?.spoken,door?95:key==="summary"?30:50,door?240:key==="summary"?120:260,key,"spoken")||
      (key!=="summary"&&!checked(d.qr,door?300:100,door?720:650,key,"qr"))){
      issues[key]="length_outside_target";continue;
    }
    if(door&&(d.id!==key||!checked(d.when,10,125,key,"when")||!checked(d.tradeoff,15,135,key,"tradeoff"))){
      issues[key]="missing_sections";continue;
    }
    if(card&&(d.id!==card.id||d.reversed!==card.reversed||[d.spoken,d.qr].some(s=>
      !s.includes(card.label)||s.includes(card.reversed?"정방향":"역방향")))){
      issues[key]="card_grounding_mismatch";continue;
    }
    const texts=[d.spoken,...(key==="summary"?[]:[d.qr]),...(door?[d.when,d.tradeoff]:[])];
    if(texts.some(t=>outOfScope(input.topic,t))){issues[key]="tarot_scope_mismatch";continue;}
    const copy=texts.map(normalized);
    if(repeated(d.spoken)||(key!=="summary"&&repeated(d.qr))||copy.some(s=>seen.has(s))||new Set(copy).size!==copy.length){issues[key]="repeated_content";continue;}
    copy.forEach(s=>seen.add(s));
  }
  if(Object.keys(issues).length)return issues;
  // Test every possible customer path, never the sum of three mutually exclusive endings.
  for(const field of ["spoken","qr"]){
    const n=k=>(data[k][field]??data[k].spoken).trim().length;
    const base=roles.reduce((sum,k)=>sum+n(k),0);
    const [min,max]=field==="spoken"?[695,1150]:[1575,2750];
    const failed=doors.filter(k=>{
      const total=base+n(k)+(field==="qr"?data[k].when.length+data[k].tradeoff.length:0);
      return total<min||total>max;
    });
    if(lengthAdvisory){for(const key of failed)warnings.push({section:key,field,code:"path_length_outside_target",chars:base+n(key)+(field==="qr"?data[key].when.length+data[key].tradeoff.length:0),target:[min,max]});}
    else{const targets=failed.length===3?roles.slice(1):failed;for(const key of targets)issues[key]="length_outside_target";}
  }
  return issues;
}
function project(input,data){
  const sections=roles.map(key=>({key,title:titles[key],body:data[key].spoken.trim(),
    qrBody:(data[key].qr??data[key].spoken).trim()}));
  const tarotEndings=input.doors.map(({id,title,media})=>{
    const {when,tradeoff,spoken,qr}=data[id];
    return {id,title,media,when,tradeoff,body:spoken.trim(),qrBody:[when,tradeoff,qr].map(t=>t.trim()).join("\n\n")};
  });
  return {mode:"ai",editorialVersion:"card-answers-v3-live",tarotQuestion:{id:input.questionId,title:input.question},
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
        (input.topic==="business"&&input.questionId==="launch"?"\n기존 고객이 있다고 전제하지 않는다.":""),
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
  let lengthWarnings=[];
  function check(){
    lengthWarnings=[];const t=performance.now(),result=issuesFor(input,data,{lengthAdvisory:prepared.paidLengthAdvisory===true||prepared.staffLengthAdvisory===true,warnings:lengthWarnings});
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
    return {...project(input,data),...(lengthWarnings.length?{qualityWarnings:lengthWarnings}:{}),usage:usage()};
  }catch(error){error.reportUsage=usage();throw error;}
}
