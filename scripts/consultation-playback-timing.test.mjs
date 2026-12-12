import assert from "node:assert/strict";
import test from "node:test";
import {annualReadLimit,CONSULTATION_CHOICE_MS,CONSULTATION_CHOICE_HINT,PREMIUM_CHOICE_MS,PREMIUM_DEFAULT_DOOR,PREMIUM_CHOICE_HINT,PREMIUM_QR_VIEW_MS} from "../src/consultation-playback-timing.js";
import {nextJourneyScene,journeyBranchDirections} from "../src/journey-continuity.js";
test("premium timeout goes through the center travel scene, not directly to the finale",()=>{
  const middle={key:"travel-career",theme:"career",phase:"travel"};
  const scenes=[{key:"choose",fork:true},{key:"travel-bonds",theme:"bonds",phase:"travel"},middle,{key:"final",finale:true}];
  assert.equal(PREMIUM_CHOICE_MS,15000);
  assert.equal(PREMIUM_QR_VIEW_MS,60000);
  assert.equal(journeyBranchDirections[PREMIUM_DEFAULT_DOOR],"center");
  assert.equal(nextJourneyScene(scenes,0,PREMIUM_DEFAULT_DOOR),middle);
  assert.match(PREMIUM_CHOICE_HINT,/15초.*가운데 길/);
});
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
