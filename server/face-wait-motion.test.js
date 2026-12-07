import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {faceWaitFrame,FACE_INTRO_END,FACE_CARD_MS} from "../src/face-wait-motion.js";
const anchors={forehead:{x:.49,y:.22},brows:{x:.52,y:.38},nose:{x:.51,y:.54},chin:{x:.51,y:.77}};
test("first pass is laser-only and second pass reveals only reached outlines top-to-bottom",()=>{
 const first=faceWaitFrame(3600,anchors);
 assert.equal(first.stage,"overview");assert.ok(first.scanY>.7);assert.deepEqual(first.keys,[]);
 assert.equal(faceWaitFrame(4450,anchors).scanY,null);
 const second=faceWaitFrame(6750,anchors);
 assert.deepEqual(second.keys,["forehead"]);
 assert.deepEqual(faceWaitFrame(8500,anchors).keys,["forehead","brows","nose"]);
 assert.deepEqual(faceWaitFrame(10650,anchors).keys,["forehead","brows","nose","chin"]);
});
test("pending state explains measured regions once and skips missing regions",()=>{
 const limited={nose:anchors.nose,chin:anchors.chin,forehead:{x:.5,y:NaN}};
 for(const [i,focus] of ["nose","chin",null,null,null].entries()){
   const f=faceWaitFrame(FACE_INTRO_END+FACE_CARD_MS*i,limited);
   assert.equal(f.stage,"explain");assert.equal(f.focus,focus);assert.equal(f.scanY,null);
 }
 assert.equal(faceWaitFrame(60000,{}).focus,null);
});
test("ready exits regardless of elapsed time, reduced motion can skip the beam",()=>{
 for(const t of [0,3500,8400,46000,90000])assert.equal(faceWaitFrame(t,anchors,{ready:true}).stage,"ready");
 assert.equal(faceWaitFrame(0,anchors,{reducedMotion:true}).scanY,null);
 const stage=readFileSync(new URL("../src/photo-stage.jsx",import.meta.url),"utf8");
 assert.match(stage,/if\(ready\)onComplete\(\)/);
 const svg=readFileSync(new URL("../src/face-wait-visual.jsx",import.meta.url),"utf8");
 assert.match(svg,/H"\+px/);
 assert.match(svg,/cx=\{px\} cy=\{py\}/);
});
