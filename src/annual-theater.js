import {annualHealthParts} from "./annual-health-parts.js";
import {annualFocusOf,annualTopicNames,isAnnualR5,stripAnnualR5CardNote} from "./annual-focus.js";
export const seasons = [
  {id:"spring", title:"싹이 트는 시간", label:"봄", mark:"I"},
  {id:"summer", title:"빛이 머무는 시간", label:"여름", mark:"II"},
  {id:"autumn", title:"무엇을 거둘까", label:"가을", mark:"III"},
  {id:"winter", title:"12월, 한 해를 정리하며", label:"겨울", mark:"IV"}
];
export const doors = [
  {id:"wealth", title:"올해, 돈을 어떻게 모을까?", label:"재물", mark:"01"},
  {id:"career", title:"지금 하는 일과 새 도전, 어디에 힘을 줄까?", label:"일과 도전", mark:"02"},
  {id:"love", title:"올해는 어떤 인연을 눈여겨볼까?", label:"인연", mark:"03"}
];
const clean = v => typeof v === "string" ? v.trim() : "";
const seasonMonths={summary:[1,2],spring:[3,4,5],summer:[6,7,8],autumn:[9,10,11],winter:[12]};
export function mentionedMonths(text,limit=2) {
  const ids=[];
  for(const m of text.matchAll(/(?<!\d)(1[0-2]|[1-9])(?:\s*([·,와과–~-])\s*(1[0-2]|[1-9]))?\s*월(?!간)/gu)){
    const a=Number(m[1]), b=m[3]&&Number(m[3]);
    if(b&&/[–~-]/u.test(m[2])){
      if(b>=a)for(let n=a;n<=b;n++)ids.push(n);
    }else{ids.push(a);if(b)ids.push(b);}
  }
  return [...new Set(ids)].slice(0,limit);
}
export function annualMonthPhase(year,month,asOf){
  const target=String(year)+"-"+String(month).padStart(2,"0"),current=asOf.slice(0,7);
  return target===current?"이번 달":target<current?"지난 달의 흐름":"다가오는 달";
}
export function annualTheaterProgram(result) {
  if(result?.type !== "annual" || !Number.isInteger(result.annualYear) ||
     result.annualYear < 2000 || result.annualYear > 2099 || !Array.isArray(result.report?.sections)) return null;
  const byId = new Map(result.report.sections.map(s=>[s?.key,s]));
  const parts=isAnnualR5(result)?annualHealthParts(byId.get("closing"),result.report.mode):null;
  if(parts){byId.set("health",parts.health);byId.set("closing",parts.closing);}
  // Optional souvenir sales copy belongs only on the separate offer screen, never narration or epilogue captions.
  const savedClosing=byId.get("closing");
  if(typeof savedClosing?.body==="string"){
    const body=stripAnnualR5CardNote(savedClosing.body);
    if(body!==savedClosing.body)byId.set("closing",{...savedClosing,body});
  }
  const asOf=/^\d{4}-\d{2}-\d{2}$/u.test(result.readingDate??"")?result.readingDate:new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul"}).format(new Date());
  const opening = {id:"summary", label:"프롤로그", title:result.annualYear+(asOf.slice(0,4)<String(result.annualYear)?"년을 준비하며":"년의 흐름을 살펴보며")};
  const closing = {id:"closing", label:"에필로그", title:result.annualYear+"년, 기억할 한 가지"};
  const read = chapter => {
    const s=byId.get(chapter.id);
    const full=clean(s?.body);
    if(!full)return null;
    const headline=clean(s?.headline);
    // Preserve sentences and stop at a real boundary, never in a quotation or clause.
    const first=full.split(/\n\s*\n/u)[0];
    const body=first.length<=300 && full.length>390 ? first : full;
    const picked=seasonMonths[chapter.id]??(doors.some(x=>x.id===chapter.id)?mentionedMonths([headline,first].filter(Boolean).join(" "),2):[]);
    const months=picked.flatMap(n=>{
      const source=byId.get("month"+n);
      return clean(source?.body)?[{id:n,title:result.annualYear+"년 "+n+"월",phase:annualMonthPhase(result.annualYear,n,asOf),body:clean(source.body)}]:[];
    });
    if(chapter.id==="winter"&&months.length)return {...chapter,title:result.annualYear+"년 "+chapter.title,headline:"",body:months[0].body,full:months[0].body,months};
    return {...chapter,title:chapter.id==="winter"?result.annualYear+"년 "+chapter.title:chapter.title,headline:headline===body?"":headline,body,full,months};
  };
  const script=[opening,...seasons,closing].map(read);
  const branches=(parts?[...doors,{id:"health",title:"어느 때에 속도를 늦추면 좋을까?",label:"건강운",mark:"04"}]:doors).map(read);
  if(!script[0]||!result.partial&&[...script,...branches].some(x=>!x))return null;
  return {year:result.annualYear,script,branches:branches.filter(Boolean),monthly:Object.keys(seasonMonths).flatMap(id=>seasonMonths[id]).flatMap(n=>{const src=byId.get("month"+n);return clean(src?.body)?[{id:n,title:result.annualYear+"년 "+n+"월",phase:annualMonthPhase(result.annualYear,n,asOf),body:clean(src.body)}]:[];}),partial:Boolean(result.partial),sample:result.report.mode==="demo"};
}

// The highlights and QR refer to the same saved report with all twelve months.
export function annualJourneyReady(result){
  if(!result||result.partial||result.failed)return false;
  const program=annualTheaterProgram(result);
  return Boolean(program&&program.monthly.length===12);
}

export function annualNarrationText(scene,focus="scene",month=null){
  if(!scene)return "";
  if(focus==="month"){
    const selected=scene.months?.find(item=>item.id===month);
    return selected?[selected.title+".",selected.body].join(" "):"";
  }
  if(focus==="more"){
    if(scene.full===scene.body)return "";
    // Read only new visible text, without repeating the first paragraph.
    return scene.full.startsWith(scene.body)?scene.full.slice(scene.body.length).trim():scene.full;
  }
  const headline=clean(scene.headline),body=clean(scene.body);
  return [headline&&(/[.!?。！？]$/u.test(headline)?headline:headline+"."),body].filter(Boolean).join(" ");
}
export function theaterMediaFor(scene,selectedMonth) {
  if(scene?.id==="summary"&&!selectedMonth)return "opening";
  if(scene?.id==="closing")return "closing";
  const available=(Array.isArray(scene?.months)?scene.months:[]).map(m=>m?.id)
    .filter(m=>Number.isInteger(m)&&m>=1&&m<=12);
  const month=available.includes(selectedMonth)?selectedMonth:scene?.id==="winter"&&available.includes(12)?12:null;
  return month?"m"+String(month).padStart(2,"0"):null;
}

// A single chronological path consumes the approved month-specific sections.
// Full text remains in the report and never substitutes for a different month.
export function annualTimeline(program){
  if(!program)return [];
  const months=new Map(program.monthly.map(m=>[m.id,m]));
  return [
    {...program.script[0],cue:"opening"},
    ...Array.from({length:12},(_,i)=>{
      const month=i+1,m=months.get(month);
      return m?{...m,id:"month"+month,cue:"m"+String(month).padStart(2,"0"),month,months:[m]}:null;
    }),
    null,program.script[5]
  ];
}
function annualVoicePrivacy(text,result){
  const names=[result?.displayName,...(result?.charts??[]).map(x=>x?.name)]
    .filter(x=>typeof x==="string").map(x=>x.trim()).filter(x=>x.length>=2);
  for(const name of [...new Set(names)].sort((a,b)=>b.length-a.length)){
    // Remove personal names from the voice payload; preserve Korean particles.
    text=text.split(name).join("고객");
  }
  return text;
}
function annualSpeakableSentences(text){
  return typeof Intl.Segmenter==="function"
    ?[...new Intl.Segmenter("ko",{granularity:"sentence"}).segment(text)].map(x=>x.segment.trim()).filter(Boolean)
    :text.match(/[^.!?。！？]+[.!?。！？]*/gu)?.map(x=>x.trim()).filter(Boolean)??[];
}
// Use only complete sentences from the saved report; never generate a new prediction.
const chartBasis=/사주|타고난|기운|오행|십성|일간|월지|일지|세운|입춘|절기|절입|계절의 힘/u;
const readingSignal=/기회|유리|성과|대가|호기|신중|부딪|조심|주의|갈등|경계|기대|부담|살필|살펴|조율|마찰|조정/u;
const firstTooLong="이 대목은 한 문장이 길어 줄이면 뜻이 달라질 수 있어요. 마지막 QR에서 원문 그대로 읽어 주세요.";
function annualEditorialCopy(text){
  const all=[...new Set(annualSpeakableSentences(text))];
  if(!all.length)return "";
  const budget=475,first=all[0];
  // Keep whole original sentences. If the first alone exceeds the voice envelope,
  // prefer a later self-contained chart sentence to an invented paraphrase or silence.
  if(first.length>650){
    const why=all.slice(1).find(x=>x.length<=650&&chartBasis.test(x));
    return why||(first.length<=700?first:"")||firstTooLong;
  }
  if(first.length>budget)return first;
  let chunks=[first],used=first.length;
  for(const item of all.slice(1)){
    if(used+item.length+1>budget)break;
    chunks.push(item);used+=item.length+1;
    if(chunks.length>=3&&chunks.some(x=>chartBasis.test(x))&&chunks.some(x=>readingSignal.test(x)))break;
    if(chunks.length>=5)break;
  }
  return chunks.join(" ");
}
// R5 only. Whole original sentences, shared by caption and voice; no paraphrase or new claim.
const r5OpeningBudget=620,r5TopicBudget=480,r5MonthBudget=420;
const r5Basis=/사주|원국|월운|일간|일지|일주|월지|월주|년지|년주|시지|시주|태어난|기운|십성/u;
const r5Condition=/(?:라면|다면|으면|하면|할 때|받을 때)/u;
function r5OpeningCopy(text,focus){
  const all=[...new Set(annualSpeakableSentences(text))],joined=all.join(" ");
  if(joined.length<=r5OpeningBudget)return joined;
  if(!focus)return annualEditorialCopy(text);
  const reason=month=>all.slice(1).find(s=>{
    const months=mentionedMonths(s,12);
    return months.length===1&&months[0]===month&&r5Basis.test(s);
  });
  const required=[all[0],reason(focus.tend.month),reason(focus.favorable.month)];
  if(required.some(s=>!s)||required.join(" ").length>r5OpeningBudget)return annualEditorialCopy(text);
  const kept=new Set(required);
  for(const s of [all.find(x=>r5Condition.test(x)),all.find(x=>/나를 나타내|일간/u.test(x)),...all]){
    if(s&&!kept.has(s)&&[...kept,s].join(" ").length<=r5OpeningBudget)kept.add(s);
  }
  return all.filter(s=>kept.has(s)).join(" ");
}
// Keep the favorable and the caution paragraph in proportion instead of dropping the second.
function r5BalancedCopy(text){
  const paragraphs=text.split(/\n\s*\n/u).map(p=>annualSpeakableSentences(p.trim())).filter(p=>p.length);
  const joined=paragraphs.map(p=>p.join(" ")).join(" ");
  if(joined.length<=r5TopicBudget)return joined;
  const share=Math.floor((r5TopicBudget-paragraphs.length+1)/paragraphs.length);
  const kept=paragraphs.map(p=>{
    let out="";
    for(const s of p){const next=out?out+" "+s:s;if(next.length>share)break;out=next;}
    return out;
  });
  return kept.every(Boolean)?kept.join(" "):"";
}
function annualR5Speech(result,scene){
  const focus=annualFocusOf(result);
  const text=annualVoicePrivacy(scene.full||scene.body||"",result).trim();
  if(scene.id==="fortunes")return text;
  if(scene.id==="summary")return r5OpeningCopy(text,focus);
  if(scene.id==="closing")return r5BalancedCopy(text)||annualEditorialCopy(text);
  if(scene.month){
    const whole=annualSpeakableSentences(text).join(" ");
    return focus&&[focus.favorable.month,focus.tend.month].includes(scene.month)&&whole.length<=r5MonthBudget?scene.title+". "+whole:"";
  }
  return ["wealth","career","love","health"].includes(scene.id)?r5BalancedCopy(text):"";
}
// R5: one or two original sentences per area, so all four fortunes are heard even when no door is chosen.
const r5FortuneBudget=520;
function annualR5FortuneScene(program){
  const leads=["wealth","career","love","health"].map(id=>{
    const full=program.branches.find(branch=>branch.id===id)?.full??"";
    const [lead="",second=""]=full.split(/\n\s*\n/u).map(p=>annualSpeakableSentences(p.trim())[0]??"");
    // Health is stored after its own label, so a lead that does not name its area gets the name here, once.
    const first=!lead||annualTopicNames[id].some(name=>lead.includes(name))?lead:annualTopicNames[id][0]+"을 보면, "+lead;
    return {first,both:second&&mentionedMonths(first,12).length<2?first+" "+second:first};
  });
  if(leads.some(lead=>!lead.first))return null;
  const body=["both","first"].map(kind=>leads.map(lead=>lead[kind]).join(" ")).find(text=>text.length<=r5FortuneBudget);
  // Reuses the existing recap cue; an R5 film never holds the legacy memory card at the same time.
  return body?{id:"fortunes",cue:"remember",label:"네 가지 운",title:program.year+"년, 네 가지 운을 한눈에",body,full:body}:null;
}
function reportMonthMentions(text,year,heading=false){
  const months=[];
  // A temporal adjunct may contain a pause comma; split only before an explicitly
  // new month or at sentence boundaries. Never split on comparative wording.
  const clauses=text.split(/[;.!?。！？\n]+|,\s*(?=(?:(?:양력|음력)\s*)?(?:\d{4}년\s*)?(?:1[0-2]|[1-9])\s*월)/u);
  for(const clause of clauses){
    const markers=[...clause.matchAll(/(19\d\d|20\d\d)\s*년|작년|지난해|지난\s*(?:연말|연초|봄|여름|가을|겨울)|예년|전년도?|지난\s*해|내년|다음\s*해|음력|전월|지난달|지난\s*(?=\d{1,2}\s*월)/gu)];
    if(markers.some(m=>!m[1]||Number(m[1])!==year))continue;
    const mentions=[...clause.matchAll(/(?<!\d)(1[0-2]|[1-9])(?:\s*([·와과–~-])\s*(1[0-2]|[1-9]))?\s*월(?!간)/gu)];
    if(mentions.length!==1||mentions[0][3])continue;
    const m=mentions[0],tail=clause.slice(m.index+m[0].length);
    // A month must be the stated topic/time/possessive qualifier, not the object
    // of an implicit comparison ("6월 대비", "6월보단", etc.).
    const explicitHeading=heading&&new RegExp("^\\s*(?:의\\s*)?(?:"+readingSignal.source+")","u").test(tail);
    const explicitTopic=/^\s*(?:(?:은|는|이|가|에(?:는)?|부터)\s+|(?:초순|초|중순|말)\s*(?:절입|절기|에는|은|는))/u.test(tail);
    if(!(explicitHeading||explicitTopic)||!readingSignal.test(tail))continue;
    if(/^\s*(?:에\s*비[해하]|의\s*기록)/u.test(tail))continue;
    const month=Number(m[1]);if(!months.includes(month))months.push(month);
  }
  return months;
}
function hasMonthlyGrounding(scene){
  return Boolean(scene&&annualSpeakableSentences(scene.body??"").some(sentence=>
    chartBasis.test(sentence)&&readingSignal.test(sentence)&&
    !mentionedMonths(sentence,12).some(month=>month!==scene.month)));
}
function priorityReportMonths(sections,full,year){
  // Prioritize explicit report claims only. A rejected comparator cannot nominate either month.
  const ranked=[];
  function collect(text,requireGrounding=false){
    for(const m of reportMonthMentions(text,year))if(full[m]&&!ranked.includes(m)&&(!requireGrounding||hasMonthlyGrounding(full[m])))ranked.push(m);
  }
  const close=sections.get("closing"),open=sections.get("summary");
  for(const sec of [close,open]){if(!sec)continue;
    collect(clean(sec.headline));
    const paragraphs=clean(sec.body).split(/\n\s*\n/u);
    for(const para of paragraphs.slice(0,sec===close?1:3)){
      const sentences=annualSpeakableSentences(para);
      if(sentences[0])collect(sentences[0]);
    }
  }
  // A separate topical claim may corroborate a month from that month's own
  // grounded reading; this never rescues a month from an excluded comparator.
  for(const key of ["wealth","career","love"]){
    if(ranked.length>=4)break;
    const sec=sections.get(key);if(!sec)continue;
    collect(clean(sec.headline),true);
    collect(annualSpeakableSentences(clean(sec.body))[0]??"",true);
  }
  return ranked.slice(0,4);
}
export function annualCinematicSpeech(result,scene,{compact=false}={}){
  if(!scene)return "";
  if(scene.id==="remember")return [scene.title+".",...scene.cards.map(card=>card.month+"월입니다. "+card.text)].join(" ");
  if(!compact&&isAnnualR5(result)){
    const r5=annualR5Speech(result,scene);
    if(r5)return r5;
  }
  if((scene.id==="summary"||scene.id==="closing")&&!compact)return annualEditorialCopy(annualVoicePrivacy(scene.full||scene.body||"",result).trim());
  const full=annualVoicePrivacy(scene.body??"",result).trim();
  const pieces=annualSpeakableSentences(full);
  const deep=Boolean(scene.month&&!compact);
  const cardLimit=deep?286:165;
  let body="",sentences=0;
  for(const piece of pieces){
    if(body&&(body.length+piece.length+1>cardLimit||(deep?sentences>=4:body.length>=85)))break;
    if(piece.length>320){if(!body&&piece.length<=630)body=piece;break;}
    body=body?body+" "+piece:piece;
    sentences++;
  }
  body ||= full.length<=320?full:"";
  if(!body)return "";
  return scene.month?scene.title+". "+body:body;
}

const groundedAction=/보세요|두세요|보면|정하|고르|물어|확인|적어|비교|살펴|점검|나눠|바꿔|말해|권하|시작|정리/u;
const decisionSetting=/ㄴ다면|는다면|다면|라면|면[, ]|때|경우|전에|보다/u;
const actionType=[
  /예산|비용|돈|지출|수입|금액|구매/u,
  /대화|연락|관계|상대|먼저 말|서로|함께|사람|약속/u,
  /제안|역할|일정|범위|역량|시간|일을|결과/u
];
function annualMemoryScene(result,scenes){
  const candidates=[];
  for(const scene of scenes){
    if(!scene?.month)continue;
    const spoken=annualCinematicSpeech(result,scene);
    const full=annualVoicePrivacy(scene.body??"",result).trim();
    const actionable=annualSpeakableSentences(full).filter(text=>text.length>=16&&text.length<=130&&groundedAction.test(text)
      &&!mentionedMonths(text,12).some(m=>m!==scene.month)&&!/[<>\[\]\p{Cf}]/u.test(text));
    const ranked=actionable.map((text,i)=>({text,i,score:(decisionSetting.test(text)?3:0)+(!spoken.includes(text)?2:0)+(/좋아요[.!?]$/u.test(text)?-1:0),
      type:actionType.findIndex(pattern=>pattern.test(text))}));
    ranked.sort((a,b)=>b.score-a.score||a.i-b.i);
    if(ranked.length)candidates.push({...ranked[0],month:scene.month});
  }
  candidates.sort((a,b)=>b.score-a.score||a.month-b.month);
  const first=candidates[0];
  if(!first)return null;
  const viable=candidates.slice(1).filter(card=>card.text!==first.text);
  viable.sort((a,b)=>Number(b.type>=0&&b.type!==first.type)-Number(a.type>=0&&a.type!==first.type)||b.score-a.score||Math.abs(b.month-first.month)-Math.abs(a.month-first.month));
  const cards=[first,viable[0]].filter(Boolean).sort((a,b)=>a.month-b.month);
  return {id:"remember",cue:"remember",label:"달력에 남길 한 장",title:result.annualYear+"년, 이 장면을 기억하세요",
    cards,body:cards.map(({month,text})=>month+"월. "+text).join(" ")};
}
/** The film highlights the report's own editorial months; the QR retains all twelve. */
export function annualHighlightTimeline(program,result){
  if(!program||program.partial)return [];
  const full=annualTimeline(program),selected=new Set();
  // R5: show exactly the calculated months the opening names. The closing carries the one recap, so no memory card repeats it.
  const focus=annualFocusOf(result);
  if(focus&&full[focus.favorable.month]&&full[focus.tend.month]){
    const focal=[[focus.favorable,"살릴 달"],[focus.tend,"챙길 달"]].sort((a,b)=>a[0].month-b[0].month)
      .map(([f,label])=>({...full[f.month],phase:label+" · "+annualTopicNames[f.topic][0]}));
    const fortunes=annualR5FortuneScene(program);
    return [full[0],...focal,...(fortunes?[fortunes]:[]),null,program.script[5]];
  }
  const sections=new Map((result?.report?.sections??[]).map(s=>[s.key,s]));
  // Only the openly labeled sample uses authored headings in place of chart evidence.
  const priority=program.sample && result?.report?.mode==="demo"
    ? seasons.flatMap(({id})=>{
        const month=mentionedMonths(clean(sections.get(id)?.headline),12)
          .find(m=>seasonMonths[id].includes(m)&&full[m]);
        return month?[month]:[];
      })
    : priorityReportMonths(sections,full,program.year);
  for(const m of priority)selected.add(m);
  if(!priority.length){
    // A single-month seasonal heading or lead can guide a grounded monthly
    // excerpt. Bare calendar labels cannot nominate a highlight.
    for(const season of seasons){
      const sec=sections.get(season.id),eligible=seasonMonths[season.id];
      const months=[...reportMonthMentions(clean(sec?.headline),program.year,true),
        ...reportMonthMentions(annualSpeakableSentences(clean(sec?.body))[0]??"",program.year)];
      const month=months.find(m=>eligible.includes(m)&&hasMonthlyGrounding(full[m]));
      if(month)selected.add(month);
    }
    for(const eligible of [[3,4,5],[6,7,8],[9,10,11],[1,2,12]]){
      if(eligible.some(m=>selected.has(m)))continue;
      const month=eligible.find(m=>hasMonthlyGrounding(full[m]));
      if(month)selected.add(month);
      if(selected.size>=3)break;
    }
  }
  const ordered=[...selected].sort((a,b)=>a-b);
  const highlights=ordered.map(m=>priority.length?full[m]:{...full[m],phase:"계절의 흐름 · "+full[m].phase});
  const memory=(isAnnualR5(result)?annualR5FortuneScene(program):null)??annualMemoryScene(result,highlights);
  return [full[0],...highlights,...(memory?[memory]:[]),null,program.script[5]];
}
