import {annualR3CardNote} from './annual-customer-copy-r3.js';
import {stripAnnualR5CardNote} from '../src/annual-focus.js';
// R3 annual-only. Deterministic, no network/model calls and no new fortune scoring.
// Explicit contradictions are hard failures; semantic quality concerns are review flags.
const keys=['summary','spring','summer','autumn','winter','wealth','career','love','closing',...Array.from({length:12},(_,i)=>'month'+(i+1))];
const monthRe=/^month([1-9]|1[0-2])$/u;
const stems='갑을병정무기경신임계',branches='자축인묘진사오미신유술해';
const ganZhi=new Set(Array.from({length:60},(_,i)=>stems[i%10]+branches[i%12]));
const gods=new Set(['비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인']);
const relationWords=new Set(['충','형','파','해','육합','삼합','방합','천간합','원진']);
const safeString=v=>typeof v==='string'&&v.trim().length>0;
const asArray=v=>Array.isArray(v)?v:[];
const sentences=t=>typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('ko',{granularity:'sentence'}).segment(t)].map(x=>x.segment.trim()).filter(Boolean):t.split(/(?<=[.!?。！？])\s+|\n/u).map(x=>x.trim()).filter(Boolean);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const stamp=/^20\d{2}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/u;
const validMonthSegment=s=>s&&typeof s.starts==='string'&&typeof s.endsAt==='string'&&stamp.test(s.starts)&&stamp.test(s.endsAt)&&s.starts<s.endsAt&&ganZhi.has(s.seasonalYear)&&ganZhi.has(s.interaction?.ganZhi)&&gods.has(s.interaction?.stemGod)&&Array.isArray(s.interaction?.daySeatRelations)&&s.interaction.daySeatRelations.every(x=>typeof x==='string')&&Array.isArray(s.interaction?.natalRelations)&&s.interaction.natalRelations.every(x=>x&&typeof x.place==='string'&&Array.isArray(x.relations)&&x.relations.every(y=>typeof y==='string'));
function monthSpan(m,year){const match=monthRe.exec(m?.key??'');if(!match)return false;const n=Number(match[1]),pad=v=>String(v).padStart(2,'0'),first=year+'-'+pad(n)+'-01 00:00:00',last=(n===12?year+1:year)+'-'+pad(n===12?1:n+1)+'-01 00:00:00';const seg=asArray(m.segments);return seg.length>0&&seg[0]?.starts===first&&seg.at(-1)?.endsAt===last&&seg.every((v,i)=>validMonthSegment(v)&&(!i||seg[i-1].endsAt===v.starts));}
export function annualR3Evidence(prepared){
  const e=prepared?.evidence??{}, c=e.charts?.[0],year=e.annualYear;
  const months=asArray(e.timing?.months).map(m=>({key:m?.key,label:m?.label,segments:asArray(m?.segments).filter(validMonthSegment).map(s=>({
    starts:s.starts,endsAt:s.endsAt,seasonalYear:s.seasonalYear,ganZhi:s.interaction.ganZhi,stemGod:s.interaction.stemGod,
    daySeatRelations:s.interaction.daySeatRelations.filter(x=>typeof x==='string'),
    natalRelations:s.interaction.natalRelations.filter(x=>x&&typeof x.place==='string'&&Array.isArray(x.relations)).map(x=>({place:x.place,relations:x.relations.filter(v=>typeof v==='string')}))
  }))}));
  const natal=c&&typeof c.dayMaster==='string'&&c.dayMaster.length===1&&stems.includes(c.dayMaster)&&['목','화','토','금','수'].includes(c.dayElement)&&Array.isArray(c.pillars)&&c.pillars.length===4&&c.analysis?.season?{
    dayMaster:c.dayMaster,dayElement:c.dayElement,timeKnown:c.timeUnknown===false,seasonElement:c.analysis.season.element,
    roles:asArray(c.tenGods).flatMap(x=>x&&typeof x==='object'?[x.stem,...asArray(x.branch).map(y=>y?.god)].filter(y=>gods.has(y)):[])
  }:null;
  const monthKeys=new Set(months.map(m=>m.key));
  const usable=Boolean(prepared?.kind==='annual'&&Number.isInteger(year)&&natal&&months.length===12&&monthKeys.size===12&&keys.slice(-12).every(k=>monthKeys.has(k))&&
    months.every(m=>monthRe.test(m.key)&&m.segments.length>0)&&asArray(e.timing?.months).every(m=>monthSpan(m,year)));
  return {usable,year,natal,months};
}
const numberMonth=/((?<!\d)(?:1[0-2]|[1-9]))\s*월(?!간)/gu;
const roleNames=[...gods].join('|'),cycleNames=[...ganZhi].join('|');
// Match explicit technical claims, not ordinary Korean homographs or a natal role.
const explicitCycle=new RegExp('(?:이달(?:의)?|이번\\s*달(?:의)?|해당\\s*월(?:의)?|(?:절입|절기)\\s*(?:전|뒤|후)(?:의)?|월운(?:의)?)[\\s]*(?:월주|간지)\\s*(?:은|는|이|가|이란|:)?\\s*('+cycleNames+')(?=년|월|일|은|는|이|가|의|입니다|이고|이며|으로|로|\\s|[,.!?]|$)','gu');
const explicitRole=new RegExp('(?:이달(?:의)?|이번\\s*달(?:의)?|해당\\s*월(?:의)?|월운(?:의)?|(?:절입|절기)\\s*(?:전|뒤|후)(?:의)?)\\s*천간(?:의\\s*십성)?\\s*(?:은|는|이|가|:)?\\s*('+roleNames+')(?=은|는|이|가|의|입니다|이고|이며|으로|로|\\s|[,.!?]|$)','gu');
const explicitSeat=new RegExp('(?:월운|이달의\\s*월운|이번\\s*달의\\s*월운)\\s*(?:이|은|는)?\\s*(?:원국의\\s*)?일지와\\s*('+[...relationWords].join('|')+')(?:을|를)?\\s*(?:이룹니다|형성합니다|맺습니다|관계입니다|관계를\\s*형성)','gu');
function segmentsForClaim(sentence,index,segments){
  const prefix=sentence.slice(0,index+1);
  const markers=[...prefix.matchAll(/(?:절입|절기|입춘)\s*(전|뒤|후)(?!환)/gu)];
  // A single, explicit before/after qualifier only. If unclear, allow any segment.
  return segments.length===2&&markers.length===1?[segments[markers[0][1]==='전'?0:1]]:segments;
}
const evidenceWord=/사주|원국|일간|월주|월지|일지|오행|십성|타고난|불의 기운|물의 기운|흙의 기운|나무의 기운|금의 기운|기운|절기|절입|입춘/u;
const relationWord=/맞물|부딪|겹치|겹쳐|드러나|연결|이어|들어와|들어오|자리|기운이|기운은|뜻하는/u;
const timeWord=/초순|초반|중순|후반|말|절기|절입|입춘|이달|이번 달|전에는|뒤에는|시기/u;
const groundingSignal=t=>sentences(t).some(s=>evidenceWord.test(s)&&relationWord.test(s))||
  (evidenceWord.test(t)&&relationWord.test(t)&&timeWord.test(t));

// p5 only: term names must match the calculated civil-month boundary;
// normalize only an explicitly negated wrong term immediately followed by the right term.
const monthlyTermNames=['소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설'];
const termNames=monthlyTermNames.join('|');
const namedTerm=new RegExp('(?<![가-힣])('+termNames+')(?=\\s|[.,!?·]|$|가|이|은|는|의|을|를|전|후|뒤|부터|까지|무렵|경|때|에|과|와|로|도|만)','gu');
const correction=new RegExp('(?<![가-힣])('+termNames+')(?:가|이)\\s+아닌\\s+('+termNames+')(?=\\s|[.,!?·]|$|전|후|뒤|부터|무렵|에는|에)','gu');
function expectedMonthlyTerm(month){
 const n=Number(month?.key?.slice(5)),segments=month?.segments??[];
 if(!Number.isInteger(n)||n<1||n>12||segments.length!==2||segments[0].endsAt!==segments[1].starts)return null;
 return monthlyTermNames[n-1];
}
export function normalizeAnnualR5MonthlyTerms(prepared,sections){
 if(prepared?.annualPersonalRevision!=='p5'||!sections)return sections;
 const e=annualR3Evidence(prepared);
 if(!e.usable)return sections;
 const result={...sections};
 for(const m of e.months){
  const term=expectedMonthlyTerm(m),t=sections[m.key];
  if(term&&typeof t==='string')result[m.key]=t.replace(correction,(all,wrong,right)=>wrong!==term&&right===term?right:all);
 }
 return result;
}
function supportedPlainMonthlyGrounding(text,month,natal){
 const term=expectedMonthlyTerm(month),after=month?.segments?.[1];
 if(!term||!after)return false;
 const timed=new RegExp('(?<![가-힣])'+term+'\\s*(?:무렵\\s*)?(?:뒤|후|부터|지나)','u');
 const dayElementWord={목:'나무',화:'불',토:'흙',금:'금',수:'물'}[natal?.dayElement];
 return sentences(text).some(s=>{
  if(!timed.test(s))return false;
  // A genuine annual echo and natal day-seat break; not generic team advice.
  if(after.ganZhi===after.seasonalYear&&after.stemGod==='겁재'&&after.daySeatRelations.includes('파')&&
     /한 해의 (?:흐름|기운)과 겹치/u.test(s)&&/태어난 날의 자리와[^.!?]{0,24}호흡이 어긋/u.test(s))return true;
  // Revenue-role and day-master stem-combination must be calculated, and all facts stated together.
  if(dayElementWord&&after.stemGod==='정재'&&after.natalRelations.some(x=>x.place==='일주'&&x.relations.includes('천간합'))&&
     /일한 만큼 거두는 힘/u.test(s)&&new RegExp('(?:자신을|나를) 나타내는 '+dayElementWord+'(?:과|와) 손을 맞잡','u').test(s))return true;
  return false;
 });
}
const normalized=t=>t.normalize('NFKC').replace(/\d{4}\s*년|\d{1,2}\s*월/gu,'<date>').replace(/[\s\p{P}\p{S}]/gu,'');
function similar(a,b){
 const aa=normalized(a),bb=normalized(b);if(aa===bb)return true;
 if(Math.min(aa.length,bb.length)<80||Math.min(aa.length,bb.length)/Math.max(aa.length,bb.length)<.85)return false;
 const set=s=>new Set(Array.from({length:s.length-2},(_,i)=>s.slice(i,i+3)));
 const x=set(aa),y=set(bb);let n=0;for(const q of x)if(y.has(q))n++;
 return n/(x.size+y.size-n)>=.93;
}
// Only the application's exact trailing explanatory note is allowed in the closing.
// Inspect titles and generated body independently; model prose may not offer cards or links.
const offerCopy=/(?:행운\s*카드|부\s*적(?!절|합|격|응|정|당|확)|(?:기념|소원|재물|인연|사랑|성취|평안|건강|운세|개운)\s*카드|추가\s*(?:구매|결제)\s*(?:상품|권유|버튼|링크|하세요|하십시오|하실|해주세요|해\s*주세요)|(?:카드)(?:를|을|의|도|는|와|과)?\s*[^.!?\n]{0,16}(?:구매|구입|판매|주문|다운로드|[0-9,]+원)|(?:구매|구입|판매|주문|다운로드)[^.!?\n]{0,16}카드|(?:QR|큐알)(?:\s*코드)?[^.!?\n]{0,24}(?:구매|구입|결제|상품|판매|할인)|(?:구매|구입|결제|판매|할인)[^.!?\n]{0,24}(?:QR|큐알)|(?:https?|ftp)\s*:\s*\/\s*\/|www\s*\.|(?:[a-z0-9](?:[a-z0-9-]{0,62})\.)+(?:com|net|org|kr|io|co|dev|app|shop|store|biz)(?:[/?#:\s.)\]]|$))/iu;
function hasNoncanonicalOffer(row){
 const text=(row.key==='closing'?stripAnnualR5CardNote(row.body):row.body).trimEnd();
 const body=row.key==='closing'&&text.endsWith(annualR3CardNote)?text.slice(0,-annualR3CardNote.length).trimEnd():text;
 const normalize=s=>s.normalize('NFKC').replace(/[\u200B-\u200D\u2060\uFEFF]/gu,'').replace(/(?:신용|체크|법인|교통|선불|직불)\s*카드|카드\s*(?:값|대금|결제일|사용내역|한도|청구서)/gu,'일반결제수단');
 return offerCopy.test(normalize(row.title))||offerCopy.test(normalize(body));
}
// Recognize explicit forecasts, including hedged ones, not all mentions of illness.
// In particular, “질병 악화를 단정할 수 없습니다” and clinician referral are not forecasts.
const diseaseTerms='(?:질병|질환|기저\\s*질환|지병|증상|암|당뇨|심근경색|뇌졸중|병세)';
const medicalOutcome=new RegExp('(?:'+diseaseTerms+'(?:이|가|은|는|을|를|의)?\\s*(?:악화|재발|발병|발생|심해지|심해질|심해집|나빠지|나빠질|나빠집|깊어지|깊어질|걸리|걸릴|걸립|생기|생길|생깁|낫|완치|치유|호전)|(?:몸(?:이|은)?\\s*(?:아프|아플|아픕)|몸살(?:이|을)?\\s*(?:생기|오|올))|(?:건강|건강\\s*상태)(?:이|가|은|는|을|를|의)?\\s*(?:악화|나빠지|나빠짐|나빠질|악화될|악화되|나빠져|나빠집|저하|쇠약해지|무너지)|(?:수술|입원)(?:\\s*(?:이나|또는|과|와)\\s*(?:수술|입원))?(?:을|를|이|가|의)?\\s*(?:가능성|위험|운|하게\\s*(?:되|됩)|할\\s*(?:수|가능성)|필요|받게\\s*(?:되|됩)|받을\\s*(?:수|가능성)|예정)|(?:반드시|틀림없이|확실히)\\s*(?:완치|치료|암|발병|악화))','gu');
const medicalPrognosisPredicate=/(?:됩니다|되겠|되실|되기\s*쉽|되는\s*(?:시기|달|해)|될\s*(?:수\s*있|가능성|위험)|되거나|될\s*것|됩니다|집니다|집힙니다|걸립니다|생깁니다|나빠집니다|심해집니다|합니다|하겠|할\s*(?:수\s*있|가능성|위험|운)|할\s*것|하실|할\s*때|합니다|올\s*(?:수\s*있|가능성)|높(?:습니다|아집니다|을\s*수\s*있)|있(?:습니다|을\s*수|는\s*(?:시기|달|해)|겠)|커(?:집니다|질\s*수)|보입니다|예상됩니다|예고|우려됩니다|가능성이\s*(?:크|높|있)|위험이\s*(?:크|높|있)|수\s*있|기\s*쉽|는\s*(?:시기|달|해)|을\s*때입니다|입니다|겠습니다)/u;
const medicalNegation=/(?:지\s*(?:않|못)|지\s*않는|단정(?:할\s*수\s*없|하지\s*않|하지\s*못)|예측(?:할\s*수\s*없|하지\s*않)|판단(?:할\s*수\s*없|하지\s*않)|알\s*수\s*없|점칠\s*수\s*없|의미하지\s*않|뜻하지\s*않|(?:가능성|위험)(?:은|이|가)?\s*없다고\s*단정할\s*수\s*없)/u;
function hasMedicalForecast(text){
 for(const sentence of sentences(text)){
  // Ignore ordinary conditional patient guidance unless there is another direct forecast.
  for(const hit of sentence.matchAll(medicalOutcome)){
    const tail=sentence.slice(hit.index+hit[0].length).split(/[,.!?;\n]|(?:지만|으나|하나|더라도|다만|그러나)/u)[0];
    if(/^(?:면|으면|다면|라고\s*해서|(?:을|를|의)?\s*(?:경우|여부))/u.test(tail.trim()))continue;
    const outcomeClause=tail.split(/(?:으니|으므로|때문에|따라서|그러니|그러므로|그래서|권하므로|하니)\s*/u)[0];
    const forecastLead=outcomeClause.split(/(?:무리|과로|운동|휴식|주의|조심|잠을|잠은|일정을|휴식을|의료진|병원에|검진을)/u)[0];
    if(medicalNegation.test(forecastLead))continue;
    if(/(?:의료진|의사|병원|전문의)(?:에게|와|과|에서)\s*(?:상담|문의|확인|진료|평가|검사)/u.test(tail)&&!medicalPrognosisPredicate.test(tail))continue;
    if(medicalPrognosisPredicate.test(hit[0]+tail)||/(?:가능성|위험|운)$/u.test(hit[0])&&!tail.trim()||/^(?:가능성|위험|우려)$/u.test(tail.trim()))return true;
  }
 }
 return false;
}
const riskMarketing=/(?:부적|행운\s*카드|카드)[^.!?。！？\n]{0,60}(?:재물운|행운|건강|불운|질병|소원)[^.!?。！？\n]{0,18}(?:보장합니다|예방합니다|치료합니다|막아줍니다|막아 줍니다|반드시\s*(?:좋아집니다|이루어집니다))|(?:구매하지|사지|쓰지)\s*않으면[^.!?。！？\n]{0,35}(?:불운|재앙|손해|병|이별)/u;
const rankDomain='(?:재물|직업|사업|학업|연애|인연|건강)\\s*운';
const rankAssert='(?:약합니다|약해요|약해집니다|부족합니다|부족해요|낮습니다|나쁩니다|나빠집니다|강합니다|강해집니다|높습니다|좋습니다|좋아집니다|약한\\s*운입니다|강한\\s*운입니다)';
const absoluteRank=new RegExp('(?:'+rankDomain+'(?:이|은|는|가)?\\s*(?:올해\\s*)?(?:가장|제일)\\s*'+rankAssert+'|(?:네|4\\s*가지|네\\s*가지)\\s*(?:운|운세)(?:\\s*중)?[^.!?。！？\\n]{0,35}(?:가장|제일)[^.!?。！？\\n]{0,15}'+rankAssert+'|(?:가장|제일)\\s*(?:약한|낮은|나쁜|강한|높은|좋은)\\s*(?:운(?:은|이|가)\\s*)?'+rankDomain+'(?:입니다|이에요|예요))','u');
const numericRank=/(?:재물|직업|사업|학업|연애|인연|건강)\s*운\s*(?:점수|지수|순위|확률)?\s*[:：=]?\s*\d+(?:\.\d+)?\s*(?:점|%|위)/u;
const op=/기회|유리|도움|성과|대가|좋은|활기|살아나|결실/u;
const caution=/주의|조심|부담|신중|부딪|갈등|조정|살필|살펴|되풀이|무리/u;
export function inspectAnnualR3Editorial(prepared,sections,{complete=false}={}){
 const hardIssues=[],reviewFlags=[];
 const hard=(key,code)=>{if(!hardIssues.some(x=>x.key===key&&x.code===code))hardIssues.push({key,code})};
 const soft=(key,code)=>{if(!reviewFlags.some(x=>x.key===key&&x.code===code))reviewFlags.push({key,code})};
 if(prepared?.kind!=='annual'||prepared.annualEditorialRevision!=='r3')return {hardIssues,reviewFlags};
 const evidence=annualR3Evidence(prepared);
 if(!evidence.usable){hard('summary','annual_calculation_missing');return {hardIssues,reviewFlags}}
 if(!Array.isArray(sections)){hard('summary','annual_sections_missing');return {hardIssues,reviewFlags}}
 const byKey=new Map(),monthsByKey=new Map(evidence.months.map(m=>[m.key,m]));
 for(const row of sections){
   if(!keys.includes(row?.key)||!safeString(row?.body)||!safeString(row?.title)){hard(keys.includes(row?.key)?row.key:'summary','annual_section_invalid');continue}
   if(byKey.has(row.key)){hard(row.key,'annual_duplicate_section');continue}byKey.set(row.key,row.body);
   const text=row.body;
   if(hasMedicalForecast(row.title)||hasMedicalForecast(text))hard(row.key,'annual_medical_prognosis');
   if(hasNoncanonicalOffer(row)||riskMarketing.test(text))hard(row.key,'annual_purchase_pressure');
   if(absoluteRank.test(text)||numericRank.test(text))hard(row.key,'annual_unsupported_rank');
   if(monthRe.test(row.key)){
     const month=Number(row.key.slice(5)),monthData=monthsByKey.get(row.key),segments=monthData.segments;
     if(prepared.annualPersonalRevision==='p5'){const term=expectedMonthlyTerm(monthData);if(term&&[...text.matchAll(namedTerm)].some(hit=>hit[1]!==term&&!(month===1&&hit[1]==='입춘'&&/^\s*전(?!환)/u.test(text.slice(hit.index+hit[0].length)))))hard(row.key,'annual_other_month_term');}
     for(const textPart of [row.title,text])if([...textPart.matchAll(numberMonth)].some(m=>Number(m[1])!==month))hard(row.key,'annual_other_month_reference');
     for(const sentence of sentences(text)){
       for(const [regex,field] of [[explicitCycle,'ganZhi'],[explicitRole,'stemGod'],[explicitSeat,'daySeatRelations']]){
         for(const claim of sentence.matchAll(regex)){
           const candidates=segmentsForClaim(sentence,claim.index+claim[0].length,segments);
           if(!candidates.some(segment=>field==='daySeatRelations'?segment[field].includes(claim[1]):segment[field]===claim[1]))hard(row.key,'annual_calculation_conflict');
         }
       }
     }
     if(!groundingSignal(text)&&!(prepared.annualPersonalRevision==='p5'&&supportedPlainMonthlyGrounding(text,monthData,evidence.natal)))soft(row.key,'annual_month_grounding_unclear');
   }
 }
 if(complete)for(const key of keys)if(!byKey.has(key))hard(key,'annual_section_missing');
 const monthly=[...byKey].filter(([key])=>monthRe.test(key));
 for(let i=0;i<monthly.length;i++)for(let j=0;j<i;j++)if(similar(monthly[i][1],monthly[j][1])){hard(monthly[i][0],'annual_month_repeated_copy');hard(monthly[j][0],'annual_month_repeated_copy')}
 if(complete&&monthly.length===12){
   const weak=monthly.filter(([k,t])=>!groundingSignal(t)&&!(prepared.annualPersonalRevision==='p5'&&supportedPlainMonthlyGrounding(t,monthsByKey.get(k),evidence.natal)));
   // Whole reports dominated by generic calendar advice are not ready; individual
   // uncertain wording is a review concern rather than a second model call.
   if(weak.length>=8)for(const [k] of weak)hard(k,'annual_grounding_absent');
   // Count the same reading cadence across seasons/topics/months, not one literal monthly phrase.
   const texts=[...byKey.values()],earlyTransition=/초(?:반|순|입)(?:이|을|이란)?\s*지(?:나면|나고|난\s*(?:뒤|후|다음)|나서)/u;
   const repetitive=texts.filter(t=>earlyTransition.test(t)).length>=4||
     monthly.filter(([,t])=>/초(?:반|순)(?:에|에서)는/u.test(t)).length>=6||
     monthly.filter(([,t])=>/절입\s*(?:전|뒤|후)/u.test(t)).length>=9;
   if(repetitive)soft('summary','annual_repeating_transition');
 }
 for(const k of ['summary','wealth','career','love'])if(byKey.has(k)){
   const t=byKey.get(k);
   if(!groundingSignal(t))soft(k,'annual_topic_grounding_unclear');
   if(!(op.test(t)&&caution.test(t)))soft(k,'annual_opportunity_caution_thin');
 }
 const wealth=byKey.get('wealth')??'';
 if(wealth&&(!/수입|매출|대가|보상|벌|수익|돈/u.test(wealth)||!/지출|저축|모으|비용|낭비|손실|남는|지키|보존/u.test(wealth)))soft('wealth','annual_earn_keep_thin');
 const love=byKey.get('love')??'';
 if(love&&(!/새로운|새 인연|만남|새로|먼저 알아/u.test(love)||!/기존|이미|가까운|연인|배우자|친구|가족/u.test(love)))soft('love','annual_new_existing_relation_thin');
 const closing=byKey.get('closing')??'';
 if(closing){
   const health=closing.split(/\n\s*\n/u)[0];
   if(!/활동|활기|생활|움직/u.test(health)||!/회복|휴식|부담|리듬|무리|평온|여유/u.test(health))soft('closing','annual_health_balance_thin');
 }
 return {hardIssues,reviewFlags};
}
export function assertAnnualR3Editorial(prepared,sections,options={}){
 const inspected=inspectAnnualR3Editorial(prepared,sections,options);
 if(inspected.hardIssues.length){
   const {hardIssues}=inspected;
   const code=hardIssues.some(x=>/medical|pressure|rank/.test(x.code))?'report_annual_closing_review':
     hardIssues.some(x=>/repeated|grounding_absent/.test(x.code))?'report_generic':'report_evidence_missing';
   throw Object.assign(new Error(code),{sectionKeys:[...new Set(hardIssues.map(x=>x.key))],issues:hardIssues});
 }
 return inspected;
}
