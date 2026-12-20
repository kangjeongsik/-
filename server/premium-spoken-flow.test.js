import assert from "node:assert/strict";
import {test} from "node:test";
import {premiumSpokenFlowVersion,premiumSpokenGuidance,premiumSpokenTargets} from "./premium-spoken-flow.js";
import {premiumCareerGuidance} from "./premium-career-flow.js";
import {compactGroups,compactRequest,compactReport,premiumFocus} from "./premium-compact.js";
import {prepareReport} from "./report.js";
const config={person:{birth:"1992-04-17",gender:"female",time:"",timeUnknown:true}};
const baseline={...prepareReport("premium",config,"2026-12-21"),compactPremium:true,readingReview:{mode:"candidate-year",plainLanguage:true}};
const focus=premiumFocus(baseline),active={...baseline,premiumSpokenFlow:premiumSpokenFlowVersion};
test("approved spoken flow covers 11 keys while career prompt and payload remain unchanged",()=>{
  assert.equal(Object.keys(premiumSpokenTargets).length,11);
  assert.equal(premiumSpokenGuidance(["career"]),"");
  const g={...compactGroups[0],keys:["career"]};
  assert.deepEqual(compactRequest(active,g,focus),compactRequest(baseline,g,focus));
  for(const group of compactGroups){
    const before=compactRequest(baseline,group,focus),after=compactRequest(active,group,focus);
    assert.deepEqual(before.schema,after.schema);
    assert.deepEqual(before.input,after.input);
    assert.ok(!before.instructions.includes(premiumSpokenFlowVersion));
    assert.ok(after.instructions.includes(premiumSpokenFlowVersion));
    for(const key of group.keys.filter(key=>key!=="career"))assert.ok(after.instructions.includes(key+" · 표시 본문"));
    if(group.keys.includes("career"))assert.ok(after.instructions.includes(premiumCareerGuidance(baseline,group.keys)));
    assert.ok(Buffer.byteLength(JSON.stringify(after))<64000);
  }
});
test("compact presentation retains 12 chapters, computed windows and career, and legacy floor stays intact",()=>{
  const body=(k,n)=>k+" ".repeat(1)+"가".repeat(n-k.length-1);
  const sections=Object.fromEntries(compactGroups.flatMap(g=>g.keys).map(k=>[k,{headline:k,body:body(k,k==="career"?425:265)}]));
  for(const [k,items] of Object.entries({decade:[focus.current,focus.next].filter(Boolean),annual:focus.years,monthly:focus.months})){
    sections[k].body=body(k,124);
    sections[k].highlights=Object.fromEntries(items.map((item,i)=>[item.key,{headline:"길 "+i,body:body(k+i,k==="decade"?105:110),...(k==="monthly"?{focus:"준비"}:{})}]));
  }
  const short=compactReport(sections,focus,{premiumSpokenFlow:premiumSpokenFlowVersion});
  assert.equal(short.sections.length,12);
  assert.equal(short.sections.find(s=>s.key==="career").body,sections.career.body);
  assert.deepEqual(short.timingSelection.years,focus.years.map(w=>w.key));
  assert.deepEqual(short.timingSelection.months,focus.months.map(w=>w.key));
  assert.throws(()=>compactReport(sections,focus),{message:"length_outside_target"});
});

import {optimizedPremiumPreview} from "./premium-cost-preview.js";
test("hybrid publishes all shorter chapters without extra requests or regenerating on resume",async()=>{
  const sentence=(key,n)=>(key+" "+n+" 항목은 선택 전에 달라진 조건을 확인하고 다음에 쓸 방법을 한 가지 고르는 편이 좋아요. ");
  const prose=(key,len)=>Array.from({length:35},(_,i)=>sentence(key,i)).join("").slice(0,len);
  let calls=0, saved, journal;
  const mock={responses:{async create(req){
    calls++;
    assert.ok(req.instructions.includes(premiumSpokenFlowVersion));
    const sections=Object.fromEntries(Object.entries(req.text.format.schema.properties.sections.properties).map(([key,section])=>{
      const slots=Object.keys(section.properties.highlights?.properties??{});
      const total=premiumSpokenTargets[key]??430;
      const main=slots.length?115:total;
      return [key,{headline:key+" · 먼저 확인할 일",body:prose(key,main),...(slots.length?{
        highlights:Object.fromEntries(slots.map((slot,i)=>[slot,{headline:"확인할 일 "+i,body:prose(key+" "+i,Math.round((total-main)/slots.length)-16),...(key==="monthly"?{focus:"준비"}:{})}]))}:{})}];
    }));
    return {model:req.model,status:"completed",output_text:JSON.stringify({sections}),usage:{input_tokens:1000,output_tokens:800}};
  }}};
  const stages=[];
  const result=await optimizedPremiumPreview(mock,active,{mode:"hybrid",parallelBackChapters:true,
    progress:(_,report)=>stages.push(report.sections.length),persist:(b,j)=>{saved=b;journal=j;}});
  assert.equal(result.error,undefined);
  assert.equal(result.report.sections.length,12);
  assert.deepEqual(stages,[5,9]);
  assert.equal(calls,3);
  const resumed=await optimizedPremiumPreview(mock,active,{mode:"hybrid",checkpoint:saved,journal});
  assert.deepEqual(resumed.report,result.report);
  assert.equal(calls,3);
});