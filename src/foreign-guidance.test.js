import test from "node:test";
import assert from "node:assert/strict";
import {startLocaleGuidance} from "./foreign-guidance.js";

function setup(locale="en-US"){
 const doc=new EventTarget();
 doc.hidden=false;
 const calls=[];
 let cancels=0;
 const engine={getVoices:()=>[{lang:"ko-KR",localService:true},{lang:locale,localService:true}],speak:u=>calls.push(u),cancel:()=>cancels++};
 class Utterance{constructor(text){this.text=text;}}
 return {calls,get cancels(){return cancels;},deps:{engine,doc,Utterance,timeout:30}};
}
test("all three welcomes resolve only on actual matching local onstart",async()=>{
 for(const [locale,bcp47] of [["en","en-US"],["ja","ja-JP"],["zh-CN","zh-CN"]]){
  const s=setup(bcp47), clip=startLocaleGuidance(locale,"welcome",s.deps);
  const u=s.calls[0]; assert.equal(u.voice.lang,bcp47);
  assert.equal(u.voice.localService,true);
  let heard=false;clip.started.then(()=>heard=true);
  await Promise.resolve();assert.equal(heard,false);
  u.onstart();await clip.started;assert.equal(heard,true);
  u.onend();assert.equal(s.cancels,0);
 }
});
test("wrong locale or cloud-only voice cannot start",async()=>{
 const s=setup("zh-TW");
 s.deps.engine.getVoices=()=>[{lang:"zh-TW",localService:true},{lang:"zh-CN",localService:false}];
 await assert.rejects(startLocaleGuidance("zh-CN","welcome",s.deps).started);
 assert.equal(s.calls.length,0);
});
test("timeout cancels and rejects an utterance the browser queued but did not play",async()=>{
 const s=setup(); const clip=startLocaleGuidance("en","welcome",s.deps);
 await assert.rejects(clip.started,/did not start/);
 assert.equal(s.cancels,1);assert.equal(s.calls[0].onstart,null);
});
test("stale cleanup cannot cancel a later stage, and hiding aborts the active one",async()=>{
 const s=setup(), oldSignal=new AbortController();
 const old=startLocaleGuidance("en","welcome",{...s.deps,signal:oldSignal.signal});
 const oldTimeout=assert.rejects(old.started,/cancelled/);
 const recent=startLocaleGuidance("en","pay",s.deps);
 await oldTimeout; const pending=assert.rejects(recent.started,/cancelled/);
 assert.equal(s.cancels,1);
 oldSignal.abort();old.stop();assert.equal(s.cancels,1);
 s.deps.doc.hidden=true;s.deps.doc.dispatchEvent(new Event("visibilitychange"));
 await pending;assert.equal(s.cancels,2);
});
test("speech engine error before start rejects instead of treating queued audio as audible",async()=>{
 const s=setup(); const clip=startLocaleGuidance("en","welcome",s.deps);
 const rejected=assert.rejects(clip.started,/playback failed/);
 s.calls[0].onerror();await rejected;
});
