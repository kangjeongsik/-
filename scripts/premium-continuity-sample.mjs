import assert from "node:assert/strict";
import {prepareReport} from "../server/report.js";
import {optimizedPremiumPreview} from "../server/premium-cost-preview.js";
const review={mode:"candidate-year",focus:"",plainLanguage:true};
const p={...prepareReport("premium",{person:{birth:"1990-10-08",time:"11:35",calendar:"solar",gender:"female"}},"2026-12-12","11:00:00"),
  compactPremium:true,readingReview:review};
const year=p.evidence.timing.years[0].year;
const headline="먼저 어떤 역할까지 맡을지 살펴보세요.";
const line=(key,n)=>key+" "+n+"번째 선택에서는 불편한 점과 바꿔 볼 행동을 따로 알아보세요! ";
const body=(key,n)=>Array.from({length:32},(_,i)=>line(key,i)).join("").slice(0,n);
function provider(calls,{wrong=false}={}){
 return {responses:{async create(req,options){
  const keys=Object.keys(req.text.format.schema.properties.sections.properties);
  assert.equal(req.store,false);
  assert.equal(options.maxRetries,0);
  calls.push({model:req.model,keys});
  const s=Object.fromEntries(Object.entries(req.text.format.schema.properties.sections.properties).map(([key,section])=>{
    const windows=Object.keys(section.properties.highlights?.properties??{});
    return [key,{headline:wrong&&key==="annual"&&req.model==="gpt-6.2-sol"?(year+1)+"년 · "+headline:key+" "+headline,
      body:["summary","blessings","past"].includes(key)?[1,2,3].map(n=>body(key+"_"+n,142)).join("\n\n"):body(key,windows.length?220:430),
      ...(windows.length?{highlights:Object.fromEntries(windows.map(slot=>[slot,{
        headline:slot+"에서 살필 변화입니다.",body:body(slot,key==="decade"?305:165),...(key==="monthly"?{focus:"준비"}:{})}]))}:{})}];
  }));
  return {model:req.model,status:"completed",output_text:JSON.stringify({sections:s}),usage:{input_tokens:1000,output_tokens:730}};
 }}};
}


export async function sample(){const drafts=[];const data=await optimizedPremiumPreview(provider([]),p,{mode:"hybrid",parallelBackChapters:true,progress:(_,r)=>drafts.push(r)});if(!data.report)throw Error(data.error);const result={type:"premium",charts:p.charts,readingDate:p.today,timing:p.evidence.timing,report:data.report,viewToken:"a".repeat(48)};return {full:result,opening:{...result,partial:true,report:drafts[0]}};}
