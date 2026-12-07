export const seasons = [
  {id:"spring", title:"싹이 트는 시간", label:"봄", mark:"I"},
  {id:"summer", title:"빛이 머무는 시간", label:"여름", mark:"II"},
  {id:"autumn", title:"무엇을 거둘까", label:"가을", mark:"III"},
  {id:"winter", title:"다음 해를 준비하며", label:"겨울", mark:"IV"}
];
export const doors = [
  {id:"wealth", title:"올해, 돈을 어떻게 모을까?", label:"재물", mark:"01"},
  {id:"career", title:"지금 하는 일과 새 도전, 어디에 힘을 줄까?", label:"일과 도전", mark:"02"},
  {id:"love", title:"올해는 어떤 인연을 눈여겨볼까?", label:"인연", mark:"03"}
];
const clean = v => typeof v === "string" ? v.trim() : "";
const seasonMonths={spring:[3,4,5],summer:[6,7,8],autumn:[9,10,11],winter:[1,2,12]};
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
export function annualTheaterProgram(result) {
  if(result?.type !== "annual" || !Number.isInteger(result.annualYear) ||
     result.annualYear < 2000 || result.annualYear > 2099 || !Array.isArray(result.report?.sections)) return null;
  const byId = new Map(result.report.sections.map(s=>[s?.key,s]));
  const opening = {id:"summary", label:"프롤로그", title:result.annualYear+" 신년운세"};
  const closing = {id:"closing", label:"에필로그", title:"올해 기억할 한 가지"};
  const read = chapter => {
    const s=byId.get(chapter.id);
    const full=clean(s?.body);
    if(!full)return null;
    const headline=clean(s?.headline);
    // Preserve sentences and stop at a real boundary, never in a quotation or clause.
    const first=full.split(/\n\s*\n/u)[0];
    const body=first.length<=300 && full.length>390 ? first : full;
    const focus=seasonMonths[chapter.id]||doors.some(x=>x.id===chapter.id);
    const picked=focus?mentionedMonths([headline,first].filter(Boolean).join(" "),12):[];
    const months=picked.filter(n=>!Array.isArray(focus)||focus.includes(n)).slice(0,2).flatMap(n=>{
      const source=byId.get("month"+n);
      return clean(source?.body)?[{id:n,title:n+"월",body:clean(source.body)}]:[];
    });
    return {...chapter,headline:headline===body?"":headline,body,full,months};
  };
  const script=[opening,...seasons,closing].map(read);
  const branches=doors.map(read);
  if([...script,...branches].some(x=>!x))return null;
  return {year:result.annualYear,script,branches,sample:result.report.mode==="demo"};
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
  if(scene?.id==="summary")return "opening";
  if(scene?.id==="closing")return "closing";
  const available=(Array.isArray(scene?.months)?scene.months:[]).map(m=>m?.id)
    .filter(m=>Number.isInteger(m)&&m>=1&&m<=12);
  const month=available.includes(selectedMonth)?selectedMonth:available[0];
  return month?"m"+String(month).padStart(2,"0"):null;
}
