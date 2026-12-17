import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({cacheDir:"node_modules/.vite-analysis-wait-sequence",server:{host:"127.0.0.1",port:5339},plugins:[{
 name:"analysis-wait-sequence-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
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
const profile=await mkdtemp(path.join(tmpdir(),"fortune-analysis-wait-sequence-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--mute-audio","--disable-background-networking","--no-first-run","--disable-extensions",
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




const select="document.querySelector('[data-wait-video]')";
const fixture=origin+"scripts/analysis-wait-sequence-fixture.html";
await cdp("Page.navigate",{url:fixture});
await get(()=>evaluate("Boolean(window.qa)"),"fixture");
const wanted=["premium","saju","tarot"];
for(const width of [390,1080]) {
  await cdp("Emulation.setDeviceMetricsOverride",{width,height:width===390?844:1920,deviceScaleFactor:1,mobile:width===390});
  for(const kind of wanted) {
    await evaluate("window.qa.setReady(false);window.qa.setKind("+JSON.stringify(kind)+")");
    await get(()=>evaluate(select+"?.dataset.waitVideo==="+JSON.stringify(kind)),kind);
    const sources=[];
    for(let i=0;i<3;i++){
      const src=await get(()=>evaluate(select+"?.getAttribute('src')"),"shot "+i);
      sources.push(src);
      assert.equal(await evaluate(select+".muted&&"+select+".playsInline&&!"+select+".loop"),true);
      if(i<2){
        await evaluate(select+".dispatchEvent(new Event('ended'))");
        await get(()=>evaluate(select+"&&"+select+".getAttribute('src')!=="+JSON.stringify(src)),"next shot");
      }
    }
    assert.equal(new Set(sources).size,3);
    assert.equal(sources[0],"/wait-films/"+kind+"-prologue.mp4");
    await evaluate("window.qa.setReady(true)");
    await get(()=>evaluate("!"+select+'&&document.body.textContent.includes("Ready")'),"ready cuts the montage");
    console.log(width+"px "+kind+" prologue, two tail shots, silent play, and ready transition passed");
  }
}
await evaluate("window.qa.setReady(false)");
for(let i=0;i<3;i++){
  const src=await get(()=>evaluate(select+"?.getAttribute('src')"),"error shot");
  await evaluate(select+".dispatchEvent(new Event('error'))");
  await get(()=>evaluate("!"+select+"||"+select+".getAttribute('src')!=="+JSON.stringify(src)),"error advances");
}
assert.equal(await evaluate("!"+select+'&&document.body.textContent.includes("Waiting")'),true);
await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
await cdp("Page.navigate",{url:fixture});
await get(()=>evaluate("Boolean(window.qa)"),"reduced fixture");
assert.equal(await evaluate("!"+select),true);
console.log("Three failed clips fall back to the wait screen; reduced motion keeps static content.");
}finally{socket?.close();browser.kill();await local.close()}
