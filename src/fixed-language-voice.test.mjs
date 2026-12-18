import test from "node:test";
import assert from "node:assert/strict";
import {prepareFixedVoice,createFixedVoicePlayback,fixedVoiceProfiles} from "./fixed-language-voice.mjs";
function fake(){
 const c={state:"running",currentTime:0,output:0,stamp:1,scheduled:[],listeners:new Set(),destination:{},
 getOutputTimestamp(){return {contextTime:this.output,performanceTime:this.stamp};},
 createBufferSource(){return {connect(){},disconnect(){},stop(){this.stopped=true;},start(t){c.scheduled.push({t,s:this});}};},
 addEventListener(_,f){this.listeners.add(f);},removeEventListener(_,f){this.listeners.delete(f);},
 change(s){this.state=s;for(const f of this.listeners)f();},
 decodeAudioData(bytes){const samples=new Float32Array(1000);if(new Uint8Array(bytes)[0]!==0)samples.fill(.2,100);return Promise.resolve({duration:1,sampleRate:1000,getChannelData:()=>samples});}
 };
 let frame;return {c,frame:f=>{frame=f;return 1;},cancelFrame:()=>{frame=null;},tick(t){c.output=t;const f=frame;frame=null;f?.();}};
}
function loader(locale,sections,{silent=false}={}){
 return async({order})=>({order,locale,voice:fixedVoiceProfiles[locale].name,text:sections[order].text,bytes:Uint8Array.from({length:520},()=>silent?0:1).buffer});
}
for(const locale of Object.keys(fixedVoiceProfiles)){
 test(locale+" waits for all decodes, plays without queue gaps, and follows physical output clock",async()=>{
  const {c,frame,cancelFrame,tick}=fake(), sections=[{text:"opening"},{text:"middle"},{text:"final"}];
  const load=loader(locale,sections);let release;const tail=new Promise(r=>{release=r;});
  let ready=false;const job=prepareFixedVoice({sections,context:c,locale,load:async a=>{if(a.order===2)await tail;return load(a);}}).then(r=>{ready=true;return r;});
  await new Promise(r=>setImmediate(r));assert.equal(ready,false);assert.equal(c.scheduled.length,0);
  release();const clips=await job;const captions=[];let finished=0;
  const play=createFixedVoicePlayback({context:c,clips,onCaption:x=>captions.push(x?.text??null),onDone:()=>finished++,frame,cancelFrame});
  assert.equal(play.start(),true);assert.deepEqual(c.scheduled.map(x=>x.t),[.12,1.12,2.12]);assert.equal(play.start(),false);
  c.currentTime=1; c.stamp=0; tick(.9);assert.deepEqual(captions,[]); c.stamp=1; tick(.21);assert.deepEqual(captions,[]);
  tick(.23);assert.equal(captions.at(-1),"opening");tick(1.15);assert.equal(captions.at(-1),null);tick(1.23);assert.equal(captions.at(-1),"middle");
  tick(2.24);assert.equal(captions.at(-1),"final");assert.equal(finished,0);tick(3.13);assert.equal(finished,1);assert.equal(captions.at(-1),null);
 });
 test(locale+" refuses missing, wrong-language, wrong wording and silent audio before any playback",async()=>{
  const {c}=fake(),sections=[{text:"exact"}];const original=await loader(locale,sections)({order:0});
  for(const o of [null,{...original,locale:"ko"},{...original,voice:"OS default"},{...original,text:"different"},{...original,order:1}]){
   await assert.rejects(prepareFixedVoice({context:c,locale,sections,load:async()=>o}),/voice_asset_mismatch/);
  }
  await assert.rejects(prepareFixedVoice({context:c,locale,sections,load:loader(locale,sections,{silent:true})}),/silent_voice/);
  assert.equal(c.scheduled.length,0);
 });
 test(locale+" clears caption on interruption and stops after customer exit",async()=>{
  const {c,frame,cancelFrame,tick}=fake(),sections=[{text:"one"},{text:"two"}];const captions=[];
  const clips=await prepareFixedVoice({context:c,locale,sections,load:loader(locale,sections)});
  const play=createFixedVoicePlayback({context:c,clips,onCaption:x=>captions.push(x?.text??null),frame,cancelFrame});
  play.start();tick(.25);assert.equal(captions.at(-1),"one");c.change("suspended");assert.equal(captions.at(-1),null);
  tick(1.3);assert.equal(captions.at(-1),null);c.change("running");tick(1.3);assert.equal(captions.at(-1),"two");
  play.stop();tick(1.7);assert.equal(captions.at(-1),null);assert.ok(c.scheduled.every(x=>x.s.stopped));assert.equal(c.listeners.size,0);
 });
}
