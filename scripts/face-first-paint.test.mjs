import test from "node:test";
import assert from "node:assert/strict";
import {faceFirstPaint} from "../src/face-first-paint.js";

function setup({et=true,io=true,ready=4}={}){
 const controller=new AbortController(),events=[],frames=new Set();
 let seen,entry,connected=true,current=true,top=true,shown=false,token="1";
 const el=Object.assign(new EventTarget(),{readyState:ready});
 const doc={hidden:false,elementFromPoint:()=>top?line:{contains:()=>false}};
 const root={isConnected:true,querySelector:sel=>shown&&sel==='[data-face-first="'+token+'"]'?line:null};
 const line={get isConnected(){return connected},parentElement:root,contains:x=>x===line,
   getAttribute:()=>"face-caption-1",getBoundingClientRect:()=>({width:30,height:30,top:10,left:10,right:40,bottom:40})};
 const win={innerWidth:1080,innerHeight:1920,getComputedStyle:()=>({opacity:1,display:"block",visibility:"visible"}),
  requestAnimationFrame:f=>frames.add(f)&&f,cancelAnimationFrame:f=>frames.delete(f),
  setTimeout:f=>{win.expire=f;return 1},clearTimeout(){},
  PerformanceObserver:et?class {static supportedEntryTypes=["element"]; constructor(cb){entry=(element=line,id="face-caption-1",renderTime=11)=>cb({getEntries:()=>[{element,identifier:id,renderTime}]})}observe(){}disconnect(){}takeRecords(){return []}}:undefined,
  IntersectionObserver:io?class {constructor(cb){seen=()=>cb([{target:line,isIntersecting:true,isVisible:true}])}observe(){}disconnect(){}}:undefined};
 const result=faceFirstPaint(el,root,1,controller.signal,()=>current,()=>{shown=true;events.push("show")},win,doc).then(ok=>{if(ok)events.push("play");return ok});
 return {result,el,events,controller,win,doc,frame:()=>{for(const f of [...frames])f()},seen:()=>seen(),entry:(...args)=>entry(...args),stale:()=>{current=false},cover:()=>{top=false},replace:()=>{token="2"},detach:()=>{connected=false}};
}
const flush=()=>new Promise(done=>setImmediate(done));
test("cue waits for media and only the displayed matching line can start",async()=>{
 const x=setup({ready:0});await flush();assert.deepEqual(x.events,[]);
 x.el.readyState=3;x.el.dispatchEvent(new Event("canplay"));await flush();x.frame();x.seen();x.frame();
 x.entry({});x.entry(undefined,"face-caption-old");x.entry(undefined,undefined,0);
 await flush();assert.deepEqual(x.events,["show"]);x.entry();assert.ok(await x.result);assert.deepEqual(x.events,["show","play"]);
});
for(const event of ["hide","abort","replace","stale","cover","detach","error","buffer","lost"]){
 test("first face line rejects "+event,async()=>{
  const x=setup();await flush();x.frame();
  if(event==="hide")x.doc.hidden=true;
  else if(event==="abort")x.controller.abort();
  else if(event==="error")x.el.error=true;
  else if(event==="buffer")x.el.readyState=1;
  else if(event!=="lost")x[event]();
  if(event!=="lost")x.entry();
  await flush();x.win.expire();assert.equal(await x.result,false);assert.deepEqual(x.events,["show"]);
 });
}
test("without ET require observed intersection and fresh hit test",async()=>{
 const x=setup({et:false});await flush();x.frame();x.frame();assert.deepEqual(x.events,["show"]);
 x.seen();x.frame();assert.ok(await x.result);
 const y=setup({et:false,io:false});assert.equal(await y.result,false);
});
test("abort before media readiness never mounts a line",async()=>{
 const x=setup({ready:0});x.controller.abort();assert.equal(await x.result,false);assert.deepEqual(x.events,[]);
});

