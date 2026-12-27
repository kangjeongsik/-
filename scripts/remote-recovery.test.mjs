import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
const source=fs.readFileSync(new URL("../src/result-narration.jsx",import.meta.url),"utf8");
const fn=source.slice(source.indexOf("async function playRemote("),source.indexOf("async function playDe",source.indexOf("async function playRemote(")));
for(const watchProgress of [false,true])for(const mode of ["progress","stopped","cancelled","paused","noUpdates","waiting","resume","ended","initial","laterStop","error","repeated","stale","seekBack"])test(mode+" watchProgress="+watchProgress,async()=>{
let now=0,seq=0,events=[],timers=new Map();
function setTimeout(cb,delta){timers.set(++seq,{cb,due:now+delta});return seq}
function clearTimeout(i){timers.delete(i)}
let player={readyState:4,paused:false,currentTime:0,play(){events.push(["play",now]);this.paused=false;if(mode!=='initial')this.onplaying();return Promise.resolve()},pause(){this.paused=true;events.push(["pause",now,this.currentTime])}};
const captionEligible=true,annualCaptionClock={current:null},ref=current=>({current}),audio=ref(player),token=ref(1),currentMode=ref(null),annualCaptionPlan=ref(null),remotePaused=ref(false),progressTimer=ref(null),remoteIntent=ref(0),remoteAttempt=ref(0),visualGate=ref(null),volume=1,onActive=()=>{},setState=s=>events.push([s,now]);
const finishScene=()=>events.push(["finish",now]);
const playRemote=eval("("+fn+")");await playRemote("blob:mock",1,.94,{watchProgress});
if(mode==="seekBack")player.currentTime=22;
if(mode==="waiting")player.onwaiting();else player.onstalled();
for(now=100;now<=19000;now+=100){
 if(mode==="cancelled")token.current=2;if(mode==="paused")remotePaused.current=true;
 if(mode==="repeated")player.onstalled();
 if(now===500){
   if(mode==="ended"){player.ended=true;player.onended();player.onended()}
   if(mode==="error")player.onerror();
   if(mode==="resume"){remotePaused.current=true;clearTimeout(progressTimer.current);progressTimer.current=null;player.pause()}
 }
 if(mode==="resume"&&now===9800){remotePaused.current=false;player.onwaiting();await player.play()}
 if(mode==="stale"&&now===8600){token.current++;remoteIntent.current++}
 if(["progress","waiting","noUpdates","resume"].includes(mode)||mode==="laterStop"&&now<=3000||mode==="seekBack"&&now<500){
   if(!player.paused){player.currentTime+=.1;if(mode!=="noUpdates")player.ontimeupdate?.()}
 }
 if(mode==="seekBack"&&now===500){player.currentTime=1;player.onplaying()}
 if(mode==="seekBack"&&now>500){player.currentTime+=.1;player.ontimeupdate?.()}
 for(const [k,x] of timers)if(x.due<=now){timers.delete(k);x.cb()}
 await Promise.resolve()
}
const hits=t=>events.filter(e=>e[0]===t)
const timeout=["stopped","repeated","initial","laterStop","stale"].includes(mode)
assert.deepEqual(hits("loading").map(e=>e[1]),timeout?[mode==="laterStop"?11500:8500]:[])
assert.equal(hits("finish").length,mode==="ended"?1:0)
assert.equal(hits("play").length,mode==="resume"||timeout&&mode!=="stale"?2:1)
if(mode==="error"||mode==="initial")assert.equal(hits("unavailable").length,1)
if(mode==="progress"||mode==="waiting"||mode==="noUpdates")assert.equal(hits("pause").length,0)
});
