import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd(), calls=[];
function tone(){
 const hz=8000, len=9*hz*2,b=Buffer.alloc(44+len);
 b.write("RIFF");b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);b.writeUInt32LE(hz,24);b.writeUInt32LE(hz*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(len,40);
 for(let i=0;i<len/2;i++)b.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*440/hz)*2000),44+i*2);
 return b.toString("base64");
}
const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{name:"face-qa",configureServer(server){
 server.middlewares.use((req,res,next)=>{
   if(!req.url?.startsWith("/api/voice-test"))return next();
   const mode=new URL(req.url,"http://fixture").searchParams.get("mode");calls.push(mode);
   setTimeout(()=>{if(res.destroyed)return;
     res.statusCode=mode==="failure"?503:200;
     res.setHeader("Content-Type","application/json");
     res.end(JSON.stringify({advisor:"female",clips:[{audio:tone(),cues:[{start:0,end:2.9},{start:3,end:5.9},{start:6,end:8.9}]}]}));
   },mode==="delay"?32000:450);
 });
}}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-tarot-voice-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const get=async(fn,label)=>{for(let i=0;i<240;i++){const val=await fn();if(val)return val;await delay(120);}throw Error("Timed out: "+label);};
try{
 const port=(await get(()=>readFile(path.join(profile,"DevToolsActivePort"),"utf8").catch(()=>null),"Edge startup")).split(/\r?\n/u)[0];
 const tab=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page");
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 const waits=new Map();let serial=0;
 const requests=[];
 socket.addEventListener("message",e=>{
  const r=JSON.parse(e.data);
  if(r.method==="Runtime.exceptionThrown")console.error(JSON.stringify(r.params.exceptionDetails));
  if(r.method==="Network.requestWillBeSent")requests.push(r.params.request);
  if(!waits.has(r.id))return;
  const {resolve,reject}=waits.get(r.id);waits.delete(r.id);
  if(r.error)reject(Error(r.error.message));else resolve(r.result);
 });
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;waits.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");



 await cdp("Emulation.setDeviceMetricsOverride",{width:1650,height:920,deviceScaleFactor:1,mobile:false});
 const route=(mode)=>cdp("Page.navigate",{url:origin+"scripts/face-advisor-fixture.html?mode="+mode});
 const read=()=>evaluate("Array.from(document.querySelectorAll('.photo-story-caption p'),p=>p.textContent)");
 const click=css=>evaluate("(()=>{const b=document.querySelector("+JSON.stringify(css)+");if(!b)return false;b.click();return true})()");
 await route("off");
 await get(()=>evaluate("Boolean(document.querySelector('.photo-story-caption'))"),"caption on entry without a click");
 assert.ok(await evaluate("!document.body.innerText.includes('자막으로 보기')&&!document.body.innerText.includes('상담 시작')"));
 await get(async()=> (await read()).length===1,"immediate muted caption");
 assert.equal(calls.length,0);
 assert.deepEqual(await read(),["첫 문단을 맨 위부터 읽습니다."]);
 const layout=await evaluate("(()=>{const s=document.querySelector('.photo-story-speaker').getBoundingClientRect(),r=document.querySelector('.photo-story-reading').getBoundingClientRect(),p=document.querySelector('.photo-story-caption p');return [s.top-r.top,getComputedStyle(p).maskImage]})()");
 assert.ok(layout[0]<180,JSON.stringify(layout));assert.equal(layout[1],"none");
 await get(async()=> (await read()).length===2,"second caption");
 assert.deepEqual(await read(),["첫 문단을 맨 위부터 읽습니다.","두 번째 문단이 그 아래에 이어집니다."]);
 await route("failure");
 await cdp("Emulation.setDeviceMetricsOverride",{width:412,height:915,deviceScaleFactor:1,mobile:true});
 await get(()=>evaluate("Boolean(document.querySelector('.photo-story-caption'))"),"mobile caption on entry");
 await click("button[aria-label*='음성 켜기']");

 await get(async()=> (await read()).length===0&&calls.includes("failure"),"no caption while provider pending");
 await delay(750);
 assert.equal(await evaluate("document.querySelector('.photo-story-photo-cleared')!==null&&document.querySelector('.photo-story-voice-options button')===null"),true);
 assert.equal((await read()).length,0,"failed voice does not expose captions unless chosen");
 await route("delay");
 await get(()=>evaluate("Boolean(document.querySelector('.photo-story-caption'))"),"reset for playback");
 await click("button[aria-label*='음성 켜기']");
 await get(async()=> (await read()).length===0&&calls.includes("delay"),"no caption before delayed audio");
 await delay(30000);
 assert.equal((await read()).length,0,"slow audio must not expose the first scene");
 await get(()=>evaluate("(()=>{const a=document.querySelector('audio');return a&&!a.paused&&a.currentTime>0.2})()"),"audio advancing");
 await get(async()=> (await read()).length===2,"audio-synchronized second caption");
 await click(".consultation-narration-mute");
 assert.ok(await evaluate("document.querySelector('audio').paused"));
 assert.equal((await read()).length,2);

 await route("blocked");
 await get(async()=> (await read()).length===1,"caption before enabling voice");
 await click("button.consultation-narration-mute[aria-label]");
 await get(()=>evaluate("(()=>{const a=document.querySelector('audio');return a&&!a.paused&&a.currentTime>0.15})()"),"one automatic replay starts cached audio");
 assert.equal(calls.filter(x=>x==="blocked").length,1);
 assert.equal(await evaluate("document.querySelector('.photo-story-voice-options button')===null"),true);
 await route("alwaysBlocked");
 await get(async()=> (await read()).length===1,"caption before enabling repeatedly blocked voice");
 await click("button.consultation-narration-mute[aria-label]");
 await get(()=>evaluate("Boolean(document.querySelector('.photo-story-voice-options [role=status]'))"),"playback status");
 await delay(1600);
 assert.equal((await read()).length,0);
 assert.equal(await evaluate("document.querySelector('.photo-story-voice-options button')===null&&document.querySelector('.photo-story-photo-cleared')!==null&&document.querySelector('.consultation-skip')===null"),true);
 assert.equal(calls.filter(x=>x==="alwaysBlocked").length,1);
 console.log("PASS: mute, 32-second delayed voice holds visuals, terminal fail-closed, one automatic replay from cached audio, no manual replay/refetch");
}finally{socket?.close();browser.kill();await local.close();}
