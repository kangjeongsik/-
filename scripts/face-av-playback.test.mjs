import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import React from "react";
import Reconciler from "react-reconciler";
import {createRequire} from "node:module";


const noop=()=>{};
const renderer=Reconciler({
 supportsMutation:true,now:()=>performance.now(),getRootHostContext:()=>({}),getChildHostContext:c=>c,
 prepareForCommit:noop,resetAfterCommit:noop,createInstance:(type,props)=>({type,props,focus:noop,getBoundingClientRect:()=>({top:0}),...audio}),createTextInstance:text=>({text}),
 getPublicInstance:n=>n,appendInitialChild:noop,appendChild:noop,appendChildToContainer:noop,removeChild:noop,
 removeChildFromContainer:noop,insertBefore:noop,insertInContainerBefore:noop,clearContainer:noop,detachDeletedInstance:noop,
 prepareUpdate:()=>true,commitUpdate:noop,commitTextUpdate:noop,shouldSetTextContent:()=>false,finalizeInitialChildren:()=>false
});
let resolvePlayback;
const audio={paused:true,pause(){this.paused=true;},load:noop,play(){this.paused=false;return new Promise(resolve=>{resolvePlayback=resolve;});}};
const compiled=await build({entryPoints:["src/face-advisor-player.jsx"],bundle:true,platform:"node",write:false,
 format:"cjs",external:["react"],loader:{".css":"empty"},plugins:[{name:"isolate-media",setup(b){
  // This renderer has no DOM. The visibility contract has its own browser and unit tests.
  b.onResolve({filter:/^\.\/face-first-paint\.js$/},({path})=>({path,namespace:"paint"}));
  b.onLoad({filter:/.*/,namespace:"paint"},()=>({contents:'export const faceFirstPaint=async()=>true;'}));
  b.onResolve({filter:/^\.\/photo-consultation-theater.jsx$/},({path})=>({path,namespace:"mock"}));
  b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:'export const PhotoConsultationTheater="theater";'}));
 }}]});
const mod={exports:{}};
new Function("module","require",compiled.outputFiles[0].text)(mod,createRequire(import.meta.url));
const {FaceAdvisorPlayer}=mod.exports;
function cabinet(t,{request={endpoint:"/mock"}}={}){
 const original={window:globalThis.window,document:globalThis.document,location:globalThis.location,Image:globalThis.Image,SpeechSynthesisUtterance:globalThis.SpeechSynthesisUtterance};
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
 const consultation={scenes:[{text:"first"},{text:"second"}]};
 const finishes=[];
 t.mock.method(globalThis,"fetch",async()=>({ok:true,json:async()=>({advisor:"female",clips:[{audio:"AA==",cues:[{start:0,end:2},{start:2,end:4}]}]})}));
 paint(React.createElement(FaceAdvisorPlayer,{report:{faceAdvisorId:"female"},consultation,sound:true,onVoiceChange:noop,request,onComplete:()=>finishes.push(1)}));
 return {tick,byType,finishes,host:(()=>{function find(n){if(n)return n.type==="audio"?n.stateNode:find(n.child)??find(n.sibling);}return find(root.current);})()};
}
test("face pending play() holds until the user chooses captions",async t=>{
 const {tick,finishes,byType}=cabinet(t);tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();tick(70000);assert.equal(finishes.length,0);assert.equal(byType("theater").index,-1);
 byType("theater").onMute();renderer.flushPassiveEffects();tick(8000);assert.equal(finishes.length,1);
});
test("face ignores late end from an older cue during seek",async t=>{
 const {tick,byType,finishes,host}=cabinet(t);tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();host.ended=true;host.currentTime=4;
 byType("theater").go(0);renderer.flushPassiveEffects();
 host.ended=false;byType("audio").onEnded();renderer.flushPassiveEffects();
 assert.equal(finishes.length,0);
});
test("face cancels speech while muted and continues captions",async t=>{
 const {tick,byType,finishes,host}=cabinet(t);tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();byType("theater").onMute();renderer.flushPassiveEffects();
 assert.ok(host.paused);assert.equal(byType("theater").voiceEnabled,false);tick(8000);assert.equal(finishes.length,1);
});
test("face advances the caption by cue and completes after the final clip",async t=>{
 const {tick,byType,finishes,host}=cabinet(t);tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();resolvePlayback();await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 host.currentTime=2.5;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();assert.equal(byType("theater").index,1);
 host.ended=true;host.paused=true;byType("audio").onEnded();renderer.flushPassiveEffects();assert.equal(finishes.length,1);
});

test("face holds the first scene even if the mobile voice arrives after two caption periods",async t=>{
 const {tick,byType,host}=cabinet(t);
 let deliver;
 t.mock.method(globalThis,"fetch",()=>new Promise(resolve=>{deliver=resolve;}));
 tick(100);
 await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 tick(35000);
 assert.equal(byType("theater").index,-1);
 deliver({ok:true,json:async()=>({advisor:"female",clips:[{audio:"AA==",cues:[{start:0,end:2},{start:2,end:4}]}]})});
 await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();
 assert.equal(host.currentTime,0);
 resolvePlayback();await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(byType("theater").audio,false);
 assert.equal(byType("theater").index,-1);
 host.currentTime=.2;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").audio,true);
 assert.equal(byType("theater").index,0);
 host.currentTime=2.25;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,1);
});

test("live report without branded voice holds cues and never offers manual retries",t=>{
 const {tick,byType,finishes}=cabinet(t,{request:null});
 const spoken=[];
 window.speechSynthesis={getVoices:()=>[{lang:"ko-KR",name:"Korean local",localService:true}],resume:noop,cancel:noop,speak:s=>spoken.push(s)};
 tick(35000);
 const theater=byType("theater");
 assert.equal(theater.index,-1);assert.equal(finishes.length,0);
 assert.equal(React.Children.toArray(theater.voiceOptions.props.children).filter(e=>e.type==="button").length,0);
 assert.deepEqual(spoken,[]);
});

test("face retries blocked playback once on the same loaded media without a retry button",async t=>{
 const {tick,byType,host}=cabinet(t);
 let attempts=0;
 host.play=function(){
   attempts++;
   if(attempts===1)return Promise.reject(new DOMException("autoplay","NotAllowedError"));
   this.paused=false;return new Promise(resolve=>{resolvePlayback=resolve;});
 };
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 const source=host.src;
 assert.equal(attempts,1);assert.equal(byType("theater").index,-1);
 tick(400);await new Promise(r=>setImmediate(r));
 assert.equal(attempts,2);assert.equal(host.src,source);
 byType("audio").onLoadedMetadata();resolvePlayback();await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,-1);
 host.currentTime=.15;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,0);
});


test("one stalled element reloads the same Bomi audio without another synthesis request",async t=>{
 const {tick,byType,host,finishes}=cabinet(t);
 let tries=0, requests=0;
 t.mock.method(globalThis,"fetch",async()=>{requests++;return {ok:true,json:async()=>({advisor:"female",clips:[{audio:"AA==",cues:[{start:0,end:2},{start:2,end:4}]}]})};});
 host.play=function(){this.paused=false;++tries;return tries===1?new Promise(()=>{}):Promise.resolve();};
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(tries,1);
 tick(11000);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(tries,2);assert.equal(requests,1);
 assert.equal(byType("theater").index,-1);
 byType("audio").onLoadedMetadata();host.currentTime=.2;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,0);
 host.currentTime=2.3;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();assert.equal(byType("theater").index,1);
 host.ended=true;host.paused=true;byType("audio").onEnded();renderer.flushPassiveEffects();assert.equal(finishes.length,1);
});

test("voice API failure keeps subtitle held and offers the existing report exit",async t=>{
 const {tick,byType,finishes}=cabinet(t);
 t.mock.method(globalThis,"fetch",async()=>({ok:false,status:502,json:async()=>({code:"face_voice_alignment_unavailable"})}));
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 const theater=byType("theater");
 assert.equal(theater.holdForVoice,true);assert.equal(theater.index,-1);
 assert.equal(theater.voiceUnavailable,true);assert.equal(finishes.length,0);
});

test("unexpected visible pause after voice starts resumes the same clip without a new request",async t=>{
 const {tick,byType,host,finishes}=cabinet(t);
 let tries=0, requests=0;
 t.mock.method(globalThis,"fetch",async()=>{requests++;return {ok:true,json:async()=>({advisor:"female",clips:[{audio:"AA==",cues:[{start:0,end:2},{start:2,end:4}]}]})};});
 host.play=function(){this.paused=false;++tries;return Promise.resolve();};
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();
 const source=host.src;
 host.currentTime=1.1;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 host.paused=true;byType("audio").onPause();renderer.flushPassiveEffects();
 tick(1500);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(tries,2);assert.equal(requests,1);assert.equal(host.src,source);
 assert.equal(byType("theater").index,-1); // return only when the media clock moves
 byType("audio").onLoadedMetadata();
 assert.ok(host.currentTime>=.9&&host.currentTime<1.1);
 host.currentTime=1.25;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,0);
 host.currentTime=2.4;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").index,1);
 host.ended=true;host.paused=true;byType("audio").onPause();byType("audio").onEnded();
 renderer.flushPassiveEffects();tick(1500);
 assert.equal(tries,2);assert.equal(finishes.length,1);
});

test("muting within the unexpected-pause recovery window cancels media retry",async t=>{
 const {tick,byType,host}=cabinet(t);
 let tries=0;
 host.play=function(){this.paused=false;++tries;return Promise.resolve();};
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();
 host.currentTime=.8;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 host.paused=true;byType("audio").onPause();
 byType("theater").onMute();renderer.flushPassiveEffects();tick(1500);
 assert.equal(tries,1);assert.equal(byType("theater").voiceEnabled,false);
});

test("a spontaneous browser resume restores the running watchdog without reloading audio",async t=>{
 const {tick,byType,host}=cabinet(t);
 let tries=0;
 host.play=function(){this.paused=false;++tries;return Promise.resolve();};
 tick(100);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 byType("audio").onLoadedMetadata();
 host.currentTime=.8;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 host.paused=true;byType("audio").onPause();renderer.flushPassiveEffects();
 assert.equal(byType("theater").audio,false);
 tick(200);host.paused=false;host.currentTime=1;byType("audio").onTimeUpdate();renderer.flushPassiveEffects();
 assert.equal(byType("theater").audio,true);
 tick(1300);assert.equal(tries,1);
 tick(12500);await new Promise(r=>setImmediate(r));renderer.flushPassiveEffects();
 assert.equal(tries,2);
});
