// Isolated local QA; no camera, real order, customer data, supplier, or speaker output.
import assert from "node:assert/strict";
import {mkdtemp,readFile} from "node:fs/promises";
import os from "node:os";import path from "node:path";import {spawn} from "node:child_process";
import {createServer} from "vite";
const root=process.cwd(), sample=await readFile(path.join(root,"public/fortune-voice/bomi/coupleWait.mp3"));
const edge=process.env.FORTUNE_QA_CHROMIUM||path.join(process.env["ProgramFiles(x86)"]||"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
const counts=new Map();
// Optional 1-based inclusive slice for running repeat batches on a shared, low-memory PC.
const [start=1,last=12]=process.argv.slice(2).map(Number);
if(!Number.isInteger(start)||!Number.isInteger(last)||start<1||last>12||start>last)throw Error("Expected a 1..12 range");
const local=await createServer({configFile:false,server:{host:"127.0.0.1",port:0,hmr:false,watch:null},plugins:[{name:"isolated-fixture",configureServer(s){s.middlewares.use((req,res,next)=>{
 if(!req.url.startsWith("/api/"))return next();
 if(!/^\/api\/qa\/(?:legacy|\d+)$/.test(req.url)||req.method!=="POST"){res.statusCode=404;res.end();return}
 const key=req.url.split("/").at(-1);counts.set(key,(counts.get(key)||0)+1);if(key==="12")console.log("DELAY request accepted");
 setTimeout(()=>{if(res.destroyed)return;if(key==="12")console.log("DELAY 32-second response delivered");res.setHeader("Content-Type","application/json");res.end(JSON.stringify({advisor:"female",clips:[{audio:sample.toString("base64"),cues:[{start:0,end:.8},{start:.8,end:1.6},{start:1.6,end:2.4}]}]}));},key==="12"?32000:250+Number(key||0)*70||350);
})}}]});await local.listen();const origin=local.resolvedUrls.local[0];
const prof=await mkdtemp(path.join(os.tmpdir(),"fortune-quiet-mobile-"));const proc=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-features=BackForwardCache","--disable-renderer-backgrounding","--disable-background-networking","--no-first-run","--disable-extensions","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1","--remote-debugging-port=0","--user-data-dir="+prof,"about:blank"],{stdio:"ignore",windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function until(f,label,ms=15000){const t=Date.now()+ms;while(Date.now()<t){const v=await f();if(v)return v;await sleep(70)}throw Error("timeout "+label)}
let ws;const leaky=[],errors=[];
try{
 const port=(await until(()=>readFile(path.join(prof,"DevToolsActivePort"),"utf8").catch(()=>false),"launch",45000)).split(/\r?\n/)[0];const tab=(await(await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(x=>x.type==="page");
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});const pending=new Map();let seq=0;
 ws.addEventListener("message",e=>{const r=JSON.parse(e.data);if(r.method==="Network.requestWillBeSent"){const u=r.params.request.url;if(/^https?:/.test(u)&&!u.startsWith(origin))leaky.push(u.split("?")[0]);}if(r.method==="Runtime.exceptionThrown")errors.push(r.params.exceptionDetails.text);if(r.method==="Inspector.targetCrashed"||r.method==="Inspector.detached")console.error(r.method,r.params);if(!pending.has(r.id))return;const [ok,no]=pending.get(r.id);pending.delete(r.id);r.error?no(Error(r.error.message)):ok(r.result)});
 const cmd=(method,params={})=>new Promise((ok,no)=>{let id=++seq;const timer=setTimeout(()=>{pending.delete(id);no(Error("CDP timeout: "+method+" "+String(params.expression??"").slice(0,110)));},16000);pending.set(id,[v=>{clearTimeout(timer);ok(v)},e=>{clearTimeout(timer);no(e)}]);ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await cmd("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await cmd("Page.enable");await cmd("Network.enable");await cmd("Runtime.enable");
 for(const muted of [false,true]){
   await cmd("Page.navigate",{url:origin+"scripts/palm-cue-preload-fixture.html"+(muted?"?off":"")});
   const rect=await until(()=>ev("(()=>{const b=document.querySelector('.palm-capture-desk button.photo-primary');if(!b)return null; b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()"),"camera consent");
   assert.deepEqual(await ev("window.captureQA.files"),[]);
   await cmd("Input.dispatchMouseEvent",{type:"mousePressed",button:"left",clickCount:1,...rect});await cmd("Input.dispatchMouseEvent",{type:"mouseReleased",button:"left",clickCount:1,...rect});
   await until(()=>ev("window.captureQA.camera>0"),"synthetic camera refusal");
   if(!muted)await until(()=>ev("window.captureQA.buffers.length===4"),"four Korean countdowns decoded");
   const c=await ev("window.captureQA");assert.equal(c.files.length,muted?0:4);assert(c.buffers.every(b=>b.rms>0.001));assert(c.buffers.every(b=>b.duration<3.2));
   console.log("PALM",muted?"muted: no audio fetch":JSON.stringify(c.buffers));
 }
 for(const key of ["legacy",...Array.from({length:last-start+1},(_,i)=>String(start+i))]){
 console.log("START",key);const d=Number(key)||0, width=[360,390,412,1080][d%4];await cmd("Emulation.setDeviceMetricsOverride",{width,height:width===1080?1920:844,mobile:width!==1080,deviceScaleFactor:1});
 await cmd("Page.navigate",{url:origin+"scripts/face-mobile-activation-fixture.html?run="+key+(key==="legacy"?"&legacy":"")});const rect=await until(()=>ev("(()=>{const x=document.querySelector('#analyze')?.getBoundingClientRect();return x&&{x:x.x+x.width/2,y:x.y+x.height/2}})()"),"consent");
 await cmd("Input.dispatchMouseEvent",{type:"mousePressed",button:"left",clickCount:1,...rect});await cmd("Input.dispatchMouseEvent",{type:"mouseReleased",button:"left",clickCount:1,...rect});
 await until(()=>ev("!!document.querySelector('.photo-story-reading')"),"mounted");
 assert.equal(await ev("window.evidence.cues.length"),0);
 if(key==="legacy"){await until(()=>ev("window.evidence.blocked>=2"),"reproduce legacy");assert.equal(await ev("window.evidence.ended+window.evidence.cues.length"),0);console.log("REPRO baseline: fresh media denied twice, no voice, no captions");continue}
 if(key==="12"){const t=Date.now();for(let i=0;i<6;i++){await sleep(4500);assert.equal(await ev("window.evidence.cues.length"),0);console.log("DELAY gate still holding",Math.round((Date.now()-t)/1000)+"s");}await sleep(Math.max(0,30000-(Date.now()-t)));assert.equal(await ev("window.evidence.cues.length"),0);}
 await until(()=>ev("!!document.querySelector('#done')"),"finish "+key,45000);
 const v=await ev("window.evidence");assert.equal(counts.get(key),1);assert.equal(v.blocked,0);assert.equal(v.primed,1);assert.equal(v.allowed,1);assert.equal(v.ended,1);assert(v.peak>.003,"Silent decoded output "+v.peak);assert.equal(v.cues.length,3);assert(v.cues.every(x=>x.at>.03&&x.src==="blob"),JSON.stringify(v));
 console.log(JSON.stringify({run:d,width,provider:"fixture",first:v.cues[0].at,cues:v.cues.map(x=>x.at),voiceRequests:counts.get(key),completed:v.ended,peakRms:+v.peak.toFixed(3),earlyCaptions:0}));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(leaky,[]);console.log("PASS: completed runs "+start+".."+last+(last===12?", including a 32s response":"")+"; actual MP3 decoder/cursor advanced on primed output. Physical speaker not measured.");
}finally{ws?.close();proc.kill();await local.close();}
