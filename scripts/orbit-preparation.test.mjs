import test from "node:test";
import assert from "node:assert/strict";
import {onStatusPaint,waitForOrbit,warmGroups} from "../src/orbit-preparation.js";
import {readFileSync} from "node:fs";
function setup({et=true,io=true,throws=false}={}){
 const node={isConnected:true},s={count:0},frames=new Map();let id=0;
 const doc={hidden:false,addEventListener(k,fn){s.visibility=fn},removeEventListener(){s.visibility=null}};
 const win={
  requestAnimationFrame(fn){frames.set(++id,fn);return id},cancelAnimationFrame(k){frames.delete(k)},
  PerformanceObserver:et?class{static supportedEntryTypes=["element"];constructor(cb){s.paint=e=>cb({getEntries:()=>[e]})}observe(){if(throws)throw Error("unsupported")}disconnect(){}}:null,
  IntersectionObserver:io?class{constructor(cb){s.layout=e=>cb([{target:e}])}observe(){}disconnect(){}}:null
 };
 s.frame=()=>{for(const [k,fn] of [...frames]){frames.delete(k);fn()}};
 s.cancel=onStatusPaint(node,()=>s.count++,win,doc);
 s.show=()=>s.paint({element:node,renderTime:100});
 return Object.assign(s,{doc,node});
}
test("only a current nonzero status paint advances once",()=>{
 const s=setup();s.paint({element:{},renderTime:100});s.paint({element:s.node,renderTime:0});assert.equal(s.count,0);
 s.layout(s.node);s.show();s.frame();s.frame();s.show();s.frame();assert.equal(s.count,1);assert.equal(s.visibility,null);
});
for(const opts of [{et:false},{throws:true},{},{io:false},{et:false,io:false}])test("layout fallback "+JSON.stringify(opts),()=>{
 const s=setup(opts);s.layout?.(s.node);s.frame();assert.equal(s.count,0);s.frame();s.frame();assert.equal(s.count,1);
});
for(const mode of ["unmount","detach","hidden"])test("cancel stale preparation on "+mode,()=>{
 const s=setup();s.layout(s.node);s.frame();
 if(mode==="unmount")s.cancel();
 if(mode==="detach")s.node.isConnected=false;
 if(mode==="hidden"){s.doc.hidden=true;s.visibility()}
 s.frame();s.show();assert.equal(s.count,0);
 if(mode==="hidden"){s.doc.hidden=false;s.visibility();s.show();s.frame();assert.equal(s.count,1)}
});
for(const mode of ["release","unmount","detach","removed","warm"])test("single handoff to existing media gate "+mode,()=>{
 const cover={isConnected:true,hasAttribute:()=>true},menu={isConnected:true,parentElement:{querySelector:()=>mode==="warm"?null:cover}};
 let starts=0,ends=0,notify;
 const win={MutationObserver:class{constructor(fn){notify=fn}observe(){}disconnect(){}}};
 const stop=waitForOrbit(menu,()=>{starts++;return ()=>ends++},win);
 notify?.();assert.equal(starts,mode==="warm"?1:0);
 if(mode==="unmount")stop();
 if(mode==="detach")menu.isConnected=false;
 if(mode==="removed")cover.isConnected=false;
 else cover.hasAttribute=()=>false;
 notify?.();notify?.();
 if(mode!=="unmount")stop();
 assert.equal(starts,["detach","unmount"].includes(mode)?0:1);assert.equal(ends,starts);
});
test("each stage is unique and releases the full original orbit behind the cover",()=>{
 const css=readFileSync(new URL("../src/lobby.css",import.meta.url),"utf8");
 assert.equal(new Set(warmGroups).size,warmGroups.length);
 for(const name of warmGroups.slice(0,-1))assert.ok(css.includes('data-work="'+name+'"'));
 assert.equal(warmGroups.at(-1),"covers");assert.ok(!css.includes('data-work="covers"'));
});
