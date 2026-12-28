import {warnRepetition} from "./reading-repetition.js";
import {mirrorReading} from "./face-mirror-reading.js";
import {faceAdvisorId} from "../src/face-advisors.js";
import {assembleFaceConsultation,faceConsultationOutputLimit,recoverFaceConsultation} from "./face-ai-consultation.js";
import {makeSourcedFacePlan} from "./sourced-face-consultation.js";
import {assemblePhotoStory,photoStoryOutputLimit} from "../src/photo-story-v3.js";
import {verifiedVisionModel} from "./ai-budget.js";

import {palmLineEvidence} from "../src/palm-line-evidence.js";
import {photoOutputLimit} from "../src/photo-culture.js";
import {assemblePhotoCulture,photoCulturePrompt} from "./face-recovery-culture.js";

const topics={
  face:{outline:"얼굴 윤곽",eyes:"눈 주변",nose:"코 주변",mouth:"입 주변"},
  palm:{life:"생명선으로 보이는 곡선",heart:"감정선으로 보이는 주름",head:"두뇌선으로 보이는 주름",fate:"운명선으로 보이는 주름"}
};
const readings={
  outline:"옛 관상 도감을 펼치면 얼굴 바깥을 따라 그은 선이 먼저 눈에 들어옵니다. 화가는 그 선으로 이마에서 턱까지 이어지는 형태를 한눈에 보여 주었습니다. 거울 속 얼굴을 하나의 그림처럼 바라보면, 윤곽이 어디에서 부드럽게 이어지는지 살펴볼 수 있습니다.",
  eyes:"옛 도감은 눈 주변을 얼굴의 여러 구역 가운데 하나로 나누어 그렸습니다. 눈과 눈썹 사이의 여백에 주목하면, 같은 얼굴을 정면에서 볼 때와 고개를 기울여 볼 때 왜 그림이 달라지는지 느낄 수 있습니다.",
  nose:"정면 얼굴을 그린 옛 도식에서는 가운데 놓인 코가 위아래 위치를 짚는 기준이 되곤 했습니다. 빛이 어느 쪽에서 비추느냐에 따라 코 주변의 그림자가 달라지는 모습도 함께 살펴보세요.",
  mouth:"옛 관상 도감의 일부는 입과 턱을 가까이 놓고 설명했습니다. 입술에서 턱까지 내려오는 짧은 구간을 자세히 보면, 하나의 부분보다 여러 경계가 이어지는 모습에 눈길이 갑니다.",
  life:"옛 손금 책은 엄지 밑을 감싸는 자리에 ‘생명선’이라는 이름을 붙였습니다. 책 속에서는 활력을 상징하는 자리입니다. 엄지 쪽을 감싸며 어느 방향으로 이어지는지 사진에서 따라가 보세요.",
  heart:"손가락 아래의 가로 주름은 옛 손금 책에서 ‘감정선’이라 불렸습니다. 이야기 속에서는 감정 표현을 상징하는 자리였습니다. 손가락 바로 아래에서 주름이 어떤 방향으로 나아가는지 살펴보세요.",
  head:"손바닥을 가로지르는 중앙 주름에는 옛 기록이 ‘두뇌선’이라는 이름을 붙였습니다. 생각과 선택을 떠올리게 하는 문화적 상징이었습니다. 손바닥 한가운데에서 어떤 모양으로 이어지는지 사진과 책 속 설명을 나란히 읽어 보세요.",
  fate:"옛 손금 책에서는 손목에서 손바닥 가운데 쪽으로 향하는 주름을 ‘운명선’이라 불렀습니다. 세로로 난 길을 변화에 빗댄 이름입니다. 손목 쪽에서 중앙으로 시선을 옮겨 선을 살펴보세요."
};
const creasePlaces={life:"엄지 밑",heart:"손가락 아래",head:"손바닥 중앙",fate:"손목에서 손바닥 중앙으로 향하는 쪽"};
const shapes={curved:"완만하게 굽은",straight:"비교적 곧게 이어진"};
const visiblePoint=point=>[point?.x,point?.y].every(value=>Number.isFinite(value)&&value>.01&&value<.99);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function palmTrace(feature){
  const {trace,shape}=feature;
  if(!Object.hasOwn(shapes,shape)||!Array.isArray(trace)||trace.length!==3||!trace.every(visiblePoint))return false;
  const [start,middle,end]=trace;
  const span=distance(start,end);
  return span>=.045&&distance(middle,feature)<=.03&&
    [distance(start,middle),distance(middle,end)].every(length=>length>=.015&&length<=span*1.25);
}

export function photoInput(input,kind){
  if(!Object.hasOwn(topics,kind)||input?.consent!==true||typeof input?.image!=="string"||input.image.length>85000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/u.test(input.image)||
    kind==="palm"&&!["left","right"].includes(input.hand))throw Error("invalid_input");
  return input.image;
}

export function photoImageMetrics(image){
  const bytes=Buffer.from(image.split(",")[1]??"","base64");
  for(let offset=2;offset+4<bytes.length;){
    if(bytes[offset++]!==0xff)break;
    while(bytes[offset]===0xff)offset++;
    const marker=bytes[offset++];
    if(marker===0xda||marker===0xd9||offset+2>bytes.length)break;
    const length=bytes.readUInt16BE(offset);
    if(length<2||offset+length>bytes.length)break;
    if([0xc0,0xc1,0xc2].includes(marker)&&length>=8)
      return {bytes:bytes.length,height:bytes.readUInt16BE(offset+3),width:bytes.readUInt16BE(offset+5)};
    offset+=length;
  }
  return {bytes:bytes.length,width:null,height:null};
}
function visibleFeatures(parsed,kind){
  if(parsed?.usable!==true||!Array.isArray(parsed.features)||!parsed.features.length||
    parsed.features.length>Object.keys(topics[kind]).length)return [];
  const seen=new Set();
  const visible=[];
  for(const feature of parsed.features){
    if(!feature||!Object.hasOwn(topics[kind],feature.key)||seen.has(feature.key)||!visiblePoint(feature)||
      kind==="palm"&&!palmTrace(feature))continue;
    seen.add(feature.key);
    visible.push(feature);
  }
  return visible;
}
export async function createRecoveredFaceReport(ai,model,kind,input,rates,signal,{premium=false,story=false,locatablePalm=false,faceConsultation=false,sourcedFace=false,faceEvidenceReview}={}){
  const image=photoInput(input,kind);
  const palm=kind==="palm";
  const detail=palm?
    "Confirm that this is the palm side and actual skin creases are in sharp focus. For each unmistakably visible continuous crease, provide its observed shape (curved or straight) and exactly three points on the same visible crease (start, midpoint, end). Use the midpoint for x,y. Only use life for a crease around the base of the thumb, heart for a transverse crease below the fingers, head for a crease across the center of the palm, and fate for a crease running from the wrist side toward the center. Reject shadows, finger outlines, and guessed continuations. If the role of a crease is ambiguous, omit it.":
    "Return an approximate visible center for each feature, with shape set to none and an empty trace.";
  const start=Date.now();
  const faceScript=premium&&kind==="face"&&faceConsultation;
  const audience=faceScript?input.faceAudience:undefined;
  const sourceFirst=faceScript&&sourcedFace;
  const culture=premium?photoCulturePrompt(kind,input.hand,{story:story&&!faceScript,locatablePalm,faceConsultation:faceScript,sourceFirst,audience}):null;
  let response,requestId;
  try{
  const request=ai.responses.create({model,store:false,max_output_tokens:premium?(faceScript?faceConsultationOutputLimit:story?photoStoryOutputLimit:photoOutputLimit):800,input:[{role:"user",content:[
    {type:"input_text",text:culture?.prompt??`Review only this ${palm?"single "+input.hand+" palm":"single face"} photo. Mark it unusable if unclear, cropped, multiple subjects, or wrong subject. Coordinates are normalized to the full photo. Use only these feature keys: ${Object.entries(topics[kind]).map(([k,v])=>k+"="+v).join(", ")}. ${detail} Omit uncertain features. Do not invent contours or infer identity, demographic traits, personality, competence, health, lifespan, finances, future, or any non-visible trait.`},
    {type:"input_image",image_url:image,detail:"high"}
  ]}],text:{format:{type:"json_schema",name:premium?"fortune_"+kind+"_culture_v2":"visible_photo_features",strict:true,schema:culture?.schema??{type:"object",additionalProperties:false,
    required:["usable","features"],properties:{usable:{type:"boolean"},features:{type:"array",items:{type:"object",additionalProperties:false,
      required:["key","x","y","shape","trace"],properties:{key:{type:"string",enum:Object.keys(topics[kind])},x:{type:"number"},y:{type:"number"},
        shape:{type:"string",enum:palm?Object.keys(shapes):["none"]},
        trace:{type:"array",items:{type:"object",additionalProperties:false,required:["x","y"],properties:{x:{type:"number"},y:{type:"number"}}}}
      }}}}}}}},{timeout:faceScript?105000:premium?70000:35000,maxRetries:0,signal});
  if(typeof request.withResponse==="function"){
    const result=await request.withResponse();response=result.data;requestId=result.request_id;
  }else response=await request;
  }catch(error){
    error.reportUsage={model,imageAnalysis:true,elapsedMs:Date.now()-start,attempts:[{requestId:error.requestID,http:error.status}],estimatedUsd:null};
    throw error;
  }
  const billed=response?.usage;
  const inputTokens=billed?.input_tokens??null,outputTokens=billed?.output_tokens??null;
  const cached=billed?.input_tokens_details?.cached_tokens??null;
  const estimatedUsd=Array.isArray(rates)&&rates.length===3&&rates.every(value=>Number.isFinite(value)&&value>=0)&&
    [inputTokens,outputTokens,cached].every(value=>Number.isSafeInteger(value)&&value>=0)&&cached<=inputTokens?
    Number((((inputTokens-cached)*rates[0]+outputTokens*rates[1]+cached*rates[2])/1e6).toFixed(6)):null;
  const usage={model:response?.model??model,imageAnalysis:true,input:inputTokens,output:outputTokens,
    image:{...photoImageMetrics(image),tokens:Number.isSafeInteger(billed?.input_tokens_details?.image_tokens)?
      billed.input_tokens_details.image_tokens:null},
    cached,elapsedMs:Date.now()-start,attempts:[{requestId,input:inputTokens,output:outputTokens,cached,
      status:response?.status,incompleteReason:response?.incomplete_details?.reason}],retries:0,estimatedUsd,voiceCost:null};
  let parsed;
  const fail=(code,retakeHint)=>Object.assign(Error(code),{reportUsage:usage,...(retakeHint?{retakeHint}:{})});
  const parts=response?.output?.filter(item=>item.type==="message").flatMap(item=>item.content??[])??[];
  if(response?.model&&!verifiedVisionModel(model,response.model))throw fail("ai_price_unverified");
  if(parts.some(part=>part.type==="refusal"))throw fail("response_refused");
  if(response?.incomplete_details?.reason==="max_output_tokens")throw fail("response_token_limit");
  if(response?.status==="failed")throw fail("provider_response_failed");
  const output=response?.output_text||parts.filter(part=>part.type==="output_text").map(part=>part.text??"").join("");
  if(response?.status!=="completed"||!output)throw fail("response_missing_text");
  try{parsed=JSON.parse(output);}catch{throw fail("response_invalid_json");}
  if(premium){
    if(sourceFirst){
      const shape=parsed.faceShapeEvidence;
      if(shape?.noseCoverage==="hidden")throw fail("photo_retake","uncover_nose");
      // Angled is not by itself a failed image: use only independently visible local details.
    }
    try{const report=assemblePhotoCulture(kind,parsed,input.hand,{locatablePalm,faceConsultation:faceScript,sourceFirst});
      if(sourceFirst){
        const faceShape=parsed.faceShapeEvidence;
        const angleLimited=faceShape?.view==="angled";
        if(angleLimited){
          const local=Object.freeze({forehead:/이마.{0,30}(?:곡선|평평|완만|둥글)/u,eyes:/(?:흰자|검은자|눈동자|홍채).{0,35}(?:경계|또렷|선명)/u,brows:/눈썹.{0,20}(?:숱|진한 색|진하게|짙게)/u,chin:/턱끝.{0,25}(?:둥글|곡선|부드럽)/u});
          const unsafe=/좌우|양쪽|서로|대칭|비대칭|정면|옆모습|각도|기울|높이|넓|좁|폭|길|짧|크기|비율|끝과|눈꼬리|콧대|콧방울|콧구멍|추정|가려|잘 안|불확실/u;
          report.sections=report.sections.flatMap(section=>{
            if(!Object.hasOwn(local,section.key)||section.visibility!=="visible")return [];
            const observation=section.observation.split(/(?<=[.!?])\s+|[,;]\s*/u).filter(text=>local[section.key].test(text)&&!unsafe.test(text)).join(" ").trim();
            return observation?[{...section,observation}]:[];
          });
          if(report.sections.length<2)throw fail("photo_retake","look_forward");
          report.quality="partial";
        }
        let review={...faceEvidenceReview,required:true};
        if(review?.required===true&&typeof review.run==="function"){
          const regions=["nose","brows"].filter(key=>faceShape?.[key==="nose"?"noseCoverage":"browCoverage"]==="clear"&&
            report.sections.some(section=>section.key===key&&section.visibility==="visible"));
          const fn=review.run;
          const evidence=faceShape?.view==="front"&&regions.length&&!signal?.aborted?
            await Promise.resolve().then(()=>fn({image,signal,regions})).catch(()=>undefined):undefined;
          review={required:true,evidence};
        }
        const checked=makeSourcedFacePlan(report.sections,faceShape,review,{quality:report.quality,questionFirst:true,audience,extended:true,lively:true,businessFocus:true,respectfulFlow:true,choiceFollowup:true,comboReading:true,coherentFlow:true,lifeStage:input.faceExampleStage});
        if(!checked)throw fail("photo_retake",angleLimited?"look_forward":"show_details");
        const sourced=mirrorReading(checked,audience,input.faceExampleStage,{angleLimited});
        report.faceConsultationStatus="ready";
        report.consultation=sourced.plan;report.faceDigest=sourced.digest;
        report.faceNarrationFlavor="source-first";
        // Store the same checked wording for QR, print and any future reader.
        report.sections=sourced.groups.map(g=>({key:g.region,title:g.title,visibility:"visible",
          observation:g.observation,body:g.mirrorDetail??[g.meaning,g.interpretation??g.context,g.practice].filter(Boolean).join("\n\n")}));
        if(angleLimited&&report.sections[0])report.sections[0].body="사진 각도로 인해 선명하게 보이는 일부 부위만 설명합니다. 정면 모양은 추정하지 않습니다.\n\n"+report.sections[0].body;
        const advisor=faceAdvisorId(input.faceAdvisorId);
        if(advisor)report.faceAdvisorId=advisor;
      }else if(faceScript){
        const verified=assembleFaceConsultation(parsed.faceConsultation,report.sections,audience);
        const recovery=verified?null:recoverFaceConsultation(parsed.faceConsultation,report.sections,audience);
        report.faceConsultationStatus=verified?"ready":recovery?.status??"unavailable";
        if(recovery)report.consultation=recovery.plan;
        if(verified){
          report.consultation=verified.plan;report.faceDigest=verified.digest;
          const advisor=faceAdvisorId(input.faceAdvisorId);
          if(advisor)report.faceAdvisorId=advisor;
        }
      }else if(story){const consultation=assemblePhotoStory(kind,parsed.consultation,report.sections);
        if(!consultation)throw Error("photo_story_invalid");
        report.consultation=consultation;}
      if(faceScript&&report.consultation?.scenes)warnRepetition("face",report.consultation.scenes.map(s=>s.text));
      return {report:{...report,usage},...(palm&&locatablePalm?
        {sessionPalmTraces:palmLineEvidence(parsed.linePoints,report.sections,{percent:true})}:{})};}
    catch(error){
      throw fail(error.message,sourceFirst&&error.message==="photo_retake"?error.retakeHint??"show_details":undefined);
    }
  }
  const features=visibleFeatures(parsed,kind);
  if(!features.length)throw Object.assign(Error("photo_retake"),{reportUsage:usage});
  return {features:features.map(({key,x,y})=>({label:topics[kind][key],x,y})),report:{mode:"ai",usage,sections:features.map(({key,shape})=>({
    key,title:topics[kind][key],observation:palm?`${creasePlaces[key]}에 ${shapes[shape]} 주름이 보입니다.`:`사진에서 ${topics[kind][key]} 부위를 살펴볼 수 있습니다.`,body:readings[key]
  }))}};
}
