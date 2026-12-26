import test from "node:test";
import assert from "node:assert/strict";
import {runGuidanceVoiceEffect,guidanceVoiceScreen} from "../src/film-voice-lifecycle.js";
test("fixed lobby cleanup and child-first result handoff never stop first narration",()=>{
 const stops=[],spoken=[],finishing={current:false},welcomed={current:false};
 const base={consultationVoice:true,voiceAllowed:true,voiceVolume:.9,finishing,welcomed,
  playGuidance:cue=>spoken.push(cue), stopFixedVoice:()=>stops.push("fixed")};
 for(const kind of ["premium","annual","tarot","couple","face"]){
  const cleanup=runGuidanceVoiceEffect({...base,screen:"loading",guidanceScreen:"loading",cue:kind+"Wait"});
  cleanup(); // previous passive cleanup before the new child's passive effect
  const before=stops.length;spoken.push("child:"+kind);
  const owner=runGuidanceVoiceEffect({...base,screen:"result",guidanceScreen:"result",cue:kind+"Result"});
  assert.equal(owner,undefined);assert.equal(stops.length,before);assert.equal(spoken.at(-1),"child:"+kind);
 }
});
test("intro and buffered premium own narration; muting waiting and lobby still clears fixed voice",()=>{
 const stopped=[],s={current:false},opts={consultationVoice:true,voiceAllowed:true,voiceVolume:.9,finishing:s,welcomed:{current:false},playGuidance:()=>{},stopFixedVoice:()=>stopped.push(1)};
 for(const owner of ["intro",guidanceVoiceScreen({screen:"loading",premiumPlaying:true,intro:false})])assert.equal(runGuidanceVoiceEffect({...opts,screen:"loading",guidanceScreen:owner}),undefined);
 assert.equal(stopped.length,0);runGuidanceVoiceEffect({...opts,screen:"loading",guidanceScreen:"loading",consultationVoice:false});assert.equal(stopped.length,1);
 const cleanup=runGuidanceVoiceEffect({...opts,screen:"home",guidanceScreen:"home",cue:"welcome"});assert.equal(typeof cleanup,"function");cleanup();assert.equal(stopped.length,2);
});
test("parent retains explicit user exit and mute stop paths",async()=>{
 const s=await import("node:fs/promises").then(fs=>fs.readFile(new URL("../src/main.jsx",import.meta.url),"utf8"));
 assert.match(s,/function setSessionVoice\(enabled\)\{[\s\S]{0,200}else stopVoice\(\);/);
 assert.ok(s.includes("setPaidOrder(null);stopVoice();stopBgm();"));
 assert.match(s,/runGuidanceVoiceEffect\(\{screen,guidanceScreen,consultationVoice/);
});
