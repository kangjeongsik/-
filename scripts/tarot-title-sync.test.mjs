import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const film=readFileSync(new URL('../src/consultation-film.jsx',import.meta.url),'utf8')
const statement=name=>film.match(new RegExp('const '+name+'=[^;]+;'))[0]
const check=(overrides={})=>vm.runInNewContext([statement('tarotTopic'),statement('waitForTopic'),statement('deferTopic'),'deferTopic'].join('\n'),{result:{type:'tarot'},scene:{key:'summary-0'},captionActive:true,expectsVoice:true,tarotDoors:false,voiceFailed:false,captionStarted:false,speaking:false,voiceFinished:false,premiumOpening:false,premiumBody:false,bridge:false,titleId:undefined,...overrides})
test('tarot opening reserves heading and reveals with caption',()=>{
 assert.equal(check(),true)
 assert.equal(check({captionStarted:true}),false)
 assert.match(film,/deferTopic\?<span aria-hidden="true" style=\{\{visibility:"hidden"\}\}>\{scene.title\}/)
})
test('title remains readable in recovery, mute, missing captions, choice and other products',()=>{
 for(const v of [{voiceFailed:true},{expectsVoice:false},{captionActive:false},{tarotDoors:true},{result:{type:'couple'},captionStarted:true},{result:{type:'couple'},voiceFailed:true},{result:{type:'premium'}}])assert.equal(check(v),false)
})
test('couple waits for its own narration independently of tarot captions',()=>{
 assert.equal(check({result:{type:'couple'}}),true)
 assert.equal(check({result:{type:'couple'},speaking:true}),false)
})
test('each spoken tarot topic joins its own glyph readiness before playback',()=>{
 for(const key of ['summary-1','past-0','present-0','direction-0','connection-0','caution-0','advice-0']){
  const scene={key}
  assert.equal(check({scene}),true)
  assert.equal(check({scene,captionStarted:true}),false)
  assert.equal(check({scene,voiceFailed:true}),false)
  assert.equal(check({scene,expectsVoice:false}),false)
 }
 assert.match(film,/if\(tarotTopic\|\|[^{}]+\{\s+presentation=withFirstCaption/)
})
test('premium topic still requires its own readiness signal',()=>{
 const p={premiumBody:true,result:{type:'premium'}}
 assert.equal(check(p),true)
 assert.equal(check({...p,titleId:'ready'}),false)
})
