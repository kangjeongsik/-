import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({server:{host:"127.0.0.1",port:5319,strictPort:true,hmr:false},plugins:[{
 name:"annual-reading-layout-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const qaPage=process.env.ANNUAL_LAYOUT_URL??(origin+"scripts/annual-qr-fixture.html?mode=sample");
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},8000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");




const click=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+")?.click()");
const has=selector=>evaluate("!!document.querySelector("+JSON.stringify(selector)+")");
const exists=selector=>get(()=>has(selector),selector);
const output=process.env.ANNUAL_LAYOUT_QA_DIR??await mkdtemp(path.join(tmpdir(),"fortune-annual-reading-layout-"));
const screen=async(label)=>{
  const {data}=await cdp("Page.captureScreenshot",{format:"png"});
  await writeFile(path.join(output,label+".png"),Buffer.from(data,"base64"));
};
const measure=()=>evaluate(`(()=>{
 const q=selector=>document.querySelector(selector),box=e=>e.getBoundingClientRect();
 const theater=box(q(".time-consultation")),card=box(q(".time-copy")),reading=q(".time-reading"),body=q(".time-reading p");
 const b=box(body),header=box(q(".time-copy h1"));
 return {theaterCenter:theater.x+theater.width/2,cardCenter:card.x+card.width/2,headingCenter:header.x+header.width/2,bodyTop:b.top,bodyBottom:b.bottom,
   bodySize:parseFloat(getComputedStyle(body).fontSize),headingSize:parseFloat(getComputedStyle(q(".time-copy h1")).fontSize),
   overflow:getComputedStyle(reading).overflowY,filmOpacity:Number(getComputedStyle(q(".time-film-layer")).opacity),
   filmBottom:box(q(".time-set")).bottom,copyTop:card.top,copyRight:card.right,copyOpacity:Number(getComputedStyle(q(".time-copy")).opacity),width:document.documentElement.scrollWidth};
})()`);
for(const width of [390,1280]){
 const height=width===390?844:800;
 await cdp("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width===390});
 await cdp("Page.navigate",{url:qaPage});
 await exists('[data-annual-cue="opening"] .time-reading p');
 await click('.time-actions button[aria-pressed]');
 await click('.time-actions button:last-child');
 await get(()=>evaluate("document.querySelector('main').dataset.annualCue==='m04'"),"April reading");
 await get(()=>evaluate("Number(getComputedStyle(document.querySelector('.time-copy')).opacity)<.25"),"scenery before the copy");
 await delay(1650);
 const metrics=await measure();
 if(width===390){
   assert(Math.abs(metrics.cardCenter-metrics.theaterCenter)<=2);
   assert(metrics.bodyTop>metrics.filmBottom&&metrics.copyTop>metrics.filmBottom-75&&metrics.copyTop<metrics.filmBottom+55);
 }else{
   assert(metrics.headingCenter<metrics.theaterCenter*.68&&metrics.copyRight<width*.54);
 }
 assert(metrics.copyOpacity>.99);
 assert(metrics.bodyTop<height*.72);
 assert(metrics.bodyBottom<height);
 assert(metrics.bodySize>= (width===390?18:23));
 assert(metrics.headingSize>metrics.bodySize*1.6);
 assert(metrics.width<=width+1);
 assert(metrics.filmOpacity===1);
 await screen(width+"-month");
 for(let i=0;i<4;i++){await click('.time-actions button:last-child');await delay(120);}
 await exists('[data-annual-cue="remember"] .time-remember-cards');
 const memories=await evaluate("[...document.querySelectorAll('.time-remember-cards li>strong')].map(x=>x.textContent)");
 assert(memories.length>=1&&memories.length<=2&&memories.every(m=>["4월","7월","9월","12월"].includes(m)));
 assert.equal(await has(".time-doors button"),false);
 await screen(width+"-remember");
 await click('.time-actions button:last-child');
 await exists('.time-doors button');
 assert.equal(await has(".time-qr"),false);
 await click('.time-doors button:first-child');
 await exists(".time-qr img");
 assert.equal(await has(".time-doors button"),false);
 await delay(480);
 const long=await evaluate(`(()=>{
   const p=document.querySelector(".time-reading p");
   p.textContent=Array(6).fill(p.textContent).join("\\n\\n");
   const a=document.querySelector(".time-reading"),b=p.getBoundingClientRect(),c=a.getBoundingClientRect();
   document.querySelector(".time-qr").scrollIntoView({block:"center"});
   const qr=document.querySelector(".time-qr img").getBoundingClientRect();
   return {height:a.scrollHeight,client:a.clientHeight,bodyHeight:b.height,readingHeight:c.height,
     qrTop:qr.top,qrBottom:qr.bottom,width:document.documentElement.scrollWidth};
 })()`);
 assert(long.height<=long.client+1);
 assert(long.bodyHeight<=long.readingHeight+1);
 assert(long.qrTop>=0&&long.qrBottom<=height+1);
 assert(long.width<=width+1);
 await screen(width+"-long-copy-qr");
 await click('.time-actions button.time-primary');
 await exists('[data-annual-cue="closing"]');
 await exists(".time-qr img");
 assert(await evaluate("document.querySelector('.time-exit')!==null"));
 assert(Math.abs(await evaluate("document.querySelector('.time-consultation').getBoundingClientRect().top"))<=12);
 console.log(JSON.stringify({width,height,metrics,long,output}));
}
}finally{socket?.close();browser.kill();await local.close()}
