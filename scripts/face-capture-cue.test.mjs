import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createFaceCaptureCue} from "../src/photo-face-capture-cue.js";
test("Android-like browser without Korean TTS plays all four prerecorded cues and honors mute",async t=>{
 const played=[],stopped=[],fetched=[];
 class AudioContext{
   state="suspended";
   destination={};
   resume(){this.state="running";return Promise.resolve();}
   close(){this.state="closed";return Promise.resolve();}
   decodeAudioData(b){const f=Buffer.from(b);assert.equal(f.toString("ascii",0,4),"RIFF");return Promise.resolve({length:f.length});}
   createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
   createBufferSource(){return {connect(n){return n;},disconnect(){},start(){played.push(this.buffer.length);},stop(){stopped.push(this.buffer.length);}};}
 }
 const old=globalThis.window;
 globalThis.window={AudioContext,speechSynthesis:{getVoices:()=>[]}};
 t.after(()=>{globalThis.window=old;});
 t.mock.method(globalThis,"fetch",async path=>{fetched.push(path);const bytes=await readFile(new URL("../public"+path,import.meta.url));return new Response(bytes);});
 let volume=.6;
 const cue=createFaceCaptureCue(()=>volume);
 cue.prime();
 for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,5));
 for(const step of ["prepare",3,2,1])cue.play(step);
 assert.deepEqual(fetched,["prepare","3","2","1"].map(x=>"/face-capture-audio/"+x+".wav"));
 assert.equal(played.length,4);
 assert.equal(new Set(played).size,4);
 volume=0;cue.play("prepare");
 assert.equal(played.length,4);
 assert.equal(stopped.length,4);
 cue.dispose();cue.play(3);assert.equal(played.length,4);
});

import {guardVisibleCapture,startFaceCaptureCountdown} from "../src/photo-face-capture-cue.js";

test("busy camera still announces every countdown step in sequence before one capture",t=>{
  t.mock.timers.enable({apis:["setInterval"]});
  let now=0,captures=0;const steps=[],visibility=new EventTarget();
  visibility.hidden=false;
  const stop=startFaceCaptureCountdown({visibility,now:()=>now,prepareMs:3200,isStable:()=>true,
    onStep:step=>steps.push(step),onCancel:()=>assert.fail("unexpected cancellation"),onCapture:()=>captures++});
  for(const time of [9000,11500,15500,16600,18000]){now=time;t.mock.timers.tick(200);}
  assert.deepEqual(steps,["prepare",3,2,1]);assert.equal(captures,1);stop();
});

for(const timeToHide of [0,5000]){
  test("background tab cancels capture immediately at "+timeToHide+" ms and never resumes from stale steps",t=>{
    t.mock.timers.enable({apis:["setInterval"]});
    let now=0,captures=0,cancelled=0;const steps=[],visibility=new EventTarget();
    visibility.hidden=false;
    startFaceCaptureCountdown({visibility,now:()=>now,prepareMs:3200,isStable:()=>true,
      onStep:step=>steps.push(step),onCancel:()=>cancelled++,onCapture:()=>captures++});
    for(now=200;now<=timeToHide;now+=200)t.mock.timers.tick(200);
    const before=steps.length;
    visibility.hidden=true;visibility.dispatchEvent(new Event("visibilitychange"));
    assert.equal(cancelled,1);
    visibility.hidden=false;visibility.dispatchEvent(new Event("visibilitychange"));
    now=25000;t.mock.timers.tick(8000);
    assert.equal(steps.length,before);assert.equal(captures,0);assert.equal(cancelled,1);
  });
}

test("committed capture recordings fit the face announcement and each digit window",async()=>{
 for(const [cue,budget] of [["prepare",3200],["3",1000],["2",1000],["1",1000]]){
   const wav=await readFile(new URL("../public/face-capture-audio/"+cue+".wav",import.meta.url));
   assert.equal(wav.toString("ascii",0,4),"RIFF");assert.equal(wav.toString("ascii",8,12),"WAVE");
   let rate,bytes;
   for(let p=12;p+8<=wav.length;){
     const id=wav.toString("ascii",p,p+4),size=wav.readUInt32LE(p+4);
     assert.ok(p+8+size<=wav.length);
     if(id==="fmt ")rate=wav.readUInt32LE(p+16);
     if(id==="data")bytes=size;
     p+=8+size+(size%2);
   }
   const duration=bytes/rate*1000;
   assert.ok(duration>0&&duration<=budget-250,cue+" duration: "+duration);
 }
});

test("a quick hide-and-return cannot commit a burst started in the previous view",()=>{
 const visibility=new EventTarget();visibility.hidden=false;
 const first=guardVisibleCapture(visibility);
 assert.equal(first.active(),true);
 visibility.hidden=true;visibility.dispatchEvent(new Event("visibilitychange"));
 visibility.hidden=false;visibility.dispatchEvent(new Event("visibilitychange"));
 assert.equal(first.active(),false);first.dispose();
 const next=guardVisibleCapture(visibility);assert.equal(next.active(),true);next.dispose();
});