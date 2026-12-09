import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({server:{host:"127.0.0.1",port:0},plugins:[{
 name:"annual-mobile-report-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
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
const profile=await mkdtemp(path.join(tmpdir(),"fortune-annual-reader-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const get=async(fn,label)=>{for(let i=0;i<100;i++){const val=await fn();if(val)return val;await delay(120);}throw Error("Timed out: "+label);};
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},8000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");





const ready=()=>get(()=>evaluate("!!document.querySelector('.annual-mobile-report')"),"report");
const shape=()=>evaluate("({labels:[...document.querySelectorAll('.annual-month-links a')].map(a=>a.textContent),months:[...document.querySelectorAll('[data-annual-month]')].map(d=>+d.dataset.annualMonth),width:document.documentElement.scrollWidth})");
const page=()=>origin+"scripts/annual-mobile-report-fixture.html";
for(const width of [320,390,1280]){
 await cdp("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width<500});
 await cdp("Page.navigate",{url:page()});
 await ready();
 const {months,labels,width:actual}=await shape();
 assert.deepEqual(months,Array.from({length:12},(_,i)=>i+1));assert.deepEqual(labels,months.map(n=>n+"월"));assert(actual<=width+1);
 assert.equal(await evaluate("document.querySelector('#annual-monthly-heading').textContent"),"2027년 월별 다시보기");
 assert.equal(await evaluate("document.querySelector('#annual-month-04').open"),false);
 await evaluate("document.querySelectorAll('.annual-month-links a')[3].focus()");
 await cdp("Input.dispatchKeyEvent",{type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
 await cdp("Input.dispatchKeyEvent",{type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
 await get(()=>evaluate("location.hash==='#annual-month-04'"),"keyboard jump");
 assert(await evaluate("document.querySelector('#annual-month-04').open&&document.activeElement===document.querySelector('#annual-month-04 summary')"));
 assert(await evaluate("window.fixtureBody===document.querySelector('#annual-month-04 .annual-mobile-body').textContent"));
 await cdp("Page.navigate",{url:page()+"?partial=1#annual-month-07"});
 await ready();
 assert.deepEqual((await shape()).months,[4,7]);
 await get(()=>evaluate("document.querySelector('#annual-month-07')?.open&&document.activeElement===document.querySelector('#annual-month-07 summary')"),"partial direct hash");
 assert(await evaluate("document.body.textContent.includes('이 리포트에 있는 월별 풀이만 표시합니다.')"));
 console.log(width+"px annual mobile: 12 links, keyboard focus, original body, partial direct hash PASS");
}
}finally{socket?.close();browser.kill();await local.close()}
