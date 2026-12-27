import test from 'node:test'
import assert from 'node:assert/strict'
import {awaitLobbyStart} from '../src/lobby-ready.js'
function fixture(){
 const frames=new Map(),results=[]
 let timer,id=0,greeting={source:'ko',player:{readyState:3}},touch={readyState:3}
 const img={complete:true,naturalWidth:30,dataset:{coverReady:"true"}}
 const menu={dataset:{offerCount:'5'},isConnected:true,querySelector:()=>true,querySelectorAll:()=>[img]}
 const doc={hidden:false,fonts:{status:'loaded'}}
 const win={requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:i=>frames.delete(i),setTimeout:f=>{timer=f;return 1},clearTimeout:()=>{timer=null}}
 const start=()=>awaitLobbyStart(menu,()=>greeting,'ko',touch,r=>results.push(r),win,doc)
 const tick=()=>{let list=[...frames.values()];frames.clear();list.forEach(f=>f())}
 return {start,doc,menu,img,touch,greeting,results,timeout:()=>timer?.(),tick,cycle:()=>{tick();tick();tick()}}
}
for(const key of ['greeting','touch','source','fonts','image','controls','hidden']){
 test('wait for '+key+' before first activation',()=>{
  const s=fixture(),reset=[]
  function pause(obj,k,v){const old=obj[k];obj[k]=v;reset.push(()=>obj[k]=old)}
  if(key==='greeting')pause(s.greeting.player,'readyState',1)
  if(key==='touch')pause(s.touch,'readyState',0)
  if(key==='source')pause(s.greeting,'source','other')
  if(key==='fonts')pause(s.doc.fonts,'status','loading')
  if(key==='image')pause(s.img,'naturalWidth',0)
  if(key==='controls')pause(s.menu,'querySelector',()=>false)
  if(key==='hidden')pause(s.doc,'hidden',true)
  s.start();s.cycle();assert.deepEqual(s.results,[])
  reset[0]();s.cycle();s.timeout();assert.deepEqual(s.results,[true])
 })
}
test('timeout fails closed; fresh attempt may succeed',()=>{
 const s=fixture();s.start();s.tick();s.timeout();s.cycle();assert.deepEqual(s.results,[false]);s.start();s.cycle();assert.deepEqual(s.results,[false,true])
})
test('cancel leaves no late signal',()=>{const s=fixture();s.start()();s.timeout();s.cycle();assert.deepEqual(s.results,[])})
test('audio error is not readiness',()=>{const s=fixture();s.touch.error={};s.start();s.cycle();assert.deepEqual(s.results,[false])})
