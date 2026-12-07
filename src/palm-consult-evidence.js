import {primaryPalmLines} from "./palm-crease-geometry.js";

const trim=value=>typeof value==="string"?value.replace(/[\p{Cc}\p{Cf}]/gu," ").replace(/\s+/gu," ").trim():"";
const safety=/(?:당신|고객님)(?:은|의|이)|\d+\s*(?:세|살|년|원|억|만 원)|(?:무조건|반드시|보장|타고난|운명입니다|부자가 될|오래 살)|(?:(?:수명|재산|진단|질병|정신|성공|이혼|투자).{0,15}(?:예측|확실|보장|이다|입니다))/u;
const uncertain=/아니|없|않|불명확|모호|어렵|추정|일 수|분간/u;
const cues={
  life:/길게|짧게|굽|곡선|휘|감싸|나란|겹|이어지|끊|갈라|굵|옅|뚜렷/u,
  head:/기울|아래|위로|곧|수평|가로|휘|굴곡|갈라|분기|지나|이어지|비스듬|나란/u,
  heart:/부드럽|부드러|곡선|둥글|휘|곧|굴곡|가로|갈라|분기|굵|옅|끝|이어지/u,
  fate:/중앙|세로|만나|교차|나란|끊|굵|옅|한가운데|이어지|위로/u
};
const topics={
  life:/꾸준|페이스|생활|리듬|텀|힘|버텨|회복|쉬|돌보/u,
  head:/직감|기준|생각|정리|결정|선택|판단|상상|비교/u,
  heart:/관계|인연|마음|애정|감정|표현|편안|신뢰/u,
  fate:/일|방향|선택|진로|환경|역할|계획|꾸준/u
};
const name={life:"생명선",head:"두뇌선",heart:"감정선",fate:"운명선"};

export function verifyPalmConsultation(raw,sections){
  if(!raw||typeof raw!=="object"||!Array.isArray(sections))return null;
  const available=new Map(sections.filter(s=>s.visibility==="visible").map(s=>[s.key,trim(s.observation)]));
  const lines={};
  for(const key of primaryPalmLines){
    const evidence=trim(raw.lines?.[key]?.evidence);
    const meaning=trim(raw.lines?.[key]?.meaning);
    const observation=available.get(key);
    if(!observation||evidence.length<5||evidence.length>54||meaning.length<38||meaning.length>220||
      !observation.split(/[.!?。;,]/u).some(s=>s.includes(evidence)&&!uncertain.test(s))||
      !cues[key].test(evidence)||!topics[key].test(meaning)||safety.test(meaning)||
      !/전통|옛/u.test(meaning)||meaning===observation||
      primaryPalmLines.some(other=>other!==key&&meaning.includes(name[other])))continue;
    lines[key]={evidence,meaning};
  }
  const keys=Array.isArray(raw.synthesis?.keys)?[...new Set(raw.synthesis.keys)]:[];
  const close=trim(raw.synthesis?.meaning),hook=trim(raw.synthesis?.question);
  const synthesis=keys.length===2&&keys.every(key=>Object.hasOwn(lines,key)&&close.includes(name[key]))&&
    close.length>=35&&close.length<=220&&!safety.test(close)&&!/교차|겹쳐|다른 주름과 만나/u.test(close)
    ?{keys,meaning:close,question:hook.length>=14&&hook.length<=105&&!safety.test(hook)&&hook.endsWith("?")?hook:""}:null;
  return Object.keys(lines).length?{lines,synthesis}:null;
}
