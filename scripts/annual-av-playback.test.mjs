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
const audio={};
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
 const spoken=[],finishes=[]; const narration={enabled:true,state:"loading",prepareScene:noop,stop:noop,playScene:(text,{onFinished})=>spoken.push({text,onFinished})};
 const render=state=>{narration.state=state;paint(React.createElement(AnnualTheater,{result,narration,soundOn:true,finish:()=>finishes.push(1)}));};
 const click=p=>{p.onClick();renderer.flushPassiveEffects();};
 const skip=()=>click(byType("button",p=>p.className==="consultation-skip"));
 return {render,tick,byType,skip,click,finishes,spoken,cue:()=>byType("main")["data-annual-cue"]};
}
test("annual late voice should not cut",t=>{
 const {render,tick,cue}=cabinet(t);render("loading");tick(9000);render("playing");tick(2000);assert.equal(cue(),"opening");
});
test("annual keeps final QR for a minute after speech; no selection advances to closing",t=>{
 const {render,tick,cue,byType,skip,finishes,spoken}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 assert.ok(byType("div",p=>p.className==="time-doors"));
 tick(21900);assert.equal(cue(),undefined);tick(100);assert.equal(cue(),"closing");
 tick(300);render("playing");tick(2000);
 const film=byType("annual-media",p=>p.scene?.id==="closing");
 assert.ok(film);film.onClosingMediaSettled();renderer.flushPassiveEffects();
 tick(18000);assert.equal(byType("aside"),undefined);assert.deepEqual(finishes,[]);
 assert.equal(spoken.at(-1).text,"Sample closing.");spoken.at(-1).onFinished();renderer.flushPassiveEffects();render("ended");
 tick(10);assert.ok(byType("aside"));
 tick(59800);assert.deepEqual(finishes,[]);tick(500);assert.deepEqual(finishes,[1]);
});
test("annual waiting or stalled voice is bounded and muted playback remains caption-led",t=>{
 const {render,tick,cue,byType,click}=cabinet(t);render("loading");tick(13500);
 assert.notEqual(cue(),"opening");
 click(byType("button",p=>p.className==="consultation-narration-mute"));
 const before=cue();tick(8500);assert.notEqual(cue(),before);
});


test("annual QR waits for the closing film or deliberate skip even when closing voice ends first",t=>{
 const {render,tick,byType,skip,spoken}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 tick(22000);tick(300);render("playing");
 spoken.at(-1).onFinished();render("ended");tick(100);
 assert.equal(byType("aside"),undefined);
 skip();tick(100);assert.ok(byType("aside"));
});

test("failed closing voice requires a choice before displaying the QR; caption finish remains usable",t=>{
 const {render,tick,byType,skip,click}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 tick(22000);tick(300);render("unavailable");tick(100);
 assert.equal(byType("aside"),undefined);
 assert.ok(byType("div",p=>p.className==="time-closing-recovery"));
 click(byType("button",p=>p.children==="자막으로 마무리"));
 tick(17000);assert.ok(byType("aside"));
});
test("long-stuck closing audio enters recovery then returns unattended without ever showing QR",t=>{
 const {render,tick,byType,skip,finishes}=cabinet(t);
 render("idle");
 for(let n=0;n<8&&!byType("div",p=>p.className==="time-doors");n++)skip();
 tick(22000);tick(300);render("playing");tick(119000);
 assert.equal(byType("aside"),undefined);
 assert.equal(byType("div",p=>p.className==="time-closing-recovery"),undefined);
 tick(1300);assert.ok(byType("div",p=>p.className==="time-closing-recovery"));
 assert.equal(byType("aside"),undefined);
 tick(60000);assert.deepEqual(finishes,[1]);assert.equal(byType("aside"),undefined);
});
