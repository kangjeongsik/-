import assert from "node:assert/strict";
import test from "node:test";
import {primeFaceVoiceOutput,releaseFaceVoiceOutput} from "../src/face-voice-output.js";

function element(src="",reject=false){
  return {src, starts:0, pauses:0, loads:0,
    getAttribute(k){return this[k]??null;},
    setAttribute(k,v){this[k]=v;}, removeAttribute(k){delete this[k];},
    play(){this.starts++;return reject?Promise.reject(new Error("blocked")):Promise.resolve();},
    pause(){this.pauses++;},load(){this.loads++;}};
}
test("tap primes the very same element immediately with 50 ms of silent local PCM",()=>{
  const e=element();assert.equal(primeFaceVoiceOutput(e),e);assert.equal(e.starts,1);
  assert.equal(e.playsinline,"");assert.equal(e.preload,"auto");
  const [type,data]=e.src.split(",");assert.equal(type,"data:audio/wav;base64");
  const bytes=Buffer.from(data,"base64");
  assert.equal(bytes.toString("ascii",0,4),"RIFF");assert.equal(bytes.toString("ascii",8,12),"WAVE");
  assert.equal(bytes.toString("ascii",36,40),"data");assert.ok(bytes.subarray(44).every(x=>x===0));
  assert.equal(bytes.readUInt32LE(40)/bytes.readUInt32LE(28),.05);
});
test("a second tap never replaces or interrupts actual speech; teardown clears its source",()=>{
  const e=element("blob:active-session");assert.equal(primeFaceVoiceOutput(e),e);
  assert.equal(e.src,"blob:active-session");assert.equal(e.starts,0);assert.equal(e.pauses,0);
  releaseFaceVoiceOutput(e);assert.equal(e.src,undefined);assert.equal(e.pauses,1);assert.equal(e.loads,1);
  assert.doesNotThrow(()=>releaseFaceVoiceOutput(null));
});
test("a refused silent unlock does not abort photo submission or invent successful narration",async()=>{
  const e=element("",true);assert.equal(primeFaceVoiceOutput(e),e);
  await new Promise(resolve=>setImmediate(resolve));assert.equal(e.starts,1);
});
