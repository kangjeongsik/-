// Exercise the actual Film and Opening React hooks with a virtual clock. No provider calls.
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import React from "react";
import Reconciler from "react-reconciler";
import {createRequire} from "node:module";
import {bomisoriAllowedScripts} from "../server/bomisori-voice.js";

const noop=()=>{};
const renderer=Reconciler({
 supportsMutation:true,now:()=>performance.now(),getRootHostContext:()=>({}),getChildHostContext:c=>c,
 prepareForCommit:noop,resetAfterCommit:noop,createInstance:(type,props)=>({type,props}),createTextInstance:text=>({text}),
 getPublicInstance:n=>n,appendInitialChild:noop,appendChild:noop,appendChildToContainer:noop,removeChild:noop,
 removeChildFromContainer:noop,insertBefore:noop,insertInContainerBefore:noop,clearContainer:noop,detachDeletedInstance:noop,
 prepareUpdate:()=>true,commitUpdate:noop,commitTextUpdate:noop,shouldSetTextContent:()=>false,finalizeInitialChildren:()=>false
});
const compiled=await build({entryPoints:["src/consultation-film.jsx"],bundle:true,platform:"node",write:false,
 format:"cjs",external:["react"],loader:{".css":"empty"},plugins:[{name:"isolate-media",setup(b){
  b.onResolve({filter:/^\.\/(kiosk-design|report-qr|couple-result|photo-film.js|tarot-doors.jsx|photo-capture)$/},({path})=>({path,namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:`
    export const TarotDoors="doors",ReportQrCode="qr",TarotFace="card",ReportQrDialog="dialog",
      Certificate="certificate",PhotoGeometry="photo",photoFilm=()=>null,artwork=()=>null,tarotDoorVista=()=>null;
  `}));
 }}]});
const mod={exports:{}};
new Function("module","require",compiled.outputFiles[0].text)(mod,createRequire(import.meta.url));
const {ConsultationFilm,ConsultationOpening}=mod.exports;

function cabinet(t){
 const original={document:globalThis.document,location:globalThis.location,Image:globalThis.Image};
 Object.assign(globalThis,{document:new EventTarget(),location:{protocol:"https:"},Image:class{}});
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
 const finishes=[],choices=[],spoken=[];
 const result={id:"test",type:"tarot",viewToken:"a".repeat(48),report:{mode:"ai",editorialVersion:"card-answers-v3-live",
   sections:[{key:"summary",body:"첫 장면입니다."},{key:"advice",body:"두 번째 장면입니다."},{key:"connection",body:"세 카드를 종합합니다. 먼저 작은 행동 하나를 정해 보세요."}],
   tarotEndings:["first","second","third"].map(id=>({id,title:id,body:id+" 문에 담긴 이야기입니다."}))}};
 const narration={enabled:true,state:"idle",stop:()=>spoken.push("stop"),playScene:text=>spoken.push(text),playTarotOpening:()=>spoken.push("opening")};
 const render=(state,opening=false)=>{
   narration.state=state;
   paint(React.createElement(opening?ConsultationOpening:ConsultationFilm,{result,settings:{},kind:"tarot",tarotLive:true,
     voice:true,soundOn:true,narration,onTarotDoorChoice:id=>choices.push(id),finish:v=>finishes.push(v)}));
 };
 const skip=()=>{byType("button",p=>p.className==="consultation-skip").onClick();renderer.flushPassiveEffects();};
 return {tick,render,skip,byType,finishes,choices,spoken,result};
}

test("Live opening waits for the 16.3s recording at 0.94x but never traps a customer",t=>{
 const {render,tick,finishes}=cabinet(t);
 render("playing",true);tick(18000);assert.equal(finishes.length,0);
 tick(12000);assert.equal(finishes.length,1);
});
test("Live tarot speaks only the selected answer after reveal; QR clock starts when ready",t=>{
 const {render,tick,skip,byType,choices,spoken,finishes,result}=cabinet(t);
 render("playing");tick(16000);
 assert.equal(spoken.at(-1),"첫 장면입니다.");
 skip();assert.equal(spoken.at(-1),"stop");tick(1000);assert.equal(spoken.at(-1),"세 카드를 종합합니다. 먼저 작은 행동 하나를 정해 보세요.");
 while(!byType("doors"))skip();tick(2000);assert.equal(byType("doors").secondsLeft,20);
 const choose=byType("doors").onSelect;
 choose("second");choose("third");tick(2000);
 assert.deepEqual(choices,["second"]);assert.equal(spoken.at(-1),"stop");
 byType("doors").onReveal("second");tick(18000);
 const exact=result.report.tarotEndings[1].body;
 assert.equal(spoken.at(-1),exact);
 assert.ok([...bomisoriAllowedScripts(result).values()].includes(exact));
 assert.ok(!byType("qr"));
 render("ended");tick(1300);assert.ok(byType("qr"));assert.equal(byType("qr").openLabel,undefined);
 assert.ok(!spoken.includes("먼저 작은 행동 하나를 정해 보세요."));
 tick(5000);byType("qr").onImageReady(true);tick(59000);assert.equal(finishes.length,0);
 tick(1300);assert.deepEqual(finishes,[false]);
});
test("No tap after 22s speaks one authorized caption before the unselected QR",t=>{
 const {render,tick,skip,byType,choices,spoken,result}=cabinet(t);
 render("playing");while(!byType("doors"))skip();tick(21900);assert.equal(byType("doors").secondsLeft,1);
 const late=byType("doors").onSelect;
 tick(200);late("second");assert.deepEqual(choices,[]);assert.ok(!byType("qr"));
 const text="먼저 작은 행동 하나를 정해 보세요.";
 assert.equal(byType("p",p=>p.className==="film-reading").children,text);
 tick(1200);assert.equal(spoken.at(-1),text);
 assert.ok([...bomisoriAllowedScripts(result).values()].includes(text));
 render("ended");tick(1300);assert.ok(byType("qr"));
});
test("Retry reads the exact caption; a permanently stalled player still advances",t=>{
 const {render,tick,byType,spoken}=cabinet(t);
 render("playing");tick(1200);render("unavailable");
 byType("button",p=>p.children==="음성 다시 재생").onClick();
 assert.equal(spoken.at(-1),"첫 장면입니다.");
 render("playing");tick(36500);assert.equal(spoken.at(-1),"세 카드를 종합합니다. 먼저 작은 행동 하나를 정해 보세요.");
});
