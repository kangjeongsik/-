import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";



const source=`
  import React from "react";
  import {createRoot} from "react-dom/client";
  import ForeignReport from "/src/foreign-report.jsx";
  import {createReportLocalizer} from "/src/report-localize.js";
  const samples={
    en:["Your choices","Keep an open mind. Take one step at a time.","en-US"],
    ja:["今の選択","焦らず、一歩ずつ進みましょう。","ja-JP"],
    "zh-CN":["当下的选择","不要急于求成，一步一步来。","zh-CN"]
  };
  const locale=new URLSearchParams(location.search).get("lang");
  const [title,body,lang]=samples[locale];
  window.spoken=[];
  Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(text){this.text=text;}}});
  Object.defineProperty(window,"speechSynthesis",{value:{
    getVoices:()=>[{lang:"ko-KR",localService:true},{lang,localService:false},{lang,localService:true}],
    speak:utterance=>window.spoken.push(utterance),cancel(){}
  }});
  const root=createRoot(document.getElementById("root"));
  if(new URLSearchParams(location.search).has("progressive")){
    window.translatedInputs=[];
    const Translator={availability:async()=>"available",create:async()=>({translate:async(text)=>{
      window.translatedInputs.push(text);
      if(text==="둘째")return new Promise((resolve,reject)=>{window.allowNext=()=>resolve("Second");window.failNext=()=>reject(new Error("Fixture unavailable"));});
      return {"첫째":"First","첫 본문":"The first reading.","둘째 본문":"The second reading."}[text];
    },destroy(){}})};
    createReportLocalizer("en",Translator).then(localize=>root.render(React.createElement(ForeignReport,{
      result:{id:"progressive",viewToken:"ab".repeat(24),report:{sections:[{title:"첫째",body:"첫 본문"},{title:"둘째",body:"둘째 본문"}]}},
      locale:"en",localize,onFinish:()=>{window.finished=true;}
    })));
  }else root.render(React.createElement(ForeignReport,{
    result:{id:"fixture",viewToken:"ab".repeat(24),reportLocale:locale,localized:{sections:[{title,body}]}},
    locale
  }));
`;
const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
  name:"foreign-voice-fixture",
  resolveId(id){if(id==="/voice-fixture.mjs")return id;},
  load(id){if(id==="/voice-fixture.mjs")return source;},
  configureServer(server){server.middlewares.use((req,res,next)=>{
    if(req.url==="/api/settings"){
      res.setHeader("Content-Type","application/json");res.end(JSON.stringify({shareOrigin:"https://private.example.org"}));return;
    }
    if(req.url?.startsWith("/voice-qa?")){
      res.setHeader("Content-Type","text/html");
      res.end('<!DOCTYPE html><meta charset="utf-8"><div id="root"></div><script type="module" src="/voice-fixture.mjs"></script>');
      return;
    }
    next();
  });}
}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-annual-qr-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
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

 for(const locale of ["en","ja","zh-CN"]){
   for(let run=0;run<3;run++){
     await cdp("Page.navigate",{url:new URL("/voice-qa?lang="+locale,origin).href});
     await get(()=>evaluate("window.spoken?.length===1"),"native utterance scheduled");
     const voice=await evaluate("window.spoken[0].voice");
     assert.deepEqual(voice,{lang:{en:"en-US",ja:"ja-JP","zh-CN":"zh-CN"}[locale],localService:true});
     assert.equal(await evaluate("document.querySelector('.foreign-caption')"),null);
     if(run===2){
       await evaluate("window.spoken[0].onend()");
       await get(()=>evaluate("document.querySelector('main[lang] .foreign-voice [role=status]')?.textContent"),"localized failure");
       assert.deepEqual(await evaluate("[window.spoken.length, Boolean(document.querySelector('.foreign-caption'))]"),[1,false]);
     }else{
       await evaluate("window.spoken[0].onstart()");
       await get(()=>evaluate("document.querySelector('.foreign-caption')?.textContent"),"caption begins after audio callback");
       assert.equal(await evaluate("document.querySelector('.foreign-caption').textContent"),await evaluate("window.spoken[0].text"));
       await evaluate("window.spoken[0].onend()");
       assert.equal(await evaluate("window.spoken.length"),2);
     }
     const link=await get(()=>evaluate("document.querySelector('.foreign-qr a')?.href"),"existing HTTPS private QR link");
     const url=new URL(link);assert.equal(url.origin,"https://private.example.org");
     assert.equal(url.pathname,"/view/"+"ab".repeat(24));assert.equal(url.searchParams.get("lang"),locale);
     const image=await get(()=>evaluate("document.querySelector('.foreign-qr img')?.src"),"existing QR encoder image");
     assert.match(image,/^data:image\/png;base64,/u);
     console.log(locale+" voice fixture and existing QR generator "+(run+1)+" passed");
   }
 }

 for(const failure of [false,true]){
   await cdp("Page.navigate",{url:new URL("/voice-qa?lang=en&progressive=1",origin).href});
   await get(()=>evaluate("window.spoken?.length===1&&Boolean(window.allowNext)"),"first voice scheduled before last chapter translation");
   assert.deepEqual(await evaluate("[document.querySelector('.foreign-report article h2')?.textContent, Boolean(document.querySelector('.foreign-qr')),document.querySelector('.foreign-report nav').textContent]"),["First",false,""]);
   await evaluate("window.spoken[0].onstart()");
   await get(()=>evaluate("document.querySelector('.foreign-caption')?.textContent"),"first subtitle before translation settled");
   if(failure){
     await evaluate("window.failNext()");
     assert.match(await get(()=>evaluate("document.querySelector('.foreign-report [role=alert]')?.textContent"),"localized later translation failure"),/Do not pay again/);
     assert.equal(await evaluate("Boolean(document.querySelector('.foreign-qr'))"),false);
     assert.equal(await evaluate("document.querySelector('.foreign-report nav').textContent"),"");
     assert.deepEqual(await evaluate("window.translatedInputs"),["첫째","첫 본문","둘째"]);
   }else{
     await evaluate("window.allowNext()");
     await get(()=>evaluate("document.querySelector('.foreign-report nav button')?.textContent.includes('Next')"),"next chapter available");
     assert.equal(await evaluate("window.spoken.length"),1,"early voice was not restarted when remaining translation resolved");
     await evaluate("document.querySelector('.foreign-report nav button').click()");
     await get(()=>evaluate("document.querySelector('.foreign-qr img')?.src"),"private QR appears only on final complete chapter");
     assert.deepEqual(await evaluate("window.translatedInputs"),["첫째","첫 본문","둘째","둘째 본문"]);
   }
   console.log("progressive fixture "+(failure?"later failed safely":"first voice before last ready; no duplicate")+" passed");
 }
} finally {socket?.close();browser.kill();await local.close();}
