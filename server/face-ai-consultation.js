import {normalizeFaceAudience} from "../src/face-reading-cases.js";

export const faceConsultationOutputLimit=6500;
export const faceConsultationRegions=["forehead","browCenter","brows","eyes","nose","cheeks","lips","chin"];
const object=properties=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const string={type:"string"};
const evidence=object({region:{type:"string",enum:faceConsultationRegions},quote:string});
export const faceConsultationSchema=object({
  headline:string,
  chapters:{type:"array",items:object({title:string,takeaway:string,practice:string,
    scenes:{type:"array",items:object({evidence:{type:"array",items:evidence},text:string})}
  })}
});

const contexts={
  child:"어린이가 듣는다. 친구, 놀이, 좋아하는 활동, 가족과 보내는 시간처럼 나이에 맞는 예시를 짧고 낯설지 않은 말로 쓴다. 직장, 이사, 협업, 수입·투자·결혼은 다루지 않는다.",
  teen:"청소년이 듣는다. 친구, 학교생활, 동아리, 가족, 흥미를 알아가는 선택의 예시를 쓴다. 직장, 이사, 협업, 성인 재무나 결혼은 다루지 않는다.",
  adult:"성인이 듣는다. 일과 관계를 예로 쓸 수 있으나 직업·혼인·자녀·재산을 이미 알고 있는 듯 말하지 않는다.",
  neutral:"연령대를 선택하지 않았다. 친구, 대화, 새로 해 보고 싶은 일, 시간을 나누는 법 등 연령대에 무관한 예시를 쓴다. 직장, 이사, 성인 재무나 결혼을 전제로 하지 않는다."
};
export function faceConsultationPrompt(audience){
  return `faceConsultation은 고객 앞에서 실제 읽어 줄 대본이다. 사진에서 달라진 관찰은 해석의 요점과 예시와 결론까지 달라지게 한다. 모양을 바꿔 끼우고 같은 교훈을 반복하지 않는다. 장면별 첫 문장을 대조해 같은 소개를 되풀이하지 않는다. 보이는 부위마다 관찰과 전통 상징을 연결한 뒤 서로 다른 가벼운 선택을 비유로만 제안한다.
청중 지침: ${contexts[normalizeFaceAudience(audience)]}
한국어 존댓말로, 옆에서 함께 사진을 보듯 짧게 말한다. 처음 부위를 소개할 때에는 전통 관상학에서 그 부위가 무엇을 뜻하는지 쉽게 말하고, 사진에서 보이는 특징, 그 특징에 빗댄 해석, 일상에서 생각해 볼 선택으로 이어 간다. 네 내용을 장면마다 반복하지 않는다. 예시는 친구나 가까운 사람과 의견이 다를 때처럼 누구나 바로 떠올릴 상황을 고른다. 재물이나 일을 이야기할 때는 모양만 설명하고 끝내지 말고 어떤 질문이나 선택으로 이어지는지 보여 준다. 전통 상징은 재미로 제안하는 비유다. 사진으로 실제 성격, 능력, 건강, 재산, 수명, 인연 여부, 미래, 신원이나 나이를 알아냈다고 쓰지 않는다. 외모를 평가하거나 결점을 들추지 않는다. 생일, 이름, 개인정보, 사진 속 글자는 대본에 넣지 않는다.
장면마다 evidence에 1~2개 구역을 넣는다. 구역은 chapters[region].visibility가 visible이고 실제 사진에서 확인한 이마·미간·눈썹·눈매·코·광대·입매·턱만 사용한다. quote는 그 구역 observation의 연속된 구절을 그대로 붙여 쓴다. 실제 읽는 text에는 이 구절을 매번 반복하지 않는다. 같은 주제 안에서 근거와 관계를 설명하면 된다. 화면 강조는 evidence의 region을 따라가므로 그 장면에서 설명하지 않은 구역은 넣지 않는다. 가려지거나 애매한 곳은 이야깃거리로 만들지 않는다.
읽을 수 있는 구역은 각각 한 번 이상 짚고 여러 곳에서 같은 예시를 되풀이하지 않는다. 두 곳을 잇는 해석은 둘 다 근거를 넣고, 한 곳을 빼면 결론이 왜 달라지는지 알 수 있게 말한다. 해석이 어떻게 이어지는지 묻는 재미있는 질문이나 발견을 한두 문장 넣되 불안이나 미래 예언으로 호기심을 끌지 않는다. 소제목에 관찰 부위 이름만 쓰지 말고 그 묶음에서 들려줄 이야기의 핵심을 쓴다.
근거가 다섯 구역 이상이면 3~4개 주제, 18~26장면, 실제 낭독 text의 총량 1,500~2,200자로 쓴다. 2~4개면 1~3개 주제에서 6~16장면, 460~1,450자로 짧게 끝낸다. 장면 하나는 완전한 문장으로 38~145자. takeaway는 주제에서 실제로 전달한 의미 한두 문장, practice는 같은 주제의 실천 예시 한 문장, headline은 전체에 남길 핵심 한 줄이다. 촬영 품질이 unusable이면 빈 대본 객체(headline 빈 문자열, chapters 빈 배열)를 반환한다.`;
}

const count=text=>Array.from(text).length;
const normalized=text=>text.normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"").toLowerCase();
const unsupported=/(?:부자가 될|무조건|반드시|틀림없이).{0,18}(?:성공|부자|결혼|취업|합격|완치|돈을 벌)|(?:수명|재산|미래|건강|성격|지능|운명).{0,15}(?:보장|확정|해집니다|타고났|높습니다|낮습니다|정해져|판단됩니다|예측됩니다|드러납니다)|(?:부자가 될|큰돈을 벌|결혼하게 될|오래 살)\s*(?:겁니다|거예요|것입니다|것이에요)/u;
const adultOnly=/직장|이직|직무|월급|승진|협업|사업|부동산|대출|부부|결혼|투자|프로젝트|출장|이사(?:를|할|한|하|가| 짐)|거래처/u;
const unsafeMarkup=/https?:\/\/|data:|<[^>]{1,100}>|[\r\n]/iu;

function checkedText(raw,min,max,audience){
  if(typeof raw!=="string"||unsafeMarkup.test(raw))return null;
  const text=raw.trim();
  if(count(text)<min||count(text)>max||unsupported.test(text)||(audience!=="adult"&&adultOnly.test(text)))return null;
  return text;
}

// Verify that each highlighted area was visible, and that its quoted
// observation actually appears in the accepted report. Do not rewrite speech.
export function assembleFaceConsultation(draft,sections,inputAudience){
  const audience=normalizeFaceAudience(inputAudience);
  const visible=new Map(sections.filter(section=>faceConsultationRegions.includes(section.key)&&
    section.visibility==="visible"&&typeof section.observation==="string").map(section=>[section.key,section.observation]));
  if(visible.size<2||!Array.isArray(draft?.chapters))return null;
  const full=visible.size>=5;
  const headline=checkedText(draft.headline,8,90,audience);
  if(!headline||draft.chapters.length<(full?3:1)||draft.chapters.length>(full?4:3))return null;
  const scenes=[],cards=[],used=new Set(),usedTitles=new Set(),seenRegions=new Set(),regionCounts=new Map();
  for(const chapter of draft.chapters){
    const title=checkedText(chapter?.title,5,30,audience);
    const interpretation=checkedText(chapter?.takeaway,18,130,audience);
    const practice=checkedText(chapter?.practice,18,120,audience);
    if(!title||!interpretation||!practice||usedTitles.has(normalized(title))||
      !Array.isArray(chapter.scenes)||chapter.scenes.length<2||chapter.scenes.length>11)return null;
    usedTitles.add(normalized(title));
    const basis=new Map();
    for(const part of chapter.scenes){
      const text=checkedText(part?.text,30,165,audience);
      if(!text||!/[.!?。！？]$/u.test(text)||used.has(normalized(text))||
        !Array.isArray(part.evidence)||part.evidence.length<1||part.evidence.length>2)return null;
      const regions=[];
      for(const item of part.evidence){
        const source=visible.get(item?.region);
        const quote=typeof item?.quote==="string"?item.quote.trim():"";
        if(!source||regions.includes(item.region)||unsafeMarkup.test(quote)||count(normalized(quote))<8||
          !normalized(source).includes(normalized(quote)))return null;
        regions.push(item.region);seenRegions.add(item.region);
        regionCounts.set(item.region,(regionCounts.get(item.region)??0)+1);
        if(!basis.has(item.region))basis.set(item.region,quote);
      }
      used.add(normalized(text));
      scenes.push({anchor:regions[0],label:title,text,stageFocus:regions,paragraph:true,rate:.96,pause:570});
    }
    cards.push({id:"ai-"+cards.length,title,interpretation,practice,basis:[...basis.values()].join(" · "),
      regions:[...basis.keys()]});
  }
  const length=scenes.reduce((sum,item)=>sum+count(item.text),0);
  if(seenRegions.size!==visible.size||scenes.length<(full?18:6)||scenes.length>(full?27:18)||
    length<(full?1450:420)||length>(full?2450:1600))return null;
  // A long reading about just one area is not the intended consultation.
  if(full&&[...regionCounts.values()].some(n=>n>Math.ceil(scenes.length*.65)))return null;
  return {plan:{version:3,title:"운명의 거울 · 명인 상담",scenes,...(full?{readingTargetMs:270000}:{})},
    digest:{headline,cards}};
}

const shortLabels={forehead:"이마",browCenter:"미간",brows:"눈썹",eyes:"눈매",nose:"코",cheeks:"광대",lips:"입매",chin:"턱",
  story:"얼굴 전체",balance:"얼굴의 균형",peaks:"얼굴의 중심",summary:"전체 관찰"};
const sentenceEnd=/[.!?。！？]$/u;
const sentence=text=>sentenceEnd.test(text)?text:text+".";
const stage=(label,text,regions)=>({anchor:regions[0]??"outline",label,text:sentence(text),stageFocus:regions,paragraph:true,rate:.96,pause:570});
const fallbackHeading="운명의 거울 · 확인된 사진부터";
const storedContext=/사진 속 (?:인물|사람)의 (?:이름|나이|성별)|신원|주민등록|전화번호|주소|\d{4}[-./]\d{1,2}[-./]\d{1,2}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu;
const guideText=(raw,min,max,audience)=>{
  const text=checkedText(raw,min,max,audience);
  return text&&!storedContext.test(text)?text:null;
};

// Never repeat a paid AI call just because the long script failed validation.
// Each short reading line needs its own verified image evidence. If that is
// absent, distinguish a real-observation guide from a generated interpretation.
export function recoverFaceConsultation(draft,sections,inputAudience){
  const audience=normalizeFaceAudience(inputAudience);
  const observed=new Map((sections??[]).flatMap(section=>{
    if(section.visibility!=="visible"||!Object.hasOwn(shortLabels,section.key))return [];
    const observation=guideText(section.observation,15,280,audience);
    return observation?[[section.key,observation]]:[];
  }));
  if(!observed.size)return null;
  const seen=new Set(),scenes=[];
  for(const chapter of Array.isArray(draft?.chapters)?draft.chapters.slice(0,4):[]){
    for(const item of Array.isArray(chapter?.scenes)?chapter.scenes.slice(0,11):[]){
      const text=guideText(item?.text,30,165,audience);
      if(!text||seen.has(normalized(text))||!Array.isArray(item.evidence)||!item.evidence.length||item.evidence.length>2)continue;
      const regions=[];
      for(const entry of item.evidence){
        const source=observed.get(entry?.region);
        const quote=typeof entry?.quote==="string"?entry.quote.trim():"";
        if(!source||!faceConsultationRegions.includes(entry.region)||regions.includes(entry.region)||
          !guideText(quote,8,280,audience)||count(normalized(quote))<8||
          !normalized(source).includes(normalized(quote)))break;
        regions.push(entry.region);
      }
      if(regions.length!==item.evidence.length)continue;
      seen.add(normalized(text));
      scenes.push(stage(regions.map(key=>shortLabels[key]).join(" · "),text,regions));
    }
  }
  if(scenes.length>=2&&new Set(scenes.flatMap(scene=>scene.stageFocus)).size>=2){
    return {status:"shortened",plan:{version:3,title:fallbackHeading,scenes:scenes.slice(0,16)}};
  }
  const keys=[...faceConsultationRegions,...Object.keys(shortLabels).filter(k=>!faceConsultationRegions.includes(k))];
  const proven=keys.filter(key=>observed.has(key));
  return {status:"observations",plan:{version:3,title:"운명의 거울 · 사진 관찰",
    scenes:proven.slice(0,8).map(key=>stage(shortLabels[key],observed.get(key),[key==="story"||key==="summary"?"outline":key]))}};
}
