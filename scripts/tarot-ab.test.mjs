import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {check,models,lengths} from "./tarot-ab-core.mjs";
import {project} from "./tarot-ab-view.mjs";
import {drawInput} from "./tarot-ab-input.mjs";
import {tarotDoorsByLane} from "../src/tarot-door-media.js";
import {consultationScenes} from "../src/consultation-scenes.js";
import {mobileReportStory} from "../src/mobile-report-story.js";
const sample=JSON.parse(readFileSync("scripts/tarot-ab-result.local.json","utf8"));
test("random draw has exactly three distinct known cards, each with direction",()=>{
  for(let i=0;i<10;i++){const x=drawInput();assert.equal(new Set(x.cards.map(c=>c.id)).size,3);assert(x.cards.every(c=>typeof c.reversed==="boolean"));}
});
for(const k of Object.keys(models)){
 test(k+" live reading preserves the random evidence, film sections and each route's corresponding QR",()=>{
  const r=sample.results[k];assert.equal(r.model,models[k]);assert.equal(r.status,"completed");assert.equal(r.issue,undefined);
  assert.equal(check(sample.input,r.data),r.data);
  const f=project(sample,k), scenes=consultationScenes(f);
  assert(scenes.some(s=>s.tarotDoors));assert(scenes.some(s=>s.text===r.data.spoken.summary));
  assert.equal(f.report.sections.length,7);
  for(const route of tarotDoorsByLane(f.report.tarotEndings)){
   assert.equal(route.body,r.data.doors.find(d=>d.id===route.id).spoken);
   const q=project(sample,k,route.id,{qr:true}), display=mobileReportStory(q).sections;
   assert.equal(display.length,8);assert.equal(display[0].body,r.data.spoken.summary);
   assert(display.at(-1).title.includes(route.title));assert(display.at(-1).body.endsWith(route.qr));
   for(const another of f.report.tarotEndings.filter(d=>d.id!==route.id))assert(!display.some(s=>s.body.includes(another.qr)));
  }
  assert.equal(mobileReportStory(project(sample,k,null,{qr:true})).sections.length,7);
  assert.throws(()=>project(sample,k,"invalid",{qr:true}),/invalid door/);
 });
 test(k+" rejects mutated evidence or wrong response model rather than presenting it as live AI",()=>{
  const r=sample.results[k],x=structuredClone(sample),y=structuredClone(r.data);
  y.evidence[0].reversed=!y.evidence[0].reversed;
  assert.throws(()=>check(sample.input,y),/card_0/);
  x.results[k].model="wrong";
  assert.throws(()=>project(x,k),/no verified/);
 });
}
