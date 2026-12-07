import test from "node:test";
import assert from "node:assert/strict";
import {createLocalNarration,koreanLocalVoice,localNarrationProfile,narrationPhrases} from "../src/result-narration-local.js";

const ko={lang:"ko-KR",name:"기본 한국어",localService:true,default:true};
const natural={lang:"ko",name:"Korean Natural",localService:true};
const remote={lang:"ko-KR",name:"Korean Neural",localService:false};
const script="한 장씩 살펴볼게요. 마음에 남는 장면을 골라 보세요. 오늘은 여기까지예요.";
function fixture({voices=[ko],kind="annual",text=script,rate=.95}={}){
  const events=[],utterances=[],active=[],actions=[],pending=new Map();
  let counter=0,now=0,available=voices;
  const timers={set(fn,ms){pending.set(++counter,{fn,at:now+ms});return counter;},clear(id){pending.delete(id);}};
  function tick(ms){
    const end=now+ms;
    for(;;){
      const next=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next||next[1].at>end)break;
      const [id,timer]=next;pending.delete(id);now=timer.at;timer.fn();
    }
    now=end;
  }
  const synth={paused:false,getVoices:()=>available,speak(u){utterances.push(u);},
    cancel(){actions.push("cancel");},
    pause(){this.paused=true;actions.push("pause");},
    resume(){this.paused=false;actions.push("resume");}};
  class Utterance{constructor(text){this.text=text;}}
  const local=createLocalNarration({kind,text,rate,volume:.7,synth,Utterance,timers,
    onState:state=>events.push(state),onActive:value=>active.push(value)});
  return {local,synth,tick,events,utterances,active,actions,voices(v){available=v;}};
}

test("use only installed Korean voices; prefer natural local with local default fallback",()=>{
  assert.equal(koreanLocalVoice([remote,ko,natural]),natural);
  assert.equal(koreanLocalVoice([remote,{lang:"en-US",localService:true},ko]),ko);
  assert.equal(koreanLocalVoice([remote]),null);
});
test("tone profiles are subtle, ordered and bounded; all spoken original words remain",()=>{
  const profiles=["tarot","annual","premium"].map(k=>localNarrationProfile(k,.95));
  assert.deepEqual(profiles.map(p=>p.gap),[240,330,360]);
  assert.ok(profiles[0].rate>profiles[1].rate&&profiles[1].rate>profiles[2].rate);
  assert.equal(localNarrationProfile("tarot",100).rate,1.1);
  assert.equal(localNarrationProfile("premium",0).rate,.78);
  assert.equal(narrationPhrases(script).join(" "),script);
  const many=Array(45).fill(script).join(" ");
  const grouped=narrationPhrases(many);
  assert.ok(grouped.length<=18);
  assert.equal(grouped.join(" "),many);
});
test("annual voice preserves whole sentences and adds a short gap without reporting premature end",()=>{
  const f=fixture();
  f.local.start();
  assert.equal(f.utterances[0].lang,"ko-KR");
  assert.equal(f.utterances[0].volume,.7);
  f.utterances[0].onstart();
  f.utterances[0].onend();
  f.tick(329);
  assert.equal(f.utterances.length,1);
  assert.equal(f.events.at(-1),"playing");
  assert.deepEqual(f.active,[true]);
  f.tick(1);
  f.utterances[1].onstart();f.utterances[1].onend();
  f.tick(330);f.utterances[2].onstart();f.utterances[2].onend();
  assert.equal(f.events.at(-1),"ended");
  assert.deepEqual(f.active,[true,false]);
  assert.equal(f.utterances.map(u=>u.text).join(" "),script);
});
test("stop cancels active voice and ignores delayed old events",()=>{
  const f=fixture();
  f.local.start();const stale=f.utterances[0].onend;
  f.utterances[0].onstart();f.local.stop();stale();f.tick(100000);
  assert.deepEqual(f.actions,["cancel"]);
  assert.equal(f.utterances.length,1);
  assert.deepEqual(f.active,[true,false]);
});
test("pause in a sentence gap never quietly starts another phrase; resume continues",()=>{
  const f=fixture();
  f.local.start();f.utterances[0].onstart();f.utterances[0].onend();
  assert.equal(f.local.pause(),true);f.tick(2000);
  assert.equal(f.utterances.length,1);
  assert.equal(f.local.resume(),true);f.tick(330);
  assert.equal(f.utterances.length,2);
});
test("if the local voice does not appear, fall back to the visible reading, never a remote voice",()=>{
  const f=fixture({voices:[remote]});f.local.start();f.tick(400);
  assert.equal(f.utterances.length,0);
  assert.equal(f.events.at(-1),"unavailable");
  assert.deepEqual(f.active,[]);
  const g=fixture({voices:[]});g.local.start();g.voices([ko]);g.tick(400);
  assert.equal(g.utterances.length,1);
});
test("a speech engine that will not start is cancelled within four seconds",()=>{
  const f=fixture();f.local.start();f.tick(4000);
  assert.deepEqual(f.actions,["cancel"]);
  assert.equal(f.events.at(-1),"unavailable");
});
