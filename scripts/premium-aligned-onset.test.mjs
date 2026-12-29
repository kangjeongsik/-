import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {alignedCharPosition,verifiedBomisoriAlignment} from '../src/bomisori-alignment.js';
import {annualClipProgress} from '../src/annual-caption-pacing.js';
import {playedSeconds,mediaReady} from '../src/scene-output-clock.js';
import {audibleStart} from '../src/face-onset.js';
const src=readFileSync(new URL('../src/result-narration.jsx',import.meta.url),'utf8');
function extract(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j)}
const raw={characters:['기','억'],character_start_times_seconds:[2.2,2.55],character_end_times_seconds:[2.54,2.92]};
const timing=verifiedBomisoriAlignment(raw,'기억');
const cue='film:premium:past-0';
const plan={token:1,cue,product:'premium',page:0,offset:0,script:'기억',length:2,total:2,timing,blob:{}};
const helper=extract('function premiumSpeechAt(','export function useResultNarration');
const onset=vm.runInNewContext(helper+'\npremiumSpeechAt',{alignedCharPosition});
const pcm=new Float32Array(48000);pcm.fill(.12,35200);
const decoded=audibleStart({length:pcm.length,numberOfChannels:1,sampleRate:16000,getChannelData:()=>pcm});
test('real 2.2s leading synthetic PCM exceeds prefix but exact alignment survives',()=>{
 assert.equal(decoded,0);assert.equal(onset(plan,3,decoded),2.2);
 assert.equal(verifiedBomisoriAlignment(raw,'다름'),null);
 assert.equal(onset({...plan,script:' “기억',length:4,timing:{starts:[0,.2,2.2,2.55],ends:[.1,.3,2.54,2.92]}},3,0),2.2);
});
for(const [label,invalid] of Object.entries({
 absent:null,zero:{...timing,starts:[0,2.55]},short:{starts:[.4],ends:[.6]},reversed:{...timing,starts:[2.2,1]},
 nonfinite:{...timing,starts:[NaN,2.55]},pastEnd:{starts:[3,3.1],ends:[3.1,3.2]},huge:{starts:[200,201],ends:[201,202]},
 span:{starts:[.1,.2],ends:[.15,.3]},noSpeech:{starts:[2.2,2.55],ends:[2.2,2.92]}
}))test('bounded fallback for '+label,()=>{
 assert.equal(onset({...plan,timing:invalid},3,.185),.185);assert.equal(onset({...plan,timing:invalid},3,0),0);
});
test('non-premium and later pages do not own first topic',()=>{
 for(const changed of [{offset:2},{page:1},{product:'annual'},{blob:null}])assert.equal(onset({...plan,...changed},3,.1),0);
});
function fixture(changes={},prefix=decoded){
 let plays=0,reveals=0;
 const player={readyState:4,currentTime:0,duration:3,paused:false,seeking:false,play(){plays++;this.onplaying();return Promise.resolve()},pause(){this.paused=true}};
 const gate={premiumTopic:true,ready:Promise.resolve(true),valid:()=>true,caption:async()=>{reveals++;return true}};
 const ref=current=>({current});
 const ctx={readFault:ref(null),order:{id:"stub"},token:ref(1),annualCaptionPlan:ref({...plan,...changes}),annualCaptionClock:ref(null),audio:ref(player),visualGate:ref(gate),captionEligible:true,
 currentMode:ref(''),progressTimer:ref(null),remotePaused:ref(false),remoteIntent:ref(0),remoteAttempt:ref(0),request:ref(null),volume:.9,
 clipOnset:async()=>prefix,mediaReady,alignedCharPosition,annualClipProgress,playedSeconds,setTimeout:()=>1,clearTimeout(){},onActive(){},setState(){},finishScene(){}};
 vm.runInNewContext(helper+extract('function annualCaptionProgress(','retryOwner.current={enabled')+extract('async function playRemote(','async function playDecoded('),ctx);
 return {ctx,player,gate,plays:()=>plays,reveals:()=>reveals,start:()=>ctx.playRemote('blob:local',1,.94),read:()=>ctx.annualCaptionProgress(cue,true)};
}
test('exact playRemote first run, pause, seek, rewind, stale token and no duplicate starts',async()=>{
 const t=fixture();await t.start();assert.equal(t.plays(),1);assert.equal(t.reveals(),0);
 for(const x of [.02,1,2.199]){t.player.currentTime=x;assert.equal(t.read(),null)}
 t.player.currentTime=2.2;assert.equal(t.read(),.25);
 for(const key of ['paused','seeking']){t.player[key]=true;assert.equal(t.read(),null);t.player[key]=false}
 t.player.currentTime=1;assert.equal(t.read(),null);t.player.currentTime=2.7;assert.equal(t.read(),.75);
 t.ctx.token.current++;assert.equal(t.read(),null);await t.start();assert.equal(t.plays(),1);
});
test('resume uses saved position before or after onset',async()=>{
 for(const seconds of [1,2.4]){const t=fixture({seconds});await t.start();assert.equal(t.player.currentTime,seconds);assert.equal(t.reveals(),Number(seconds>2.2));assert.equal(t.plays(),1)}
});
test('absent timing uses decoded quiet prefix, immediate uses preplay gate',async()=>{
 for(const prefix of [0,.185,1.2]){const t=fixture({timing:null},prefix);await t.start();assert.equal(t.reveals(),Number(!prefix));assert.equal(t.plays(),1);assert.equal(t.ctx.annualCaptionClock.current.speechAt??0,prefix)}
});
test('cancel pending readiness before start',async()=>{const t=fixture();const done=t.start();t.ctx.token.current++;await done;assert.equal(t.plays(),0);assert.equal(t.reveals(),0)});
import {clipOnset} from '../src/face-onset.js';
function signal(seconds,level=.1){
 const data=new Float32Array(24000*9);data.fill(level,Math.round(24000*seconds));
 return {sampleRate:24000,length:data.length,numberOfChannels:1,getChannelData:()=>data}
}
for(const [seconds,level,expected] of [[0,.1,0],[.185,.1,.18],[.185,.0001,.18],[2.2,.1,2.2],[2.2,.0001,2.2],[7.95,.1,7.95],[8.2,.1,null],[0,0,null],[0,NaN,null]]){
 test('premium waveform '+seconds+'s at '+level,()=>assert.equal(audibleStart(signal(seconds,level),true),expected));
}
test('same blob has a separate bounded premium cache and a single decode per policy',async()=>{
 const reads=[];const blob={slice(a,b){reads.push(b);return new Blob()}};
 class Decoder{async decodeAudioData(){return signal(2.2)}}
 assert.equal(await clipOnset(blob,Decoder),0);
 assert.deepEqual(await Promise.all([clipOnset(blob,Decoder,true),clipOnset(blob,Decoder,true)]),[2.2,2.2]);
 assert.equal(await clipOnset(blob,Decoder),0);
 assert.deepEqual(reads,[98304,327680]);
 assert.equal(await clipOnset(new Blob(),class{decodeAudioData(){throw Error()}},true),null);
 assert.equal(await clipOnset(new Blob(),null,true),null);
});
test('missing alignment at 2.2 s holds title and caption through advancing media and seek',async()=>{
 const t=fixture({timing:null},audibleStart(signal(2.2),true));await t.start();
 assert.equal(t.plays(),1);assert.equal(t.reveals(),0);
 for(const now of [.02,2,2.19]){t.player.currentTime=now;assert.equal(t.read(),null)}
 t.player.currentTime=2.21;t.player.seeking=true;assert.equal(t.read(),null);
 t.player.seeking=false;assert.ok(t.read()>0);assert.equal(t.plays(),1);
});
test('unknown speech goes directly to unavailable without play, title or retry',async()=>{
 for(const invalid of [null,{starts:[2,1],ends:[2,3]}]){
 const t=fixture({timing:invalid},null),states=[];
 t.ctx.setState=x=>states.push(x);
 await t.start();assert.deepEqual(states,['unavailable']);assert.equal(t.plays(),0);assert.equal(t.reveals(),0);assert.equal(t.read(),null);
 }
});
test('valid first mark wins over the measured prefix estimate',async()=>{
 const t=fixture({},.185);await t.start();assert.equal(t.ctx.annualCaptionClock.current.speechAt,2.2);assert.equal(t.plays(),1);
});
