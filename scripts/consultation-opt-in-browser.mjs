import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
 name:"tarot-voice-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-tarot-voice-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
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
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");


const selector=key=>"document.querySelector('[data-scene]')?.dataset.scene==="+JSON.stringify(key);
const at=key=>get(()=>evaluate(selector(key)),key);
const click=css=>evaluate("(()=>{const b=document.querySelector("+JSON.stringify(css)+");if(!b||b.disabled)return false;b.click();return true})()");
const latest=key=>evaluate("window.qa.actual.filter(x=>x.key==="+JSON.stringify(key)+").at(-1)");
async function start(slow,width) {
 await cdp("Emulation.setDeviceMetricsOverride",{width,height:850,deviceScaleFactor:1,mobile:width===390});
 await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html"+(slow==="offline"?"?offline=1":slow?"?slow=1":"")});
 await get(()=>click("#start"),"start");
 await get(()=>evaluate("(()=>{if(document.querySelector('[data-scene]'))return true;const v=document.querySelector('video');if(!v)return false;v.dispatchEvent(new Event('ended'));return true;})()"),"clip or reading");
 await at("summary-0");assert(await click("nav button:last-child"));
 await at("past-0");
}

for(const width of [390,1280]){
 await cdp("Emulation.setDeviceMetricsOverride",{width,height:850,deviceScaleFactor:1,mobile:width===390});
 await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html?optin=1&opening=1"});
 await get(()=>click("#start"),"open muted intro");
 await get(()=>evaluate("!!document.querySelector('.consultation-narration-mute[aria-label]')"),"voice enable action");
 await delay(750);
 assert.equal(await evaluate("Boolean(window.qa.openingRequested)"),false);
 assert.equal(await evaluate("window.qa.actual.length"),0);
 assert(await click(".consultation-narration-mute[aria-label]"));
 await get(()=>evaluate("window.qa.openingRequested && window.qa.actual.length>0"),"opening audio only after customer opt-in");
 await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html?depth=1&optin=1"});
 await get(()=>click("#start"),"new consultation");
 await at("summary-0");
 assert(await click("nav .consultation-skip"));await at("past-0");
 await delay(1300);
 assert.equal(await evaluate("window.qa.requests.length"),0);
 assert.equal(await evaluate("window.qa.actual.length"),0);
 assert(await click(".consultation-narration-mute[aria-label]"));
 await get(()=>latest("past-0"),"past audio after opt-in");
 assert(await click(".consultation-narration-mute:not([aria-label])"));
 const started=await evaluate("window.qa.actual.length");
 assert(await click("nav .consultation-skip"));
 await delay(1500);
 assert.equal(await evaluate("window.qa.actual.length"),started);
 assert(await evaluate("!!document.querySelector('.consultation-narration-mute[aria-label]')"));
 console.log(width+"px: opening and new consultation silent; opt in plays only then; mute stops next scene audio.");
}

await cdp("Page.navigate",{url:origin+"scripts/annual-qr-fixture.html?mode=voice-optin"});
await get(()=>evaluate("!!document.querySelector('.consultation-narration-mute[aria-label]')"),"annual starts muted");
await delay(850);
assert.equal(await evaluate("window.qaVoice.plays"),0);
assert(await click(".consultation-narration-mute[aria-label]"));
await get(()=>evaluate("window.qaVoice.plays===1"),"annual narrates after opt-in");
assert(await click(".consultation-narration-mute:not([aria-label])"));
assert(await click(".consultation-skip"));
await delay(950);
assert.equal(await evaluate("window.qaVoice.plays"),1);
console.log("Annual: muted by default, opt-in starts speech, re-mute and skip remain silent.");

}finally{
 socket?.close();
 browser.kill();
 await local.close();
}
