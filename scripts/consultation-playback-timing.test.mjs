import assert from "node:assert/strict";
import test from "node:test";
import {annualReadLimit,CONSULTATION_CHOICE_MS,CONSULTATION_CHOICE_HINT} from "../src/consultation-playback-timing.js";
test("annual scheduled fallback always reaches next scene independent of audio callbacks",()=>{
  assert.equal(annualReadLimit({speech:"안내",voice:true}),10000);
  assert.equal(annualReadLimit({speech:"가".repeat(1000),voice:true}),65000);
  assert.equal(annualReadLimit({body:"가".repeat(400)}),20000);
  assert.equal(annualReadLimit({}),7000);
  assert(annualReadLimit({speech:"가".repeat(100),leadMs:1100,voice:true})>annualReadLimit({speech:"가".repeat(100),voice:true}));
});
test("optional choice announces fallback timing and does not claim a selection",()=>{
  assert(CONSULTATION_CHOICE_HINT.includes(String(CONSULTATION_CHOICE_MS/1000)));
  assert.match(CONSULTATION_CHOICE_HINT,/선택하지 않고/);
});
