import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {playedSeconds} from '../src/scene-output-clock.js';
import {audibleStart} from '../src/face-onset.js';
const src=readFileSync(new URL('../src/result-narration.jsx',import.meta.url),'utf8');
const film=readFileSync(new URL('../src/consultation-film.jsx',import.meta.url),'utf8');
const progressSource=src.slice(src.indexOf('function annualCaptionProgress('),src.indexOf('retryOwner.current={enabled')).trim();
for(const key of ['past','career','closing'])for(const [name,at,amp] of [['instant',0,.2],['quiet',.19,.002],['long',1.2,.2]]){
 test(key+' '+name+' follows the active audio clock only',()=>{
 const samples=new Float32Array(40000);samples.fill(amp,16000*at);
 const speechAt=audibleStart({sampleRate:16000,length:samples.length,numberOfChannels:1,getChannelData:()=>samples});
 assert.equal(speechAt,at);
 const player={currentTime:0,paused:false,seeking:false,readyState:4};
 const c={token:1,started:true,cue:'film:premium:'+key+'-0',player,speechAt};
 const token={current:1};
 const f=vm.runInNewContext('('+progressSource+')',{token,annualCaptionClock:{current:c},annualCaptionPlan:{current:null},playedSeconds,annualClipProgress:({position})=>position});
 assert.equal(f(c.cue,true),null);
 player.currentTime=Math.max(0,at-.01);
 assert.equal(f(c.cue,true),null);
 assert.equal(f(c.cue,false),player.currentTime);
 player.currentTime=at+.015;
 assert.equal(f(c.cue,true),player.currentTime);
 for(const [k,v] of [['paused',true],['seeking',true],['readyState',1]]){const old=player[k];player[k]=v;assert.equal(f(c.cue,true),null);player[k]=old}
 assert.equal(f('other',true),null);token.current++;assert.equal(f(c.cue,true),null);
 });
}
test('premium keeps a measurable heading and waits for live topic or motion',()=>{
 assert.match(film,/deferTopic\?<span aria-hidden="true"/);
 assert.match(film,/data-first-cue=\{titleId\}/);
 assert.match(film,/readyTitle\?\.run===voiceRun.current/);
 assert.match(src,/gate\?\.caption&&!lateTopic/);
 assert.match(src,/if\(lateTopic\)clock.speechAt=onset/);
});
