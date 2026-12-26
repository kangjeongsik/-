import {PREMIUM_FORK_PROMPT} from "./consultation-playback-timing.js";
import {chronicleChapters} from "./destiny-chronicle.js";
import {readingBlocks} from "./premium-chapter-state.js";
import {compactPremium} from "./premium-compact.js";
import {journeyDoors,journeyLocations,journeyOrder} from "./journey-world.js";
import {continuityMedia,explorerMedia,premiumCuts,premiumReadingStill} from "./journey-continuity.js";

const themes={
  summary:"#bc915b",strength:"#acac68",prosperity:"#d4aa52",
  bonds:"#bc747d",seasons:"#b98d61",turning:"#e5b675",
  present:"#9dadba",monthly:"#9b92c2",closing:"#ddbc83"
};
const programs={
  saju:[["summary","오늘의 기운","today"],["strength","오늘과 나의 오행","personality"],["prosperity","돈과 일","money","work","business"],["bonds","오늘 만나는 인연","love","people"],["closing","하루를 여는 열쇠","advice"]],
  tarot:[["summary","운명의 카드","summary"],["seasons","과거","past"],["present","현재","present"],["turning","미래","direction"],["strength","세 장이 잇는 이야기","connection"],["closing","카드가 남기는 질문","caution","advice"]],
  couple:[["summary","서로 다른 두 사람의 길","summary"],["strength","두 사람의 별과 오행","first","second","elements"],["turning","서로에게 끌리는 이유","attraction"],["present","마음을 전하는 방식","emotion","communication"],["bonds","조화와 갈등","strengths","conflict","recovery"],["seasons","함께 그리는 미래","story","marriage"],["closing","두 사람에게 전하는 말","advice"]],
  annual:[["summary","시간의 문","summary"],["strength","봄 · 시작과 성장","spring"],["prosperity","여름 · 활동과 도전","summer"],["seasons","가을 · 결실과 선택","autumn"],["present","겨울 · 정리와 준비","winter"],["bonds","한 해의 재물과 일, 인연","wealth","career","love"],["closing","기회와 주의할 흐름","closing"]]
};
// Tarot's three cards are already face-up when this consultation begins.
const discoveryClips={saju:"daily",couple:"couple",annual:"annual"};
const discoveryPosters={
  saju:"/fortune-art/lobby/saju.webp",couple:"/fortune-art/lobby/couple.webp",
};
const dailyArt={
  summary:"lobby/saju.webp",strength:"saju-oracle-poster.webp",prosperity:"topics/money.webp",
  bonds:"topics/reunion.webp",closing:"topics/career.webp",
};
const dailySectionArt={
  money:"topics/money.webp",work:"topics/work.webp",business:"topics/business.webp",
  love:"topics/reunion.webp",people:"topics/relationships.webp",
};
const coupleArt={
  summary:"lobby/couple.webp",strength:"couple.png",turning:"topics/love.webp",
  present:"topics/relationships.webp",bonds:"topics/reunion.webp",seasons:"topics/career.webp",
  closing:"topics/general.webp",
};
const experienceArt=(type,id,section)=>{
  if(type==="saju")return dailySectionArt[section]??dailyArt[id];
  if(type==="couple")return coupleArt[id];
  // The card face at the front of the stage is the only tarot card shown in a reading.
  if(type==="tarot")return id==="summary"||id==="strength"?"topics/general.webp":"cinematic/chamber.jpg";
};
const youthDaily=[
  ["summary","오늘의 흐름","today"],["prosperity","배움과 관심사","work","business"],
  ["bonds","친구와 마음 표현","people","love"],["closing","오늘의 작은 도전","advice"]
];

const sentenceBreak=new Intl.Segmenter("ko",{granularity:"sentence"});
const category={
  summary:"타고난 사주 · 기본 성향",blessings:"나의 성격·강점·단점",career:"사업운 · 직업운",wealth:"재물운 · 성공운",
  love:"애정운 · 배우자운",family:"가족과 인간관계",benefactors:"귀인운",past:"과거운",
  decade:"재물의 흐름 · 성취운 · 귀인운",annual:"올해 운세 · 내년 운세",monthly:"월별 운세",closing:"종합운 · 개운 방향"
};
const youthCategory={wealth:"재능과 자원 활용",career:"학업운 · 진로운",love:"친구운 · 마음 표현",benefactors:"협업 · 성장을 돕는 인연"};
const everydayCategories={summary:"나의 기본 모습",blessings:"나의 성격·강점·단점",benefactors:"나를 도와주는 사람",
  decade:"지금과 다음 시기의 변화",closing:"앞으로 이어갈 것"};
const laterCategories={
  young:{career:"진로 탐색 · 직업운"},mid:{career:"전문성 · 경력 전환"},
  mature:{career:"경험 활용 · 새로운 활동",closing:"삶의 전환 · 앞으로의 흐름"},
  older:{career:"배움 · 창작 · 경험 전수",love:"교류와 가까운 인연",closing:"배움과 교류 · 앞으로의 흐름"}
};
const normalized=text=>text.normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"");
function similar(first,second){
  if(first===second)return true;
  if(Math.min(first.length,second.length)<24||Math.min(first.length,second.length)/Math.max(first.length,second.length)<.84)return false;
  const grams=s=>new Set(Array.from({length:s.length-3},(_,i)=>s.slice(i,i+4)));
  const a=grams(first),b=grams(second);
  const intersection=[...a].filter(item=>b.has(item)).length;
  return intersection/(a.size+b.size-intersection)>.87;
}
// Sentence breaks produced by Intl can fall inside quotes or before the words
// that explain a quote. Treat the quote and that explanation as one spoken unit.
export function narrationUnits(body){
  const result=[];
  for(const block of readingBlocks(body??"")){
    let buffer="",depth=0;
    const lines=Array.from(sentenceBreak.segment(block.body),({segment})=>segment.replace(/\s+/gu," ").trim()).filter(Boolean);
    for(let i=0;i<lines.length;i++){
      const line=lines[i];
      buffer=buffer?buffer+" "+line:line;
      for(const char of line){
        if(/[“‘「『]/u.test(char))depth++;
        else if(/[”’」』]/u.test(char))depth=Math.max(0,depth-1);
        else if(char==='"')depth=depth?depth-1:depth+1;
      }
      const quoteContinues=/[”’」』"]$/u.test(line)&&/^(?:하고|라며|라고|라는|라면|라니|라던|면서|며)(?:\s|[가-힣])/u.test(lines[i+1]??"");
      if(!depth&&!quoteContinues){result.push(buffer);buffer="";}
    }
    // Do not speak text with an unclosed quote left by a broken source draft.
    if(buffer&&!depth)result.push(buffer);
  }
  return result;
}
// Opus-only full playback: page breaks are presentation, never editorial deletion.
// Preserve every sentence/word in order (normalizing whitespace only). Long sentences
// are divided at word boundaries, with no truncation or similarity-based omission.
export const opusTarotPageTarget=260;
export function opusTarotPages(body){
 const full=String(body??"").replace(/\s+/gu," ").trim();
 if(!full)return [];
 const words=full.split(" "),pages=[];
 // Prefer a real sentence boundary, but split only at whitespace that actually
 // exists in the original. Adjacent punctuation and quoted phrases stay intact.
 for(let start=0;start<words.length;){
  let end=start,size=0,lastSentence=-1;
  for(;end<words.length;end++){
   const next=Array.from(words[end]).length+(end>start?1:0);
   if(end>start&&size+next>opusTarotPageTarget)break;
   size+=next;
   if(/[.!?…]["'”’)]*$/u.test(words[end]))lastSentence=end+1;
  }
  if(end<words.length&&lastSentence>start)end=lastSentence;
  if(end===start)end=start+1;
  pages.push(words.slice(start,end).join(" "));start=end;
 }
 return pages;
}
function excerpts(body,limit,maxLength=170,used=[],completeQuotes=true){
  const sentences=completeQuotes?narrationUnits(body):readingBlocks(body??"").flatMap(({body})=>Array.from(sentenceBreak.segment(body),({segment})=>segment))
    .map(text=>text.replace(/\s+/gu," ").trim()).filter(Boolean);
  const pages=[];
  for(const line of sentences){
    const key=normalized(line);
    if(!key||used.some(other=>similar(key,other)))continue;
    const last=pages.at(-1);
    if(last&&last.length+line.length+1<=maxLength)pages[pages.length-1]=last+" "+line;
    else if(pages.length<limit)pages.push(line);
    else break;
    used.push(key);
  }
  return pages;
}
// The QR report is the source of truth. Only the stage projection is shortened.
const fiveMinutePremium=result=>result.type==="premium"&&result.report.filmEdition==="highlights-5m-v1"&&compactPremium(result);
function filmSentences(body,fallback,{limit=2,target=125}={}){
  const lines=narrationUnits(body);
  if(!lines.length)return narrationUnits(fallback)[0];
  if(lines[0].length>target){
    const backup=narrationUnits(fallback)[0];
    if(backup&&backup.length<lines[0].length)return backup;
  }
  // Never cut mid-sentence, and never skip a lead while keeping its dependent example.
  return [lines[0],...(limit>1&&lines[1]&&lines[0].length+lines[1].length+1<=target?[lines[1]]:[])].join(" ");
}
function shortChapterLead(body){
  const first=readingBlocks(body??"")[0]?.body;
  return excerpts(narrationUnits(first).slice(0,2).join(" "),1,140)[0];
}
function summitFinalLine(section){
  return narrationUnits(section.headline)[0]??narrationUnits(section.body)[0];
}
function threeParagraphPlayback(body,used,{brief=false,film=false,fallback}={}){
  const blocks=readingBlocks(body??"").map(block=>block.body.replace(/\s+/gu," ").trim());
  // Three authored paragraphs map to three scenes. Recover missed breaks at
  // complete-sentence boundaries; never add copy or mutate the QR report.
  const pieces=blocks.length>=3?blocks:narrationUnits(body);
  const count=Math.min(3,pieces.length);
  return Array.from({length:count},(_,i)=>{
    const paragraph=pieces.slice(Math.floor(i*pieces.length/count),Math.floor((i+1)*pieces.length/count)).join(" ");
    const short=paragraph.length>(brief?120:175)?excerpts(paragraph,1,brief?120:175)[0]:undefined;
    const visible=film?filmSentences(paragraph,i===0?fallback:null,{limit:1,target:100}):brief?(short??paragraph):short&&short.length>=90&&short.length>=paragraph.length*.52?short:paragraph;
    used.push(...narrationUnits(visible).map(normalized));
    return visible;
  });
}
const sentenceEnding=/[.!?…。！？](?:[”’"']+)?$/u;
function headingFirst(scene){
  if(!scene?.spokenPremiumHeadline||scene.clip||scene.fork||scene.finale||!scene.heading||
      scene.heading===scene.title)return [];
  // Give a bare headline a separate natural pause before a bridge or reading.
  const head=narrationUnits(scene.heading);
  return head.map(line=>sentenceEnding.test(line)?line:line+".");
}
export function sceneNarrationText(scene){
  const head=headingFirst(scene);
  const body=[scene?.bridge,scene?.text].filter(Boolean).flatMap(narrationUnits);
  const seen=new Set();
  const first=head.map(line=>{
    const key=normalized(line);
    // If the headline is already inside a complete spoken sentence, move the
    // whole sentence forward instead of repeating fragments or cutting context.
    return body.find(unit=>normalized(unit)===key)
      ??(key.length>=12?body.find(unit=>normalized(unit).includes(key)):null)??line;
  });
  return [...first,...body].filter(line=>{
    const key=normalized(line);
    if(!key||seen.has(key))return false;
    seen.add(key);return true;
  }).join(" ");
}
export function premiumFilmSceneMs(scene,script,{speed=1,voice=true}={}){
  const spoken=Array.from(script??"").length;
  const min=scene.facts?.length?10500:9000;
  return Math.max(min,(spoken/8.4*1000+1350)/Math.min(1.25,Math.max(.85,speed||1)))+
    (voice&&spoken?(scene.clock?3400:1100):0);
}
export function sceneDuration(scene,speed=1){
  const characters=Array.from(scene.text??"").length+(scene.facts??[]).reduce((sum,[,value])=>sum+Array.from(value??"").length*.55,0);
  const sentences=Array.from(sentenceBreak.segment(scene.text??"")).length;
  return Math.max(10,(characters/7.5+2.5+sentences*.5+(scene.facts?.length??0)*1.2)/Math.min(1.5,Math.max(.65,speed||1)))*1000;
}

const timestamp=value=>value?Date.parse(value.replace(" ","T")+"+09:00"):NaN;
const day=value=>value?.slice(0,10);
const range=period=>period?.starts&&period?.endsAt?`${day(period.starts)} ~ ${day(period.endsAt)}`:undefined;

function timedReading(section){
  const blocks=readingBlocks(section?.body??"");
  const topic=section?.headline??blocks.find(block=>block.heading)?.heading;
  const used=topic?[normalized(topic)]:[];
  const lines=excerpts(section?.body,4,1,used);
  if(!lines.length)return topic?{topic}:{};
  const flow=lines[0];
  const next=lines[1];
  const advice=next&&next.length<=110&&/(?:보세요|좋습니다|도움|권합니다|준비|살펴|조언)/u.test(next)?next:undefined;
  return {topic,flow:[flow,next&&!advice&&flow.length+next.length<=215?next:null].filter(Boolean).join(" "),advice};
}

function corridorReading(section){
  const first=readingBlocks(section?.body??"")[0]?.body;
  const topic=section?.headline;
  const [flow,advice]=narrationUnits(first).filter(line=>!topic||normalized(line)!==normalized(topic)).slice(0,2);
  return flow?{topic,flow,advice}:timedReading(section);
}
function timedSpeech(focus,plainLanguage){
  const {topic,flow,advice}=focus;
  const opening=plainLanguage&&topic&&!/[.!?。！？…][”’」』"]?$/u.test(topic.trim())?topic.trim()+".":topic;
  return [opening,flow,advice].filter(Boolean).join(" ");
}

export function timingScenes(result,id){
  const {timing,report}=result;
  const period=timing?.periods??[];
  const active=period.find(item=>item.key===timing?.current);
  const next=period.find(item=>item.key===timing?.next);
  const year=Number(result.readingDate?.slice(0,4));
  const readingAt=timestamp(result.readingDate&&`${result.readingDate} ${timing?.referenceTime??"00:00:00"}`);
  const progress=active?(readingAt-timestamp(active.starts))/(timestamp(active.endsAt)-timestamp(active.starts)):NaN;
  const section=key=>{
    const note=report.timingNotes?.[key];
    return note??report.sections.find(item=>item.key===key);
  };
  if(id==="seasons"){
    const past=period.filter(item=>timestamp(item.endsAt)<=readingAt).at(-1);
    return past?[{key:"past-daeun",category:"지나온 대운",facts:[[past.ganZhi,range(past)]]}]:[];
  }
  if(id==="turning"){
    const horizon=result.focusYears&&result.readingDate?Number(result.readingDate.slice(0,4))+result.focusYears:Infinity;
    const compact=result.type==="premium"&&compactPremium(result);
    const read=compact?corridorReading:timedReading;
    const later=next?.starts&&Number(next.starts.slice(0,4))>horizon;
    const focus=later&&!report.timingNotes?.[next?.key]?{flow:"먼 시기의 자세한 흐름은 운명서에서 만나보실 수 있습니다."}:read(section(next?.key));
    const transition=next?.starts?[{key:"turning-clock",category:"새로운 대운의 시작",timeReading:focus,
      text:timedSpeech(focus,report.plainLanguage),clock:{
        year:next.starts.slice(0,4),age:next.fullAgeAtStart,current:active?.ganZhi,next:next.ganZhi,...(range(next)?{range:range(next)}:{})
      }}]:[];
    const remaining=(timing?.years??[]).filter(item=>item.year>=year&&section(item.key));
    const boundary=remaining.find(item=>item.year===Number(next?.starts?.slice(0,4))&&item.year<=horizon);
    const wealthKeys=new Set((timing?.candidates?.wealth??[]).map(candidate=>candidate.key));
    const wealthYear=compact?(timing?.candidates?.wealth??[]).map(candidate=>remaining.find(item=>item.key===candidate.key&&item.year<=horizon)).find(Boolean):undefined;
    const nextWealthYear=wealthYear&&(timing?.years??[]).find(item=>item.year===wealthYear.year+1&&item.year<=horizon&&wealthKeys.has(item.key));
    const wealthLabel=wealthYear&&(nextWealthYear?wealthYear.year+"~"+nextWealthYear.year+"년":wealthYear.year+"년");
    const items=[...new Set([...remaining.slice(0,3),...(boundary?[boundary]:[]),...(wealthYear?[wealthYear]:[])])];
    if(compact&&items.length>4)items.splice(items.findLastIndex(item=>item!==boundary&&item!==wealthYear&&item!==remaining[0]),1);
    const years=(compact?items.sort((a,b)=>a.year-b.year):items).map(item=>{
      let focus=read(section(item.key));
      if(item===wealthYear&&wealthLabel&&!["child","teen"].includes(result.lifeStage)){
        focus={...focus,topic:wealthLabel+"은 재물운이 눈에 띄게 들어오는 시기로 읽혀요.",
          ...(focus.flow?{flow:"이 시기에는 이렇게 해보세요. "+focus.flow}:{})};
      }
      return {key:`corridor-${item.key}`,year:item.year,category:item.year===year?"올해의 흐름":item===boundary?"대운이 바뀌는 해":item===wealthYear?"재물에서 눈여겨볼 해":"다가올 해의 흐름",
        boundary:item===boundary&&day(next.starts),timeReading:focus,
        text:timedSpeech(focus,report.plainLanguage),heading:item.interaction.ganZhi};
    });
    const facts=Object.entries({wealth:"재물",career:"일과 성취",relationship:"인연"}).flatMap(([kind,label])=>{
      const candidate=timing?.candidates?.[kind]?.find(entry=>Number(entry.starts.slice(0,4))<=horizon);
      if(!candidate)return [];
      const from=candidate.starts.slice(0,4),to=candidate.endsAt.slice(0,4);
      return [[label,from===to?from+"년":from+"–"+to+"년"]];
    });
    return [...years,...transition,...(facts.length?[{key:"focus-periods",heading:"분야별로 눈여겨볼 때",facts}]:[])];
  }
  if(id==="present"){
    const currentNote=section(active?.key);
    const compactCurrent=result.type==="premium"&&compactPremium(result);
    const currentText=compactCurrent?[]:excerpts(currentNote?.body,12,1);
    const compactLead=compactCurrent?shortChapterLead(currentNote?.body):undefined;
    const legacyLead=currentText.find(line=>/(?:지금|현재|남은|앞으로)/u.test(line))??currentText[0];
    return active?.starts?[{key:"current-daeun",year:Number.isFinite(year)?year:undefined,category:"현재 대운 속 나의 위치",heading:active.ganZhi,
      period:{range:range(active),remaining:active.endsAt?.slice(0,16),progress:Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):null},
      text:compactCurrent?(compactLead??currentNote?.headline):legacyLead}]:[];
  }
  return [];
}

const journeyBridges={
  strength:"탄생의 기운을 살폈습니다. 이제 그 기운이 이루는 오행의 균형을 만나봅니다.",
  seasons:"기운의 균형을 단서로, 지나온 시간의 흐름을 돌아봅니다.",
  present:"지나온 흐름을 떠올리며, 지금 어느 대운에 서 있는지 살펴봅니다.",
  prosperity:"지금의 흐름 속에서 재물을 모으고 쓰는 성향을 살펴봅니다.",
  career:"이번에는 일에서 힘을 쓰는 방식과 선택의 방향을 살펴봅니다.",
  bonds:"일과 생활의 선택에 이어, 가까운 관계에서 드러나는 마음의 방향을 살펴봅니다.",
  turning:"재물과 일, 인연의 단서를 모아 지금부터 이어질 시간의 흐름을 살펴봅니다.",
  closing:"다가오는 변화의 단서를 바탕으로, 지금 준비할 방향을 정리합니다."
};

// Keep the setup and both voices. Only narration is condensed, never the QR text.
function coupleHighlights(selected,lastWord){
  return selected.filter(({key})=>
    !(key==="strengths"&&selected.some(item=>item.key==="conflict"))&&
    !(key==="story"&&lastWord&&selected.some(item=>item.key==="marriage"))
  ).map(section=>{
    const paragraphs=section.body.trim().split(/\n\s*\n/u);
    if(section.key==="story"&&lastWord)return {...section,body:paragraphs[0]};
    if(section.body.length<=170||paragraphs.length!==2)return section;
    if(["summary","elements","marriage"].includes(section.key))return section;
    const highlights=paragraphs.flatMap((paragraph,i)=>{
      const lines=narrationUnits(paragraph);
      if(i===1&&["first","second"].includes(section.key))return lines;
      // Never remove the setup for a later line of dialogue.
      const lastQuote=lines.findLastIndex(line=>/[“‘「『"]|출생 시각|태어난 (시각|날)|미확정/u.test(line));
      return lines.slice(0,Math.max(1,lastQuote+1));
    });
    return {...section,body:highlights.join(" ")};
  });
}


// Only the known participant labels are replaced in the shared spoken scenes.
// The report and certificate themselves keep their original personalized text.
// Unmatched names, dates, contact details and other private patterns still fail
// the server's existing exact-script privacy check.
const coupleFold=value=>String(value??"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const coupleEscape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
export function privateCoupleSpokenScenes(scenes,names){
 const values=Array.isArray(names)?names.map(n=>typeof n==="string"?n.trim():""):[];
 const privateNames=values.map(coupleFold).filter(x=>x.length>=2);
 const alternatives=[["첫 번째 분","먼저 소개한 분","한쪽 분"],["두 번째 분","다음에 소개한 분","다른 쪽 분"]];
 const labels=alternatives.map(list=>list.find(label=>!privateNames.some(n=>coupleFold(label).includes(n))));
 const entries=values.flatMap((name,i)=>name&&coupleFold(name).length>=2&&labels[i]?[{name,label:labels[i]}]:[])
   .sort((x,y)=>y.name.length-x.name.length);
 if(!entries.length)return scenes;
 const byName=new Map();
 for(const entry of entries)byName.set(entry.name,byName.has(entry.name)?"상대방":entry.label);
 // Match exact labels at a word boundary, allowing Korean honorifics and
 // grammatical suffixes. Never guess that an unrelated word is a name.
 const patterns=[...byName.keys()].map(coupleEscape).join("|");
 const expression=new RegExp("(?<![\\p{L}\\p{N}])("+patterns+")(?:\\s*(?:님|씨))?(?=$|[^\\p{L}\\p{N}]|(?:께서는|에게는|에게|에서는|에서|으로|께서|은|는|이|가|을|를|의|에|께|와|과|도|만|보다|처럼|부터|까지|로|랑)(?:는|도|만)?(?=$|[^\\p{L}\\p{N}]))","gu");
 const clean=value=>{
   if(typeof value!=="string")return value;
   const adjusted=new RegExp("(?<![\\p{L}\\p{N}])("+patterns+")(?:\\s*(?:님|씨))?(는|가|를|와|로|랑)(?=$|[^\\p{L}\\p{N}])","gu");
   const particles={는:"은",가:"이",를:"을",와:"과",로:"으로",랑:"이랑"};
   // Use one combined matcher with the optional particle so replacement labels
   // are never fed back through a second name matcher.
   const composite=new RegExp(adjusted.source+"|"+expression.source,"gu");
   return value.replace(composite,(_match,withParticle,particle,name)=>withParticle?byName.get(withParticle)+particles[particle]:byName.get(name));
 };
 return scenes.map(scene=>{
  if(!scene||scene.clip||scene.finale)return scene;
  const next={...scene};
  for(const key of ["text","bridge","heading","title"])if(typeof next[key]==="string")next[key]=clean(next[key]);
  return next;
 });
}

export function consultationScenes(result,firstDoor){
  const {type,report}=result;
  const premium=type==="premium";
  const shortFilm=fiveMinutePremium(result);
  const dialogue=type==="couple"&&report.editorialVersion==="couple-dialogue-v1";
  const story=dialogue?report.sections.find(section=>section.key==="story")?.body?.trim().split(/\n\s*\n/u):null;
  const ending=story?.length>1?narrationUnits(story.at(-1)).join(" "):"";
  const lastWord=ending.length<=170?ending:"";
  const completeQuotes=dialogue||["premium","saju","annual"].includes(type);
  const photo=type==="face"||type==="palm";
  const youth=["child","teen"].includes(result.lifeStage);
  const adaptedCategories=youth?youthCategory:(Object.hasOwn(laterCategories,result.lifeStage)?laterCategories[result.lifeStage]:{});
  const actor=premium?explorerMedia(result.charts?.[0]?.gender):null;
  const liveTarot=type==="tarot"&&report.editorialVersion==="card-answers-v3-live";
  const previewTarot=type==="tarot"&&report.editorialVersion==="card-answers-v3-preview";
  const fullOpusTarot=liveTarot&&report.qrAlternativesVersion==="all-three-v1";
  const expandedTarot=liveTarot||previewTarot||type==="tarot"&&report.editorialVersion==="card-answers-v2";
  const chapters=premium?journeyOrder(firstDoor).map(id=>id==="career"?{id,sections:["career"],art:"reveal/major-7.webp"}:
    id==="prosperity"?{...chronicleChapters.find(chapter=>chapter.id===id),sections:["wealth"]}:
    chronicleChapters.find(chapter=>chapter.id===id)):
    (type==="saju"&&youth?youthDaily:photo?[["summary",type==="face"?"관상의 신전":"손금의 회랑",
      ...report.sections.map(({key})=>key)]]:programs[type]??report.sections.map(({key,title})=>["summary",title,key]))
      .map(([theme,title,...sections],i)=>({id:theme,title:previewTarot&&theme==="closing"?"세 문을 고르는 기준":title,sections,index:i}));
  const used=new Set();
  const shown=[];
  const groups=chapters.map(({id,title,sections,art,index},chapter)=>{
    const color=themes[id]??themes.summary;
    const location=premium?journeyLocations[id]:null;
    const base={color,theme:id,art:art??experienceArt(type,id)??`lobby/${["annual","face","palm"].includes(type)?"premium":type}.webp`,title:location??title,chapter};
    const selected=sections.flatMap(key=>report.sections.filter(section=>section.key===key));
    selected.forEach(section=>used.add(section.key));
    if(photo&&selected.length){
      return {id,base,available:true,opening:[{...base,key:"photo-observations",
        text:report.mode==="demo"?"관찰 결과가 표시되는 화면입니다.":"촬영에서 확인한 특징과 전통문화의 해설을 함께 살펴보세요.",
        facts:selected.map(({title,body})=>[title,body])}]};
    }
    const card=type==="tarot"&&index>=1&&index<=3?result.cards?.[index-1]:null;
    const focused=dialogue?coupleHighlights(selected,lastWord):premium&&id==="present"?[]:
      premium&&id==="bonds"?selected.filter(section=>section.key==="love"||section.key==="benefactors"):selected;
    const opening=focused.slice(0,premium&&id!=="bonds"?1:type==="annual"||type==="couple"?3:2).flatMap(section=>(
      fullOpusTarot?opusTarotPages(section.body):expandedTarot&&/^(past|present|direction)$/u.test(section.key)
        ?readingBlocks(section.body).flatMap(({body})=>excerpts(body,Infinity,160,[],false))
        :premium&&compactPremium(result)&&((id==="summary"&&section.key==="summary")||(id==="strength"&&section.key==="blessings")||(id==="seasons"&&section.key==="past"))
          ?threeParagraphPlayback(section.body,shown,{brief:id==="strength"||id==="seasons",film:shortFilm,fallback:section.headline})
          :premium&&compactPremium(result)&&id==="closing"&&section.key==="closing"
              ?[summitFinalLine(section)].filter(Boolean)
              :premium&&compactPremium(result)&&["prosperity","career","bonds"].includes(id)
              ?[shortFilm?filmSentences(readingBlocks(section.body)[0]?.body,section.headline):shortChapterLead(section.body)].filter(Boolean)
              :excerpts(section.body,premium?1:2,type==="saju"?94:premium?(section.key==="love"?275:id==="present"?85:125):170,shown,completeQuotes))
      .map((text,j)=>({...base,art:experienceArt(type,id,section.key)??base.art,key:`${section.key}-${j}`,category:premium?adaptedCategories[section.key]??category[section.key]:undefined,
        heading:!(premium&&id==="closing"&&compactPremium(result))&&j===0&&section.headline&&!normalized(text).includes(normalized(section.headline))&&!text.startsWith(title)?section.headline:undefined,text,
        ...(premium&&id!=="closing"&&j===0?{spokenPremiumHeadline:true}:{}),
        ...(card?{card}:{}),
        ...(expandedTarot&&card?{tarotExpandedBeat:true}:{}),
        ...(liveTarot&&section.key==="caution"?{title:"헷갈리기 쉬운 신호"}:liveTarot&&section.key==="advice"?{title:"나에게 맞는 길을 고르는 법"}:{})})));
    if(type==="saju"&&selected.length>1&&opening[0]){
      opening[0].facts=selected.slice(1).map(section=>[section.title,excerpts(section.body,1,62)[0]]);
    }
    if(premium&&youth&&id==="prosperity"&&opening[0]&&result.talentFocus?.length){
      opening[0].category="재능 발견 · 잠재력";
      opening[0].facts=result.talentFocus;
    }
    const chart=result.charts?.[0];
    if(opening.length&&premium&&id==="summary"&&chart?.pillars)opening[0].pillars=chart.pillars;
    if(opening.length&&premium&&id==="strength"&&chart?.counts)opening[0].elements=chart.counts;
    if(opening.length&&type==="saju"&&id==="strength"&&chart?.counts)opening[0].elements=chart.counts;
    if(opening.length&&type==="annual"&&id==="summary")opening[0].heading=`${result.annualYear}년의 사계절`;
    return {id,base,opening,available:selected.length>0};
  });
  if(!premium){
    const remaining=report.sections.filter(({key})=>!used.has(key));
    for(const group of groups.filter(group=>!group.opening.length)){
      const section=remaining.shift();
      const text=excerpts(section?.body,1,170,[],completeQuotes)[0];
      if(text)group.opening.push({...group.base,key:section.key,heading:section.headline??section.title,text});
    }
  }
  const scenes=[];
  if(discoveryClips[type])scenes.push({key:"universe-opening",clip:"universe/"+discoveryClips[type],phase:"arrival",
    title:groups[0].base.title,art:groups[0].base.art,poster:discoveryPosters[type]});
  for(const {id,base,opening,available} of groups){
    if(result.partial&&!available)break;
    const cuts=premium?premiumCuts(id,actor):[];
    if(cuts.length){
      const door=journeyDoors.find(door=>door.id===id);
      if(door&&(!firstDoor?door.id==="prosperity":firstDoor===door.id)){
        scenes.push({...base,key:`travel-${id}`,clip:actor.paths[id],phase:"travel",cue:"footsteps",poster:actor.portrait});
      }
      scenes.push(...cuts.map((cut,index)=>({...base,...cut,key:index===0?`arrival-${id}`:`cut-${cut.name}`})));
    }
    const secondaryHeld=!["saju","tarot","couple"].includes(type)?{seasons:"lake",prosperity:"treasure",career:"palace-inside",bonds:"red-thread",closing:"clouds"}[id]:null;
    const holdImage=premium?premiumReadingStill(id,actor):secondaryHeld?continuityMedia+secondaryHeld+"-hold.jpg":null;
    const entry=scenes.length;
    scenes.push(...opening.filter(scene=>!shortFilm||id!=="turning").map(scene=>holdImage?{...scene,still:holdImage}:scene));
    if(premium){
      const timingCategory={seasons:"이전 · 현재 · 다음 대운",turning:"재물운 · 성취운 · 인연운",present:"올해 운세 · 내년 운세"};
      let timing=timingScenes(result,id);
      if(shortFilm){
        if(id==="turning"){
          const annuals=timing.filter(item=>item.key.startsWith("corridor-"));
          const wealth=annuals.find(item=>item.timeReading?.topic?.includes("재물운이 눈에 띄게"));
          const chosen=new Set([annuals[0],wealth??annuals.find(item=>item.boundary)??annuals[1]].filter(Boolean));
          timing=timing.filter(item=>chosen.has(item)||item.clock);
        }
        timing=timing.map(item=>{
          if(!item.text)return item;
          const focus=item.timeReading;
          if(!focus)return {...item,text:filmSentences(item.text,item.heading,{target:125})};
          // Keep the computed window and the actual next move, not both a long
          // heading and a second introduction from the full written report.
          const lead=focus.topic&&(!/[.!?。]$/u.test(focus.topic)?focus.topic+".":focus.topic);
          const action=filmSentences([focus.flow,focus.advice].filter(Boolean).join(" "),null,
            {limit:focus.flow?.startsWith("이 시기에는 이렇게 해보세요.")?2:1,target:140});
          const text=sceneNarrationText({bridge:lead,text:action});
          // Separate the visible action from interpretation without changing the spoken excerpt.
          const actionParts=narrationUnits(action);
          const isAdvice=line=>/(?:보세요|좋습니다|도움|권합니다|준비|살펴|조언|해보세요|해야\s*해요|챙기세요)/u.test(line);
          const actionIndex=actionParts.findIndex(line=>isAdvice(line)||
            (focus.advice&&normalized(focus.advice)===normalized(line)));
          const flow=actionIndex<0?action:actionParts.slice(0,actionIndex).join(" ");
          const advice=actionIndex<0?undefined:actionParts.slice(actionIndex).join(" ");
          return {...item,text,timeReading:{topic:focus.topic,flow,advice}};
        });
      }
      if(id==="seasons"&&compactPremium(result)&&opening.length){
        const readingAt=timestamp(result.readingDate&&`${result.readingDate} ${result.timing?.referenceTime??"00:00:00"}`);
        const past=(result.timing?.periods??[]).filter(item=>range(item)&&timestamp(item.endsAt)<=readingAt).slice(-2);
        opening.forEach((_,index)=>{
          const subject=["그때의 나","달라진 나","지금까지 이어진 힘"][index];
          const window=index===0?past[0]:index===1?past[1]:undefined;
          scenes[entry+index]={...scenes[entry+index],category:subject,
            ...(window?{facts:[["지나온 시기",range(window)]]}:{})};
        });
      }else if(id==="seasons"&&scenes[entry]&&timing[0])scenes[entry]={...scenes[entry],facts:timing[0].facts};
      else scenes.push(...timing.map(scene=>({...base,category:timingCategory[id],...scene})));
      if(!shortFilm&&journeyBridges[id]&&scenes[entry])scenes[entry]={...scenes[entry],bridge:journeyBridges[id]};
      if(id==="present")scenes.push({...base,key:"fork",fork:true,poster:actor.portrait,category:PREMIUM_FORK_PROMPT});
    }
  }
  if(!result.partial){
    if(expandedTarot&&Array.isArray(report.tarotEndings)&&report.tarotEndings.length===3){
      scenes.push({key:"tarot-doors",title:"선택의 갈림길",theme:"closing",color:"#ddbc83",art:"lobby/tarot.webp",tarotDoors:true});
      if(liveTarot||previewTarot){
        const lines=key=>narrationUnits(report.sections.find(section=>section.key===key)?.body);
        const synthesis=lines("connection"),present=lines("present");
        const practical=text=>/(?:세요|십시오)[.!?]?$/u.test(text);
        const oneLine=synthesis.findLast(practical)??present.findLast(practical)
          ??synthesis.at(-1)??present.at(-1)??lines("summary")[0]??"세 카드에서 가장 마음에 남은 조언 하나를 오늘 작은 행동으로 옮겨 보세요.";
        scenes.push({key:"tarot-key-advice",title:"세 카드의 핵심 조언",theme:"closing",color:"#ddbc83",
          art:"lobby/tarot.webp",text:oneLine,tarotNoChoice:true,tarotExpandedBeat:true});
      }
    }
    if(type==="couple"&&!result.partial&&typeof report.coupleClosingLine==="string"&&report.coupleClosingLine.trim()&&report.sections.some(section=>section.key==="advice")){
      const closing=groups.find(group=>group.id==="closing");
      if(closing)scenes.push({...closing.base,key:"couple-last-word",text:lastWord||report.coupleClosingLine});
    }
    if(premium)scenes.push(...premiumCuts("final",actor).map((cut,index)=>({
      key:index?"cut-book-lights":"arrival-final",title:"운명의 서",...cut,art:"lobby/premium.webp"
    })));
    scenes.push({key:"final",title:premium?"운명의 서":"당신의 이야기는 계속됩니다.",
    text:premium?"당신이 걸어온 길, 그리고 앞으로 걸어갈 길. 오늘의 모든 이야기를 이곳에 담았습니다.":undefined,
    heading:result.certificate?.names?.join(" · ")||(result.displayName?`${result.displayName}님의 ${premium?"운명 연대기":"이야기"}`:premium?"나의 운명 연대기":undefined),
    finale:true,still:premium?continuityMedia+"book-lights-hold.jpg":undefined,color:"#e1b974",
     art:({saju:"topics/study.webp",tarot:"topics/general.webp",couple:"topics/love.webp"})[type]??`lobby/${["annual","face","palm"].includes(type)?"premium":type}.webp`});
  }
  if(shortFilm)for(const scene of scenes){
    if(scene.clip)scene.previewLimitMs=4000;
    else if(!scene.fork&&!scene.finale)scene.fiveMinute=true;
  }
  if(type==="couple")return privateCoupleSpokenScenes(scenes,result.certificate?.names);
  if(!premium||!report.plainLanguage)return scenes;
  return scenes.map(scene=>{
    const {pillars,elements,...view}=scene;
    const section=report.sections.find(s=>scene.key?.startsWith(s.key+"-"));
    if(section&&everydayCategories[section.key])view.category=everydayCategories[section.key];
    if(view.text?.trim())delete view.bridge;
    if(view.key?.startsWith("past-")&&view.text)view.text=view.text.replace(/^(\d{4})-(\d{2})-(\d{2})(?=\s|부터|무렵|쯤)/u,(_,y,m,d)=>y+"년 "+Number(m)+"월 "+Number(d)+"일"); // Plain-language speech starts with the reading itself.
    if(view.bridge&&view.theme==="strength")view.bridge="이제 어떤 상황에서 당신의 장점이 더 잘 드러나는지 살펴봅니다.";
    if(view.bridge&&view.theme==="present")view.bridge="지나온 시간을 떠올리며, 지금 가장 눈여겨볼 변화를 살펴봅니다.";
    if(view.key==="seasons-0"||view.category==="이전 · 현재 · 다음 대운")view.category="지나온 때와 앞으로의 변화";
    if(view.key==="current-daeun"){view.category="지금의 흐름";delete view.heading;}
    if(view.key==="turning-clock"){view.category="다음 시기의 시작";if(view.clock){
      const {current,next,...simple}=view.clock;view.clock={...simple,plainLanguage:true};
    }}
    if(view.key?.startsWith("corridor-")){
      if(view.category==="대운이 바뀌는 해")view.category="흐름이 바뀌는 해";
      delete view.heading;
    }
    // The overview card imported a bare calendar code as its first column.
    if(view.facts&&view.phase===undefined&&scene.facts===view.facts&&
      scene.theme==="seasons"&&view.facts.length===1)view.facts=view.facts.map(([,dates])=>["지나온 시기",dates]);
    return view;
  });
}
