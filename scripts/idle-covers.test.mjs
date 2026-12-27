import test from "node:test";
import assert from "node:assert/strict";
import {primeLobby,stageLobby} from "../src/stage-lobby.js";
function fixture(){
  let calls=0;
  const image={complete:true,naturalWidth:100,src:"a",decode(){calls++;return Promise.resolve()}};
  const menu={isConnected:true,querySelectorAll:()=>[image]};
  const fonts={load:async()=>{},ready:Promise.resolve()};
  const doc=Object.assign(new EventTarget(),{fonts,hidden:false});
  const win={requestAnimationFrame:fn=>setImmediate(fn),cancelAnimationFrame:clearImmediate,setTimeout,clearTimeout};
  return {image,menu,doc,count:()=>calls,enter:()=>new Promise(resolve=>stageLobby(menu,null,resolve,doc,win))};
}
test("prime only local covers while mounted and reuse initial decode",async()=>{
 const f=fixture();primeLobby(f.menu,f.doc);assert.equal(f.count(),1);assert.equal(f.image.decoding,"async");assert.ok(await f.enter());assert.equal(f.count(),1);
});
test("mount with no menu or detached menu does not warm",()=>{
 const f=fixture();f.menu.isConnected=false;primeLobby(f.menu,f.doc);primeLobby(null,f.doc);assert.equal(f.count(),0);
});
test("changed offer and replacement image require new decode",async()=>{
 const f=fixture();primeLobby(f.menu,f.doc);f.image.src="b";assert.ok(await f.enter());f.menu.querySelectorAll=()=>[{...f.image}];assert.ok(await f.enter());assert.equal(f.count(),3);
});
test("evicted cover must fail silent",async()=>{
 const f=fixture();primeLobby(f.menu,f.doc);assert.ok(await f.enter());f.image.naturalWidth=0;assert.equal(await f.enter(),false);assert.equal(f.count(),2);
});
test("failed idle decode is retryable",async()=>{
 const f=fixture();f.image.complete=false;primeLobby(f.menu,f.doc);await new Promise(setImmediate);f.image.complete=true;assert.ok(await f.enter());assert.equal(f.count(),2);
});
test("warm covers still wait for current fonts",async()=>{
 const f=fixture();primeLobby(f.menu,f.doc);let release,done=false;f.doc.fonts.ready=new Promise(r=>release=r);const p=f.enter().then(()=>done=true);await new Promise(setImmediate);assert.equal(done,false);release();await p;assert.equal(done,true);
});
