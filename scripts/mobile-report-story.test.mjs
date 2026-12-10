import test from "node:test";
import assert from "node:assert/strict";
import {demoReport,prepareReport} from "../server/report.js";
import {tarotDeck} from "../src/tarot-data.js";
import {mobileReportStory} from "../src/mobile-report-story.js";

const cards=tarotDeck.slice(0,3).map(({id},i)=>({id,reversed:i===1}));
const make=extra=>demoReport({...prepareReport("tarot",{topic:"work",cards,...extra},"2026-12-09","10:00:00"),curatedTarot:true});

test("question-led Tarot QR follows the consultation and removes its duplicated lead-in and overview",()=>{
  const report=make({questionId:"recognition"});
  const story=mobileReportStory({type:"tarot",result:"tarot",question:report.tarotQuestion.title,report});
  assert.equal(story.question,report.tarotQuestion.title);
  assert.deepEqual(story.overview,[]);
  assert.deepEqual(story.sections.map(x=>x.key),["past","present","direction","connection","caution","advice"]);
  for(const copy of [report.overview.opportunity,report.overview.caution,report.overview.closing])
    assert.equal(story.sections.filter(x=>x.body.includes(copy)).length,1);
  assert(!story.sections.some(row=>row.key==="selected-door"));
});

test("older Tarot results keep the actual opening answer and all distinct reading chapters",()=>{
  const report=make();
  const story=mobileReportStory({type:"tarot",report});
  assert.equal(story.sections[0].key,"summary");
  assert.equal(story.sections[0].body,report.sections[0].body);
  assert.deepEqual(story.sections.map(x=>x.key),["summary","past","present","direction","connection","caution","advice"]);
});

test("non-Tarot reports retain original chapters and unique overview notes",()=>{
  const sections=[{key:"reading",body:"Here is the complete paragraph with the same point repeated in the overview."}];
  const story=mobileReportStory({type:"saju",report:{sections,overview:{hook:sections[0].body,number:7,closing:"An additional closing."}}});
  assert.deepEqual(story.sections,sections);
  assert.deepEqual(story.overview,[["오늘의 행운 표식","숫자 7"],["기억할 한마디","An additional closing."]]);
});
