import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import vm from "node:vm"
import {annualClipProgress,annualCaptionAt} from "../src/annual-caption-pacing.js"
import {filmCaptionIndex} from "../src/film-caption-pacing.js"
import {filmVoiceGate} from "../src/film-voice-lifecycle.js"
import {scenePresentation,mediaReady,playedSeconds,sampleWhileVisible} from '../src/scene-output-clock.js'
const src=fs.readFileSync(new URL("../src/result-narration.jsx",import.meta.url),"utf8")
const fn=src.slice(src.indexOf("function annualCaptionProgress("),src.indexOf("retryOwner.current="))
const remote=src.slice(src.indexOf("async function playRemote("),src.indexOf("async function playDecoded("))
const decoded=src.slice(src.indexOf("async function playDecoded("),src.indexOf("async function playTarotOpening("))
const pages=['하나','둘이','셋이','넷이']
const ref=current=>({current})
function scene(kind){
 const flags=[],calls=[],node={playbackRate:{},connect(){},start(){calls.push('start')},stop(){},disconnect(){}}
 const ctx={state:"running",currentTime:20,createBufferSource:()=>node,createGain:()=>({gain:{},connect(){},disconnect(){}}),decodeAudioData:async()=>({duration:10})}
 const p={currentTime:0,duration:10,readyState:4,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}}
 const cue=kind+":test",box={visualGate:ref(null),sceneFinished:ref(null),request:ref(null),mediaReady,playedSeconds,sampleWhileVisible,readFault:ref(null),order:{id:"stub"},token:ref(1),audio:ref(p),annualContext:ref(ctx),annualNode:ref(null),annualCleanup:ref(null),annualCaptionClock:ref(null),annualClipProgress,annualCaptionPlan:ref({cue,token:1,length:8,total:8,offset:0}),captionEligible:true,currentMode:ref(null),volume:1,remotePaused:ref(false),remoteIntent:ref(1),remoteAttempt:ref(1),progressTimer:ref(null),onActive(){},setState:s=>flags.push(s),result:{type:kind},finishScene:()=>calls.push('end'),armAnnualDecodedWatch:()=>()=>{},clearTimeout(){},setTimeout(){return 1}}
 vm.runInNewContext(fn+remote+decoded,box)
 const read=()=>box.annualCaptionProgress(cue)
 const page=()=>kind==='annual'?annualCaptionAt(pages,read()):filmCaptionIndex({pages,voiceExpected:true,progress:read(),elapsed:999999,duration:1})
 return {calls,flags,node,ctx,p,box,cue,read,page,go:()=>box.playRemote("offline",1,.94),decode:()=>box.playDecoded({arrayBuffer:async()=>new ArrayBuffer(0)},1,{cue})}
}
for(const kind of ['annual','couple','tarot','premium']){
 test(kind+' HTML playing, stall, pause, resume, seek, end once',async()=>{
 const s=scene(kind);await s.go();assert.deepEqual(s.flags,[]);s.p.onplaying();assert.equal(s.flags.at(-1),'playing')
 s.p.currentTime=6;assert.equal(s.page(),2);s.p.onwaiting();s.p.onstalled();assert.equal(s.page(),2)
 s.box.remotePaused.current=true;s.p.pause();s.p.onended();assert.deepEqual(s.calls,[])
 s.box.remotePaused.current=false;await s.p.play();s.p.onplaying();s.p.currentTime=1;assert.equal(s.page(),0);s.p.currentTime=9;assert.equal(s.page(),3)
 s.p.onended();s.p.onended();assert.deepEqual(s.calls,['end'])
 })
 test(kind+' stale generation and late callbacks ignored',async()=>{
 const s=scene(kind);await s.go();assert.equal(s.box.annualCaptionProgress('wrong'),null);s.box.token.current++;s.p.onplaying();s.p.onerror();s.p.onended();assert.deepEqual(s.calls,[]);assert.deepEqual(s.flags,[]);assert.equal(s.read(),null)
 })
 test(kind+' remote error before playing does not falsely finish',async()=>{
 const s=scene(kind);await s.go();s.p.onerror();s.p.onended();assert.deepEqual(s.flags,['unavailable']);assert.deepEqual(s.calls,[])
 })
 test(kind+' decoded relative clock, suspended time, armed end, stale ownership',async()=>{
 const s=scene(kind);await s.decode();assert.deepEqual(s.calls,['start']);assert.equal(s.read(),null)
 s.ctx.currentTime+=5;assert(Math.abs(s.read()-.47)<1e-6);s.ctx.state='suspended';assert.equal(s.read(),null);s.ctx.state='running';s.ctx.currentTime+=4;assert.equal(s.page(),3)
 s.box.token.current++;s.node.onended();assert.deepEqual(s.calls,['start']);assert.equal(s.read(),null)
 })
}
test('film hidden page held, seek backwards on resume',()=>{
 assert.equal(filmCaptionIndex({pages,previous:3,voiceExpected:true,visible:false,progress:0}),3)
 assert.equal(filmCaptionIndex({pages,previous:3,voiceExpected:true,visible:true,progress:0}),0)
 assert.equal(filmVoiceGate({expectsVoice:true,voiceCue:'b',sceneId:'a',enabled:true,state:'playing'}).speaking,false)
})
test('decoded caption uses the output head and never a future render quantum',()=>{
 const ctx={state:'running',currentTime:12,getOutputTimestamp:()=>({contextTime:10.25})}
 const clock={kind:'decoded',context:ctx,start:10,speed:.94}
 assert.equal(playedSeconds(clock),.235);ctx.currentTime=20;assert.equal(playedSeconds(clock),.235)
 ctx.state='suspended';assert.equal(playedSeconds(clock),null)
 ctx.state='running';ctx.getOutputTimestamp=()=>({contextTime:9});assert.equal(playedSeconds(clock),null)
})
test('remote position held before playing, in seek, when paused or underflowed',()=>{
 const c={kind:'remote',player:{currentTime:5,readyState:4}}
 assert.equal(playedSeconds(c),null);c.started=true;assert.equal(playedSeconds(c),5)
 for(const flag of ['seeking','paused']){c.player[flag]=true;assert.equal(playedSeconds(c),null);c.player[flag]=false}
 c.player.readyState=1;assert.equal(playedSeconds(c),null);c.player.readyState=4;c.player.currentTime=1;assert.equal(playedSeconds(c),1)
})
test('canplay readiness, abort and media error',async()=>{
 for(const k of ['canplay','error','abort']){
  const p=new EventTarget(),a=new AbortController();p.readyState=0;let done=false
  const r=mediaReady(p,a.signal).then(ok=>{done=true;return ok})
  await Promise.resolve();assert.equal(done,false)
  if(k==='abort')a.abort();else {p.readyState=3;p.dispatchEvent(new Event(k))}
  assert.equal(await r,k==='canplay')
 }
})
function layout(track=false,first=false,backing=false){
 let listener,intersect,frames=new Map(),id=0,expiry
 const root={isConnected:true,querySelector:sel=>sel==='h1'?root.child:null}
 const node=root.child={isConnected:true,parentElement:root,contains:x=>node===x,getBoundingClientRect:()=>({width:50,height:10,left:5,right:55,top:10,bottom:20}),getAttribute:()=> 'scene-1'}
 const doc={hidden:false,elementFromPoint:()=>node}
 const win={innerHeight:800,innerWidth:400,requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:n=>frames.delete(n),setTimeout:f=>{expiry=f;return 1},clearTimeout(){},getComputedStyle:n=>({display:'block',visibility:'visible',opacity:n.opacity??1}),PerformanceObserver:class{static supportedEntryTypes=['element'];constructor(fn){listener=fn}observe(){}disconnect(){}},IntersectionObserver:class{constructor(fn){intersect=fn}observe(){}disconnect(){}}}
 if(track)win.IntersectionObserverEntry={prototype:{isVisible:false}}
 const gate=scenePresentation(root,'h1',win,doc,first,null,backing)
 return {gate,root,node,doc,deadline:()=>expiry(),frame:()=>[...frames.values()].forEach(f=>f()),paint:(e=node)=>listener({getEntries:()=>[{identifier:'scene-1',element:e,renderTime:14}]}),intersect:()=>intersect([{target:node,isIntersecting:true}]),pending:()=>frames.size}
}
test('old title, hidden/covered and pending animation cannot open an unpainted route',async()=>{
 const s=layout();s.paint({});assert.equal(s.pending(),1)
 s.node.getAnimations=()=>[{playState:'running'}];s.intersect();s.frame();assert.equal(s.pending(),1)
 s.doc.hidden=true;s.paint();assert.equal(s.pending(),1);s.doc.hidden=false;s.doc.elementFromPoint=()=>({contains:()=>false});s.frame();assert.equal(s.pending(),1)
 s.doc.elementFromPoint=()=>s.node;s.frame();assert.equal(await s.gate.ready,true);s.root.child=null;assert.equal(s.gate.valid(),false)
})
test('deadline, cancellation and late entry never authorize playback',async()=>{
 for(const action of ['deadline','cancel']){const s=layout();action==='deadline'?s.deadline():s.gate.cancel();s.paint();assert.equal(await s.gate.ready,false);assert.equal(s.pending(),0)}
})
test('HTML media and scene must both be ready, stale deferred start is inert',async()=>{
 for(const stale of [true,false]){
  const s=scene('couple'),l=layout();s.box.visualGate.current=l.gate
  let starts=0;s.p.play=()=>{starts++;return Promise.resolve()}
  const r=s.go();await Promise.resolve();assert.equal(starts,0);if(stale)s.box.token.current++
  l.paint();await r;assert.equal(starts,stale?0:1)
 }
})
test('hidden frame sampling pauses and cancelled callback cannot update state',()=>{
 let count=0,fn;const doc={hidden:false},win={requestAnimationFrame:f=>(fn=f,1),cancelAnimationFrame(){}}
 const close=sampleWhileVisible(()=>count++,win,doc);doc.hidden=true;fn();doc.hidden=false;fn();close();fn();assert.equal(count,2)
})
test('no renderer fails closed',async()=>{const g=scenePresentation({},'h1',{},{});assert.equal(await g.ready,false);assert.equal(g.valid(),false)})
test('decoded requires an advancing output head and rejects an unheard completion',async()=>{
 for(const audible of [false,true]){
  const s=scene('annual'),l=layout();s.box.visualGate.current=l.gate;l.paint()
  let frame,closed=false,output=0
  s.box.sampleWhileVisible=read=>{frame=read;read();return ()=>closed=true}
  s.ctx.getOutputTimestamp=()=>({contextTime:output})
  await s.decode();assert.deepEqual(s.flags,[])
  if(audible){s.ctx.currentTime=21;output=20.1;frame();assert.equal(s.flags.at(-1),'playing')}
  s.node.onended();assert.equal(closed,true)
  assert.deepEqual(s.calls,audible?['start','end']:['start']);assert.equal(s.flags.at(-1),audible?'ended':'unavailable')
 }
})

import {withFirstCaption} from '../src/scene-output-clock.js'
function cueHarness(){
 let flush,notify,expire,current,visible,hit=true
 const doc={hidden:false,elementFromPoint:()=>hit?current:null}
 const win={innerWidth:1080,innerHeight:1920,requestAnimationFrame:f=>(flush=f,1),cancelAnimationFrame(){},setTimeout:f=>(expire=f,2),clearTimeout(){},getComputedStyle:()=>({opacity:1,visibility:"visible",display:"block"}),
 PerformanceObserver:class {static supportedEntryTypes=["element"];constructor(f){notify=f}observe(){}disconnect(){}},
 IntersectionObserver:class {constructor(f){visible=f}observe(){}disconnect(){}}}
 const root={isConnected:true,querySelector:s=>s.includes("data-first-cue")?current:null}
 const gate=withFirstCaption(null,root,id=>{current={isConnected:true,parentElement:root,getAttribute:()=>id,contains:n=>n===current,getBoundingClientRect:()=>({left:30,right:80,top:20,bottom:130,width:50,height:110})}},win,doc)
 const entry=(element=current,renderTime=9)=>notify({getEntries:()=>[{element,renderTime,identifier:current.getAttribute()}]})
 return {gate,doc,entry,expire:()=>expire(),hide:()=>hit=false,view:()=>{flush();visible([{target:current,isIntersecting:true}]);flush()}}
}
for(const kind of ['annual','couple','tarot','premium']){
 for(const action of ['paint','cancel','hidden','covered','stale','timeout']){
 test(kind+' first caption before playback: '+action,async()=>{
  const h=cueHarness(),s=scene(kind);s.box.visualGate.current=h.gate
  s.box.sampleWhileVisible=()=>()=>{}
  s.p.play=()=>{s.calls.push("start");return Promise.resolve()}
  const run=kind==="annual"?s.decode():s.go()
  await new Promise(done=>setImmediate(done))
  if(kind!=="annual"){s.p.onwaiting();s.p.onstalled();assert.equal(s.box.progressTimer.current,null)}
  h.view();h.entry({});h.entry(undefined,0)
  await Promise.resolve();assert.deepEqual(s.calls,[])
  if(action==="cancel")h.gate.cancel()
  if(action==="hidden")h.doc.hidden=true
  if(action==="covered")h.hide()
  if(action==="stale")s.box.token.current++
  if(action==="timeout")h.expire()
  h.entry();h.entry()
  if(action==="hidden"||action==="covered")h.expire()
  await run
  assert.deepEqual(s.calls,action==="paint"?["start"]:[])
  assert.ok(!s.calls.includes("end"))
 })
 }
}

test('tarot backing can mount glyphs despite uncertified visibility; actual glyph still needs paint',async()=>{
 const original=layout(true),band=layout(true,false,true),glyph=layout(true,true,true)
 for(const s of [original,band,glyph]){s.intersect();s.frame()}
 assert.equal(original.pending(),1);original.deadline();assert.equal(await original.gate.ready,false)
 assert.equal(band.pending(),0);assert.equal(await band.gate.ready,true)
 assert.equal(glyph.pending(),1);glyph.doc.hidden=true;glyph.paint();assert.equal(glyph.pending(),1)
 glyph.doc.hidden=false;glyph.frame();assert.equal(await glyph.gate.ready,true)
})
