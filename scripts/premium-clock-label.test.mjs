import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {filmVoiceGate} from "../src/film-voice-lifecycle.js";
const film=readFileSync(new URL("../src/consultation-film.jsx",import.meta.url),"utf8");
const rule=film.match(/const timeLabelStyle=[^;]+;/)[0];
const cue="film:premium:corridor-year1";
function hidden(extra={},scene={timeReading:{}},premium=true){
  const input={expectsVoice:true,voiceCue:cue,sceneId:cue,enabled:true,state:"loading",...extra};
  const {reveal,failed}=filmVoiceGate(input);
  return runInNewContext(rule+"timeLabelStyle?.visibility",{scene,premium,expectsVoice:input.expectsVoice,revealReading:reveal,voiceFailed:failed})==="hidden";
}
test("premium calendar and clock wait for their own reading",()=>{
 for(const scene of [{timeReading:{}},{clock:{}}]){
  assert.ok(hidden({},scene));
  assert.ok(hidden({state:"playing",sceneId:"previous"},scene));
  assert.ok(hidden({state:"paused"},scene));
  for(const ready of [{state:"playing"},{finishedCue:cue},{expectsVoice:false},{state:"unavailable"},{enabled:false},{expiredCue:cue}])
    assert.equal(hidden(ready,scene),false);
 }
});
test("only premium timed labels, retain year and clock preroll",()=>{
 assert.equal(hidden({},{}),false);
 assert.equal(hidden({},{clock:{}},false),false);
 assert.equal(film.match(/style=\{timeLabelStyle\}/g).length,4);
 assert.ok(film.includes('<p className="adventure-year">{scene.year}년'));
 assert.ok(film.includes('<strong>{scene.clock.year}년'));
 assert.ok(film.includes('<div className="journey-clock-ring" aria-hidden="true"/>'));
});
