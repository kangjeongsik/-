import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";


process.env.VITE_FORTUNE_MULTILINGUAL_RELEASE="1";
const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
 name:"foreign-qr-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   const match=req.url?.match(/^\/api\/public-result\/([1-4])\1{47}$/u);if(match){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({type:"saju",expiresAt:new Date(Date.now()+(match[1]==="4"?-60000:600000)).toISOString(),report:{mode:"ai",sections:[{title:"이번 선택",body:"천천히 한 걸음씩 나아가 보세요."}]}}));return;
   } if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-annual-qr-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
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

 await cdp("Emulation.setLocaleOverride",{locale:"ko_KR"});
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");
 await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`
   const bodies={en:["Your choices","Keep an open mind. Take one step at a time."],ja:["今の選択","焦らず、一歩ずつ進みましょう。"],zh:["当下的选择","不要急于求成，一步一步来。"]};
   window.qaTranslatorAttempts=0;
   Object.defineProperty(globalThis,"Translator",{value:{
     availability:async()=> "available",create:async({targetLanguage})=>{if(++window.qaTranslatorAttempts===1)throw Error("synthetic local unavailable");return ({
       translate:async text=>bodies[targetLanguage][text==="이번 선택"?0:1],destroy(){}
     });}
   }});
 `});
 for(const locale of ["en","ja","zh-CN"]){
   for(let run=0;run<3;run++){
     const token=(run+1).toString().repeat(48);
     await cdp("Page.navigate",{url:new URL("/view/"+token+"?lang="+locale,origin).href});
     assert.equal(await get(()=>evaluate(`document.querySelector('main[lang="${locale}"] button')?.isConnected`),"receipt locale overrides phone locale"),true);
     await evaluate(`document.querySelector('main[lang="${locale}"] button').click()`);
     const retryLabel={en:"Try translation again",ja:"翻訳を再試行","zh-CN":"重试翻译"}[locale];
     await get(()=>evaluate(`document.querySelector('main[lang="${locale}"] button')?.textContent===${JSON.stringify(retryLabel)}`),"explicit local translation retry");
     assert.equal(await evaluate("window.qaTranslatorAttempts"),1);
     await evaluate(`document.querySelector('main[lang="${locale}"] button').click()`);
     const reading=await get(()=>evaluate(`document.querySelector('main[lang="${locale}"] article')?.textContent`),"localized private QR report");
     assert.match(reading,{en:/Your choices/,ja:/今の選択/, "zh-CN":/当下的选择/}[locale]);
     assert.doesNotMatch(reading,/이번 선택|천천히/u);
     assert.equal(await evaluate("document.querySelectorAll('main.foreign-report nav').length"),0,"mobile-reader exposes no kiosk controls");
     console.log(locale+" run "+(run+1)+" real QR entry / fixture response and local translator passed");
   }
 }
 await cdp("Page.navigate",{url:new URL("/view/"+"4".repeat(48)+"?lang=ja",origin).href});
 const expired=await get(()=>evaluate('document.querySelector("main[lang=ja] h1")?.textContent?.includes("閲覧期限")'),"localized expired result");
 assert.equal(expired,true);
 assert.equal(await evaluate('document.querySelector("main[lang=ja] button")===null'),true);
 assert.ok(requests.filter(r=>r.url.includes("/api/public-result/")).length>=10);
 assert.equal(requests.some(r=>r.method==="POST"&&r.url.includes("/api/")),false);
} finally {socket?.close();browser.kill();await local.close();}
