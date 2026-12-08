import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import test from "node:test";
import {selectPhotoNarrator,speakPhotoNarration} from "./photo-narration-voice.js";

const source=name=>readFileSync(new URL(name,import.meta.url),"utf8");
test("the three non-annual wait videos use present assets and keep decorative media non-blocking",()=>{
  const code=source("analysis-wait-loop.jsx");
  const clips=[...code.matchAll(/\b(saju|tarot|premium):"(\/[^"]+\.mp4)"/g)];
  assert.deepEqual(clips.map(match=>match[1]),["saju","tarot","premium"]);
  for(const [, , path] of clips) assert.ok(statSync(new URL("../public"+path,import.meta.url)).size>100000,path);
  assert.match(code,/autoPlay muted playsInline loop/);
  assert.match(code,/prefers-reduced-motion: reduce/);
  assert.match(code,/onError=\{\(\)=>\{setPlaying\(false\);setFailed\(true\);/);
  assert.match(source("fortune-story.jsx"),/<AnalysisWaitLoop key=\{kind\} kind=\{kind\}\/>/);
  assert.match(source("premium-experience.jsx"),/<AnalysisWaitLoop kind="premium" enabled=\{enabled\}\/>/);
});

const make=(name,lang,options={})=>({name,voiceURI:name,lang,localService:true,...options});
const heami=make("Heami","ko-KR");
const normal=make("Default","ko-KR",{default:true});
const natural=make("Korean Natural","ko-KR");
const remote=make("Remote Korean","ko-KR",{localService:false});
const en=make("English","en-US",{default:true});
test("photo narration defaults to an installed Korean voice while honoring explicit choices and captions",()=>{
  const voices=[heami,normal,natural,remote,en];
  assert.equal(selectPhotoNarrator(voices),natural);
  assert.equal(selectPhotoNarrator(voices,normal.voiceURI),normal);
  assert.equal(selectPhotoNarrator(voices,heami.voiceURI,true),heami);
  assert.equal(selectPhotoNarrator(voices,"",true),undefined);
  assert.equal(selectPhotoNarrator(voices,en.voiceURI,true),undefined);
  assert.equal(selectPhotoNarrator([en,remote]),undefined);
  assert.equal(selectPhotoNarrator([en,heami]),heami);
});

test("photo playback queues audio using the chosen Korean voice, not text-only fallback",()=>{
  const old={window:globalThis.window,SpeechSynthesisUtterance:globalThis.SpeechSynthesisUtterance,localStorage:globalThis.localStorage};
  let queued,onStart=0,onDone=0;
  try{
    Object.defineProperty(globalThis,"localStorage",{configurable:true,writable:true,value:{getItem:()=>null}});
    globalThis.window={speechSynthesis:{getVoices:()=>[en,normal],resume(){},speak(u){queued=u;}}};
    globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
    assert.equal(speakPhotoNarration("test reading",.95,()=>onDone++,.8,{onStart:()=>onStart++}),true);
    assert.equal(queued.voice,normal);
    assert.equal(queued.lang,"ko-KR");
    queued.onstart();queued.onend();
    assert.deepEqual([onStart,onDone],[1,1]);
  } finally {
    for(const [key,value] of Object.entries(old))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  }
});