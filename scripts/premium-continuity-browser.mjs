import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";
import {sample} from "./premium-continuity-sample.mjs";
const fixtureData=JSON.stringify(await sample());

const root=process.cwd();
const local=await createServer({cacheDir:"node_modules/.vite-analysis-wait-sequence",server:{host:"127.0.0.1",port:5341},plugins:[{
 name:"analysis-wait-sequence-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   if(req.url==="/api/test-premium-result"){res.setHeader("Content-Type","application/json");res.end(fixtureData);return;}
   if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-analysis-wait-sequence-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--mute-audio","--autoplay-policy=no-user-gesture-required","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-background-networking","--no-first-run","--disable-extensions",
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},145000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");




await cdp("Page.navigate",{url:origin+"scripts/premium-continuity-fixture.html?run=0"});
await evaluate('window.qaFrames=Array.from({length:5},(_,i)=>{const f=document.createElement("iframe");f.src="premium-continuity-fixture.html?run="+i;f.width=390;f.height=844;document.body.append(f);return f;});true');
const start=Date.now();let results;
for(let n=0;n<145;n++){
 results=await evaluate('window.qaFrames.map(f=>{const q=f.contentWindow?.qa,button=f.contentDocument?.querySelector("#qa-begin");if(q&&q.launch===null&&button)button.click();return q??null;})');
 if(results.every(x=>x?.finished))break;
 if(n%10===0)console.log("progress",Math.round((Date.now()-start)/1000),JSON.stringify(results.map(x=>x&&[x.launch!==null,x.firstFilm!==null,x.scenes.at(-1),x.starts.length,x.ends.length])));
 await delay(850);
}
assert.ok(results.every(x=>x?.finished),JSON.stringify(results));
for(const [i,r] of results.entries()){
 const ms=r.firstFilm-r.launch;
 console.log(JSON.stringify({run:i+1,startSeconds:Number((ms/1000).toFixed(2)),firstAudioSeconds:Number(((r.firstVoice-r.launch)/1000).toFixed(2)),voiceSegments:r.ends.length,bridgeTicks:r.bridge,completed:r.finished,startedBeforeFinal:r.firstFilm<r.completeAt,door:r.door,earlyCaptions:r.earlyCaptions}));
 assert.ok(ms>=30000,JSON.stringify(r));
 assert.ok(r.firstVoice>=r.firstFilm);
 assert.equal(r.bridge,0,JSON.stringify(r));
 assert.equal(r.errors,0);
 assert.equal(r.earlyCaptions,0);
 assert.ok(r.scenes.includes("fork")&&r.scenes.includes("final"));
 assert.ok(r.ends.length>=12,JSON.stringify(r));
 assert.ok(r.starts.filter(k=>k!=="final").every(k=>r.ends.includes(k)),JSON.stringify(r));
}
}finally{socket?.close();browser.kill();await local.close()}