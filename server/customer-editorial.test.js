import test from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "./report.js";
import {editorialInstructions} from "./report-editorial.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";
import {customerEditorial,readingCases} from "./customer-editorial.js";
import {tarotDeck} from "../src/tarot-data.js";

const person={name:"",birth:"1992-08-21",time:"",timeUnknown:true,gender:"female",calendar:"solar"};
const partner={name:"",birth:"1988-11-12",time:"14:00",timeUnknown:false,gender:"male",calendar:"solar"};
const when="2026-12-07";
test("daily guidance follows calculated role and avoids canned outputs without evidence",()=>{
  assert.notDeepEqual(readingCases("saju",{todayCycle:{stemGod:"편인"}}),readingCases("saju",{todayCycle:{stemGod:"편재"}}));
  assert.deepEqual(readingCases("saju",{}),[]);
  assert.deepEqual(readingCases("saju",{todayCycle:{stemGod:"편인"}}),readingCases("saju",{todayCycle:{stemGod:"편인"}}));
  const report=prepareReport("saju",{person},when);
  assert.equal(Object.keys(report.labels).length,11);
  assert.match(editorialInstructions(report),/재물은 돈이 나가는 선택, 직장운은 이미 맡은 일/u);
});
test("all eight Tarot orientations preserve card evidence and differ in narrative roles",()=>{
 const seen=new Set();
 for(let i=0;i<8;i++){
   const cards=tarotDeck.slice(3,6).map(({id},j)=>({id,reversed:Boolean(i&(1<<j))}));
   const report=prepareReport("tarot",{topic:"career",cards},when);
   const variant=readingCases("tarot",report.evidence);
   assert.equal(variant.length,1);
   seen.add(variant[0]);
   assert.deepEqual(report.evidence.cards.map(c=>c.reversed),cards.map(c=>c.reversed));
   assert.match(editorialInstructions(report),/손님이 고른 질문/u);
 }
 assert.equal(seen.size,8);
});
test("couple and annual keep existing section counts and current timing evidence",()=>{
 const couple=prepareReport("couple",{person,partner,relationship:"friends"},when);
 assert.equal(Object.keys(couple.labels).length,15);
 assert.equal(couple.evidence.relationshipType,"친구");
 assert.match(editorialInstructions(couple),/친구는 우정·거리·신뢰만.*썸은 호감 표현.*연인은 관계의 안정.*부부는 오래 쌓인 정서와 공동 결정/u);
 const annual=prepareReport("annual",{person,annualYear:2027},when);
 assert.equal(Object.keys(annual.labels).length,21);
 assert.equal(annual.evidence.annualYear,2027);
 assert.match(editorialInstructions(annual),/월별 원문을 뒷받침하는 계산 근거를 먼저 확인/u);
});
test("compact premium receives the same plain, occupation-aware guideline",()=>{
 const report=prepareReport("premium",{person},when);
 const group=compactGroups.find(item=>item.keys.includes("career"));
 const prompt=compactRequest(report,group,premiumFocus(report)).instructions;
 assert.match(prompt,/직장이나 가게 운영을 당연시하지 않는다/u);
 assert.match(prompt,/번역투/u);
 assert.equal(customerEditorial({...report,validationBaseline:true}),"");
});
