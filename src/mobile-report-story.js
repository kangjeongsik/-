import {annualHealthParts} from "./annual-health-parts.js";
import {overviewRows} from "./mobile-report-overview.js";

const text=value=>typeof value==="string"?value.trim():"";
const comparable=value=>text(value).normalize("NFKC").replace(/\s+/gu," ").trim();
const tarotOrder=["summary","answer","past","present","direction","connection","caution","advice","choice","choices","closing","selected-door","alternative-door-advance","alternative-door-refine","alternative-door-pause"];
const invitation="세 장을 따라, 지금 고를 수 있는 길을 찾아볼게요.";

export function mobileReportStory(result){
  const report=result?.report??{};
  const question=text(report.tarotQuestion?.title)||text(result?.question);
  const raw=Array.isArray(report.sections)?report.sections.filter(row=>row&&typeof row==="object"&&!Array.isArray(row)):[];
  if(result?.type!=="tarot"){
    const originals=raw.flatMap(row=>[row.body,row.headline,row.observation]).map(comparable).filter(Boolean);
    const rows=result?.type==="annual"&&Object.hasOwn(report,"annualFocus")?raw.flatMap(row=>{const p=annualHealthParts(row,report.mode);return p?[p.health,p.closing]:[row]}):raw;
    return {question,sections:rows,overview:overviewRows(report.overview).filter(([,value])=>{
      const candidate=comparable(value);
      return !candidate||!originals.some(original=>candidate===original||candidate.length>=24&&original.includes(candidate));
    })};
  }
  if(!raw.length)return {question,sections:[],overview:overviewRows(report.overview).filter(([,value])=>comparable(value)!==comparable(question))};
  const seen=new Set();
  const sections=raw.map(row=>{
    let body=text(row.body);
    if(question&&["summary","answer"].includes(row.key)){
      if(body.startsWith(question)&&(!body[question.length]||/\s/u.test(body[question.length])))
        body=body.slice(question.length).trim();
      if(row.key==="summary"&&body===invitation)body="";
    }
    if(!body||seen.has(comparable(body)))return null;
    seen.add(comparable(body));
    return body===row.body?row:{...row,body};
  }).filter(Boolean);
  const position=section=>{const index=tarotOrder.indexOf(section.key);return index<0?tarotOrder.length-1.5:index;};
  sections.sort((a,b)=>position(a)-position(b));
  return {question,sections,overview:[]};
}
