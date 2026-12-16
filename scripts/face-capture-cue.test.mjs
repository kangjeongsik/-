import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createFaceCaptureCue} from "../src/photo-face-capture-cue.js";
test("Android-like browser without Korean TTS plays all four prerecorded cues and honors mute",async t=>{
 const played=[],stopped=[],fetched=[];
 class AudioContext{
   state="suspended";
   destination={};
   resume(){this.state="running";return Promise.resolve();}
   close(){this.state="closed";return Promise.resolve();}
   decodeAudioData(b){const f=Buffer.from(b);assert.equal(f.toString("ascii",0,4),"RIFF");return Promise.resolve({length:f.length});}
   createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
   createBufferSource(){return {connect(n){return n;},disconnect(){},start(){played.push(this.buffer.length);},stop(){stopped.push(this.buffer.length);}};}
 }
 const old=globalThis.window;
 globalThis.window={AudioContext,speechSynthesis:{getVoices:()=>[]}};
 t.after(()=>{globalThis.window=old;});
 t.mock.method(globalThis,"fetch",async path=>{fetched.push(path);const bytes=await readFile(new URL("../public"+path,import.meta.url));return new Response(bytes);});
 let volume=.6;
 const cue=createFaceCaptureCue(()=>volume);
 cue.prime();
 for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,5));
 for(const step of ["prepare",3,2,1])cue.play(step);
 assert.deepEqual(fetched,["prepare","3","2","1"].map(x=>"/face-capture-audio/"+x+".wav"));
 assert.equal(played.length,4);
 assert.equal(new Set(played).size,4);
 volume=0;cue.play("prepare");
 assert.equal(played.length,4);
 assert.equal(stopped.length,4);
 cue.dispose();cue.play(3);assert.equal(played.length,4);
});
