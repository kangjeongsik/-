import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {consultationScenes} from "../src/consultation-scenes.js";
import {tarotNarrationText,tarotPriorityScripts} from "../src/tarot-voice.js";
import {openingVoiceScripts} from "../src/consultation-start.js";
import {createBomisoriVoice,staffBomisoriPlan} from "../server/bomisori-voice.js";
const result={type:"tarot",staffVoicePaging:true,report:{mode:"ai",editorialVersion:"card-answers-v3-live",qrAlternativesVersion:"all-three-v1",sections:["summary","past","present","direction","connection","caution","advice"].map((key,i)=>({key,body:"합성 장면 "+i+"입니다. 천천히 생각해 보세요."}))}};
const scenes=consultationScenes(result);
const text=k=>tarotNarrationText(scenes.find(s=>s.key===k));
const first=text("summary-0");
function fake(){
 const ledger={},requests=[];
 let release;
 const hold=new Promise(resolve=>{release=resolve});
 const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:"dummy"},transaction:fn=>fn(ledger),synthesize:async({text})=>{requests.push(text);await hold;return Buffer.alloc(1024)}});
 const ask=s=>service.get("synthetic",result,createHash("sha256").update(s).digest("hex"),Date.now()+60000,{withTiming:true});
 return {requests,ask,release};
}
test("preload only the first spoken tarot scene, with unchanged approved script",()=>{
 assert(staffBomisoriPlan(result).ready);
 assert.deepEqual(openingVoiceScripts(result),[first]);
 assert.deepEqual(openingVoiceScripts({...result,failed:true}),[]);
 assert.deepEqual(openingVoiceScripts({...result,report:{...result.report,mode:"demo"}}),[]);
});
test("former three speculative requests occupy all slots, rejecting summary before any billable work on it",async()=>{
 const {requests,ask,release}=fake();
 const pending=[...new Set([...tarotPriorityScripts(scenes),text("past-0"),text("present-0")])].map(ask);
 await assert.rejects(ask(first),{code:"bomisori_busy",status:429});
 assert.equal(requests.length,3);
 assert(!requests.includes(first));
 release();await Promise.all(pending);
});
test("slow first request shared across warmup and playback, then reused from cache",async()=>{
 const {requests,ask,release}=fake();
 const pending=openingVoiceScripts(result).map(ask);
 const play=ask(first);await Promise.resolve();
 assert.deepEqual(requests,[first]);release();
 const [ready]=await Promise.all(pending);
 assert.strictEqual((await play).bytes,ready.bytes);
 assert.strictEqual((await ask(first)).bytes,ready.bytes);
 assert.equal(requests.length,1);
});

