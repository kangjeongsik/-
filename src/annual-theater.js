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
  const branches=doors.map(read);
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
export function annualCinematicSpeech(result,scene,{compact=false}={}){
  if(!scene)return "";
  if(scene.id==="remember")return [scene.title+".",...scene.cards.map(card=>card.month+"월입니다. "+card.text)].join(" ");
  const full=annualVoicePrivacy(scene.body??"",result).trim();
  const pieces=annualSpeakableSentences(full);
  const deep=Boolean(scene.month&&!compact);
  const cardLimit=deep?286:165;
  let body="",sentences=0;
  for(const piece of pieces){
    if(body&&(body.length+piece.length+1>cardLimit||(deep?sentences>=4:body.length>=85)))break;
    if(piece.length>320)break;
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
  const sections=new Map((result?.report?.sections??[]).map(s=>[s.key,s]));
  for(const season of seasons){
    const section=sections.get(season.id),eligible=seasonMonths[season.id];
    const titleMonths=mentionedMonths(clean(section?.headline),12);
    const lead=clean(section?.body).split(/(?<=[.!?。！？])\s+|\n/u)[0]??"";
    const leadMonths=mentionedMonths(lead,12);
    const anyMonths=mentionedMonths(clean(section?.body),12);
    const id=[...titleMonths,...leadMonths,...anyMonths].find(m=>eligible.includes(m)&&full[m]);
    if(id)selected.add(id);
  }
  // A report can emphasize only seasonal themes, without naming a month in headings.
  // In that case prefer the month's own actionable editorial text, one per season.
  if(selected.size<3){
    for(const eligible of [[3,4,5],[6,7,8],[9,10,11],[1,2,12]]){
      if(eligible.some(m=>selected.has(m)))continue;
      const options=eligible.filter(m=>full[m]);
      const action=m=>/시작|도전|제안|전해|기회|조심|점검|유리|정리/u.test(full[m].body)?1:0;
      options.sort((a,b)=>action(b)-action(a));
      if(options.length)selected.add(options[0]);
      if(selected.size>=3)break;
    }
  }
  const ordered=[...selected].sort((a,b)=>a-b);
  const highlights=ordered.map(m=>full[m]);
  const memory=annualMemoryScene(result,highlights);
  return [full[0],...highlights,...(memory?[memory]:[]),null,program.script[5]];
}
