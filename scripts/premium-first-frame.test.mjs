import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const code=fs.readFileSync(new URL('../src/consultation-film.jsx',import.meta.url),'utf8')
const band=code.slice(code.indexOf('className="film-caption-band"'),code.indexOf('</div>',code.indexOf('className="film-caption-band"')))
const eligible=code.match(/const premiumOpening=([^;]+);/)[1]
const context={premium:true,scene:{key:'summary-0'},captionActive:true,expectsVoice:true,tarotDoors:false}
for(const [label,change,expected] of [
 ['first paid-style synthetic scene',{},true],['no captions',{captionActive:false},false],
 ['text only',{expectsVoice:false},false],['later scene',{scene:{key:'summary-1'}},false],
 ['other product',{premium:false},false],['no scene',{scene:null},false],['door',{tarotDoors:true},false]
]){
 test('premium staging eligibility '+label,()=>assert.equal(Boolean(vm.runInNewContext(eligible,{...context,...change})),expected))
}
test('reserve layout with exact non-live content and no early cue token',()=>{
 const hidden=band.match(/stageFirstLayout&&!captionStarted\?([\s\S]+?):<p key=\{firstId\}/)?.[1]
 assert.ok(hidden)
 assert.match(hidden,/visibility:"hidden"/)
 assert.match(hidden,/aria-hidden="true"/)
 assert.match(hidden,/\{currentCaptionPage\}/)
 assert.doesNotMatch(hidden,/data-first-cue|elementtiming|data-caption-page/)
 assert.match(band,/data-first-cue=\{firstId\}/)
 assert.match(band,/captionStarted\?currentCaptionPage:""/)
})
test('first layout is isolated and respects failure',()=>{
 const css=band.match(/style=\{(stageFirstLayout\?.+?:undefined)\} data-caption-visible/)[1]
 for(const [premiumOpening,voiceFailed,visible] of [[true,false,'visible'],[true,true,undefined],[false,false,undefined]]){
   assert.equal(vm.runInNewContext(css,{stageFirstLayout:premiumOpening,firstId:null,captionStarted:false,voiceFailed})?.visibility,visible)
 }
})
test('title must precede first-cue gate and normal cancellation remains',()=>{
 const entry=code.slice(code.indexOf('if(result.type==="couple"||premiumOpening||(premiumBody&&!bridge))'),code.indexOf('callbacks.current.playScene(script'))
 assert.ok(entry.includes('presentation=scenePresentation('))
 assert.ok(entry.indexOf('presentation=withFirstCaption(')>entry.indexOf('presentation=scenePresentation('))
 assert.match(code,/clearTimeout\(timer\);presentation\?\.cancel\(\)/)
})

const tarot=code.match(/const tarotFirstLayout=([^;]+);/)[1]
for(const [label,change,expected] of [['first',{},true],['later',{scene:{key:'summary-1'}},false],['door',{tarotDoors:true},false],['annual',{result:{type:'annual'}},false],['couple',{result:{type:'couple'}},false],['quiet',{expectsVoice:false},false],['empty',{captionActive:false},false]]){
 test('tarot layout '+label,()=>assert.equal(vm.runInNewContext(tarot,{...context,result:{type:'tarot'},...change}),expected))
}
test('no empty panel or ghost glyphs while waiting for media',()=>{
 const css=band.match(/style=\{(stageFirstLayout\?.+?:undefined)\} data-caption-visible/)[1]
 for(const captionStarted of [true,false]){
   assert.equal(vm.runInNewContext(css,{stageFirstLayout:true,captionStarted,firstId:null,voiceFailed:false}).opacity,Number(captionStarted))
 }
 assert.match(code,/const stageFirstLayout=premiumOpening\|\|tarotFirstLayout\|\|coupleFirstLayout;/)
})

test('panel visibility gates live text and stale paints cannot reveal it',async()=>{
 const block=code.slice(code.indexOf("  const [panelId"),code.indexOf("  const [readyTitle,"))
 assert.doesNotMatch(block,/setTimeout|playScene|voiceRun|audio\.play/)
 for(const scenario of ["normal","unmount","blocked","invalid"]){
   let effect,done,shown="",stopped=false
   const ready=new Promise(r=>done=r)
   vm.runInNewContext(block,{useState:()=>[null,x=>{shown=x}],useEffect:fn=>{effect=fn},stageFirstLayout:true,tarotFirstLayout:false,premiumOpening:true,narration:{},firstId:"new",filmRoot:{current:{}},scenePresentation:(...args)=>{assert.equal(args[6],true);return {ready,valid:()=>scenario!=="invalid",cancel:()=>{stopped=true}}}})
   const cleanup=effect()
   if(scenario==="unmount")cleanup()
   done(scenario!=="blocked")
   await new Promise(r=>setImmediate(r))
   assert.equal(shown,scenario==="normal"?"new":"")
   cleanup()
   assert.equal(stopped,true)
 }
})


const couple=code.match(/const coupleFirstLayout=([^;]+);/)[1]
for(const [label,change,expected] of [
  ['first',{},true],['later',{scene:{key:'summary-1'}},false],['no scene',{scene:null},false],
  ['quiet',{expectsVoice:false},false],['empty',{captionActive:false},false],['choice',{tarotDoors:true},false],
  ...['premium','annual','tarot','face'].map(type=>[type,{result:{type}},false])
])test('couple backing '+label,()=>assert.equal(vm.runInNewContext(couple,{...context,premium:false,result:{type:'couple'},...change}),expected))
test('first couple cue cannot inherit another backing or a stale paint',()=>{
 const expr=code.match(/const captionStarted=([^;]+);/)[1]
 const state={captionActive:true,stageFirstLayout:true,expectsVoice:true,speaking:false,voiceFinished:false,priorCaption:{started:false}}
 for(const [firstId,panelId,ok] of [[null,null,false],['cue-2','cue-1',false],['cue-2','cue-2',true]]){
   assert.equal(Boolean(vm.runInNewContext(expr,{...state,firstId,panelId})),ok)
 }
})
