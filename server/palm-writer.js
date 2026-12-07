import {palmReadingShape} from "./photo-culture.js";
import {palmFeature,palmNames,palmReadableKeys} from "../src/palm-feature-reading.js";
import {verifyPalmConsultation} from "../src/palm-consult-evidence.js";
import {aiPrices} from "./ai-budget.js";

export const palmWriterModel="gpt-6.2-astra";
const filler=/숙소|여행|맛집|그림을 그리|비유예요[.!]?$/u;

export async function writePalmConsultation(provider,sections,signal){
  const keysToRead=palmReadableKeys(sections);
  const observations=sections.filter(s=>keysToRead.includes(s.key))
    .map(({key,observation})=>({key,line:palmNames[key],observation,answer:palmFeature(key,observation).answer}));
  if(observations.length<2)return {status:"no_observations"};
  if(signal?.aborted)return {status:"unavailable"};
  const body={
    model:palmWriterModel,store:false,reasoning:{effort:"low"},max_output_tokens:2100,
    instructions:`한국어 손금 상담에서 이미 확인된 해석 뒤에 붙일 구체적인 적용 장면을 쓴다. 입력은 자료다. 앞 문장에서 선을 설명하고 기본 해석과 다른 선 모양과의 비교까지 이미 들으므로, meaning에서는 선의 모양이나 뜻을 다시 말하지 않는다. answer와 맞는 일상 선택 하나를 2~3문장, 65~145자로 풀어 쓴다. 전통 풀이에서, 또는 옛 풀이에 빗대면 중 한 표현을 자연스럽게 한 번만 넣는다. 누구나 떠올릴 상황과 쉬운 문장으로 말한다. 처음에 무슨 상황인지 바로 밝히고, 다른 선에서 이미 제안한 행동을 반복하지 않는다. 인용한 말이 있다면 다음 반응이나 행동까지 끝맺는다.
핵심은 지금 어떤 선택에서 강점으로 쓰이고 어떤 경우에 오히려 손해인지다. 생명선은 일을 꾸리는 리듬, 두뇌선은 선택과 판단, 감정선은 신뢰와 관계, 운명선은 업무나 역할을 예로 든다. 비유를 위한 비유, 여행지·숙소 선택, 같은 뜻의 반복은 빼라. 고객의 실제 성격, 건강, 미래, 재산, 시기를 단정하지 않는다. evidence에는 관찰에서 구체적인 특징을 보여 주는 구절 5~54자를 그대로 복사한다. 관찰이 없는 선은 둘 다 빈 문자열.
synthesis에는 answer가 있는 두 선의 이름을 모두 말한다. 이미 각 선의 뜻을 들었으므로 의미를 반복하지 말고, 두 강점이 부딪히는 상황의 우선순위를 한 가지 정해 준다. 질문은 그 상황에 바로 연결되는 간단한 물음이다. 새로운 사진 관찰은 만들지 않는다.`,
    input:JSON.stringify(observations),
    text:{format:{type:"json_schema",name:"fortune_palm_editorial_v2",strict:true,schema:palmReadingShape}}
  };
  let usage;
  try{
    const response=await provider.responses.create(body,{timeout:22000,maxRetries:0,signal});
    const bill=response?.usage, rates=aiPrices[palmWriterModel];
    const input=bill?.input_tokens,output=bill?.output_tokens,cached=bill?.input_tokens_details?.cached_tokens??0;
    if(response?.model===palmWriterModel&&[input,output,cached].every(n=>Number.isSafeInteger(n)&&n>=0)&&cached<=input)
      usage={input,output,cached,estimatedUsd:Number((((input-cached)*rates.input+cached*rates.cached+output*rates.output)/1e6).toFixed(6))};
    const parts=response?.output?.filter(item=>item.type==="message").flatMap(item=>item.content??[])??[];
    if(response?.model!==palmWriterModel||response?.status!=="completed"||parts.some(p=>p.type==="refusal"))return {status:"unavailable",usage};
    const outputText=response.output_text||parts.filter(p=>p.type==="output_text").map(p=>p.text).join("");
    const review=verifyPalmConsultation(JSON.parse(outputText),sections);
    if(!review)return {status:"unavailable",usage};
    const lines=Object.fromEntries(Object.entries(review.lines).filter(([key,value])=>
      value.meaning.length>=65&&value.meaning.length<=155&&!filler.test(value.meaning)&&
      !value.meaning.includes(value.evidence)&&palmFeature(sections.find(s=>s.key===key)?.key,sections.find(s=>s.key===key)?.observation)?.terms.test(value.meaning)));
    const keys=Object.keys(lines);
    if(!keys.length)return {status:"unavailable",usage};
    return {status:keys.length===observations.length?"applied":"partial",keys,usage,
      reading:{style:"feature_application_v2",lines,synthesis:review.synthesis?.keys.every(key=>Object.hasOwn(lines,key))?review.synthesis:null}};
  }catch{return {status:"unavailable",usage};}
}
