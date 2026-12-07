import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { consultationScenes } from "../src/consultation-scenes.js";
import { prepareReport, demoReport } from "./report.js";

const date="2026-12-07";
const person={name:"",birth:"1992-08-21",time:"",timeUnknown:true,gender:"female",calendar:"solar"};
const partner={...person,birth:"1988-11-12",gender:"male"};
const cards=["M15","2-5","0-1"].map((id,i)=>({id,reversed:i===1}));
const toScenes=(type,input)=>{
  const draft=prepareReport(type,input,date);
  return consultationScenes({type,report:demoReport(draft),cards:draft.cards,charts:draft.charts});
};
const assertAssets=scenes=>{
  for(const scene of scenes){
    for(const name of [scene.art&&"fortune-art/"+scene.art,scene.poster?.slice(1),scene.still?.slice(1)].filter(Boolean)){
      assert.ok(fs.existsSync(new URL("../public/"+name,import.meta.url)),name);
    }
  }
};
test("tarot starts the reading without replaying a card-back video or showing unselected tarot art",()=>{
  const scenes=toScenes("tarot",{topic:"love",cards});
  assert.equal(scenes[0].theme,"summary");
  assert.equal(scenes.some(scene=>scene.clip||scene.art?.startsWith("reveal/")||scene.still),false);
  const readingCards=scenes.flatMap(scene=>scene.card?[scene.card]:[]);
  assert.deepEqual([...new Set(readingCards.map(card=>card.id))],cards.map(card=>card.id));
  assert.equal(readingCards.filter(card=>card.id==="2-5").every(card=>card.reversed),true);
  assertAssets(scenes);
});
test("daily saju retains its own arrival with poster, avoids premium stills, and changes art at topic boundaries",()=>{
  const scenes=toScenes("saju",{person});
  assert.equal(scenes[0].clip,"universe/daily");
  assert.ok(scenes[0].poster);
  assert.equal(scenes[1].theme,"summary");
  assert.equal(scenes.some(scene=>scene.still),false);
  assert.notEqual(scenes[1].art,scenes.at(-1).art);
  const art=Object.fromEntries(scenes.filter(scene=>scene.text&&scene.theme).map(scene=>[scene.theme,scene.art]));
  assert.equal(new Set(Object.values(art)).size,Object.values(art).length);
  assert.ok(scenes.some(scene=>scene.elements),"unique five-element view still exists");
  assertAssets(scenes);
});
test("couple chapter boundaries use distinct images and the opening has a fallback poster",()=>{
  const scenes=toScenes("couple",{person,partner,relationship:"partners"});
  assert.equal(scenes[0].clip,"universe/couple");
  assert.ok(scenes[0].poster);
  const chapters=new Map(scenes.filter(scene=>scene.text&&scene.theme).map(scene=>[scene.theme,scene.art]));
  assert.ok(chapters.size>=6);
  assert.equal(new Set(chapters.values()).size,chapters.size);
  assert.equal(scenes.some(scene=>scene.still),false);
  assert.notEqual(scenes[1].art,scenes.at(-1).art);
  assertAssets(scenes);
});
