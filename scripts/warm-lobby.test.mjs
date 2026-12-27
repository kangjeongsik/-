import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
const lobby=read('lobby.jsx'), app=read('main.jsx')
test('Warm the same HomeScreen only behind a direct kiosk start',()=>{
  assert.ok(app.includes('!mobileView&&(screen==="home"||screen==="attract"&&!languageMenu&&!foreign)&&<HomeScreen priming={screen==="attract"}'))
  assert.match(app,/<AttractScreen greetingRef=\{welcomeAudio\}[^\n]+ warming=\{!languageMenu&&!foreign\}/)
  assert.equal((app.match(/<HomeScreen /g)||[]).length,1)
})
test('The primed menu cannot confirm or start speech before opening',()=>{
  assert.ok(lobby.includes('const covered=priming||entering;'))
  assert.ok(lobby.includes('inert={covered?"":undefined}'))
  assert.ok(lobby.includes('if(covered||committed.current||entry.disabled)return'))
  assert.ok(lobby.includes('if(entering)return waitForOrbit(menu.current,()=>stageLobby('))
})
test('Measure only a new visible title after the staging gate',()=>{
  assert.ok(lobby.includes('style={covered?{visibility:"hidden"}:undefined} key={covered?"stage":"live"} elementtiming={covered?undefined:'))
  assert.ok(lobby.includes('staged=useRef(covered)'))
})
test('Warm-up blocks input until the ready gate succeeds',()=>{
  assert.ok(lobby.includes('return awaitLobbyStart(menu,'))
  assert.ok(lobby.includes('disabled={holding||preparing&&!unavailable}'))
  assert.ok(lobby.includes('preparing?"":"화면을 터치하여 시작"'))
})
