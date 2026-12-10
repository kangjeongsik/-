import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";


import {photoCultureSample} from "../src/photo-culture.js";
import {demoReport,prepareReport} from "../server/report.js";
import {tarotDeck} from "../src/tarot-data.js";
const kinds=["annual","saju","tarot","couple","premium","face","palm"];
const person={birth:"1992-06-15",time:"11:50",gender:"female",calendar:"solar"};
const partner={birth:"1994-09-20",time:"13:10",gender:"male",calendar:"solar"};
function reportFor(i){
 const kind=kinds[i];
 const time={createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+10*60*1000).toISOString()};
 if(kind==="face"||kind==="palm")return {...photoCultureSample(kind),...time,type:kind};
 const input=kind==="tarot"?{topic:"work",questionId:"recognition",cards:tarotDeck.slice(0,3).map(({id},j)=>({id,reversed:j===1}))}:{person,partner,relationship:"dating"};
 const p=prepareReport(kind,input,"2026-12-09","10:00:00");
 const {tarotEndings,...publicReport}=demoReport({...p,curatedTarot:kind==="tarot"});
 return {...time,type:kind,title:p.config.title,annualYear:kind==="annual"?p.evidence.annualYear:undefined,cards:p.cards,charts:[],report:{...publicReport,mode:"ai"}};
}
const data=kinds.map((_,i)=>reportFor(i));


const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
 name:"annual-qr-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   const match=req.url?.match(/^\/api\/public-result\/([1-7])\1{47}$/u);if(match){res.setHeader("Content-Type","application/json");res.end(JSON.stringify(data[Number(match[1])-1]));return;} if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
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





const evaluateValue=expr=>evaluate(expr);
await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
for(let i=0;i<kinds.length;i++){
 const kind=kinds[i];
 await cdp("Page.navigate",{url:origin+"view/"+String(i+1).repeat(48)});
 await get(()=>evaluateValue("!!document.querySelector('[data-mobile-report="+kind+"]')"),kind+" report");
 const dimensions=await evaluateValue("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.equal(dimensions.width,390);assert(dimensions.scroll<=391,JSON.stringify(dimensions));
 assert(await evaluateValue("document.querySelector('.mobile-reader-actions button')?.textContent.includes('PDF')"));
 if(kind==="annual"){
   assert.equal(await evaluateValue("document.querySelectorAll('[data-annual-month]').length"),12);
   await evaluateValue("document.querySelector('.annual-month-links a:nth-child(7)').click()");
   assert(await evaluateValue("document.querySelector('#annual-month-07').open && document.activeElement===document.querySelector('#annual-month-07 summary')"));
 }else{
   const count=await evaluateValue("document.querySelectorAll('[data-detail-key]').length");
   if(kind==="tarot"){
    const story=await evaluateValue(`({
      body:document.querySelector(".mobile-reader").innerText,
      keys:[...document.querySelectorAll("[data-detail-key]")].map(row=>row.dataset.detailKey),
      open:[...document.querySelectorAll("[data-detail-key]")].every(row=>row.open),
      beforeCards:Boolean(document.querySelector(".mobile-reader-note").compareDocumentPosition(document.querySelector(".mobile-reader-cards"))&Node.DOCUMENT_POSITION_FOLLOWING)
    })`);
    assert.deepEqual(story.keys,["past","present","direction","connection","caution","advice"]);
    assert(story.open&&story.beforeCards);
    for(const copy of [data[i].report.tarotQuestion.title,data[i].report.overview.opportunity,data[i].report.overview.caution,data[i].report.overview.closing])
      assert.equal(story.body.split(copy).length-1,1,copy);
    assert(!story.body.includes("상담 핵심"));
    assert(!story.body.includes("내가 선택한 문"));
   }else assert.equal(count,data[i].report.sections.length);
   await evaluateValue("document.querySelector('.mobile-reader-index a:nth-child(2)').click()");
   assert(await evaluateValue("document.activeElement.matches('.mobile-reader-reading h2')"));
   if(kind==="face"||kind==="palm")assert(await evaluateValue("document.querySelector('.photo-plain-original').open"));
 }
 console.log(kind+" 390px QR reader: headings, navigation and original chapters available");
}
}finally{socket?.close();browser.kill();await local.close()}
