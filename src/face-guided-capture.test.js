import test from "node:test";
import assert from "node:assert/strict";
import {createGuidedFaceCapture,captureDirection} from "./face-guided-capture.js";
const good=turn=>({turn,qualityOk:true,bounds:{top:.2,bottom:.8,left:.25,right:.75}});
const accept=(c,turn,t,name)=>{c.feed(good(turn),t,()=>name);return c.feed(good(turn),t+150,()=>name);};
test("advances once frame quality holds, including a late view past three seconds",()=>{
 const c=createGuidedFaceCapture();c.start(0);assert.equal(accept(c,0,500,"F"),true);
 assert.equal(accept(c,.16,4300,"L"),true); assert.equal(accept(c,-.16,5100,"R"),true);
 assert.equal(c.snapshot().phase,"done");assert.deepEqual(c.images(),{front:"F",left:"L",right:"R"});
});
test("right may arrive first; only the missing left is retried without replacing valid photos",()=>{
 const c=createGuidedFaceCapture();c.start(0);accept(c,0,500,"F");c.next();assert.equal(c.snapshot().preferred,"right");
 accept(c,-.15,1500,"R");c.tick(16000);assert.deepEqual(c.snapshot().pending,["left"]);
 assert.equal(c.retry(16500),true);assert.equal(c.snapshot().preferred,"left");
 assert.equal(accept(c,-.17,17000,"wrong"),false);assert.equal(accept(c,.16,17500,"L"),true);
 assert.deepEqual(c.images(),{front:"F",right:"R",left:"L"});
});
test("blur breaks stability, one clear sample is insufficient, and dark front does not pass",()=>{
 const c=createGuidedFaceCapture();c.start(0);let encoded=0;const shot=()=>++encoded;
 c.feed(good(0),500,shot);c.feed({...good(0),qualityOk:false},660,shot);c.feed(good(0),800,shot);c.tick(16000);
 assert.equal(encoded,0);assert.equal(c.frontOnly(),false);assert.equal(c.snapshot().phase,"no-front");
});
test("one bounded targeted retry and front-only fallback preserve only the front",()=>{
 const c=createGuidedFaceCapture();c.start(0);accept(c,0,500,"F");accept(c,.15,1400,"L");c.tick(16000);
 c.retry(16000);c.tick(22500);assert.equal(c.snapshot().phase,"front-only-offer");assert.equal(c.retry(22500),false);
 assert.equal(c.frontOnly(),true);assert.deepEqual(c.images(),{front:"F"});c.clear();assert.deepEqual(c.images(),{});
});
test("uncertain and extreme poses, and unstable motion are not accepted",()=>{
 assert.equal(captureDirection(.075),null);assert.equal(captureDirection(.35),null);
 const c=createGuidedFaceCapture();c.start(0);assert.equal(accept(c,-.15,500,"R"),false);
 c.feed(good(0),1000,()=>"F");c.feed({...good(0),bounds:{top:.3,bottom:.9,left:.25,right:.75}},1150,()=>"F");
 assert.deepEqual(c.images(),{});
});
