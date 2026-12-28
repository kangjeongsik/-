import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {topicDue} from "../src/face-onset.js";
const read=name=>readFileSync(new URL("../src/"+name+".jsx",import.meta.url),"utf8");
const film=read("consultation-film");
const gate=["tarotTopic","waitForTopic","deferTopic"].map(name=>film.match(new RegExp("const "+name+"=[^;]+;"))[0]).join("\n");
const deferred=(type,extra={})=>runInNewContext(gate+"deferTopic",{
  result:{type},captionActive:true,tarotDoors:false,premiumOpening:false,premiumBody:false,expectsVoice:true,voiceFailed:false,
  speaking:false,voiceFinished:false,captionStarted:false,titleId:null,bridge:false,...extra
});
test("couple and premium introduction wait for their own caption or speech",()=>{
  for(const [type,flags] of [["couple",{}],["premium",{premiumOpening:true}]]){
    assert.equal(deferred(type,flags),true);
    for(const ready of [{captionStarted:true},{speaking:true},{voiceFinished:true},{expectsVoice:false},{voiceFailed:true}])
      assert.equal(deferred(type,{...flags,...ready}),false);
  }
  assert.equal(deferred("premium",{premiumBody:true,speaking:true}),true);
  assert.equal(deferred("premium",{premiumBody:true,titleId:"prepared"}),false);
  assert.equal(deferred("tarot"),true);
  for(const ready of [{captionStarted:true},{voiceFailed:true},{expectsVoice:false},{tarotDoors:true},{captionActive:false}])
    assert.equal(deferred("tarot",ready),false);
});
test("annual title follows current reading and leaves silent, QR and recovery screens visible",()=>{
  const condition=read("annual-theater").match(/tabIndex=\{-1\}>\{([^?]+)\?<span aria-hidden="true"/)[1];
  const hidden=extra=>runInNewContext(condition,{voiced:true,revealReading:false,voiceFailed:false,showQr:false,...extra});
  assert.equal(hidden({}),true);
  for(const state of [{revealReading:true},{voiced:false},{showQr:true},{voiceFailed:true}])assert.equal(hidden(state),false);
});
test("each independent face file waits for its onset, same-file resume retains a revealed topic",()=>{
  const rule=read("face-advisor-player").match(/const pendingTitle=[^;]+topicDue[^;]+;/)[0];
  const waits=extra=>runInNewContext(rule+"pendingTitle",{index:2,el:{currentTime:0},at:.8,topicDue,
    resume:false,fileChange:true,firstLine:{index:2,pendingTitle:false},...extra});
  assert.equal(waits({}),true);
  assert.equal(waits({at:0}),false);
  assert.equal(waits({resume:true,fileChange:false}),false);
  assert.equal(waits({resume:true,fileChange:true}),true);
  assert.equal(waits({el:{currentTime:.8}}),false);
});
