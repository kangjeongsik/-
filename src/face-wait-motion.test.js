import test from "node:test";
import assert from "node:assert/strict";
import {FACE_CARD_MS,FACE_INTRO_END,faceWaitFrame} from "./face-wait-motion.js";
import {facePlaybackForReport} from "./face-stage-reading.js";

const anchors={forehead:{x:.5,y:.15},brows:{x:.5,y:.28},nose:{x:.5,y:.55},chin:{x:.5,y:.9}};
test("face waiting cards show once then settle without cycling, including reduced motion",()=>{
  for(const reducedMotion of [false,true]){
    const start=reducedMotion?0:FACE_INTRO_END;
    const focus=Array.from({length:7},(_,i)=>faceWaitFrame(start+i*FACE_CARD_MS,anchors,{reducedMotion}).focus);
    assert.deepEqual(focus,["forehead","brows","nose","chin",null,null,null]);
  }
});
test("no-photo report identifies the sample and leaves actual AI dialogue unchanged",()=>{
  assert.match(facePlaybackForReport({sections:[]},{sample:true,hasFilmGreeting:true}).welcome[0].text,/\uac00\uc0c1/);
  const plan={version:3,scenes:[{text:"private live reading"}]};
  assert.equal(facePlaybackForReport({faceConsultationStatus:"ready",consultation:plan}),plan);
});
