import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import React from "react";
import Reconciler from "react-reconciler";
import {createRequire} from "node:module";


const noop=()=>{};
const renderer=Reconciler({
 supportsMutation:true,now:()=>performance.now(),getRootHostContext:()=>({}),getChildHostContext:c=>c,
 prepareForCommit:noop,resetAfterCommit:noop,createInstance:(type,props)=>({type,props,focus:noop,scrollIntoView:noop,getBoundingClientRect:()=>({top:0}),...audio}),createTextInstance:text=>({text}),
 getPublicInstance:n=>n,appendInitialChild:noop,appendChild:noop,appendChildToContainer:noop,removeChild:noop,
 removeChildFromContainer:noop,insertBefore:noop,insertInContainerBefore:noop,clearContainer:noop,detachDeletedInstance:noop,
 prepareUpdate:()=>true,commitUpdate:noop,commitTextUpdate:noop,shouldSetTextContent:()=>false,finalizeInitialChildren:()=>false
});
const audio={pause:noop,play:()=>Promise.resolve(),addEventListener:noop,removeEventListener:noop,removeAttribute:noop,load:noop};
const compiled=await build({entryPoints:["src/annual-theater.jsx"],bundle:true,platform:"node",write:false,
 format:"cjs",external:["react"],loader:{".css":"empty"},plugins:[{name:"isolate-media",setup(b){
  b.onResolve({filter:/^\.\/(report-qr|annual-theater-media.jsx|use-annual-score.jsx)$/},({path})=>({path,namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:'export const ReportQrCode="qr",AnnualMedia="annual-media",useAnnualScore=()=>{};'}));
 }}]});
const mod={exports:{}};
new Function("module","require",compiled.outputFiles[0].text)(mod,createRequire(import.meta.url));
const {AnnualTheater}=mod.exports;
function cabinet(t){
 const original={window:globalThis.window,document:globalThis.document,location:globalThis.location,Image:globalThis.Image};
 Object.assign(globalThis,{window:{matchMedia:()=>({matches:false})},document:new EventTarget(),location:{protocol:"https:"},Image:class{}});
 t.mock.method(console,"info",noop);
 t.mock.timers.enable({apis:["setInterval","setTimeout","Date"],now:0});
 t.mock.method(performance,"now",()=>Date.now());
 const root=renderer.createContainer({},0,null,false,null,"",console.error,null);
 const paint=element=>{renderer.updateContainer(element,root,null,null);renderer.flushPassiveEffects();};
 t.after(()=>{paint(null);Object.assign(globalThis,original);});
 const tick=ms=>{for(let i=0;i<ms;i+=100){t.mock.timers.tick(Math.min(ms-i,100));renderer.flushPassiveEffects();}};
 const byType=(type,match=()=>true)=>{
   function find(n){
     if(!n)return;
     if(n.type===type&&match(n.memoizedProps))return n.memoizedProps;
     return find(n.child)??find(n.sibling);
   }
   return find(root.current);
 };
 const result={type:"annual",annualYear:2027,readingDate:"2026-12-12",report:{mode:"ai",sections:["summary","spring","summer","autumn","winter","closing","wealth","career","love",...Array.from({length:12},(_,i)=>"month"+(i+1))].map(key=>({key,body:"Sample "+key+"."}))}};
 const spoken=[],finishes=[]; const narration={enabled:true,state:"loading",prepareScene:noop,stop:noop,playScene:(text,{onFinished,sceneId})=>spoken.push({text,onFinished,sceneId})};
 const render=(state,sceneId=spoken.at(-1)?.sceneId)=>{narration.state=state;narration.sceneId=sceneId;paint(React.createElement(AnnualTheater,{result,narration,soundOn:true,finish:()=>finishes.push(1)}));};
 const click=p=>{p.onClick();renderer.flushPassiveEffects();};
 const skip=()=>click(byType("button",p=>p.className==="consultation-skip"));
 return {paint,render,tick,byType,skip,click,finishes,spoken,cue:()=>byType("main")["data-annual-cue"]};
}
test("annual hides content until its own audio plays, never advances before natural end",t=>{
 const {render,tick,cue,byType,spoken}=cabinet(t);
 const reading=()=>byType("div",p=>p.className==="time-reading");
 render("loading");tick(60000);assert.equal(cue(),"opening");assert.equal(reading(),undefined);
 render("playing","annual:stale");tick(300);assert.equal(reading(),undefined);
 render("playing");tick(60000);assert.equal(cue(),"opening");assert.ok(reading());
 spoken.at(-1).onFinished();render("ended");tick(900);assert.equal(cue(),"opening");
 tick(200);assert.notEqual(cue(),"opening");assert.equal(reading(),undefined);
});
test("annual keeps a failed cue and receipt with no premature captions or automatic retry during warning",t=>{
 const {render,tick,cue,byType,finishes}=cabinet(t);
 render("loading");tick(1700);render("unavailable");tick(14900);
 assert.equal(cue(),"opening");assert.deepEqual(finishes,[]);assert.equal(byType("div",p=>p.className==="time-reading"),undefined);
 assert.equal(byType("button",p=>p.children==="음성 다시 재생"),undefined);
 assert.equal(byType("button",p=>p.className==="consultation-skip"),undefined);
});
test("annual deliberate mute before failure still uses caption-led timing",t=>{
 const {render,tick,cue,byType,click}=cabinet(t);render("loading");tick(13500);
 assert.equal(cue(),"opening");
 click(byType("button",p=>p.className==="consultation-narration-mute"));
 const before=cue();tick(12500);assert.notEqual(cue(),before);
});
test("annual no-choice advances to closing; QR stays hidden until both voice and closing film finish",t=>{
 const {render,tick,cue,byType,skip,finishes,spoken}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 assert.ok(byType("div",p=>p.className==="time-doors"));
 tick(29900);assert.equal(cue(),undefined);tick(100);assert.equal(cue(),"closing");
 tick(300);render("playing");
 byType("annual-media",p=>p.scene?.id==="closing").onClosingMediaSettled();renderer.flushPassiveEffects();
 tick(5000);assert.equal(byType("aside"),undefined);assert.deepEqual(finishes,[]);
 assert.equal(spoken.at(-1).text,"Sample closing.");
 spoken.at(-1).onFinished();render("ended");tick(1100);assert.ok(byType("aside"));
 tick(5000);byType("qr").onImageReady(true);renderer.flushPassiveEffects();tick(59800);assert.deepEqual(finishes,[]);tick(500);assert.deepEqual(finishes,[1]);
});
test("annual failed epilogue holds 15s then text leads to QR",t=>{
 const {render,tick,cue,byType,skip,finishes}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 tick(30300);assert.equal(cue(),"closing");render("unavailable");tick(14900);
 assert.equal(cue(),"closing");assert.equal(byType("aside"),undefined);assert.deepEqual(finishes,[]);
 assert.equal(byType("button",p=>p.className==="consultation-skip"),undefined);
});


const filmBundle=await build({entryPoints:["src/consultation-film.jsx"],bundle:true,platform:"node",write:false,
 format:"cjs",external:["react","react-dom"],loader:{".css":"empty"},plugins:[{name:"isolate-photo-media",setup(b){
  b.onResolve({filter:/^\.\/photo-(film|capture)(?:\.js)?$/},({path})=>({path,namespace:"mock-photo"}));
  b.onLoad({filter:/.*/,namespace:"mock-photo"},()=>({contents:'export const photoFilm=()=>null,PhotoGeometry=()=>null,artwork=()=>null;'}));
 }}]});
const filmModule={exports:{}};
new Function("module","require",filmBundle.outputFiles[0].text)(filmModule,createRequire(import.meta.url));
const {ConsultationOpening,ConsultationFilm}=filmModule.exports;
test("pre-report Saju stage reaches analysis with voice unavailable and without requesting narration",t=>{
 const {paint,tick,byType}=cabinet(t);
 const calls=[];
 const narration={enabled:false,state:"unavailable",stop:noop,playScene:()=>calls.push("dynamic"),playTarotOpening:()=>calls.push("fixed")};
 paint(React.createElement(ConsultationOpening,{kind:"saju",voice:true,narration,finish:()=>calls.push("finish")}));
 assert.ok(byType("p",p=>p.children==="첫 상담 장면을 준비하고 있어요."));
 tick(1400);
 assert.deepEqual(calls,["finish"]);
});
test("Tarot fixed opening ignores stale playback and hands off only at natural sound end",t=>{
 const {paint,tick,byType}=cabinet(t);
 const calls=[];
 const narration={enabled:true,state:"loading",sceneId:"old",stop:noop,playTarotOpening:options=>calls.push(options)};
 const render=()=>paint(React.createElement(ConsultationOpening,{kind:"tarot",voice:true,narration,finish:()=>calls.push("finish")}));
 render();tick(33000);
 assert.equal(calls.length,1);assert.equal(calls[0].sceneId,"opening:tarot");
 assert.equal(byType("p",p=>p.children==="모든 이야기를 기억하려 애쓰지 않으셔도 됩니다."),undefined);
 narration.sceneId=calls[0].sceneId;narration.state="playing";render();
 assert.ok(byType("p",p=>p.children==="모든 이야기를 기억하려 애쓰지 않으셔도 됩니다."));
 calls[0].onFinished();tick(100);assert.equal(calls.at(-1),"finish");
});
test("result-ready Saju hides reading on wrong audio id and stays in place on terminal failure",t=>{
 const {paint,tick,byType}=cabinet(t);
 const calls=[];
 const narration={enabled:true,state:"loading",sceneId:"prior",stop:noop,prepareScene:noop,playScene:(text,options)=>calls.push({text,...options})};
 const result={id:"synthetic-saju",type:"saju",partial:true,report:{mode:"ai",sections:[{key:"today",title:"오늘",body:"오늘의 첫 시험 문장입니다."},{key:"work",title:"일",body:"오늘의 두 번째 시험 문장입니다."}]}};
 const render=()=>paint(React.createElement(ConsultationFilm,{result,settings:{},music:false,volume:0,soundOn:true,narration,finish:()=>calls.push("finish")}));
 render();const video=byType("video");if(video)video.onEnded();tick(5000);
 const reading=()=>byType("p",p=>p.className==="film-reading");
 assert.ok(calls[0]?.sceneId?.startsWith("film:saju:"));assert.equal(reading(),undefined);
 narration.state="playing";render();tick(2000);assert.equal(reading(),undefined);
 narration.sceneId=calls[0].sceneId;render();tick(2000);assert.ok(reading());
 narration.state="unavailable";render();tick(200000);
 assert.equal(reading(),undefined);assert.equal(calls.length,1);
 assert.equal(byType("button",p=>p.children==="음성 다시 재생"),undefined);
});
