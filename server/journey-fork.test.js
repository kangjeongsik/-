import test from "node:test";
import assert from "node:assert/strict";
import {consultationScenes} from "../src/consultation-scenes.js";
import {isTimedFilmScene,nextJourneyScene,vettedJourneyScene,journeyBranchDirections,premiumCuts,premiumReadingStill,explorerMedia} from "../src/journey-continuity.js";
import {journeyDoorsForStage} from "../src/journey-world.js";

const keys=["summary","strengths","past","annual","wealth","career","love","decade","closing"];
const makeResult=(gender,sectionKeys=keys,partial=false)=>({
  type:"premium",partial,lifeStage:"mid",charts:[{gender}],
  report:{sections:sectionKeys.map(key=>({key,title:key,body:"A complete sentence for the "+key+" consultation."}))},
});
const plan=(g,id,only,partial)=>consultationScenes(makeResult(g,only,partial),id).map(vettedJourneyScene);
const forkOf=scenes=>scenes.findIndex(x=>x.fork);

test("the timed player cannot skip an unresolved fork, even with left travel prefetched",()=>{
  const scenes=plan("male",null);
  const fork=forkOf(scenes);
  assert.ok(fork>=0);
  assert.equal(scenes[fork+1].key,"travel-prosperity");
  assert.equal(isTimedFilmScene(scenes[fork]),false);
  assert.equal(nextJourneyScene(scenes,fork,null),null);
  assert.equal(nextJourneyScene(scenes,fork,"bogus"),null);
  assert.equal(nextJourneyScene(scenes,fork-1,null),scenes[fork]);
});
test("all life-stage controls remain left, middle, right and lead to the intended topic",()=>{
  for(const stage of ["child","teen","young","mid","mature","older",undefined]){
    assert.deepEqual(journeyDoorsForStage(stage).map(({id})=>journeyBranchDirections[id]),["left","center","right"]);
  }
  for(const gender of ["male","female"])for(const [id,arrival,reading] of [
    ["prosperity","hall","wealth"],["career","palace","career"],["bonds","garden","love"]
  ]){
    const scenes=plan(gender,id), fork=forkOf(scenes), selected=nextJourneyScene(scenes,fork,id);
    assert.equal(selected.key,"travel-"+id);
    assert.equal(selected.theme,id);
    const index=scenes.indexOf(selected);
    assert.equal(scenes[index+1].key,"arrival-"+id);
    assert.equal(scenes[index+1].clip,"journey/"+arrival);
    assert.ok(scenes.slice(index).some(item=>item.key===reading+"-0"&&item.theme===id));
  }
});
test("a pending right or middle choice never falls back to default left while a chapter is streaming",()=>{
  for(const chosen of ["career","bonds"]){
    const partialKeys=["summary","strengths","past","annual","wealth"];
    const partial=plan("male",chosen,partialKeys,true);
    const fork=forkOf(partial);
    assert.ok(fork>=0);
    assert.equal(nextJourneyScene(partial,fork,chosen),null);
    const later=plan("male",chosen,[...partialKeys,{career:"career",bonds:"love"}[chosen]],true);
    assert.equal(nextJourneyScene(later,forkOf(later),chosen).key,"travel-"+chosen);
  }
});
test("verified directions replace misleading videos and have a direction-only fallback",()=>{
  for(const [g,id,direction,filename] of [["male","bonds","right","male-bonds-path"],["female","prosperity","left","female-wealth-path"]]){
    const scenes=plan(g,id);const selected=nextJourneyScene(scenes,forkOf(scenes),id);
    assert.equal(selected.clip,`journey/continuity/${filename}-verified`);assert.equal(selected.fallbackDirection,direction);
    assert.equal(isTimedFilmScene(selected),false);
    const legacy=vettedJourneyScene({...selected,clip:`journey/continuity/${filename}`});
    assert.equal(legacy.clip,undefined);assert.equal(legacy.branchDirection,direction);
  }
  for(const [g,id] of [["male","prosperity"],["male","career"],["female","career"],["female","bonds"]]){
    const scenes=plan(g,id);const selected=nextJourneyScene(scenes,forkOf(scenes),id);
    assert.match(selected.clip,/journey\/continuity\/.*-path$/u);assert.equal(selected.branchDirection,undefined);
    assert.equal(isTimedFilmScene(selected),false);
  }
});

test("inconsistent continuation clips use a still from the retained establishing shot",()=>{
  for(const gender of ["male","female"]){
    const actor=explorerMedia(gender);
    for(const [scene,still] of [
      ["summary","temple-anchor"],["seasons",gender+"-forest-hold"],["prosperity","hall-anchor"],
      ["turning","clock-anchor"],["closing",gender+"-summit-hold"]
    ]){
      assert.equal(premiumCuts(scene,actor).length,1);
      assert.ok(premiumReadingStill(scene,actor).endsWith("/"+still+".jpg"));
    }
    assert.equal(premiumCuts("career",actor).length,2);
    assert.equal(premiumCuts("bonds",actor).length,2);
  }
});
