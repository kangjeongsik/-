import test from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "./report.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";
import {photoCulturePrompt} from "./photo-culture.js";
import {readingReview} from "./reading-quality-review.js";

const prepared=()=>prepareReport("premium",{person:{birth:"1991-04-17",gender:"female",time:"15:25"}},"2026-12-05","12:00:00");
function request(p,mode,focus,group=compactGroups[2]){
  return compactRequest({...p,readingReview:{mode,focus}},group,premiumFocus(p));
}
test("opt-in is restricted to authorized local comparison and known topics",()=>{
  const q={mode:"candidate",focus:"money"};
  assert.equal(readingReview(q,{local:false,enabled:true,kind:"premium"}),null);
  assert.equal(readingReview(q,{local:true,enabled:false,kind:"premium"}),null);
  assert.equal(readingReview(q,{local:true,enabled:true,kind:"palm"}),null);
  assert.deepEqual(readingReview(q,{local:true,enabled:true,kind:"premium"}),q);
  assert.equal(readingReview({...q,focus:"injected"},{local:true,enabled:true,kind:"premium"}).focus,"");
  assert.equal(readingReview(q,{local:true,enabled:true,kind:"face"}).focus,"");
});
test("same chart and different questions change only the annual guidance",()=>{
  const p=prepared(),b=request(p,"baseline"),a=request(p,"candidate","money"),w=request(p,"candidate","work");
  assert.deepEqual(a.input,b.input);
  assert.deepEqual(a.schema,b.schema);
  assert.deepEqual(w.input,a.input);
  assert.match(a.instructions,/돈의 흐름/);
  assert.match(w.instructions,/일과 역할/);
  assert.doesNotMatch(b.instructions,/올해 흐름 비교판/);
  for(const g of compactGroups.slice(0,2))assert.deepEqual(request(p,"candidate","work",g),request(p,"baseline","",g));
});
test("the saju production release leaves face and palm prompts untouched",()=>{
  const baseline=photoCulturePrompt("face",null,{faceConsultation:true,audience:"adult"});
  const candidate=photoCulturePrompt("face",null,{faceConsultation:true,audience:"adult",readingReview:{mode:"candidate"}});
  assert.deepEqual(candidate.schema,baseline.schema);
  assert.equal(candidate.prompt,baseline.prompt);
  const p={faceConsultation:false};
  assert.deepEqual(photoCulturePrompt("palm","left",p),photoCulturePrompt("palm","left",{...p,readingReview:{mode:"candidate"}}));
});

import {validateReviewYear} from "./reading-quality-review.js";
test("candidate-year receives the computed current year even when highlights omit it",()=>{
  const p=prepared();
  const result=request(p,"candidate-year","money");
  const year=p.evidence.timing.years[0];
  assert.deepEqual(result.input.currentYearForOpening,year);
  assert.deepEqual(result.input.annual,request(p,"baseline").input.annual);
  assert.match(result.instructions,new RegExp(year.year+"년"));
  const review={mode:"candidate-year"};
  assert.doesNotThrow(()=>validateReviewYear(review,{headline:year.year+"년의 흐름을 확인합니다",body:"올해의 이야기입니다."},year.year));
  assert.throws(()=>validateReviewYear(review,{headline:(year.year+1)+"년의 흐름을 확인합니다",body:"올해라고 잘못 소개합니다."},year.year),/period_mismatch/);
  assert.throws(()=>validateReviewYear(review,{headline:year.year+"년을 안내합니다",body:(year.year+1)+"년을 올해로 소개합니다."},year.year),/period_mismatch/);
});

test("chapter responsibility rules distinguish topic actions, and only carry accepted earlier headings into the candidate",async()=>{
  const {premiumChapterBoundaries}=await import("./reading-quality-review.js");
  const prior={wealth:{headline:"수입이 빠르다고 고정비를 늘릴 때는 아닙니다",body:"private raw prose"},annual:{headline:"현재 편은 기존 요약으로 보내지 않음"}};
  const mod=premiumChapterBoundaries({mode:"candidate-year"},["career","annual"],prior);
  assert.match(mod,/재량·협업/);
  assert.match(mod,/wealth: 수입이 빠르다고/);
  assert.doesNotMatch(mod,/private raw prose|기존 요약으로 보내지 않음/);
  assert.equal(premiumChapterBoundaries({mode:"baseline"},["career"],prior),"");
});

test("monthly bridge respects Ipchun and never changes selected keys",async()=>{
  const {premiumMonthlyBridge,premiumMonthlyContinuity}=await import("./reading-quality-review.js");
  const timing={years:[
    {key:"year1",year:2026,starts:"2026-02-04 04:02:08",endsAt:"2027-02-04 09:46:18"},
    {key:"year2",year:2027,starts:"2027-02-04 09:46:18",endsAt:"2028-02-04 15:31:13"}
  ]};
  const months=[{key:"month3",label:"2027년 2월",segments:[
    {starts:"2027-02-01 00:00:00",seasonalYear:"병오",interaction:{stemGod:"비견"}},
    {starts:"2027-02-04 09:46:18",seasonalYear:"정미",interaction:{stemGod:"상관"}}
  ]},{key:"month4",label:"2027년 3월",segments:[{starts:"2027-03-01 00:00:00",seasonalYear:"정미"}]}];
  const out=premiumMonthlyBridge(timing,months);
  assert.equal(out.currentReadingYear,2026);
  assert.deepEqual(out.monthSegments.map(m=>[m.key,...m.segments.map(s=>s.readingYear)]),[["month3",2026,2027],["month4",2027]]);
  assert.match(premiumMonthlyContinuity({mode:"candidate-year"},["annual","monthly"]),/두 세운에 걸치는 달/u);
  assert.equal(premiumMonthlyContinuity({mode:"baseline"},["annual","monthly"]),"");
});

test("plain voice rules apply to any chart and distinguish planning from trying",async()=>{
  const {premiumCustomerVoice}=await import("./reading-quality-review.js");
  const rule=premiumCustomerVoice({mode:"candidate-year",plainLanguage:true});
  assert.match(rule,/모든 출생정보와 모든 편/u);
  assert.match(rule,/미리 생각해 보라는 상황에 시험해 보라는 말을 쓰지 않는다/u);
  assert.match(rule,/두 번째 문장이 첫 줄을 바꿔 말할 뿐이면/u);
  assert.doesNotMatch(premiumCustomerVoice({mode:"candidate-year"}),/모든 출생정보와 모든 편/u);
});
test("a Korean verb ending is not mistaken for a chart term",async()=>{
  const {hasPremiumJargon}=await import("./premium-compact.js");
  assert.equal(hasPremiumJargon("이 일이 오래 이어질 관계일지는 만나 보며 알 수 있어요."),false);
  assert.equal(hasPremiumJargon("일지에는 이 성향이 드러나요."),true);
  assert.equal(hasPremiumJargon("병오일지"),true);
});
test("daily and annual saju share the writing rule only in opt-in local review",async()=>{
  const {plainSajuWording,premiumCustomerVoice}=await import("./reading-quality-review.js");
  for(const kind of ["saju","annual"]){
    const q={mode:"candidate-year",plainLanguage:true,focus:"work"};
    const review=readingReview(q,{kind,local:true,enabled:true});
    assert.equal(review.focus,"");
    assert.ok(premiumCustomerVoice(review).endsWith(plainSajuWording(kind,review)));
    assert.match(plainSajuWording(kind,review),/모든 출생정보와 모든 편/u);
    assert.equal(readingReview(q,{kind,local:false,enabled:true}),null);
    assert.equal(plainSajuWording(kind,null),"");
  }
  assert.equal(plainSajuWording("tarot",{mode:"candidate-year",plainLanguage:true}),"");
});
test("production wording is paid-saju only and preserves both draft styles on resume",async()=>{
  const {paidSajuReview,sajuWordingVersion}=await import("./reading-quality-review.js");
  for(const kind of ["premium","saju","annual"]){
    const base={kind,enabled:true,paid:true};
    assert.equal(paidSajuReview(base)?.plainLanguage,true);
    assert.equal(paidSajuReview({...base,saved:{draftVersion:19}}),null);
    assert.equal(paidSajuReview({...base,enabled:false}),null);
    assert.equal(paidSajuReview({...base,enabled:false,saved:{draftVersion:19,sajuWording:sajuWordingVersion}})?.plainLanguage,true);
    assert.equal(paidSajuReview({...base,paid:false}),null);
  }
  for(const kind of ["face","palm","tarot","couple"])assert.equal(paidSajuReview({kind,enabled:true,paid:true}),null);
});