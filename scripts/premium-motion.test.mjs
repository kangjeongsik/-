import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";
import {playedSeconds} from "../src/scene-output-clock.js";
const script=fs.readFileSync(new URL("../src/result-narration.jsx",import.meta.url),"utf8");
const film=fs.readFileSync(new URL("../src/consultation-film.jsx",import.meta.url),"utf8");
const fn=script.slice(script.indexOf("function annualCaptionProgress("),script.indexOf("retryOwner.current={enabled")).trim();
const player={currentTime:0,readyState:4,paused:false,seeking:false};
const c={player,started:true,token:1,cue:"film:premium:career-0"};
const progress=vm.runInNewContext("("+fn+")",{annualCaptionClock:{current:c},token:{current:1},annualCaptionPlan:{current:null},playedSeconds,annualClipProgress:({position})=>position+.01});
test("Aligned text offset cannot open premium before media advances",()=>{
 assert.equal(progress(c.cue,true),null);assert.equal(progress(c.cue),.01);
 for(const state of [{currentTime:.05,paused:true},{paused:false,seeking:true},{seeking:false,readyState:1}]){Object.assign(player,state);assert.equal(progress(c.cue,true),null)}
 player.readyState=4;assert.equal(progress(c.cue,true),.05+.01);
 assert.equal(progress("old",true),null);c.token=0;assert.equal(progress(c.cue,true),null);
});
test("Premium body only waits on title readiness and nonzero progress",()=>{
 assert.ok(film.includes("premium&&captionActive&&expectsVoice&&!premiumOpening"));
 assert.ok(film.includes("premiumOpening||(premiumBody&&!bridge)"));
 assert.ok(film.includes("if(premiumBody&&!voiceFinished&&!(progress>0))return;"));
 assert.ok(film.includes("(speaking&&!premiumBody)"));
});
