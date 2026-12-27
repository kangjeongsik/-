import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stageLobby} from '../src/stage-lobby.js'
function setup(){
 const doc=Object.assign(new EventTarget(),{hidden:false,fonts:{ready:Promise.resolve()}})
 const audio=Object.assign(new EventTarget(),{readyState:0})
 let decoded,broken,clock=0,frames=new Map(),record=[],timeout
 const image={complete:true,naturalWidth:280,decode:()=>new Promise((ok,fail)=>{decoded=ok;broken=fail})}
 const menu={isConnected:true,querySelectorAll:()=>[image]}
 const win={requestAnimationFrame:f=>{frames.set(++clock,f);return clock},cancelAnimationFrame:id=>frames.delete(id),setTimeout:f=>timeout=f,clearTimeout:()=>timeout=null}
 const cancel=stageLobby(menu,audio,ok=>record.push(ok),doc,win)
 const paint=()=>{let q=[...frames.values()];frames.clear();q.forEach(f=>f())}
 const ready=()=>{audio.readyState=4;audio.dispatchEvent(new Event('canplay'))}
 const visible=v=>{doc.hidden=!v;doc.dispatchEvent(new Event('visibilitychange'))}
 const flush=()=>new Promise(ok=>setImmediate(ok))
 return {doc,menu,audio,record,cancel,paint,ready,visible,flush,decoded,broken,expire:()=>timeout?.()}
}
test('staged menu waits for decode, audio and compositor opportunity, reveals once',async()=>{
 const s=setup();s.decoded();await s.flush();s.paint();s.paint();assert.deepEqual(s.record,[])
 s.ready();s.paint();assert.deepEqual(s.record,[]);s.paint();s.ready();s.paint();s.expire();assert.deepEqual(s.record,[true])
})
test('warm audio does not release an undecoded image',async()=>{
 const s=setup();s.ready();s.paint();s.paint();assert.deepEqual(s.record,[]);s.decoded();await s.flush();s.paint();s.paint();assert.deepEqual(s.record,[true])
})
test('hidden stage waits for a fresh presentation',async()=>{
 const s=setup();s.ready();s.decoded();await s.flush();s.paint();s.visible(false);s.paint();assert.deepEqual(s.record,[])
 s.visible(true);s.paint();s.paint();assert.deepEqual(s.record,[true])
})
for(const reason of ['cleanup','detach','abort-between-frames'])test('do not release stale stage '+reason,async()=>{
 const s=setup();if(reason==='cleanup')s.cancel();if(reason==='detach')s.menu.isConnected=false
 s.decoded();s.ready();await s.flush();s.paint();s.cancel();s.paint();s.expire();assert.deepEqual(s.record,[])
})
for(const reason of ['deadline','image','audio'])test('silent usable menu on '+reason,async()=>{
 const s=setup();if(reason==='deadline')s.expire();else if(reason==='image')s.broken(Error());else{s.audio.error=true;s.decoded()}
 await s.flush();s.paint();s.paint();s.ready();s.paint();s.expire();assert.deepEqual(s.record,[false])
})
