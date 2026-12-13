import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({cacheDir:"node_modules/.vite-annual-qr",server:{host:"127.0.0.1",port:5317},plugins:[{
 name:"annual-qr-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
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
const profile=await mkdtemp(path.join(tmpdir(),"fortune-annual-qr-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const get=async(fn,label)=>{for(let i=0;i<180;i++){const val=await fn();if(val)return val;await delay(120);}throw Error("Timed out: "+label);};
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},20000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");




const click=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+")?.click()");
const has=selector=>evaluate("!!document.querySelector("+JSON.stringify(selector)+")");
const exists=selector=>get(()=>has(selector),selector);
const qrLink=".time-qr a";
async function choose(mode,width=390,{skip=true}={}){
  await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===390});
  await cdp("Page.navigate",{url:origin+"scripts/annual-qr-fixture.html?mode="+mode});
  await exists('[data-annual-cue="opening"]');

  for(let i=0;i<6&&!(await has('.time-doors button'));i++){await click('.consultation-skip');await delay(90);}
  await exists('.time-doors button');
  assert.equal(await has(".time-qr"),false);
  await click('.time-doors button:first-child');
  await exists('[data-annual-cue="money"],[data-annual-cue="career"],[data-annual-cue="relationship"],.time-consultation .time-reading');
  assert.equal(await has(".time-qr"),false);
  assert.equal(await has(".time-doors button"),false);
  await click(".consultation-skip");
  await exists('[data-annual-cue="closing"]');
  assert.equal(await has(".time-qr"),false);
  assert.equal(await evaluate("window.qaQrInputs.length"),0);
  if(skip)await click(".consultation-skip");
}
for(const width of [390,1280]){
 await choose("sample",width);
 await exists(".time-qr img");
 assert((await evaluate("document.querySelector('.time-qr img').src")).startsWith("data:image/png"));
 const sample=await evaluate("({href:document.querySelector('.time-qr a').href,label:document.querySelector('.time-qr h2').textContent,args:window.qaQrInputs,rel:document.querySelector('.time-qr a').rel})");
 assert.match(sample.label,/예시/);assert(sample.href.startsWith("https:"));assert.deepEqual(sample.args,[sample.href]);assert.equal(sample.rel,"noreferrer");
 assert.equal(await has(".consultation-skip"),false);
 assert((await evaluate("document.documentElement.scrollWidth"))<=width+1);
 await cdp("Page.navigate",{url:new URL(new URL(sample.href).pathname+new URL(sample.href).search,origin).href});
 const months=await get(async()=>{const x=await evaluate("[...document.querySelectorAll('[data-annual-month]')].map(x=>x.getAttribute('data-annual-month'))");return x.length===12&&x;},"public example 12 monthly chapters");
 assert.equal(new Set(months).size,12);
 console.log(width+"px: QR only after finishing or skipping the outro, example link holds all 12 months");
}
await choose("valid");await exists(".time-qr img");
const validity=await evaluate("({direct:document.querySelector('.time-qr a').href,path:window.qaQrInputs[0]})");
assert.equal(validity.direct,validity.path);assert.equal(new URL(validity.direct).origin,"https://mock.invalid");
await choose("encode-error");await exists(".time-qr [role=alert]");await exists(qrLink);
assert.equal(await has(".time-qr img"),false);
await choose("missing");await exists(".time-qr [role=alert]");assert.equal(await has(qrLink),false);
await choose("http");await exists(".time-qr [role=alert]");assert.equal(await has(qrLink),false);
console.log("Synthetic live HTTPS URL parity; no-token/http rejection; encoding failure retains direct link");
const choiceClock=await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`(()=>{const schedule=window.setTimeout;window.setTimeout=(f,ms,...args)=>schedule(f,ms===22000?600:ms,...args)})()`});
await cdp("Page.navigate",{url:origin+"scripts/annual-qr-fixture.html?mode=valid"});
await exists('[data-annual-cue="opening"]');
assert.equal(await evaluate("document.querySelectorAll('.time-timeline button').length"),1);
assert.equal(await evaluate("document.querySelector('.time-timeline button').textContent"),"미리 넘기기");
for(let i=0;i<7&&!(await has(".time-doors button"));i++){await click(".consultation-skip");await delay(55);}
await exists(".time-doors button");
assert.equal(await has(".time-timeline button"),false);
assert.match(await evaluate("document.querySelector('.time-foot').textContent"),/마지막 핵심 조언으로/);
await exists('[data-annual-cue="closing"]');
assert.equal(await has(".time-qr"),false);
await exists('[data-annual-cue="closing"] .time-qr img');
await cdp("Page.removeScriptToEvaluateOnNewDocument",{identifier:choiceClock.identifier});
console.log("Only one skip control; untouched choice times out to QR without selecting a door.");
for(const width of [390,1280]){
 await choose("voice-completion",width,{skip:false});
 await get(()=>evaluate("Boolean(window.qaVoice.finish)"),"active closing speech");
 await exists('[data-annual-cue="closing"] [data-phase="ended"]');
 assert.equal(await has(".time-qr"),false);
 await evaluate("window.qaVoice.finish()");
 await exists(".time-qr img");
 assert.equal(await has(".consultation-skip"),false);
 console.log(width+"px: waiting for active speech after closing film, then QR.");
}
const muteClock=await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`(()=>{const schedule=window.setTimeout;window.setTimeout=(f,ms,...args)=>schedule(f,document.querySelector(".consultation-narration-muted")&&ms>=7000&&ms<=20000?450:ms,...args)})()`});
await cdp("Page.navigate",{url:origin+"scripts/annual-qr-fixture.html?mode=voice-hangs"});
await exists('.time-header .consultation-narration-mute');
await get(()=>evaluate("window.qaVoice.plays>0"),"narration never finishes");
assert.equal(await evaluate("document.querySelector('.time-header .consultation-narration-mute').textContent"),"음성 끄기");
await click(".time-header .consultation-narration-mute");
await exists(".time-header .consultation-narration-muted");
await get(()=>evaluate("document.querySelector('.time-consultation').dataset.annualCue!=='opening'"),"automatic progress after muting a hanging voice");
assert.equal(await evaluate("window.qaVoice.plays"),1);
assert(await evaluate("window.qaVoice.stops>0"));
await cdp("Page.removeScriptToEvaluateOnNewDocument",{identifier:muteClock.identifier});
console.log("Mute stops narration, no restart, and the next scene advances automatically even without a speech-completed event.");
}finally{socket?.close();browser.kill();await local.close()}
