import test from "node:test";
import assert from "node:assert/strict";
import {celebrityFinaleAvailable,publicFaceFinaleMode,isAvailableFaceFinaleMode,shouldShowFaceFinale} from "../src/face-finale-mode.js";

test("only available known settings can be published; unsafe restore values become off",()=>{
 assert.equal(celebrityFinaleAvailable,false);
 for(const v of [null,undefined,{},[],true,"https://portrait.invalid","celebrity","constructor"]){
  assert.equal(isAvailableFaceFinaleMode(v),false);
  assert.equal(publicFaceFinaleMode(v),"off");
 }
 assert.equal(publicFaceFinaleMode("animal"),"animal");
});
test("face-only animal finale is one-time after completion and does not affect QR or samples",()=>{
 const good={kind:"face",mode:"animal",complete:true};
 assert.equal(shouldShowFaceFinale(good),true);
 for(const bad of [{kind:"palm"},{mode:"off"},{mode:"celebrity"},{complete:false},{alreadyShown:true},{mobile:true},{sample:true}]){
  assert.equal(shouldShowFaceFinale({...good,...bad}),false);
 }
});
