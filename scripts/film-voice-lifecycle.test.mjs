import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {guidanceVoiceScreen as fixed,filmVoiceDeadline,filmVoiceGate,filmVoiceStartDeadlineMs} from "../src/film-voice-lifecycle.js";
const old=({screen,intro})=>intro?"intro":screen;
// Simulates React's dependency cleanup and the voice hook's cancellation token.
// The shared child scene key/text and playback effect dependencies stay unchanged.
function harness(project){
 let guidance,cleanup=false,token=0,stops=0,state="idle",done=0;
 const stop=()=>{stops++;token++;state="idle";};
 return {stage(props){
   const next=project(props);
   if(next===guidance)return;
   if(cleanup)stop();
   guidance=next;
   cleanup=!["result","intro","premium-film"].includes(next);
   if(!cleanup&&next!=="premium-film")stop();
 }, playback(initial){
   const id=++token;state=initial;
   return {playing(){if(id===token)state="playing";},end(){if(id===token){state="ended";done++;}}};
 },stop,snapshot:()=>({state,done,stops})};
}
const loading={screen:"loading",intro:false,premiumPlaying:true};
const complete={...loading,screen:"result"};
for(const mode of ["playing","loading"]){
 test("deferred full report while premium audio is "+mode+" does not stop or strand the existing cue",async()=>{
   let release;
   const full=new Promise(resolve=>{release=resolve;});
   const v1=harness(old),v2=harness(fixed);
   v1.stage(loading);v2.stage(loading);
   const a=v1.playback(mode),b=v2.playback(mode);
   const completion=full.then(()=>{v1.stage(complete);v2.stage(complete);});
   release();await completion;
   assert.equal(v1.snapshot().state,"idle");
   assert.equal(v2.snapshot().state,mode);
   a.playing();b.playing();a.end();b.end();
   assert.equal(v1.snapshot().done,0);
   assert.equal(v2.snapshot().done,1);
 });
}
test("exit from premium film and explicit cancel still invalidate prior work",()=>{
 const h=harness(fixed);
 h.stage(loading);const asyncCue=h.playback("loading");
 // App reset also calls the shared stop explicitly before returning home.
 h.stop();h.stage({screen:"attract",intro:false,premiumPlaying:false});
 asyncCue.playing();asyncCue.end();
 assert.equal(h.snapshot().state,"idle");assert.equal(h.snapshot().done,0);
 assert.equal(fixed({screen:"loading",intro:false,premiumPlaying:false}),"loading");
 assert.equal(fixed({screen:"loading",intro:true,premiumPlaying:true}),"intro");
});
test("only real audio opens the reading; failure or startup deadline yields a recoverable error",()=>{
 const cue={expectsVoice:true,voiceCue:"film:premium:s",sceneId:null,enabled:true,state:"idle",finishedCue:null,expiredCue:null};
 assert.deepEqual(filmVoiceGate(cue),{finished:false,failed:false,speaking:false,reveal:false});
 assert.equal(filmVoiceGate({...cue,state:"playing",sceneId:"some other cue"}).reveal,false);
 assert.equal(filmVoiceGate({...cue,sceneId:cue.voiceCue,state:"playing"}).reveal,true);
 for(const end of [{expiredCue:cue.voiceCue},{sceneId:cue.voiceCue,state:"unavailable"},{enabled:false}]){
   const r=filmVoiceGate({...cue,...end});assert.equal(r.failed,true);assert.equal(r.reveal,false);
 }
 assert.equal(filmVoiceGate({...cue,finishedCue:cue.voiceCue}).reveal,true);
 assert.equal(filmVoiceStartDeadlineMs,52000);
});
test("release uses the tested owner and bounded error; exit retains the receipt",()=>{
 const app=fs.readFileSync(new URL("../src/main.jsx",import.meta.url),"utf8");
 const film=fs.readFileSync(new URL("../src/consultation-film.jsx",import.meta.url),"utf8");
 assert.match(app,/const guidanceScreen=guidanceVoiceScreen\(\{screen,intro,premiumPlaying:premiumAlreadyPlaying\}\)/);
 assert.match(app,/\},\[entering,guidanceScreen,p\?\.\[0\],voiceAllowed/);
 assert.match(film,/setVoiceStartExpiredCue\(voiceCue\);\s+if\(deadline.stop\)now.stop\(\)/);
 assert.match(film,/premium&&voiceFailed&&<button[^>]*onClick=\{\(\)=>finish\(true\)\}/);
});

test("stale cue expires without stopping unrelated audio; null cannot expire",()=>{
 const cue={expectsVoice:true,voiceCue:"current",sceneId:"stale",enabled:true,state:"playing",finishedCue:null,expiredCue:null};
 assert.deepEqual(filmVoiceDeadline(cue),{stop:false});
 assert.equal(filmVoiceGate({...cue,expiredCue:"current"}).reveal,false);
 assert.equal(filmVoiceGate({...cue,expiredCue:"current"}).failed,true);
 assert.equal(filmVoiceDeadline({...cue,sceneId:"current"}),null);
 assert.deepEqual(filmVoiceDeadline({...cue,sceneId:null}),{stop:true});
 assert.equal(filmVoiceGate({...cue,voiceCue:null}).failed,false);
});
