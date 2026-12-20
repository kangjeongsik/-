import assert from "node:assert/strict";
import {test} from "node:test";
import {prepareReport} from "./report.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";
import {premiumCareerCases,premiumCareerGuidance,premiumCareerFlowVersion} from "./premium-career-flow.js";
const date="2026-12-21";
const pick=(kind,birth,time)=>({...prepareReport(kind,{person:{birth,gender:"female",time,timeUnknown:!time}},date),compactPremium:kind==="premium",readingReview:{mode:"candidate-year",plainLanguage:true}});
const group=compactGroups[0];
test("approved flow and diverse work cases append to the actual adult premium identity prompt",()=>{
  const p=pick("premium","1992-04-17",""); const req=compactRequest(p,group,premiumFocus(p));
  assert.match(req.instructions,new RegExp(premiumCareerFlowVersion));
  assert.match(req.instructions,/태어난|원국/);
  assert.match(req.instructions,/성향 때문에 어떤 일이/);
  assert.match(req.instructions,/프로그램 개발자/);
  assert.match(req.instructions,/출판 편집자/);
  assert.match(req.instructions,/서비스 운영 기획자/);
  assert.match(req.instructions,/유일한 답처럼 말하지 않는다/);
  assert.match(req.instructions,/직업 장 외에는/);
  assert.ok(Buffer.byteLength(JSON.stringify(req))<64000);
  assert.equal(Object.hasOwn(req.schema.properties.sections.properties,"career"),true);
});
test("rules gate only career and preserve youth and other product prompts",()=>{
  const p=pick("premium","1992-04-17","09:00");
  for(const g of compactGroups.slice(1))
    assert.ok(!compactRequest(p,g,premiumFocus(p)).instructions.includes(premiumCareerFlowVersion));
  const youth=pick("premium","2013-07-19","09:00");
  assert.equal(youth.adaptation.minor,true);
  assert.ok(!compactRequest(youth,group,premiumFocus(youth)).instructions.includes(premiumCareerFlowVersion));
  assert.equal(premiumCareerGuidance({kind:"premium"},["career"]),"");
  assert.equal(premiumCareerGuidance({kind:"premium",adaptation:{minor:false}},["summary"]),"");
  for(const kind of ["saju","annual","couple","tarot","face"])
    assert.equal(premiumCareerGuidance({kind},["career"]),"");
});
test("reference cases have distinct labels, clear supporting traits, and additive versioned defaults",()=>{
  assert.equal(premiumCareerFlowVersion,"premium-career-flow-v1");
  assert.equal(new Set(premiumCareerCases.map(row=>row[0])).size,premiumCareerCases.length);
  assert.ok(premiumCareerCases.length>=12);
  assert.ok(premiumCareerCases.every(row=>row.length===3&&row.every(Boolean)));
});
