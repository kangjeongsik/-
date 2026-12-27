import test from "node:test";
import assert from "node:assert/strict";
import {primeLobby,stageLobby} from "../src/stage-lobby.js";
import {warmGroups} from "../src/orbit-preparation.js";
import {readFileSync} from "node:fs";
const cycle=()=>new Promise(setImmediate);
function demo(){
 let started=[],release=[],active=0,peak=0;
 const images=Array.from({length:5},(_,i)=>({src:String(i),complete:true,naturalWidth:500,decode(){
  started.push(i);peak=Math.max(peak,++active);
  return new Promise(done=>release.push(()=>{active--;done()}))
 }}));
 const menu={isConnected:true,querySelectorAll:()=>images};
 const doc=Object.assign(new EventTarget(),{hidden:false,fonts:{ready:Promise.resolve()}});
 const win={requestAnimationFrame:setImmediate,cancelAnimationFrame:clearImmediate,setTimeout,clearTimeout};
 const enter=()=>new Promise(resolve=>stageLobby(menu,null,resolve,doc,win));
 primeLobby(menu,doc);
 return {menu,images,started,release,peak:()=>peak,enter};
}
test("early touch joins two decoders, no duplicate requests or incomplete release",async()=>{
 const s=demo();let done=false;const q=s.enter().then(ok=>{done=true;return ok});
 assert.deepEqual(s.started,[0,1]);
 for(let i=0;i<5;i++){assert.equal(done,false);s.release[i]();await cycle()}
 assert.equal(await q,true);assert.equal(s.peak(),2);assert.deepEqual(s.started,[0,1,2,3,4]);
});
test("detached warmup starts no more decodes",async()=>{
 const s=demo();s.menu.isConnected=false;s.release[0]();s.release[1]();await cycle();assert.equal(s.started.length,2)
});
test("a replaced image cannot authorize narration",async()=>{
 const s=demo(),ready=s.enter();s.images[0].src="new";s.release[0]();assert.equal(await ready,false);
 s.release[1]();await cycle();assert.equal(s.started.length,2)
});
test("all decoration phases leave book images, labels and controls present",()=>{
 const css=readFileSync(new URL("../src/lobby.css",import.meta.url),"utf8").split("/* The first interactive")[1];
 assert.deepEqual(warmGroups,["poster","covers"]);
 assert.doesNotMatch(css.slice(css.indexOf(".lobby-menu")).replace('.lobby-menu[data-progressive="covers"] .fortune-orbit-plate img:not([data-cover-ready]) {opacity:0}',''),/visibility:hidden|display:none|opacity:0|pointer-events:none/);
 const src=readFileSync(new URL("../src/lobby.jsx",import.meta.url),"utf8");
 assert.ok(src.includes("if(!finish||entering||priming)return"));
 assert.ok(src.includes("return onStatusPaint(first||node,()=>setFinishStep(i=>i+1))"));
});
function progressive(){
 const doc=Object.assign(new EventTarget(),{hidden:false,fonts:{ready:Promise.resolve()}});
 let resolve,reject;
 const img={dataset:{},src:"a",complete:false,naturalWidth:0,decode:()=>new Promise((yes,no)=>{resolve=yes;reject=no})};
 const menu={dataset:{progressive:"covers"},isConnected:true,querySelectorAll:()=>[img]};
 const win={requestAnimationFrame:setImmediate,cancelAnimationFrame:clearImmediate,setTimeout,clearTimeout};
 const audio=Object.assign(new EventTarget(),{readyState:0});
 let calls=[];
 const cancel=stageLobby(menu,audio,v=>calls.push(v),doc,win);
 return {img,calls,menu,resolve,reject,cancel,ready(){audio.readyState=4;audio.dispatchEvent(new Event("canplay"))}};
}
for(const mode of ["loaded","failed","stale","cancel"])test("usable labelled controls independent from cover "+mode,async()=>{
 const p=progressive();await cycle();await cycle();assert.deepEqual(p.calls,[]);
 if(mode==="cancel")p.cancel();
 p.ready();await cycle();await cycle();await cycle();
 assert.deepEqual(p.calls,mode==="cancel"?[]:[true]);
 if(mode==="stale")p.img.src="b";
 if(mode==="failed")p.reject(Error("offline"));else{p.img.complete=true;p.img.naturalWidth=16;p.resolve()}
 await cycle();
 assert.equal(p.img.dataset.coverReady==="true",mode==="loaded"||mode==="cancel");
 assert.deepEqual(p.calls,mode==="cancel"?[]:[true])
});
test("direct home without staging keeps native cover visibility",()=>{
 const src=readFileSync(new URL("../src/lobby.jsx",import.meta.url),"utf8");
 assert.ok(src.includes('data-progressive={staged.current&&entries.length?"covers":undefined}'));
 assert.ok(src.includes("if(staged.current)primeLobby(menu.current)"));
});

