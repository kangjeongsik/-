import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resumeLobbyContext,prepareAfterWelcome} from '../src/lobby-context.js'

function setup(state=null){
 const player={},current={current:player},calls=[],callbacks=[]
 const host={document:{hidden:false},navigator:{userActivation:{hasBeenActive:true}},requestIdleCallback:f=>callbacks.push(f)}
 const voice={audioContext:()=>state&&{state},unlock(){calls.push("unlock");return Promise.resolve(true)}}
 return {player,current,calls,callbacks,host,voice,prepare:prepareAfterWelcome(player,current,voice,host)}
}
test('first contact starts preloaded HTML effect with no new context',()=>{
 const s=setup();resumeLobbyContext(s.voice);assert.deepEqual(s.calls,[])
 const src=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8')
 const contact=src.slice(src.indexOf('function openLobby()'),src.indexOf('const [faceAdvisor'))
 assert.match(contact,/resumeLobbyContext\(narration\)/);assert.match(contact,/lobbyAudio.cue\("touch"\)/)
 assert.doesNotMatch(contact,/narration.unlock\(|new AudioContext|await /)
 assert.match(src,/cue==="welcome"\?prepareAfterWelcome/)
})
test('existing suspended graph resumes within gesture',()=>{const s=setup("suspended");resumeLobbyContext(s.voice);assert.equal(s.calls.length,1)})
test('running graph needs no work',()=>{const s=setup("running");resumeLobbyContext(s.voice);s.prepare();assert.equal(s.calls.length+s.callbacks.length,0)})
test('multiple playing events schedule one idle initialization',()=>{const s=setup();s.prepare();s.prepare();assert.equal(s.calls.length,0);assert.equal(s.callbacks.length,1);s.callbacks[0]();assert.equal(s.calls.length,1)})
for(const reason of ['paused','ended','error','hidden','moved','inactive','created']){
 test('ignore late idle after '+reason,()=>{
  const s=setup();s.prepare()
  if(reason==='hidden')s.host.document.hidden=true
  else if(reason==='moved')s.current.current={}
  else if(reason==='inactive')s.host.navigator.userActivation.hasBeenActive=false
  else if(reason==='created')s.voice.audioContext=()=>({state:'running'})
  else s.player[reason]=true
  s.callbacks[0]();assert.deepEqual(s.calls,[])
 })
}
test('missing idle API leaves later unlock available',()=>{const s=setup();s.host.requestIdleCallback=null;s.prepare();assert.equal(s.callbacks.length,0);s.voice.unlock();assert.equal(s.calls.length,1)})

test('only the inert first poster may suppress background layout',()=>{
 const css=readFileSync(new URL('../src/lobby.css',import.meta.url),'utf8')
 assert.ok(css.includes('.lobby-attract[data-work] ~ .lobby-menu[inert] {'))
 const source=readFileSync(new URL('../src/lobby.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('data-work={holding?undefined:work}'))
 assert.ok(source.includes('if(staged.current)primeLobby(menu.current)'))
 assert.ok(source.includes('if(work&&!holding)return onStatusPaint'))
 assert.ok(source.includes('(!holding||playing)'))
 assert.ok(source.includes('posterReady&&!work'))
})

test('first ornament waits for the real heading',()=>{
 const source=readFileSync(new URL('../src/lobby.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('finish==="core"?node.querySelector(".lobby-menu-heading h1"):null'))
 assert.ok(source.includes('if(!finish||entering||priming)return'))
})
