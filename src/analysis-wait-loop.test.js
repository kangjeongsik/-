import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import test from "node:test";
import {selectPhotoNarrator,speakPhotoNarration} from "./photo-narration-voice.js";

const source=name=>readFileSync(new URL(name,import.meta.url),"utf8");
import {waitingClips,waitClip} from "./analysis-wait-sequences.js";
test("each 6-shot montage uses existing clips and repeats only its atmospheric tail",()=>{
 for(const [kind,clips] of Object.entries(waitingClips)){
   assert.equal(new Set(clips).size,6);
   for(const path of clips)assert.ok(statSync(new URL("../public"+path,import.meta.url)).size>100000,path);
   assert.equal(waitClip(kind,0),"/wait-films/"+kind+"-prologue.mp4");
   assert.ok(statSync(new URL("../public"+waitClip(kind,0),import.meta.url)).size<4500000);
   assert.deepEqual([1,2,3,4].map(i=>waitClip(kind,i)),[clips[4],clips[5],clips[4],clips[5]]);
 }
 assert.equal(waitClip("face",0),"/wait-films/face-optical-light.mp4");
 assert.equal(waitClip("palm",0),"/wait-films/palm-prologue.mp4");
 const code=source("analysis-wait-loop.jsx");
 assert.match(code,/autoPlay muted playsInline/);
 assert.match(code,/prefers-reduced-motion: reduce/);
 assert.ok(code.includes("onError={()=>settle(false)} onEnded={()=>settle(true)}"));
 assert.ok(source("fortune-story.jsx").includes('<AnalysisWaitLoop key={kind} kind={kind}/>'));
 assert.ok(source("premium-experience.jsx").includes('<AnalysisWaitLoop kind="premium" enabled={enabled}/>'));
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