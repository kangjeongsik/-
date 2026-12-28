import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const film=readFileSync(new URL('../src/consultation-film.jsx',import.meta.url),'utf8')
const statement=name=>film.match(new RegExp('const '+name+'=[^;]+;'))[0]
const check=(overrides={})=>vm.runInNewContext([statement('tarotFirstLayout'),statement('deferTopic'),'deferTopic'].join('\n'),{result:{type:'tarot'},scene:{key:'summary-0'},captionActive:true,expectsVoice:true,tarotDoors:false,voiceFailed:false,captionStarted:false,premiumBody:false,bridge:false,titleId:undefined,...overrides})
test('tarot opening reserves heading and reveals with caption',()=>{
 assert.equal(check(),true)
 assert.equal(check({captionStarted:true}),false)
 assert.match(film,/deferTopic\?<span aria-hidden="true" style=\{\{visibility:"hidden"\}\}>\{scene.title\}/)
})
test('title remains readable in recovery, mute, missing captions, later scenes, choice and other products',()=>{
 for(const v of [{voiceFailed:true},{expectsVoice:false},{captionActive:false},{scene:{key:'past-0'}},{tarotDoors:true},{result:{type:'couple'}},{result:{type:'premium'}}])assert.equal(check(v),false)
})
test('premium topic still requires its own readiness signal',()=>{
 const p={premiumBody:true,result:{type:'premium'}}
 assert.equal(check(p),true)
 assert.equal(check({...p,titleId:'ready'}),false)
})
