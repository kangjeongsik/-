import {stripAnnualR5CardNote} from "./annual-focus.js";
const seasons=[["spring","봄"],["summer","여름"],["autumn","가을"],["winter","겨울"]];
const topics=[["wealth","재물"],["career","일과 성장"],["love","인연"]];
const monthKey=/^month([1-9]|1[0-2])$/u;
const text=value=>typeof value==="string"&&Boolean(value.trim());
export const annualMonthAnchor=month=>"annual-month-"+String(month).padStart(2,"0");

export function annualMobileReportModel(result){
  const sources=Array.isArray(result?.report?.sections)?result.report.sections:[];
  const seen=new Map();
  for(const section of sources){
    if(section&&text(section.key)&&text(section.body)&&!seen.has(section.key))seen.set(section.key,section.key==="closing"?{...section,body:stripAnnualR5CardNote(section.body)}:section);
  }
  const known=new Set(["summary","closing",...seasons.map(([k])=>k),...topics.map(([k])=>k)]);
  const months=[],other=[];
  for(const [key,section] of seen){
    const match=key.match(monthKey);
    if(match){const month=Number(match[1]);months.push({month,section,id:annualMonthAnchor(month)});}
    else if(!known.has(key))other.push(section);
  }
  months.sort((a,b)=>a.month-b.month);
  const named=pairs=>pairs.flatMap(([key,label])=>seen.has(key)?[{key,label,section:seen.get(key)}]:[]);
  const year=Number.isInteger(result?.annualYear)&&result.annualYear>=2000&&result.annualYear<=2099?result.annualYear:null;
  return {year,summary:seen.get("summary"),months,seasons:named(seasons),topics:named(topics),closing:seen.get("closing"),other};
}
