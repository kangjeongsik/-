import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {playedSeconds} from '../src/scene-output-clock.js';
import {startBomisoriSequence} from '../src/bomisori-script-pages.js';
const src=fs.readFileSync(new URL('../src/result-narration.jsx',import.meta.url),'utf8');
function harness({manual=false,decoded=false}={}){
  const ref=current=>({current}), token=ref(1), events=[],interrupted=ref(null),manualRemote=ref(null),visualGate=ref({cancel(){events.push('cancel')}}),sceneFinished=ref(null);
  const order={id:'qa'},result={id:'qa',type:'premium'},enabled=true,captionEligible=true;
  const text='abcdef',blob={},cue='film:premium:summary-0';
  const plan={cue,script:text,offset:2,length:2,total:6,page:1,token:1,owner:'qa',resultId:'qa',product:'premium',blob};
  const annualCaptionPlan=ref(plan),annualCaptionClock=ref({...plan,...(decoded?
    {kind:'decoded',start:3,speed:1,context:{state:'running',currentTime:7,getOutputTimestamp:()=>({contextTime:6})}}:
    {kind:'remote',started:true,player:{currentTime:3,readyState:4}})});
  const stop=()=>{visualGate.current?.cancel();visualGate.current=null;token.current++;interrupted.current=manualRemote.current=annualCaptionPlan.current=annualCaptionClock.current=null};
  const document={hidden:false},sceneObjectUrl=ref(null),beforePlay=()=>{},setSceneId=()=>{};
  const brandPages=t=>[t.slice(0,2),t.slice(2,4),t.slice(4)],finishScene=()=>events.push('end');
  const brandedSpeech=(id,t)=>events.push([id,t,annualCaptionPlan.current]);
  const suspend=eval('('+src.slice(src.indexOf('function suspendScene('),src.indexOf('  useEffect(',src.indexOf('function suspendScene(')))+')');
  const brandedSequence=eval('('+src.slice(src.indexOf('async function brandedSequence('),src.indexOf('async function play(){'))+')');
  const play=eval('('+src.slice(src.indexOf('function playScene('),src.indexOf('function retryAnnualClip(')) +')');
  if(manual)manualRemote.current=plan;else{suspend();suspend()}
  return {events,play,stop,text,blob,cue,order,result,visualGate,next:()=>sceneFinished.current};
}
for(const mode of ['remote','decoded','manual'])test(mode+' keeps the current clip and one completion',()=>{
 const h=harness({manual:mode==='manual',decoded:mode==='decoded'});
 h.play(h.text,{sceneId:h.cue});
 assert.equal(h.visualGate.current,null);
 const call=h.events.at(-1);assert.equal(call[1],'cd');assert.equal(call[2].blob,h.blob);
 assert.equal(call[2].seconds,mode==='manual'?undefined:3);
 const next=h.next();next();next();assert.equal(h.events.at(-1)[1],'ef');assert.equal(h.events.at(-1)[2].blob,undefined);
 const end=h.next();end();end();assert.equal(h.events.filter(v=>v==='end').length,1);
});
for(const change of ['order','product','result','text','cue','cancel'])test('discard bookmark on '+change,()=>{
 const h=harness();
 if(change==='order')h.order.id='b';
 if(change==='product')h.result.type='couple';
 if(change==='result')h.result.id='b';
 if(change==='cancel')h.stop();
 h.play(change==='text'?'abXYef':h.text,{sceneId:change==='cue'?'other':h.cue});
 assert.equal(h.events.at(-1)[1],'ab');assert.equal(h.events.at(-1)[2].blob,undefined);
 const old=h.next();h.stop();const count=h.events.length;old();assert.equal(h.events.length,count);
});
