import test from "node:test";
import assert from "node:assert/strict";
import {audibleStart,clipOnset,firstSpeech,followOnset} from "../src/face-onset.js";
function pcm(t,level=.1){
 const x=new Float32Array(24000);x.fill(level,Math.round(t*24000));
 return {sampleRate:24000,numberOfChannels:1,length:x.length,getChannelData:()=>x};
}
for(const [t,level,expected] of [[0,.2,0],[.19,.2,.19],[.19,.0001,.19],[.19,0,0],[.53,.02,.53],[.01,.1,0]]){
 test("onset "+t+" level "+level,()=>assert.equal(audibleStart(pcm(t,level)),expected));
}
test("read prefix once and cache decode error fallback",async()=>{
 let reads=0;
 const blob={slice(a,b){assert.equal(b,98304);reads++;return new Blob()}};
 class Decoder{async decodeAudioData(){return pcm(.19)}}
 assert.equal(await clipOnset(blob,Decoder),.19);
 assert.equal(await clipOnset(blob,Decoder),.19);
 assert.equal(reads,1);assert.equal(await clipOnset(new Blob(),class{decodeAudioData(){throw Error()}}),0);
});
test("validated provider timestamp for first cue only",async()=>{
 const a={start:0,end:2,tokenStarts:[.19,.51]},b={start:2,end:4,tokenStarts:[2.3,2.5]},c={points:[a,b]};
 assert.equal(await firstSpeech(c,a,"안녕"),.19);assert.equal(await firstSpeech(c,b,"안녕"),0);
 assert.equal(await firstSpeech(c,a,"안녕하세요"),0);
});
test("stall, pause, seek, visibility, old frame after cancel",()=>{
 const el=Object.assign(new EventTarget(),{currentTime:0,paused:false});
 let frame,value,live=true;const win={requestAnimationFrame(f){frame=f},cancelAnimationFrame(){}};
 const stop=followOnset(el,.19,()=>live,v=>value=v,win);
 frame();assert.equal(value,false);el.currentTime=.18;frame();assert.equal(value,false);
 el.paused=true;el.dispatchEvent(new Event('pause'));assert.equal(value,false);
 el.currentTime=.20;el.paused=false;el.dispatchEvent(new Event('playing'));assert.equal(value,true);
 el.currentTime=.1;el.dispatchEvent(new Event('seeked'));assert.equal(value,false);
 live=false;el.currentTime=.3;frame();assert.equal(value,false);
 stop();live=true;frame();assert.equal(value,false);
});
