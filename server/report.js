import {adviceSignature,personalizationRules} from "./talent-destiny.js";
import { Solar } from "lunar-typescript";
import { calculateSaju, cycleAgainstChart, estimateUnknownLuck, sajuRules } from "./saju.js";
import { relationMeanings } from "./saju-relations.js";
import { destinyGroups, destinyLabels, destinyTiming } from "./destiny-evidence.js";
import { consultationProfile } from "./consultation-profile.js";
import { attachCoupleClosing } from "./couple-closing.js";
import {consultationContext,contextualRules,minorLabels,minorRule} from "./trend-context.js";
import { addressCouple,compareCouple,coupleNames,demoCoupleSections } from "./couple.js";
import {composeTarotAnswers,tarotChoiceInput,tarotChoiceSchema,tarotChoiceInstructions} from "./tarot-answers.js";
import { tarotDeck, tarotTopics } from "../src/tarot-data.js";
import { tarotQuestion } from "../src/tarot-question-bank.js";
import { tarotCategories, tarotPositions } from "../src/tarot-topics.js";
import { reportSchema, validateOverview, validateEditorial, validatePremiumTimingCopy, editorialInstructions, repairSchema, previewOverview } from "./report-editorial.js";
import {plainSajuWording} from "./reading-quality-review.js";
import {compactGroups,compactReport,compactRequest,premiumFocus} from "./premium-compact.js";

import {premiumReportModel} from "./model-policy.js";

export const reportModels = ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-5.2"];
export const reportModelRates = {[premiumReportModel]:[8,40,.4],"gpt-6.2-astra":[8,40,.4],"gpt-6.2-sol":[2,10,.1],"gpt-5.2":[1.75,14,.175]};
export const reportProductKeys=["tarot","saju","premium","couple","annual"];
const relations={partners:"연인",married:"부부",dating:"썸",friends:"친구"};
const configs = {
  saju: {tokens:4200, timeout:90000, title:"오늘의 사주", focus:"타고난 성향과 오늘의 계산 근거가 만나는 지점에서 업무·일상, 지출 판단, 관계, 생활 리듬에 대해 서로 다른 선택을 제안한다. 장기 기질 설명은 배경 한두 문장으로 제한한다. 행운 항목은 상징적 제안으로 쓴다. 건강 상태, 수익, 특정 시간에 일어날 사건을 예측하지 않는다.", sections:{
    today:"오늘의 종합운", money:"재물운", business:"사업운", work:"직장운", love:"애정운", people:"인간관계운", life:"건강·생활운", personality:"성격과 장단점", advice:"오늘의 한마디", chart:"원국과 오행·십성"}},
  tarot: {tokens:3600, timeout:50000, title:"운명의 타로", sections:{
    past:"과거와 원인", present:"현재 상황", direction:"앞으로의 가능성", connection:"세 카드의 연결", caution:"가능성과 주의점", advice:"마지막 메시지"}},
  couple: {tokens:5500, timeout:95000, title:"커플 애정궁합", sections:{
    first:"첫 번째 사람의 타고난 성향", second:"두 번째 사람의 타고난 성향", attraction:"서로에게 끌리는 이유", elements:"두 사람의 오행과 관계", emotion:"연애 방식과 애정 표현", communication:"대화의 리듬", strengths:"서로 보완하는 힘", conflict:"갈등이 시작되는 순간", recovery:"다시 대화를 잇는 방법", marriage:"결혼과 장기 관계", economy:"경제생활과 가치관", activities:"함께 해보면 좋은 활동", advice:"서로에게 건네는 말", story:"앞으로 함께 만들어갈 인연"}},
  premium: {tokens:10500, timeout:105000, title:"프리미엄 종합운세", sections:destinyLabels},
  annual: {tokens:6400,timeout:110000,title:"사계절의 운명",sections:{
    spring:"봄 · 시작과 성장",summer:"여름 · 활동과 도전",autumn:"가을 · 결실과 선택",winter:"겨울 · 정리와 준비",
    wealth:"한 해의 재물운",career:"일·사업·배움의 흐름",love:"애정과 인간관계",closing:"기회와 주의할 흐름"}}
};

const dateInSeoul = () => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Seoul", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date());
export function prepareReport(kind, input, reportDate, referenceTime) {
  const config = configs[kind];
  if (!Object.hasOwn(configs,kind)) throw new Error("unknown_product");
  const today = reportDate??dateInSeoul();
  if(typeof today!=="string"||!/^20\d{2}-\d{2}-\d{2}$/.test(today)||new Date(today).toISOString().slice(0,10)!==today)throw new Error("invalid_report_date");
  let evidence, cards = [], charts = [], topic;
  if (kind === "tarot") {
    if (!Object.hasOwn(tarotTopics,input.topic)||!Array.isArray(input.cards)||input.cards.length!==3||new Set(input.cards.map(c=>c?.id)).size!==3) throw new Error("invalid_tarot_input");
    cards = input.cards.map((c,i) => {
      const card = tarotDeck.find(x=>x.id===c?.id);
      if (!card||typeof c.reversed!=="boolean") throw new Error("invalid_tarot_card");
      return {...card,reversed:c.reversed,position:tarotPositions[i]};
    });
    topic = tarotTopics[input.topic];
    const question=input.questionId===undefined?null:tarotQuestion(input.topic,input.questionId);
    if(input.questionId!==undefined&&!question)throw Error("invalid_tarot_question");
    evidence = {topic,topicKey:input.topic,focus:tarotCategories[input.topic]?.focus,
      ...(question?{questionId:question.id}:{}),cards:cards.map(({name,meaning,position,reversed})=>({name,meaning,position,reversed}))};
  } else {
    const persons = kind==="couple" ? [input.person,input.partner] : [input.person];
    charts = persons.map(calculateSaju);
    if(charts.some(chart=>chart.solarDate>today))throw new Error("future_birth");
    evidence = {today, rules:sajuRules, charts:charts.map(({pillars,counts,dayMaster,dayElement,tenGods,timeUnknown,luck,analysis})=>({
      pillars,counts,dayMaster,dayElement,tenGods,timeUnknown:!!timeUnknown,analysis,
      ...(kind==="premium"?{luck}:{} )
    }))};
    const interpretations=new Set(charts.flatMap(({analysis})=>[...analysis.connections,...analysis.stars].map(({kind})=>kind)));
    evidence.relationMeanings=Object.fromEntries([...interpretations].map(key=>[key,relationMeanings[key]]));
    if (kind==="couple") {
      const adultSince = String(Number(today.slice(0,4))-19)+today.slice(4);
      const relation=input.relationship??"partners";
      if(!Object.hasOwn(relations,relation))throw new Error("invalid_relationship");
      evidence.names=coupleNames(input);
      evidence.relationshipType=relations[relation];
      evidence.comparison = compareCouple(charts,evidence.names);
      const [year,month]=today.split("-").map(Number);
      const civil=Solar.fromYmd(year,month,15);
      evidence.relationshipTiming=Array.from({length:3},(_,i)=>{
        const sample=civil.nextMonth(i);
        const raw=sample.getLunar().getEightChar().getMonth();
        return {month:`${sample.getYear()}년 ${sample.getMonth()}월`,sample:"양력 15일의 절기 월운",
          interactions:charts.map(chart=>cycleAgainstChart(chart,raw))};
      });
      if(charts.some(chart=>chart.solarDate>adultSince)) {
        evidence.relationshipScope = "미성년자 포함. 친구·호감·신뢰·일상 활동만 다룬다.";
      }
    }
    if (kind==="saju") {
      const [y,m,d]=today.split("-").map(Number);
      const day=Solar.fromYmdHms(y,m,d,12,0,0).getLunar().getEightChar();
      evidence.todayCycle=cycleAgainstChart(charts[0],day.getDay());
    }
    if(kind==="annual"){
      const year=input.annualYear??Number(today.slice(0,4));
      if(!Number.isInteger(year)||year<Number(today.slice(0,4))||year>Number(today.slice(0,4))+1)throw Error("invalid_annual_year");
      const calculated=destinyTiming(year+"-01-01",charts[0],"00:00");
      evidence.annualYear=year;
      evidence.timing={basis:calculated.basis,periods:calculated.periods,current:calculated.current,next:calculated.next,
        years:calculated.years.slice(0,2),months:calculated.months};
      evidence.profiles=charts.map(consultationProfile);
    }
    if (kind==="premium") {
      const clock=referenceTime??(reportDate?undefined:new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Seoul",hour:"2-digit",
        minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date()));
      evidence.timing=destinyTiming(today,charts[0],clock);
      if(charts[0].timeUnknown)evidence.timing.unknownLuck=estimateUnknownLuck(persons[0]);
    }
    if (kind==="premium"||kind==="couple") evidence.profiles=charts.map(consultationProfile);
  }
  const labels = {summary:"핵심 요약", ...config.sections};
  if(kind==="couple"){
    for(const key of ["first","second"])labels[key]=addressCouple(labels[key],evidence.names);
    labels.activities="두 사람의 성향 비교";
    if(evidence.relationshipScope||evidence.relationshipType==="친구"){
      labels.attraction="서로에게 편안함을 느끼는 이유";
      labels.emotion="친밀감과 마음 표현";
      labels.marriage="오랫동안 신뢰를 쌓는 방법";
      labels.economy="함께 선택할 때의 가치관";
    }else if(evidence.relationshipType==="썸"){
      labels.marriage="관계가 가까워지는 조건";
    }else if(evidence.relationshipType==="부부"){
      labels.marriage="두 사람이 함께 쌓아가는 관계";
    }
  }
  if (kind==="premium"&&evidence.timing) {
    labels.summary=destinyLabels.summary;
    for (const period of evidence.timing.periods) labels[period.key]=`${period.startYear}–${period.endYear}년 흐름`;
    for (const month of evidence.timing.months) labels[month.key]=month.label;
    for (const year of evidence.timing.years) labels[year.key]=`${year.year}년`;
  }
  const adaptation=consultationContext(kind,charts,today,evidence.timing,evidence.profiles??charts.map(consultationProfile),[input.person,input.partner]);
  if(kind==="premium"&&adaptation?.minor)Object.assign(labels,minorLabels);
  if(kind==="saju"&&adaptation?.minor)Object.assign(labels,{business:"오늘의 탐구",work:"학습과 관심",love:"친구와 마음 표현"});
  if(kind==="annual"){
    for(const month of evidence.timing.months)labels[month.key]=month.label;
    if(adaptation?.minor)Object.assign(labels,{wealth:"관심사와 자원 활용",career:"학업·활동·진로",love:"친구·가족·인간관계"});
  }
  const displayName=["saju","premium","annual"].includes(kind)&&typeof input.person?.name==="string"?
    Array.from(input.person.name.replace(/[\p{Cc}\p{Cf}]/gu,"").trim()).slice(0,16).join(""):"";
  return {kind,config,labels,evidence,cards,charts,topic,today,displayName,adaptation};
}

export function validateReportText(value, prepared) {
  const keys = Object.keys(prepared.labels);
  const missing=keys.filter(key=>typeof value?.[key]!=="string"||!value[key].trim());
  if(missing.length)throw Object.assign(new Error("missing_sections"),{sectionKeys:missing});
  const visible = keys.map(k=>prepared.kind==="couple"?addressCouple(value[k].trim(),prepared.evidence.names):value[k].trim());
  const length=Array.from(visible.join("")).length;
  const seenBodies=new Set(),seenSentences=new Set(),duplicateKeys=[];
  const recentPatterns=[];
  const adviceOwners=new Map();
  const preferred=new Set(prepared.preferredKeys??[]);
  const scan=[...visible.entries()].sort(([a],[b])=>Number(preferred.has(keys[b]))-Number(preferred.has(keys[a])));
  for(const [i,body] of scan){
    const sentences=body.split(/[.!?。\n]+/).map(x=>x.trim().replace(/\s+/gu," ")).filter(x=>x.length>=24);
    let duplicate=seenBodies.has(body);
    for(const sentence of sentences){
      if(prepared.kind==="premium"&&/^(summary|blessings|wealth|career|love|family|benefactors|past|decade|annual|closing)$/u.test(keys[i])){
        const signature=adviceSignature(sentence);
        const owner=adviceOwners.get(signature);
        if(signature&&owner&&owner!==keys[i])duplicate=true;
        else if(signature)adviceOwners.set(signature,keys[i]);
      }
      const pattern=prepared.kind==="premium"&&sentence.length>=34?sentence.replace(/\d{4}\s*년|\d{1,2}\s*월/gu,"@"):sentence;
      if(seenSentences.has(pattern))duplicate=true;
      seenSentences.add(pattern);
      if(prepared.kind==="premium"&&pattern.length>=45){
        const normalized=pattern.replace(/[^\p{L}]/gu,"");
        if(normalized.length<30)continue;
        const grams=new Set(Array.from({length:normalized.length-2},(_,index)=>normalized.slice(index,index+3)));
        if(recentPatterns.some(previous=>{
          if(Math.min(previous.size,grams.size)/Math.max(previous.size,grams.size)<.78)return false;
          let overlap=0;
          for(const gram of grams)if(previous.has(gram))overlap++;
          return overlap/(previous.size+grams.size-overlap)>=.78;
        }))duplicate=true;
        recentPatterns.push(grams);
      }
    }
    if(duplicate)duplicateKeys.push(keys[i]);
    seenBodies.add(body);
  }
  if(duplicateKeys.length)throw Object.assign(new Error("repeated_content"),{sectionKeys:duplicateKeys});
  if (prepared.kind==="tarot"){
    const mismatched=["past","present","direction"].filter((key,i)=>{
      if(!Object.hasOwn(prepared.labels,key))return false;
      const card=prepared.cards[i];
      return !value[key].includes(card.name)||!value[key].includes(card.reversed?"역방향":"정방향");
    });
    if(mismatched.length)throw Object.assign(new Error("card_grounding_mismatch"),{sectionKeys:mismatched});
    const scope=keys.filter((_,i)=>/사주\s*(원국|팔자)|출생\s*(정보|시각|시간)|대운이?\s*(없|미상)/u.test(visible[i]));
    if(scope.length)throw Object.assign(new Error("tarot_scope_mismatch"),{sectionKeys:scope});
  }
  if (prepared.kind!=="tarot"){
    const untranslated=keys.filter((_,i)=>/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/u.test(visible[i]));
    if(untranslated.length)throw Object.assign(new Error("raw_chart_repeated"),{sectionKeys:untranslated});
  }
  return {length,sections:keys.map((key,i)=>({key,title:prepared.labels[key],body:visible[i]}))};
}

const maxActiveRequests=8;
let activeRequests=0;
const waitingRequests=[];
export function premiumOutputLimit(keys){
  const detail=keys.filter(key=>/^(?:period|year|month)\d+$/u.test(key)).length;
  if(detail===keys.length)return 1100+detail*780;
  if(keys.includes("love"))return 4500;
  if(keys.includes("wealth")||keys.includes("career"))return 4200;
  return keys.some(key=>["past","decade","annual","monthly"].includes(key))?3400:2700;
}
const compactAttemptTimeouts={identity:80000,relationships:80000,timing:90000};
const compactReportBudget=255000;
const minimumProviderTime=30000;
const timeoutError=()=>Object.assign(new Error("report_provider_deadline"),{name:"APIConnectionTimeoutError"});

export async function withProviderSlot(operation,queueBudget){
  if(activeRequests>=maxActiveRequests)await new Promise((resolve,reject)=>{
    let timer;
    const next=()=>{clearTimeout(timer);resolve();};
    waitingRequests.push(next);
    if(Number.isFinite(queueBudget))timer=setTimeout(()=>{
      const i=waitingRequests.indexOf(next);
      if(i>=0){waitingRequests.splice(i,1);reject(timeoutError());}
    },Math.max(0,queueBudget));
  });
  else activeRequests++;
  try{return await operation();}
  finally{
    const next=waitingRequests.shift();
    if(next)next();
    else activeRequests--;
  }
}

import {validateReviewYear} from "./reading-quality-review.js";
export async function createReport(ai, model, prepared, {onFirstChapter,onCheckpoint,checkpoint={},premiumTimingSplit=process.env.FORTUNE_PREMIUM_TIMING_SPLIT==="1"}={}) {
  const {kind,config,evidence}=prepared;
  const restoredKeys=new Set(Object.values(checkpoint).flatMap(draft=>Object.keys(draft.sections??{})));
  const effort=model.startsWith("gpt-6")?"low":model==="gpt-5.2"?"none":undefined;
  const started=performance.now();
  const counters={input:0,output:0,cached:0,reasoningTokens:0,generationMs:0,apiWorkMs:0,validationMs:0,retries:0,repairCode:null,validationIssues:[],attempts:[]};
  let actualModel=model;
  const usage=()=>{
    const rate=reportModelRates[actualModel]??reportModelRates[model];
    const {input,output,cached}=counters;
    const confirmed=counters.attempts.filter(attempt=>Number.isSafeInteger(attempt.input)&&Number.isSafeInteger(attempt.output)).length;
    const unknown=counters.attempts.filter(attempt=>!Number.isSafeInteger(attempt.input)&&!attempt.code?.startsWith("ai_")).length;
    const caps=[...new Set(counters.attempts.map(attempt=>attempt.outputLimit))].sort((a,b)=>a-b);
    return {...counters,model:actualModel,effort:effort||"model_default",
      ...(kind==="premium"?{outputLimitsByRequest:caps}:{outputLimit:config.tokens}),
      elapsedMs:Math.round(performance.now()-started),
      unknownBilledAttempts:unknown,
      estimatedUsd:rate&&(confirmed||!unknown)?Number((((input-cached)*rate[0]+output*rate[1]+cached*rate[2])/1e6).toFixed(6)):null};
  };
  const deadline=started+(prepared.compactPremium?compactReportBudget:
    kind==="saju"||kind==="couple"?185000:Infinity);
  const remaining=()=>Math.floor(deadline-performance.now());
  async function generate(schema,instructions,limits,input=evidence){
    const cap=()=>Math.min(limits.timeout,remaining()-(limits.reserveMs??0));
    if(kind==="premium"&&!prepared.compactPremium)limits={...limits,tokens:premiumOutputLimit(Object.keys(schema.properties.sections?.properties??{}))};
    const minimum=Math.min(minimumProviderTime,limits.timeout);
    if(cap()<minimum&&Number.isFinite(deadline))throw timeoutError();
    const queued=performance.now();
    return withProviderSlot(async()=>{
      const start=performance.now();
      const timeout=cap();
      if(timeout<minimum)throw timeoutError();
      const attempt={sections:Object.keys(schema.properties.sections?.properties??{}),overview:Boolean(schema.properties.overview),
        ...(limits.group?{group:limits.group,phase:limits.phase,...(limits.retryReason?{retryReason:limits.retryReason}:{})}:{}),
        timeoutMs:timeout,outputLimit:limits.tokens,queueMs:Math.round(start-queued)};
      counters.attempts.push(attempt);
      let response;
      try{
        const request=ai.responses.create({model,store:false,max_output_tokens:limits.tokens,
          ...(effort?{reasoning:{effort}}:{}),
          ...(prepared.compactPremium?{prompt_cache_key:"fortune-premium-12-v1"}:
            kind==="premium"&&!prepared.validationBaseline&&!prepared.adaptation?.minor?{prompt_cache_key:"fortune-premium-editorial-v1"}:{}),
          instructions,input:JSON.stringify(input),
          text:{format:{name:prepared.compactPremium?"fortune_premium_12_v1":"fortune_"+kind+"_report_v25",type:"json_schema",strict:true,schema}}},
        {timeout,maxRetries:0});
        if(typeof request.withResponse==="function"){
          const result=await request.withResponse();
          response=result.data;attempt.http=result.response.status;attempt.requestId=result.request_id;
        }else response=await request;
        attempt.status=response?.status;
        if(response?.incomplete_details?.reason)attempt.incomplete=response.incomplete_details.reason;
      }catch(error){
        attempt.http=error.status;attempt.requestId=error.requestID;
        const failure=error instanceof SyntaxError?new Error("response_invalid_json"):error;
        attempt.code=reportFailure(failure);
        throw failure;
      }finally{attempt.ms=Math.round(performance.now()-start);counters.apiWorkMs+=attempt.ms;}
      if(!response||typeof response!=="object"||Array.isArray(response))throw new Error("response_invalid_json");
      actualModel=response.model||model;
      const billed=response.usage;
      attempt.model=actualModel;
      attempt.input=billed?.input_tokens??null;
      attempt.output=billed?.output_tokens??null;
      attempt.cached=billed?.input_tokens_details?.cached_tokens??null;
      counters.input+=billed?.input_tokens??0;
      counters.output+=billed?.output_tokens??0;
      counters.cached+=billed?.input_tokens_details?.cached_tokens??0;
      counters.reasoningTokens+=billed?.output_tokens_details?.reasoning_tokens??0;
      if(response.output?.some(item=>item.type==="message"&&item.content?.some(part=>part.type==="refusal")))throw new Error("response_refused");
      const limited=response.status==="incomplete"&&response.incomplete_details?.reason==="max_output_tokens";
      const output=response.output_text||response.output?.flatMap(item=>item.type==="message"
        ?item.content?.filter(part=>part.type==="output_text").map(part=>part.text)??[]:[]).join("");
      if(response.status==="failed"&&response.error?.code)throw Object.assign(new Error("provider_response_failed"),{code:response.error.code});
      if((response.status!=="completed"&&!limited)||!output)throw new Error(limited?"response_token_limit":"response_missing_text");
      let parsed;
      try{parsed=JSON.parse(output);}catch{throw new Error(limited?"response_token_limit":"response_invalid_json");}
      if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error("response_invalid_json");
      return parsed;
    },remaining()-(limits.reserveMs??0)-minimum);
  }
  const timingStyle=prepared.validationBaseline?"":kind==="premium"||kind==="annual"
    ?"\n먼저 고객에게 새롭게 알려 줄 구체적인 발견을 한 문장으로 전한다. 명리 용어는 꼭 필요한 경우에만 쉬운 의미를 말한 뒤 덧붙인다. 대운은 여러 해를 관통하는 환경과 기질의 변화, 세운은 그 바탕에서 해당 연도에 두드러지는 선택과 대비, 월운은 그 달에 체감할 수 있는 관심사와 흐름을 설명한다. 월별 첫 문장은 그 달에만 해당하는 기회, 양면성, 일상에서 체감할 차이 등 서로 다른 관점에서 시작한다. 제목의 월 표기를 되풀이하거나 매달 같은 서론으로 시작하지 않는다. 시기마다 구체적인 명리 근거와 설명 분량을 유지한다."
    :"";
  const productStyle=kind==="annual"
    ?prepared.validationBaseline?"\n오늘 날짜(today)와 대상 월을 구분한다. 이미 지난 달도 실제로 겪은 사건처럼 회고하지 않고 당시의 경향을 조건형으로 설명한다. ‘달이었습니다’나 ‘절입 전에는 … 이후에는 …’를 매달 같은 문장 틀로 쓰지 않는다. 절입 전후의 차이는 고객이 주목할 만한 곳에서 선명히 설명한다. 각 월에 서로 다른 판단 신호나 해볼 방법을 하나씩 남긴다. 월별 장은 그 장의 월만 설명하고 다른 달을 섞지 않는다. 올해·내년·다음 해라는 상대 표현을 피하고 대상 연도를 명시한다. 1~2월은 도입, 봄은 3~5월, 여름은 6~8월, 가을은 9~11월, 마지막 겨울 장은 같은 해 12월만 다룬다. 월별 본문은 분량을 채우려고 같은 조언을 늘이지 않는다. 해당 달의 단서가 있다면 한 가지 생활 장면을 가정하고, 그때 무엇을 비교하거나 확인할지, 그 선택이 왜 나은지를 세 문장 안팎으로 자연스럽게 이어 쓴다. 예를 들어 제안을 받았다면 맡을 일의 범위와 내가 결정할 수 있는 부분을, 지출을 정한다면 다음 달에도 반복되는 비용인지를 먼저 살핀다. 예시는 월별 근거에 부합할 때만 쓰고, 매달 같은 문형을 반복하거나 사건이 반드시 생긴다고 단정하지 않는다."
    :"\n[신년운세 전용·근거부터] 고객이 묻는 것은 언제 어떤 운이 들어오고 언제 무엇을 피해야 하는가이다. 해당 시기의 흐름을 먼저, 그 사람의 사주와 그 시기의 기운이 어떻게 만나 그런 해석이 나오는지 두 번째, 살릴 행동 또는 피할 선택은 마지막 한 문장으로 쓴다. 월별 본문의 첫 문장은 조언이나 일반 성격 설명으로 시작하지 않는다. today는 상담 날짜, annualYear는 풀이할 양력 연도다. 입춘 전의 앞선 흐름은 실제 제공된 구간에서만 풀고, 대상 연도가 아닌 숫자 연도나 다른 달 표기는 월별 문장에 넣지 않는다. 1~2월은 입춘 경계의 전후를 실제 timing.years·months에서 확인하고, 상담 연도의 사건으로 섞거나 양력 1월부터 새 세운이라고 말하지 않는다. 지난 달이라도 실제 겪은 일로 단정하지 않는다. 각 달은 자기 달에 제공된 실제 timing.months 구간만 해석한다. 요약은 annualOverviewMonths가 있으면 그 연중 단서만으로 기회·주의 구간을 고르고, 없으면 제공된 timing.months를 쓴다. 월별 본문은 annualOverviewMonths를 인용하거나 다른 달을 끌어오지 않는다. 정확한 날짜나 일자는 제목·본문·낭독에 쓰지 않는다. 올해·내년·다음 해라는 상대 표현은 쓰지 말고 대상 연도를 분명하게 쓰거나 연도 표현을 생략한다. 계절 장은 각각 봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12월만 다룬다. 1~2월은 연초 월별 흐름이며 겨울 장에 섞지 않는다. 상호 작용이 애매하면 혼합 또는 잔잔한 흐름으로 설명하고, 강한 운·큰 위험을 꾸며내지 않는다. 수입·합격·연애 결과 보장, 특정 상품·종목·매매 추천, 질병·부상·건강 악화 예측이나 의학적 조언, 근거 없는 불안 조장은 넣지 않는다. 근거가 있는 경우에만 무리한 일정이나 속도 조절을 일상적인 주의로 짚는다."
    :kind==="couple"?"\n두 사람의 오행 파트는 계산된 상호작용을 쉬운 말과 짧은 비유로 설명하고, 이미 설명한 애정 표현과 활동 제안을 되풀이하지 않는다."
    :"";
  const premiumTimingStyle=kind==="premium"&&!prepared.validationBaseline
    ?"\n대운 상담은 asOf를 기준으로 지나온 대운, 현재 대운 내 위치, 남은 구간, 다음 대운으로 구분한다. 대운 관련 해설의 비중은 과거 약 15%, 현재 약 35%, 미래 약 50%를 권장하되 생애주기와 확인된 경계에 맞춰 조정한다. 시작 연도가 오래전이면 그 시점부터 연대기적으로 설명하지 말고, 현재 체감할 흐름과 교체까지 남은 변화부터 짚는다. 다가오는 대운의 변화·기회·지금 준비할 방향을 풍부하게 설명한다. 연도별 해설은 먼저 핵심 발견과 올해의 흐름을 제시하고, 실제 명리 근거에 따른 구체적인 조언을 남긴다. 계산된 대운 교체가 포함된 해는 교체 전후가 다름을 알리고 제공된 시작·종료 값과 생애주기를 유지한다. 확인되지 않은 경계는 추정하지 않는다. 모든 필수 항목의 기존 분량 기준을 지킨다."
    :"";
  const instructions=plainSajuWording(kind,prepared.readingReview)+editorialInstructions(prepared)+timingStyle+productStyle+premiumTimingStyle+(prepared.adaptation?"\n"+contextualRules+"\n"+personalizationRules+
    "\n현재와 가까운 미래를 우선한다. focusYears는 서술 우선순위다. 장기 대운은 상세 장에서 유지한다."+
    (kind==="premium"?"\n시점별 상담은 targetLife에서 계산된 해당 시점의 생애주기를 사용한다. 복수 구간이면 달라지는 우선순위를 구분한다. 현재 연령은 도입·재능·가까운 관심사에만 적용한다. 청소년기의 운은 배움 외에 기질·취미·가족·새로운 경험도 다룬다. 성인 구간은 직업·재물·인연을 조건부로 해석할 수 있다. 제공된 나이는 집필 참고용이며 본문에 숫자로 반복하지 않는다."+
      (prepared.adaptation.minor?" 현재 청소년의 가까운 관계는 또래와 가족 중심으로 다룬다.":""):
      prepared.adaptation.minor?"\n"+minorRule:""):"");
  const validate=(parsed,target=prepared,withOverview=true)=>{
    const start=performance.now();
    try{
      const content=validateReportText(parsed?.sections,target);
      const overview=withOverview?validateOverview(kind,parsed?.overview):undefined;
      if(prepared.adaptation?.minor){
        const explicit=/(?:배우자와\s*결혼|혼인\s*(?:하게|합니다)|임신\s*(?:합니다|하게)|(?:입시|시험|취업|승진|수익)\s*(?:에|이|은|는)?\s*(?:확정|보장|반드시|합격합니다))/u;
        const unsafe=content.sections.filter(section=>!restoredKeys.has(section.key)&&explicit.test(section.body));
        if(unsafe.length)throw Object.assign(new Error("report_unfounded_prediction"),{sectionKeys:unsafe.map(section=>section.key)});
      }
      if(["premium","annual"].includes(kind))validatePremiumTimingCopy(
        content.sections.map(section=>({...section,headline:parsed.headlines?.[section.key]})),kind==="annual"&&!prepared.validationBaseline?new Set():restoredKeys,
        kind==="annual"?evidence.annualYear:undefined,{annualSeasonScope:!prepared.validationBaseline});
      validateEditorial(target,content.sections,overview,parsed.grounding);
      if(kind==="premium"){
        const failures=[];
        for(const section of content.sections){
          const headline=typeof parsed.headlines?.[section.key]==="string"?parsed.headlines[section.key].trim():"";
          const period=/^(?:year|month|period)\d+$/u.test(section.key);
          const timeLabel=period?section.title.replace(/ 흐름$/u,""):"";
          const comparable=value=>value.replace(/\s+/gu,"").replace(/[–—~]/gu,"-").replace(/년부터|년-/gu,"-");
          const normalized=comparable(section.body);
          const expected=comparable(timeLabel);
          // The server already adds the period label. Reject a conflicting explicit date, not its omission.
          const dateMention=section.key.startsWith("month")?normalized.match(/\d{4}년\d{1,2}월/u)?.[0]:
            section.key.startsWith("year")?normalized.match(/\d{4}년/u)?.[0]:normalized.match(/\d{4}-\d{4}년/u)?.[0];
          if(period&&dateMention&&dateMention!==expected){
            failures.push(section.key);
          }else if(headline.length>=9&&headline.length<=65&&section.body.replace(/\s+/gu," ").includes(headline.replace(/\s+/gu," "))){
            section.headline=headline;
          }
        }
        if(failures.length)throw Object.assign(new Error("report_title_or_period_mismatch"),{sectionKeys:failures});
      }
      return {...content,overview,mode:"ai",usage:usage()};
    }finally{counters.validationMs+=Math.round(performance.now()-start);}
  };
  // Only the progressive Annual summary needs a compact view of the entire purchased year.
  // Detail months keep their own exact computed segments; no prose, dates, or rankings are invented here.
  const annualOverviewMonths=months=>months.map(({key,segments})=>({key,segments:segments.map(({seasonalYear,interaction})=>{
    const seat=Array.isArray(interaction?.daySeatRelations)?interaction.daySeatRelations:[];
    const natal=Array.isArray(interaction?.natalRelations)?interaction.natalRelations
      .filter(entry=>typeof entry?.place==="string"&&Array.isArray(entry.relations)&&entry.relations.length)
      .map(({place,relations})=>[place,relations]):[];
    return {seasonalYear,ganZhi:interaction?.ganZhi,stemGod:interaction?.stemGod,
      ...(seat.length?{daySeat:seat}:{}),...(natal.length?{natal}:{})};
  })}));
  function reportScopeInput(input,keys){
    if(kind!=="annual"||keys.includes("summary")||!Object.hasOwn(input,"annualOverviewMonths"))return input;
    const {annualOverviewMonths:_overview,...detail}=input;
    return detail;
  }
  const fields=["sections","grounding","headlines"];
  const targetFor=(target,keys)=>({...target,labels:Object.fromEntries(keys.map(key=>[key,target.labels[key]]))});
  const combine=(...parts)=>Object.fromEntries(fields.map(field=>[field,Object.assign({},...parts.map(part=>part?.[field]))]));
  const subset=(draft,keys)=>Object.fromEntries(fields.map(field=>[field,
    Object.fromEntries(keys.filter(key=>Object.hasOwn(draft?.[field]??{},key)).map(key=>[key,draft[field][key]]))]));
  function verifiedSections(draft,target){
    let keys=Object.keys(target.labels);
    let firstError;
    while(keys.length){
      try{validate(draft,targetFor(target,keys),false);break;}catch(error){
        firstError??=error;
        for(const issue of error.issues??[]){
          if(!counters.validationIssues.some(item=>item.key===issue.key&&item.rule===issue.rule))counters.validationIssues.push(issue);
        }
        const next=keys.filter(key=>!error.sectionKeys?.includes(key));
        if(next.length===keys.length){keys=[];break;}
        keys=next;
      }
    }
    return {draft:subset(draft,keys),missing:Object.keys(target.labels).filter(key=>!keys.includes(key)),error:firstError};
  }
  function verifiedOverview(draft,target){
    if(!["saju","tarot"].includes(kind))return {};
    try{
      const overview=validateOverview(kind,draft?.overview);
      validateEditorial(targetFor(target,[]),[],overview,{});
      return {overview};
    }catch(error){return {error};}
  }
  const transient=new Set(["provider_timeout","provider_unavailable","provider_connection","provider_rate_limit",
    "response_token_limit","response_missing_text","response_invalid_json"]);
  async function draftReport(target,input,overview,keep){
    const keys=Object.keys(target.labels);
    const schema=repairSchema(target,keys,overview);
    const select=(draft,requested,includeOverview)=>({...subset(draft,requested),overview:includeOverview?draft.overview:undefined});
    const limits=prepared.progressiveAnnual&&keys.every(key=>["summary","month1","month2"].includes(key))?{...config,tokens:2400,timeout:70000}:config;
    try{return select(await generate(schema,instructions,limits,reportScopeInput(input,keys)),keys,overview);}catch(error){
      const code=reportFailure(error);
      if(!transient.has(code))throw error;
      counters.retries++;
      if(code==="provider_rate_limit")await new Promise(resolve=>setTimeout(resolve,750));
      if(code==="response_token_limit"&&keys.length>2){
        const middle=Math.ceil(keys.length/2);
        const jobs=await Promise.allSettled([keys.slice(0,middle),keys.slice(middle)].map(async(keys,i)=>{
          const includeOverview=overview&&i===0;
          const part=select(await generate(repairSchema(target,keys,includeOverview),instructions,config,reportScopeInput(input,keys)),keys,includeOverview);
          await keep(part);
          return part;
        }));
        const rejected=jobs.find(job=>job.status==="rejected");
        if(rejected)throw rejected.reason;
        return {...combine(...jobs.map(job=>job.value)),overview:jobs[0].value.overview};
      }
      return select(await generate(schema,instructions,limits,reportScopeInput(input,keys)),keys,overview);
    }
  }
  async function repairDraft(draft,target,input,publish,withOverview){
    let verified=verifiedSections(draft,target);
    let overview=withOverview?verifiedOverview(draft,target):{};
    let accepted={...verified.draft,overview:overview.overview};
    if(Object.keys(accepted.sections).length||accepted.overview)await publish(accepted);
    if(!verified.missing.length&&!overview.error)return accepted;
    if(process.env.FORTUNE_REPORT_REPAIR==="0")throw verified.error??overview.error;
    counters.retries++;
    counters.repairCode=(verified.error??overview.error)?.message;
    const annualMonthRepair=kind==="annual"&&verified.missing.every(key=>/^month\d+$/u.test(key));
    const repairInput=annualMonthRepair?{...input,timing:{...input.timing,
      months:input.timing.months.filter(month=>verified.missing.includes(month.key))}}:input;
    const repairTokens=annualMonthRepair?Math.min(config.tokens,1100+500*verified.missing.length):config.tokens;
    const patch=await generate(repairSchema(target,verified.missing,Boolean(overview.error)),
      instructions+"\n지정된 항목만 작성한다. 다른 본문의 결론을 되풀이하지 않는다."+
        (kind==="premium"?" 시기·나이·기간은 표에서 표시한다. 본문과 제목에는 날짜, 숫자로 된 기간과 나이, 확률을 쓰지 않는다.":""),
      {tokens:repairTokens,timeout:30000},{...reportScopeInput(repairInput,verified.missing),repair:{keys:verified.missing,code:counters.repairCode,issues:verified.error?.issues}});
    const repaired={...combine(accepted,subset(patch,verified.missing)),overview:overview.error?patch.overview:accepted.overview};
    verified=verifiedSections(repaired,{...target,preferredKeys:Object.keys(accepted.sections)});
    overview=withOverview?verifiedOverview(repaired,target):{};
    accepted={...verified.draft,overview:overview.overview};
    await publish(accepted);
    if(verified.error||overview.error)throw verified.error??overview.error;
    return accepted;
  }
  try{
    const drafting=performance.now();
    let parsed;
    try{
      if(kind==="tarot"&&prepared.curatedTarot){
        const choice=await generate(tarotChoiceSchema,tarotChoiceInstructions,{tokens:300,timeout:14000},tarotChoiceInput(prepared));
        const result=composeTarotAnswers(prepared,choice,"ai");
        validateReportText(Object.fromEntries(result.sections.map(s=>[s.key,s.body])),prepared);
        counters.generationMs=Math.round(performance.now()-drafting);
        return {...result,usage:{...usage(),outputLimit:300}};
      }
      if(kind==="premium"&&prepared.compactPremium){
        const filmEdition=model===premiumReportModel?"highlights-5m-v1":undefined;
        if(filmEdition)prepared={...prepared,filmEdition};
        const focus=premiumFocus(prepared); const customerVoice=prepared.readingReview?.mode==="candidate-year";
        const plainLanguage=prepared.readingReview?.plainLanguage===true;
        const lifeStage=prepared.adaptation?.people?.[0]?.stage;
        const {__compactPrefetchedInitials:storedInitials={},__compactTimingPrefetch:storedTiming={},...completed}=checkpoint;
        let timingRetried=Boolean(completed.timing?.timingRetried),timingEdited=Boolean(completed.timing?.timingEdited);
        // Normal groups receive independent evidence. Only candidate-year passes
        // accepted earlier headlines and computes a timing allocation from prior text.
        const independent=!customerVoice;
        const consumedInitials=new Set();
        const initialJobs=new Map();
        const splitTiming=independent&&premiumTimingSplit&&!completed.timing;
        const timingShards=[
          // Keep annual and monthly in one generation: their wording is linked.
          // Both shards still get the same full, precomputed timing evidence.
          {id:"timing",part:"decade",keys:["decade"],tokens:1850},
          {id:"timing",part:"annual-monthly",keys:["annual","monthly"],tokens:3450}
        ];
        const timingPieces={};
        const hasSections=(draft,keys)=>keys.every(key=>Object.hasOwn(draft?.sections??{},key));
        const requestGroup=async (group,variant,phase,retryReason,reserveMs)=>{
          const {schema,instructions,input}=compactRequest(variant,group,focus);
          return generate(schema,instructions,{tokens:group.tokens,timeout:compactAttemptTimeouts[group.id],
            group:group.id,phase,retryReason,reserveMs},input);
        };
        const requestTimingSplit=async()=>{
          const shards=await Promise.all(timingShards.map(async shard=>{
            try{
              const cached=storedTiming[shard.part];
              const response=hasSections(cached,shard.keys)?cached:
                await requestGroup(shard,prepared,"initial-"+shard.part,undefined,0);
              if(!hasSections(response,shard.keys))throw Error("missing_sections");
              // Keep successful siblings for a resumed order; never expose them
              // before the parent group passes its original full validation.
              timingPieces[shard.part]={sections:response.sections};
              return {response};
            }catch(error){return {error};}
          }));
          const failure=shards.find(value=>value.error)?.error;
          if(failure){
            // The billed outcome of a failed transport request can be unknown.
            // Preserve existing successful work, rather than automatically redoing it.
            failure.compactSplitShardFailed=true;
            throw failure;
          }
          return {sections:Object.assign({},...shards.map(({response})=>response.sections))};
        };
        if(independent)for(const group of compactGroups){
          if(completed[group.id])continue;
          const stored=storedInitials[group.id];
          const job=hasSections(stored,group.keys)?Promise.resolve(stored):group.id==="timing"&&splitTiming
            ?requestTimingSplit():requestGroup(group,prepared,"initial",undefined,0);
          initialJobs.set(group.id,job.then(response=>({response}),error=>({error})));
        }
        try{for(const [index,group] of compactGroups.entries()){
          if(completed[group.id])continue;
          const reserveMs=independent?0:compactGroups.slice(index+1).filter(next=>!completed[next.id])
            .reduce((total,next)=>total+compactAttemptTimeouts[next.id],0);
          const run=async (variant,phase,retryReason)=>{
            let response;
            if(independent&&phase==="initial"){
              const initial=await initialJobs.get(group.id);
              consumedInitials.add(group.id);
              if(initial.error)throw initial.error;
              response=initial.response;
            }else response=await requestGroup(group,variant,phase,retryReason,reserveMs);
            if(!group.keys.every(key=>Object.hasOwn(response.sections??{},key)))throw Error("missing_sections");
            if(group.keys.includes("annual"))validateReviewYear(variant.readingReview,response.sections.annual,evidence.timing.years[0]?.year);
            const sections=Object.assign({},...Object.values(completed).map(draft=>draft.sections),response.sections);
            try{
              const partial=compactReport(sections,focus,{complete:group.id==="timing",customerVoice,plainLanguage,lifeStage,timingRetried,lengthAdvisory:prepared.paidLengthAdvisory===true||prepared.staffLengthAdvisory===true});
              if(!prepared.paidLengthAdvisory&&!prepared.staffLengthAdvisory&&group.id!=="timing"&&partial.sections.filter(section=>group.keys.includes(section.key))
                .some(section=>Array.from(section.body).length<380||Array.from(section.body).length>540))throw Error("length_outside_target");
              return {response,partial};
            }
            catch(error){
              if(group.id!=="timing"||prepared.readingReview?.mode!=="candidate-year"||!error.reviewLength)throw error;
              return {error,response};
            }
          };
          let variant=customerVoice?{...prepared,reviewPriorSections:Object.assign({},...Object.values(completed).map(draft=>draft.sections))}:prepared;
          if(group.id==="timing"&&prepared.readingReview?.mode==="candidate-year"){
            const prior=Object.assign({},...Object.values(completed).map(draft=>draft.sections));
            const stable=compactReport(prior,focus,{complete:false,customerVoice,plainLanguage,lifeStage}).sections
              .reduce((total,section)=>total+Array.from(section.body).length,0);
            if(stable>0){
              const target=Math.round(stable*.422/.578);
              variant={...variant,reviewTimingLength:{decade:Math.round(target*.28),annual:Math.round(target*.35),monthly:Math.round(target*.37)}};
            }
          }
          let attempt;
          try{attempt=await run(variant,"initial");}
          catch(error){
            if(error.compactSplitShardFailed)throw error;
            const code=reportFailure(error);
            if(!transient.has(code)&&!["missing_sections","length_outside_target","report_title_or_period_mismatch",
              "report_unfounded_prediction","report_plain_jargon","report_plain_unclear","repeated_content"].includes(code))throw error;
            attempt={error,code};
          }
          if(attempt.error&&(attempt.code||variant.reviewTimingLength)&&
            remaining()-reserveMs>=minimumProviderTime+(attempt.code==="provider_rate_limit"?750:0)){
            counters.retries++;
            if(group.id==="timing"&&attempt.error.reviewLength)timingRetried=true;
            if(attempt.code==="provider_rate_limit")await new Promise(resolve=>setTimeout(resolve,750));
              attempt=await run({...variant,reviewTimingPrevious:attempt.error.reviewLength?.bySection,
              compactRetryReason:attempt.code,plainJargon:attempt.error.term},"retry",attempt.code??"length_outside_target");
          }
          // If the timing draft is still too long, edit only the most oversized
          // timing chapter from that draft. Both other timing chapters stay intact.
          const length=attempt.error?.reviewLength;
          if(group.id==="timing"&&length?.focusRatio>.46&&attempt.response&&variant.reviewTimingLength){
            const bySection=length.bySection;
            const key=group.keys.reduce((a,b)=>bySection[a]-variant.reviewTimingLength[a]>=bySection[b]-variant.reviewTimingLength[b]?a:b);
            const fixed=length.bodySize-length.focusSize;
            const trim=Math.ceil(length.focusSize-fixed*.452/.548);
            const previous=attempt.response.sections;
            const s=previous[key];
            const rawSize=Array.from([s.body,...Object.values(s.highlights??{}).map(x=>x.body)].join("")).length;
            const targetChars=rawSize-trim;
            if(targetChars>=Math.max(420,rawSize*.54)&&trim<=560&&remaining()>=minimumProviderTime){
              const single={id:"timing",keys:[key],tokens:2200};
              const {schema,instructions,input}=compactRequest(variant,single,focus);
              counters.retries++;
              const replacement=await generate(schema,instructions+
                "\n[마지막 분량 교정] 대상은 한 편뿐이다. 원문 모든 세부 키, 초점과 핵심 근거·판단·각 행동을 그대로 남기고 도입과 겹치는 설명을 압축한다. 해당 편 body 및 highlights 각 body 글자 합을 "+targetChars+"자 전후로 맞춘다. 본문은 최대 "+Math.floor(targetChars*.33)+"자, 각 세부 본문은 최대 "+Math.floor(targetChars*.67/Math.max(1,Object.keys(s.highlights??{}).length))+"자. 각 세부 본문은 두세 문장으로 쓴다. 제목과 계산 라벨은 세지 않는다. 올해 편의 결론과 월별 편의 연결을 보존한다.",
                {tokens:single.tokens,timeout:55000,group:group.id,phase:"length_edit"},{...input,revisionDraft:s,
                  annualThread:previous.annual?.body?.split("\n\n")[0]});
              if(key==="annual")validateReviewYear(variant.readingReview,replacement.sections?.annual,evidence.timing.years[0]?.year);
              const response={sections:{...previous,[key]:replacement.sections?.[key]}};
              const partial=compactReport(Object.assign({},...Object.values(completed).map(d=>d.sections),response.sections),
                focus,{customerVoice,plainLanguage,lifeStage,timingRetried,timingEdited:true});
              timingEdited=true;
              attempt={response,partial};
            }
          }
          if(attempt.error){if(customerVoice) console.info("[LOCAL READING LENGTH]",attempt.error.reviewLength);throw attempt.error;}
          const {response,partial}=attempt;
          completed[group.id]={sections:response.sections,...(group.id==="timing"&&timingRetried?{timingRetried,timingEdited}: {})};
          await onCheckpoint?.({...completed},partial.sections,Object.keys(completed),filmEdition?{...partial,filmEdition}:partial);
          if(group.id==="identity")onFirstChapter?.(partial.sections);
        }}catch(error){
          // Drain in-flight drafts before releasing the order. Store only unused,
          // structurally complete responses, never publish their unvalidated text.
          // A resumed request then validates these in the normal chapter order.
          const carried=Object.fromEntries((await Promise.all([...initialJobs].map(async ([id,job])=>{
            const {response}=await job;
            const group=compactGroups.find(item=>item.id===id);
            return [id,!completed[id]&&!consumedInitials.has(id)&&response?.sections&&
              group.keys.every(key=>Object.hasOwn(response.sections,key))?{sections:response.sections}:null];
          }))).filter(([,response])=>response));
          const partialTiming=!completed.timing&&!carried.timing&&Object.keys(timingPieces).length===1?timingPieces:null;
          if(onCheckpoint&&(Object.keys(carried).length||partialTiming)){
            try{await onCheckpoint({...completed,...(Object.keys(carried).length?{__compactPrefetchedInitials:carried}:{}),
              ...(partialTiming?{__compactTimingPrefetch:partialTiming}:{})},[],Object.keys(completed));}catch{}
          }
          throw error;
        }
        const report=compactReport(Object.assign({},...Object.values(completed).map(draft=>draft.sections)),focus,{customerVoice,plainLanguage,lifeStage,timingRetried,timingEdited,lengthAdvisory:prepared.paidLengthAdvisory===true||prepared.staffLengthAdvisory===true});
        counters.generationMs=Math.round(performance.now()-drafting);
        return {...report,...(filmEdition?{filmEdition}:{}),usage:usage()};
      }
      if(kind==="premium"){
        const groups=destinyGroups(prepared);
        const completed={};
        let firstPublished=false;
        const merge=()=>Object.fromEntries(["sections","grounding","headlines"].map(key=>
          [key,Object.assign({},...Object.values(completed).map(draft=>draft[key]))]));
        const save=async()=>{
          const snapshot={...completed};
          const merged=merge();
          const sections=Object.entries(prepared.labels).filter(([key])=>merged.sections[key]).map(([key,title])=>
            ({key,title,body:merged.sections[key].trim(),headline:merged.headlines[key]}));
          const ready=groups.filter(({id,keys})=>keys.every(key=>Object.hasOwn(snapshot[id]?.sections??{},key))).map(({id})=>id);
          await onCheckpoint?.(snapshot,sections,ready);
          return sections;
        };
        for(const {id,keys} of groups){
          const saved=keys.map(key=>Object.values(checkpoint).find(draft=>draft.sections?.[key])).filter(Boolean);
          if(!saved.length)continue;
          const restored=verifiedSections(combine(...saved),targetFor(prepared,keys)).draft;
          if(Object.keys(restored.sections).length)completed[id]=restored;
        }
        const finalTarget={...prepared,preferredKeys:Object.values(completed).flatMap(draft=>Object.keys(draft.sections))};
        if(Object.keys(completed).length){
          const restored=await save();
          firstPublished=true;
          onFirstChapter?.(restored);
        }
        const pending=groups.filter(({id,keys})=>keys.some(key=>!completed[id]?.sections[key]));
        const jobs=await Promise.allSettled(pending.map(async({id,keys,input})=>{
          const target=targetFor(prepared,keys);
          const publish=async accepted=>{
            if(Object.keys(accepted.sections).length)completed[id]=accepted;
            else delete completed[id];
            const sections=await save();
            if(!firstPublished&&sections.some(section=>section.key==="summary")){
              firstPublished=true;
              onFirstChapter?.(sections.filter(section=>keys.includes(section.key)));
            }
          };
          const missing=keys.filter(key=>!completed[id]?.sections[key]);
          const fresh=await draftReport(targetFor(prepared,missing),input,false,async part=>{
            const verified=verifiedSections(combine(completed[id],part),target);
            await publish(verified.draft);
          });
          await repairDraft(combine(completed[id],fresh),target,input,publish,false);
        }));
        const failures=jobs.flatMap((job,index)=>job.status==="rejected"?[{area:pending[index].id,code:reportFailure(job.reason),reason:job.reason}]:[]);
        if(failures.length){
          const error=failures[0].reason;
          error.areaFailures=failures.map(({area,code})=>({area,code}));
          throw error;
        }
        parsed=merge();
        try{validate(parsed,finalTarget);}catch(error){
          const retryGroups=groups.filter(group=>error.sectionKeys?.some(key=>group.keys.includes(key)));
          let finalError=error;
          if(retryGroups.length&&error.sectionKeys.length<=4&&process.env.FORTUNE_REPORT_REPAIR!=="0"){
            try{
              const repairs=await Promise.allSettled(retryGroups.map(async({id,keys,input})=>{
                const selected=keys.filter(key=>error.sectionKeys.includes(key));
                const accepted=Object.entries(parsed.headlines).filter(([key])=>!selected.includes(key)).map(([,headline])=>headline);
                counters.retries++;
                const patch=await generate(reportSchema(targetFor(prepared,selected)),
                  instructions+"\n겹치는 상담 주제와 결론을 다시 쓰지 않는다. 지정된 장만 독립적인 계산 근거로 수정한다.",
                  {tokens:config.tokens,timeout:25000},{...input,accepted});
                const updated=combine(completed[id],subset(patch,selected));
                validate(updated,targetFor(prepared,keys));
                return {id,updated};
              }));
              for(const repair of repairs)if(repair.status==="fulfilled")completed[repair.value.id]=repair.value.updated;
              parsed=merge();
              validate(parsed,finalTarget);
              await save();
              finalError=null;
            }catch(problem){finalError=problem;}
          }
          if(finalError){
            const invalid=groups.filter(group=>(finalError.sectionKeys??error.sectionKeys??[]).some(key=>group.keys.includes(key)));
            for(const group of invalid){
              const retained=subset(completed[group.id],group.keys.filter(key=>!(finalError.sectionKeys??error.sectionKeys).includes(key)));
              if(Object.keys(retained.sections).length)completed[group.id]=retained;
              else delete completed[group.id];
            }
            if(invalid.length)await save();
            finalError.areaFailures=invalid.map(({id})=>({area:id,code:reportFailure(finalError)}));
            throw finalError;
          }
        }
      }else{
        const input=kind==="couple"?{profiles:evidence.profiles,names:evidence.names,comparison:evidence.comparison,
          relationshipType:evidence.relationshipType,relationshipScope:evidence.relationshipScope,
          relationshipTiming:evidence.relationshipTiming,lifeStage:prepared.adaptation?.people.map(({stage,guide})=>({stage,guide}))}:
          ["saju","annual"].includes(kind)?{...evidence,displayName:prepared.displayName,lifeStage:prepared.adaptation?.people[0]}:evidence;
        const initial=verifiedSections(checkpoint.single,prepared).draft;
        let retained={...initial,overview:verifiedOverview(checkpoint.single,prepared).overview};
        const publish=async accepted=>{
          retained=accepted;
          const keys=Object.keys(accepted.sections);
          const sections=validate(accepted,targetFor(prepared,keys),false).sections;
          await onCheckpoint?.(keys.length||accepted.overview?{single:accepted}:{},sections,[]);
        };
        const needsOverview=["saju","tarot"].includes(kind);
        const missing=Object.keys(prepared.labels).filter(key=>!Object.hasOwn(retained.sections,key));
        if(kind==="annual"&&prepared.progressiveAnnual&&missing.length){
          const early=missing.filter(key=>["summary","month1","month2"].includes(key));
          for(const keys of [early,missing.filter(key=>!early.includes(key))]){
            if(!keys.length)continue;
            const scope=targetFor(prepared,keys);
            const scopedInput=keys===early?{...input,
              ...(!prepared.validationBaseline&&keys.includes("summary")?{annualOverviewMonths:annualOverviewMonths(input.timing.months)}:{}),
              timing:{...input.timing,
              months:input.timing.months.filter(month=>keys.includes(month.key))}}:input;
            const keep=async part=>{
              const verified=verifiedSections(part,scope);
              if(Object.keys(verified.draft.sections).length)await publish(combine(retained,verified.draft));
            };
            const fresh=await draftReport(scope,scopedInput,false,keep);
            await repairDraft(fresh,scope,scopedInput,keep,false);
          }
          parsed=retained;
        }else if(missing.length||(needsOverview&&!retained.overview)){
          const fresh=await draftReport(targetFor(prepared,missing),input,needsOverview&&!retained.overview,async part=>{
            const candidate={...combine(retained,part),overview:retained.overview??part.overview};
            const verified=verifiedSections(candidate,prepared);
            await publish({...verified.draft,overview:verifiedOverview(candidate,prepared).overview});
          });
          parsed=await repairDraft({...combine(retained,fresh),overview:retained.overview??fresh.overview},prepared,input,publish,needsOverview);
        }else parsed=retained;
      }
    }finally{counters.generationMs=Math.round(performance.now()-drafting);}
    return attachCoupleClosing(prepared,{...validate(parsed),usage:usage()});
  }catch(error){
    if(prepared.readingReview?.plainLanguage&&["report_plain_jargon","report_plain_unclear"].includes(error.message))
      console.info("[LOCAL PLAIN TERM]",error.sectionKeys,error.term);
    error.reportUsage=usage();
    throw error;
  }
}

const reportValidationCodes=new Set([
  "premium_attempt_unconfirmed",
  "response_refused","response_token_limit","response_missing_text","response_invalid_json","provider_response_failed",
  "missing_sections","length_outside_target","repeated_content","card_grounding_mismatch","raw_chart_repeated","invalid_overview","tarot_scope_mismatch","tarot_internal_review_text","tarot_contact_boundary_missing","tarot_voice_request_too_large",
  "report_evidence_missing","report_unfounded_prediction","report_generic","report_jargon","report_plain_jargon","report_plain_unclear","report_consultation_style","report_title_or_period_mismatch"
]);

export function reportFailure(error){
  const code=error.code||error.error?.code;
  if(typeof code==="string"&&/^ai_(?:budget_(?:unconfigured|exceeded|reservation_conflict)|attempt_(?:limit|uncertain)|price_unverified|input_limit|output_limit)$/u.test(code))return code;
  if(["provider_billing","provider_auth","provider_model_access","provider_rate_limit","provider_timeout","provider_connection","provider_unavailable","provider_invalid_request"].includes(code))return code;
  const anthropicHttp=/^anthropic_http_(\d{3})$/u.exec(String(error.message??code??""));
  if(anthropicHttp){const status=Number(anthropicHttp[1]);if(status===402)return "provider_billing";if(status===429)return "provider_rate_limit";if(status===401)return "provider_auth";if(status===403||status===404)return "provider_model_access";if(status>=500)return "provider_unavailable";if(status===400)return "provider_invalid_request";}
  if(["insufficient_quota","billing_hard_limit_reached","billing_not_active","spend_limit_reached"].includes(code)||error.status===402)return "provider_billing";
  if(error.status===401)return "provider_auth";
  if(code==="model_not_found"||error.status===404||error.status===403)return "provider_model_access";
  if(["EPERM","EACCES","EBUSY","ENOSPC","EROFS"].includes(code))return "report_storage_unavailable";
  if(error.status===429)return "provider_rate_limit";
  if(code==="rate_limit_exceeded")return "provider_rate_limit";
  if(["server_error","overloaded"].includes(code))return "provider_unavailable";
  if(error.name==="APIConnectionTimeoutError"||error.constructor?.name==="APIConnectionTimeoutError"||
    error.status===408||error.status===504)return "provider_timeout";
  if(error.name==="APIConnectionError"||error.constructor?.name==="APIConnectionError")return "provider_connection";
  if(error.status===400)return "provider_invalid_request";
  if(error.status>=500)return "provider_unavailable";
  return reportValidationCodes.has(error.message)?error.message:"report_generation_failed";
}

export function demoReport(prepared) {
  const {kind,charts,cards,topic,labels}=prepared;
  if(kind==="annual")return {mode:"demo",sections:Object.entries(labels).map(([key,title])=>({key,title,
    body:prepared.evidence.timing.months.find(month=>month.key===key)?.segments.map(segment=>
      `절기 구간의 천간 십성은 ${segment.interaction.stemGod}입니다.`).join(" ")??`${title} 상담이 이곳에 표시됩니다. 개발 화면 확인용입니다.`}))};
  if(kind==="tarot"){
    if(prepared.curatedTarot)return composeTarotAnswers(prepared);
    const [past,present,direction]=cards;
    const cardBody=card=>`${card.name} ${card.reversed?"역방향":"정방향"}에서 살펴볼 전통적 주제는 ${card.meaning}입니다. ${card.position}의 자리에 놓인 이 상징을 ${topic}에 대입해 화면에서 카드 이름, 방향과 해석을 함께 읽을 수 있습니다.\n\n${card.reversed?"역방향은 카드의 메시지가 늦게 드러나거나 내면에 머무를 때 살펴볼 수 있는 흐름입니다.":"정방향에서는 카드의 메시지가 행동이나 상황에 어떻게 드러날 수 있는지 살펴봅니다."} 구체적인 사건이나 결과가 정해졌다고 해석하지 않습니다.`;
    const example={
      summary:`${topic}에서 세 장의 카드가 던지는 서로 다른 질문을 한 흐름으로 읽어 봅니다. ${past.name}에서 지난 상황을 돌아보고, ${present.name}에서 지금 살펴볼 점을 찾고, ${direction.name}에서 앞으로 시험해 볼 방향을 생각할 수 있습니다.\n\n첫 장에 나타나는 습관이 현재에도 이어지는지 잠시 살펴보세요. 상황이 달라졌다면 예전 선택을 반복해야 한다는 뜻은 아닙니다. 지금 가능한 작은 행동부터 확인해 보는 것이 이 예시의 핵심입니다.`,
      past:cardBody(past), present:cardBody(present), direction:cardBody(direction),
      connection:`카드의 상징은 각자 다른 관점을 제공합니다. 가장 편하게 느껴지는 해석을 하나 골라 ${topic}에서 바꿀 수 있는 것과 지켜볼 것을 구분해 보세요.`,
      caution:`눈앞의 기회가 크게 느껴질 때도, ${topic}에서 실제로 확인한 신호와 그 신호에 붙인 기대를 구분해 보세요. 확인할 수 있는 사실을 하나 늘리는 일이 결론을 빨리 내리는 것보다 도움이 될 수 있습니다.`,
      advice:`오늘 ${topic}에서 신경 쓰이는 선택을 한 가지 정해 보세요. 바로 결정하기 전에 선택을 조금 작게 나누고, 이번 주에 관찰할 수 있는 신호를 하나 메모해 보세요.\n\n막연히 나아질 것이라는 기대보다, 어떤 변화가 보이면 다음 행동으로 넘어갈지 미리 정해 두는 방법도 있습니다. 나중에 다시 읽었을 때 편안하면서도 실행할 수 있는 정도면 충분합니다.`
    };
    return {mode:"demo",overview:{
      verdict:"신중함",hook:`${topic}의 흐름을 돌아보고 다음 한 걸음을 고르는 화면입니다.`,
      opportunity:"부담을 낮춘 작은 시도에서 새로운 반응을 관찰해 보세요.",
      caution:"기대가 앞선 부분은 사실로 확인할 시간을 남겨 두세요.",
      closing:"카드가 건네는 질문을 마음에 두고, 당신의 속도로 다음 선택을 해 보세요."
    },sections:Object.entries(labels).map(([key,title])=>({key,title,body:example[key]}))};
  }
  if(kind==="couple"){
    return attachCoupleClosing(prepared,{mode:"demo",sections:demoCoupleSections(prepared).map(section=>({...section,body:addressCouple(section.body,prepared.evidence.names)}))});
  }
  const basis=charts.map(c=>`${c.solarDate} · ${c.dayMaster||"미확정"} · ${c.timeUnknown?"출생시간 미상":"출생시간 입력"}`).join(" / ");
  if(kind==="premium"){
    const sample={
      summary:["마음속에 기준이 서야 움직이는 사람","혼자 충분히 생각한 뒤에야 말을 꺼냅니다. 중요한 판단에서는 자신이 납득할 이유가 있어야 마음이 편합니다."],
      chart:["첫인상보다 단호한 내면","의견이 다를 때도 대화를 끝까지 듣는 편입니다. 다만 충분히 생각해 둔 일을 가볍게 넘겨버리면, 평소보다 단호하게 이유를 설명합니다."],
      elements:["스스로 내린 결정을 오래 지키는 힘","누가 시켜서 맡은 일은 금세 지치지만, 스스로 선택한 일은 진척이 더딜 때도 다시 붙잡습니다."],
      personality:["가까운 사람에게 받고 싶은 인정","예상 못 한 칭찬보다 자신이 어떻게 고민했는지를 알아주는 말이 오래 남습니다."],
      strengths:["혼란 속에서 알맹이를 남기는 사람","의견이 많아질수록 먼저 무엇이 중요한 문제인지 가려냅니다. 결론을 내리기까지 시간이 걸려도 한 번 내린 판단은 힘이 있습니다."],
      wealth:["남들이 지나친 기회에서 값을 발견하는 눈","한 곳에서 꾸준히 들어오는 수입에 마음을 놓으면서도, 이미 잘하는 일을 새롭게 쓰는 방법에 관심이 갑니다."],
      career:["스스로 방식을 정할수록 살아나는 일의 감각","해야 할 일이 무엇인지 분명하고, 그 일을 풀어가는 방식에는 여지가 있는 곳에서 힘을 발휘합니다."],
      love:["마음을 먼저 행동으로 보여주는 사람","좋아하는 사람의 필요를 기억하고 챙기는 것은 자연스럽습니다. 상대가 그 마음을 알아차리길 바라면서 정작 필요한 말은 뒤로 미룹니다."],
      lifetime:["쌓아온 것을 다르게 써보는 전환점","익숙한 분야에서 쌓은 경험을 새 자리에서 써보려는 욕구가 커지는 흐름이 이 장의 주제입니다."],
      advice:["당신의 기준을 사람에게도 들려주세요","오래 가는 힘은 생각을 깊게 하는 데 있습니다. 그 생각을 혼자 마칠 때보다 믿는 사람과 나눌 때 새로운 길이 열릴 수 있습니다."]
    };
    if(prepared.adaptation?.minor)Object.assign(sample,{
      wealth:["내가 고른 도구는 오래 쓰는 편","새로운 준비물을 많이 모으기보다 이미 가진 재료로 다른 결과를 만들어 보는 일에 흥미가 생길 수 있습니다."],
      career:["직접 만들 때 배움이 또렷해지는 사람","관심 있는 주제를 한 가지 골라 작은 결과물을 만들어 보세요. 직접 설명하거나 기록하면 무엇이 즐거웠는지 알기 쉬워집니다."],
      love:["친구의 작은 말을 오래 기억하는 마음","가까운 친구에게는 함께했던 일부터 다시 꺼내며 마음을 나누는 예시입니다."]
    });
    return {mode:"demo",sections:Object.entries(labels).map(([key,title])=>{
      const [headline,body]=sample[key]??[title,"화면 검증용 문장입니다. 선택한 기간과 상세 해석이 표시되는 영역입니다."];
      return {key,title,headline,body:`${body}\n\n이 문장은 화면 검증용 예시입니다.`};
    })};
  }
  return {mode:"demo",overview:previewOverview(kind),sections:Object.entries(labels).map(([key,title])=>({key,title,body:`화면 검증용 예시입니다. ${title} 표시를 확인합니다. 입력 근거: ${basis}.`}))};
}
