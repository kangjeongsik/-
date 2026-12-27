import test from "node:test";
import assert from "node:assert/strict";
import {audibleStart,clipOnset,firstSpeech,followOnset} from "../src/face-onset.js";
function pcm(t,level=.1){
 const x=new Float32Array(24000);x.fill(level,Math.round(t*24000));
 return {sampleRate:24000,numberOfChannels:1,length:x.length,getChannelData:()=>x};
}
for(const [t,level,expected] of [[0,.2,0],[.19,.2,.19],[.19,.0001,.19],[.19,0,0],[.53,.02,.53],[.01,.1,0]]){
 test("onset "+t+" level "+level,()=>assert.equal(audibleStart(pcm(t,level)),expected));
}
test("read prefix once and cache decode error fallback",async()=>{
 let reads=0;
 const blob={slice(a,b){assert.equal(b,98304);reads++;return new Blob()}};
 class Decoder{async decodeAudioData(){return pcm(.19)}}
 assert.equal(await clipOnset(blob,Decoder),.19);
 assert.equal(await clipOnset(blob,Decoder),.19);
 assert.equal(reads,1);assert.equal(await clipOnset(new Blob(),class{decodeAudioData(){throw Error()}}),0);
});
test("validated provider timestamp for first cue only",async()=>{
 const a={start:0,end:2,tokenStarts:[.19,.51]},b={start:2,end:4,tokenStarts:[2.3,2.5]},c={points:[a,b]};
 assert.equal(await firstSpeech(c,a,"안녕"),.19);assert.equal(await firstSpeech(c,b,"안녕"),0);
 assert.equal(await firstSpeech(c,a,"안녕하세요"),0);
});
test("stall, pause, seek, visibility, old frame after cancel",()=>{
 const el=Object.assign(new EventTarget(),{currentTime:0,paused:false});
 let frame,value,live=true;const win={requestAnimationFrame(f){frame=f},cancelAnimationFrame(){}};
 const stop=followOnset(el,.19,()=>live,v=>value=v,win);
 frame();assert.equal(value,false);el.currentTime=.18;frame();assert.equal(value,false);
 el.paused=true;el.dispatchEvent(new Event('pause'));assert.equal(value,false);
 el.currentTime=.20;el.paused=false;el.dispatchEvent(new Event('playing'));assert.equal(value,true);
 el.currentTime=.1;el.dispatchEvent(new Event('seeked'));assert.equal(value,false);
 live=false;el.currentTime=.3;frame();assert.equal(value,false);
 stop();live=true;frame();assert.equal(value,false);
});

test("opening topic follows media progress before caption, never a stale clock",()=>{
  const el=Object.assign(new EventTarget(),{currentTime:0,paused:false});
  let frame,live=true;
  const events=[],win={requestAnimationFrame(f){frame=f},cancelAnimationFrame(){}};
  const stop=followOnset(el,.185,()=>live,(caption,advanced)=>events.push([caption,advanced]),win);
  frame();assert.deepEqual(events.at(-1),[false,false]);
  el.currentTime=.003;frame();assert.deepEqual(events.at(-1),[false,false]);
  el.currentTime=.090;frame();assert.deepEqual(events.at(-1),[false,true]);
  el.currentTime=.185;frame();assert.deepEqual(events.at(-1),[true,true]);
  const n=events.length;live=false;el.dispatchEvent(new Event("playing"));
  stop();live=true;frame();assert.equal(events.length,n);
});
test("direct start keeps the painted line before play",()=>{
  const el=Object.assign(new EventTarget(),{currentTime:0,paused:true});
  let value;
  followOnset(el,0,()=>true,(caption,advanced)=>value=[caption,advanced],{cancelAnimationFrame(){}})();
  assert.deepEqual(value,[true,false]);
});
import {topicDue} from "../src/face-onset.js";
test("tiny prepaint seek and edge cases",()=>{
  for(const at of [0,NaN,undefined])assert.equal(topicDue(0,at),true);
  for(const at of [.185,1.20,2.20]) {
    for(const pos of [0,.000001,.002,Math.max(0,at-.201)])assert.equal(topicDue(pos,at),false);
    for(const pos of [Math.max(.01,at-.199),at,at+.01])assert.equal(topicDue(pos,at),true);
  }
  assert.equal(topicDue(.009,.05),false);assert.equal(topicDue(.01,.05),true);
  assert.equal(topicDue(.005,.005),true);
});
test("1.2s lead remains pending for tiny seek and cannot unlock from paused seek",()=>{
 const el=Object.assign(new EventTarget(),{paused:true,currentTime:.003});
 let frame,unlocked=0,pending=true;
 const stop=followOnset(el,1.2,()=>true,(caption,near)=>{
  if(pending&&near){unlocked++;pending=false;}
 },{requestAnimationFrame(f){frame=f},cancelAnimationFrame(){}});
 el.currentTime=1.03;el.dispatchEvent(new Event("seeked"));assert.equal(unlocked,0);
 el.currentTime=.003;el.paused=false;el.dispatchEvent(new Event("playing"));
 frame();assert.equal(unlocked,0);
 el.currentTime=.999;frame();assert.equal(unlocked,0);
 el.currentTime=1.02;frame();assert.equal(unlocked,1);
 el.paused=true;el.dispatchEvent(new Event("pause"));
 el.paused=false;el.dispatchEvent(new Event("playing"));frame();assert.equal(unlocked,1);
 stop();
});
test("late token, pause, resume, seek back, stale generation",async()=>{
 const p={start:0,end:5,tokenStarts:[2.2]},at=await firstSpeech({points:[p]},p,"A");
 assert.equal(at,2.2);
 const el=Object.assign(new EventTarget(),{currentTime:.00001,paused:false});
 let frame,live=true;
 const events=[],win={requestAnimationFrame(f){frame=f},cancelAnimationFrame(){}};
 const stop=followOnset(el,at,()=>live,(a,b)=>events.push([a,b]),win);
 el.currentTime=2.11;el.paused=true;el.dispatchEvent(new Event("seeked"));
 assert.deepEqual(events.at(-1),[false,false]);
 el.currentTime=1.2;el.paused=true;el.dispatchEvent(new Event("pause"));
 assert.deepEqual(events.at(-1),[false,false]);
 el.paused=false;el.dispatchEvent(new Event("playing"));
 el.currentTime=2.11;frame();assert.deepEqual(events.at(-1),[false,true]);
 el.currentTime=2.2;frame();assert.deepEqual(events.at(-1),[true,true]);
 el.currentTime=.0001;el.dispatchEvent(new Event("seeked"));assert.deepEqual(events.at(-1),[false,false]);
 live=false;const count=events.length;el.currentTime=2.3;frame();stop();live=true;frame();
 assert.equal(events.length,count);
});
