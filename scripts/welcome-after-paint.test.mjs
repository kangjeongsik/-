import {prepareAfterWelcome} from '../src/lobby-context.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {welcomeAfterPaint} from '../src/welcome-after-paint.js'
function scene(key="annual",support=true){
 const listeners=new Map(),frames=new Map()
 let time=15,io;const audio={readyState:4};let seq=0,count=0,run=1,paint
 const menu={dataset:{picking:'false'},querySelector:()=>({dataset:{item:menu.key}}),key}
 const title={getAttribute:()=>"fortune-lobby-title-id",closest:()=>menu}
 for(let e of [menu,title])Object.assign(e,{isConnected:true,getClientRects:()=>[1],getBoundingClientRect:()=>({top:1,bottom:10,left:1,right:80}),opacity:'1',display:'block',visibility:'visible'})
 const doc={fonts:{status:'loaded'},hidden:false,title,querySelector:s=>s.includes('heading')?doc.title:null,addEventListener:(e,fn)=>listeners.set(e,fn),removeEventListener:e=>listeners.delete(e)}
 const win={performance:{now:()=>time},IntersectionObserver:class{constructor(fn){io=(target=doc.title)=>fn([{target,isIntersecting:true}])}observe(){}disconnect(){}},innerWidth:720,innerHeight:1080,getComputedStyle:e=>e,requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:n=>frames.delete(n),PerformanceObserver:class{static supportedEntryTypes=['element'];constructor(f){paint=(element=title,identifier=element.getAttribute(),renderTime=time)=>f({getEntries:()=>[{element,identifier,renderTime}]})}observe(){}disconnect(){}}}
 const emit=e=>listeners.get(e)?.({target:{closest:()=>menu}})
 const tick=(n=1)=>{for(let i=0;i<n;i++){let entries=[...frames.values()];frames.clear();entries.forEach(f=>f())}}
 if(!support)delete win.PerformanceObserver;const cancel=welcomeAfterPaint({audio,current:()=>run===1,play:()=>count++,win,doc})
 return {audio,advance:n=>time+=n,intersect:()=>io(),doc,title,menu,emit,tick,cancel,paint,stale:()=>run++,calls:()=>count,pending:()=>frames.size}
}

for(const key of ['annual','couple','premium','tarot','face']){
 const run=(name,fn)=>test(key+' '+name,()=>fn(scene(key)))
 run('low fps, title late, rendered once at authored opacity, readyState 4',s=>{
  s.doc.title=null;s.tick(60);s.advance(1500);s.doc.title=s.title;s.menu.classList={contains:()=>true};s.menu.opacity='.65';s.tick(70)
  assert.equal(s.calls(),0);s.advance(90);s.paint(s.title,undefined,1515);assert.equal(s.calls(),1);s.tick(5);assert.equal(s.calls(),1);assert.equal(s.pending(),0)
 })
 run('zero opacity, font loading, occlusion, hidden title',s=>{
  s.title.opacity='0';s.paint();s.tick(4);s.title.opacity='1';s.doc.fonts.status='loading';s.tick()
  s.doc.fonts.status='loaded';s.title.display='none';s.tick();s.title.display='block';s.doc.elementFromPoint=()=>s.menu
  s.tick(30);assert.equal(s.calls(),0);s.doc.elementFromPoint=()=>s.title;s.tick();assert.equal(s.calls(),1)
 })
 run('hidden then resume ignores old entry',s=>{
  s.tick();s.doc.hidden=true;s.paint();s.emit('visibilitychange');s.advance(1500);s.tick(30)
  s.doc.hidden=false;s.emit('visibilitychange');s.paint(s.title,undefined,15);s.tick(40);assert.equal(s.calls(),0)
  s.intersect();s.tick();s.emit('visibilitychange');s.tick();assert.equal(s.calls(),1)
 })
 run('old node, wrong id and zero timestamp rejected',s=>{
  s.tick();s.doc.title={...s.title,getAttribute:()=>'fortune-lobby-title-new'};s.paint();s.paint(s.doc.title,'fortune-lobby-title-old');s.paint(s.doc.title,undefined,0)
  s.tick(50);assert.equal(s.calls(),0);s.paint(s.doc.title);s.tick();assert.equal(s.calls(),1)
 })
 run('cancel after entry with pending media',s=>{s.audio.readyState=0;s.paint();s.emit('pointerdown');s.audio.readyState=4;s.emit('canplay');s.tick();assert.equal(s.calls(),0);assert.equal(s.pending(),0)})
 run('readyState 0 before canplay',s=>{s.audio.readyState=0;s.paint();s.tick(15);assert.equal(s.calls(),0);s.advance(40);s.audio.readyState=3;s.emit('canplay');s.tick(2);assert.equal(s.calls(),1)})
 run('late media suppressed',s=>{s.audio.readyState=0;s.paint();s.tick();s.advance(301);s.audio.readyState=4;s.emit('canplay');s.tick();assert.equal(s.calls(),0);assert.equal(s.pending(),0)})
 run('stale buffered notification suppressed',s=>{s.advance(400);s.paint(s.title,undefined,15);s.tick();assert.equal(s.calls(),0);assert.equal(s.pending(),0)})
 for(const [name,change] of Object.entries({selection:s=>s.menu.key='other',locked:s=>s.menu.dataset.picking='true',generation:s=>s.stale(),cancel:s=>s.cancel(),error:s=>s.audio.error=true,doubleTap:s=>{s.emit('pointerdown');s.emit('click');s.emit('click')}}))run(name,s=>{s.tick();change(s);s.paint();s.tick(65);assert.equal(s.calls(),0);assert.equal(s.pending(),0)})
 for(const support of [true,false])test(key+' '+(support?'missed callback':'unsupported')+' settles before fallback',()=>{
  const s=scene(key,support);s.menu.getAnimations=()=>[{playState:'running'}];s.tick();s.intersect();s.tick(50);assert.equal(s.calls(),0)
  s.menu.getAnimations=()=>[];s.tick();s.paint?.();s.tick(30);assert.equal(s.calls(),1)
 })
 run('reduced motion, no notification, no animation delay',s=>{s.tick();assert.equal(s.calls(),0);s.intersect();s.tick();assert.equal(s.calls(),1)})
}
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8')
function warmScene(){
 const created=[],ctx={prepareAfterWelcome:(player,ref,voice)=>prepareAfterWelcome(player,ref,voice,{}),narration:{audioContext:()=>null},Audio:class{constructor(source){this.source=source;created.push(this)}play(){this.calls=(this.calls||0)+1;return Promise.resolve()}},voiceAllowed:true,voiceVolume:.9,voiceRate:.95,mobileView:false,foreign:false,screen:'attract',p:null,settings:{consultantVoice:'bomi'},welcomeAudio:{current:null},welcomed:{current:false},voicePlayer:{current:null},guidanceClip:(voice,cue)=>voice+'/'+cue,useEffect:fn=>fn(),stopVoice(){},setVoiceActive(){}}
 const pre=main.slice(main.indexOf('// Warm only the bundled greeting'),main.indexOf('function setSessionVoice'))
 const play=main.slice(main.indexOf('function playGuidance('),main.indexOf('function directSpeak('))
 const warm=()=>vm.runInNewContext(pre,ctx)
 return {created,ctx,warm,go:(cue='welcome')=>vm.runInNewContext(play+';playGuidance('+JSON.stringify(cue)+')',ctx)}
}
test('warm does not play, same source reuses once and other cues do not share it',()=>{const {warm,go,created,ctx}=warmScene();warm();ctx.screen='home';warm();assert.equal(created.length,1);assert.equal(created[0].calls,undefined);go();assert.equal(created[0].calls,1);assert.equal(ctx.welcomeAudio.current,null);go('pay');assert.equal(created[1].source,'bomi/pay')})
test('loading error and changed voice use fresh players',()=>{for(const change of [s=>s.created[0].error=true,s=>s.ctx.settings.consultantVoice='other']){let s=warmScene();s.warm();change(s);s.go();assert.equal(s.created.length,2);assert.equal(s.created[0].calls,undefined);assert.equal(s.created[1].calls,1)}})
test('no warm after leaving, on foreign/mobile/muted or greeted routes',()=>{for(const state of [{voiceVolume:0},{mobileView:true},{foreign:true},{screen:'input'},{voiceAllowed:false},{welcomed:{current:true}}]){let s=warmScene();Object.assign(s.ctx,state);s.warm();assert.equal(s.created.length,0)}})
test('staged lobby ignores early intersection until its own visible title is painted',()=>{
 const s=scene();s.menu.dataset.staged='true';s.tick();s.intersect();s.tick(12);assert.equal(s.calls(),0)
 s.paint(s.title,'fortune-lobby-title-stale');assert.equal(s.calls(),0)
 s.paint();s.paint();assert.equal(s.calls(),1)
})
test('staged lobby cancels pending presentation on early navigation',()=>{
 const s=scene();s.menu.dataset.staged='true';s.tick();s.intersect();s.tick();s.emit('pointerdown');s.paint();assert.equal(s.calls(),0)
})
