import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({cacheDir:"node_modules/.vite-annual-waiting",server:{host:"127.0.0.1",port:5316},plugins:[{
 name:"annual-waiting-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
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
const profile=await mkdtemp(path.join(tmpdir(),"fortune-annual-waiting-"));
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



const id=key=>"document.querySelector('[data-wait-media]')?.dataset.mediaId==="+JSON.stringify(key);
const waitId=key=>get(()=>evaluate(id(key)),key);
const fire=event=>evaluate("document.querySelector('[data-wait-media] video').dispatchEvent(new Event("+JSON.stringify(event)+"))");
for(const width of [390,1280]){
  await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===390});
  await cdp("Page.navigate",{url:origin+"scripts/annual-waiting-fixture.html"});
  await waitId("waiting-story");console.log(width+" initial chapter");
  assert.equal(await evaluate("document.querySelector('[data-wait-media] video').loop"),false);
  await fire("playing");
  assert.equal(await evaluate("!!document.querySelector('[data-wait-media] img')"),false);
  await fire("ended");
  await waitId("m03");
  await fire("error");
  await waitId("m06");
  await fire("ended");
  await waitId("m11");
  await fire("ended");
  await waitId("m03");console.log(width+" continued after final clip");
  for(const k of ["m03","m06","m11"]){await waitId(k);await fire("error");}
  await get(()=>evaluate("document.querySelector('[data-wait-media]')?.dataset.phase==='fallback'"),"all clips unavailable fallback");
  await evaluate("window.qa.update('partial')");
  await get(()=>evaluate("document.querySelector('[data-wait-beat]').dataset.waitBeat==='6'"),"truthful delay");
  assert(await evaluate("document.body.textContent.includes('아직 완성된 풀이')"));
  assert.equal(await evaluate("document.body.textContent.includes('직접 듣고 싶은 이야기')"),false);
  assert(await evaluate("document.body.textContent.includes('한 해의 첫 문장입니다.')"));
  assert.equal(await evaluate("window.qa.ready"),0);
  await evaluate("document.querySelector('.time-actions button').click()");
  assert.equal(await evaluate("window.qa.cancel"),1);
  await evaluate("window.qa.update('ready')");
  await get(()=>evaluate("window.qa.ready===1"),"complete beats stalled audio/media");console.log(width+" immediate ready");
  assert.equal(await evaluate("window.qa.warm"),1);
  await evaluate("window.qa.update('failed')");
  await get(()=>evaluate("!!document.querySelector('[role=alert]')"),"failure status");
  assert(await evaluate("document.body.textContent.includes('같은 접수에서 다시 시도')"));
  assert.equal(await evaluate("!!document.querySelector('[data-wait-media]')"),false);
  assert((await evaluate("document.documentElement.scrollWidth"))<=width+1);
  console.log(width+"px annual wait: repeat sequence + all-media fallback + late/cancel + immediate ready + failure PASS");
}
await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
await cdp("Page.navigate",{url:origin+"scripts/annual-waiting-fixture.html"});
await waitId("waiting-story");
assert.equal(await evaluate("!!document.querySelector('[data-wait-media] video')"),false);
assert.equal(await evaluate("!!document.querySelector('[role=status]')"),true);
console.log("Reduced motion: stable poster and visible wait status.");
}finally{socket?.close();browser.kill();await local.close()}
