import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const key="2".repeat(64),viewToken="1".repeat(48),requestsSeen=[];
const image="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8CgAAAAASUVORK5CYII=";
let responseDelay=0,providerError=false;
const local=await createServer({server:{host:"127.0.0.1",port:0},plugins:[{name:"face-transform-live-qa",configureServer(server){server.middlewares.use(async(req,res,next)=>{
const json=value=>{res.setHeader("Content-Type","application/json");res.end(JSON.stringify(value));};
if(req.url==="/api/settings")return json({shareOrigin:"https://fortuneqa.invalid"});
if(!req.url?.startsWith("/api/face-transform"))return next();
let raw="";for await(const chunk of req)raw+=chunk;
const body=JSON.parse(raw||"{}");requestsSeen.push({path:req.url,body});
if(req.url==="/api/face-transform"){if(responseDelay)await new Promise(r=>setTimeout(r,responseDelay));if(providerError){res.statusCode=503;return json({});}return json({image,style:body.style});}
if(req.url.endsWith("/share"))return json({shareKey:key});
if(req.url.endsWith("/poster"))return json({image,style:"idol",expiresAt:new Date(Date.now()+60000).toISOString()});
return json({});
});}}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-face-transform-"));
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},30000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true}).catch(e=>{throw Error(e.message+" "+expression);});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");
 await cdp("Page.addScriptToEvaluateOnNewDocument",{source:"(()=>{const timer=window.setTimeout;window.setTimeout=(fn,n,...a)=>timer(fn,n>=3800&&n<=45000&&document.querySelector(\".photo-story-theater\")?Math.max(150,n/30):n,...a)})()"});
 const url=origin+"scripts/face-transform-live-fixture.html";
 const expr=sel=>"document.querySelector("+JSON.stringify(sel)+")";
 const has=sel=>evaluate("Boolean("+expr(sel)+")");
 const exists=sel=>get(()=>has(sel),sel);
 const click=sel=>evaluate(expr(sel)+".click()");
 const button=text=>evaluate("Array.from(document.querySelectorAll('button')).find(e=>e.textContent.trim()==="+JSON.stringify(text)+").click()");
 const open=url=>cdp("Page.navigate",{url});
 const chooser=async(params="")=>{await open(url+params);await exists(".face-transform-consent");};
 const opt=async(share=false)=>{
   await evaluate("(()=>{const s=document.querySelector('.face-transform-consent select');s.value='idol';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
   await exists(".face-transform-consent input");
   await click(".face-transform-consent input:nth-of-type(1)");
   await click(".face-transform-consent label:nth-last-of-type(2) input");
   if(share)await click(".face-transform-consent label:last-of-type input");

 };

 const countRequests=()=>requestsSeen.filter(x=>x.path==="/api/face-transform").length;
 const analysis=()=>button("같은 사진으로 다시 분석");
 await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});

 await chooser();await analysis();await exists(".photo-story-header");
 assert.equal(countRequests(),0);await click(".photo-story-header-actions > button");
 await exists(".fortune-face-reading");assert.equal(await has("[data-poster]"),false);

 await open(url+"?neutral");await exists(".face-capture-desk");
 assert.equal(await has(".face-transform-consent"),false);
 await analysis();await exists(".fortune-face-reading");assert.equal(countRequests(),0);

 await chooser();await opt(true);assert.equal(countRequests(),0);await analysis();
 await exists(".photo-story-header");assert.equal(await has("[data-poster]"),false);
 await exists("[data-poster]");assert.equal(countRequests(),1);
 await button("관상 리포트 보기");await button("결과 QR 보기");await exists('a[href$="#poster='+key+'"]');
 assert.equal(requestsSeen.find(x=>x.path==="/api/face-transform").body.adultSelf,true);
 assert.equal(requestsSeen.find(x=>x.path.endsWith("/share")).body.shareConsent,true);
 await open(url+"?report#poster="+key);await exists(".face-transform-cover");
 assert.deepEqual(requestsSeen.find(x=>x.path.endsWith("/poster")).body,{shareKey:key,viewToken});
 assert.equal(await evaluate(expr(".face-transform-cover h2")+".textContent"),"내가 아이돌이 된다면?");
 assert.equal(await evaluate(expr(".face-transform-cover img")+".src"),image);

 responseDelay=22000;
 await chooser("?long");await opt(false);await analysis();
 await get(()=>evaluate("document.body.textContent.includes('선택한 사진을 만들고 있어요')"),"waiting");
 const waited=Date.now();await delay(18500);
 assert(Date.now()-waited>=18000);
 assert(await evaluate("document.body.textContent.includes('선택한 사진을 만들고 있어요')"));
 assert.equal(await has("[data-poster]"),false);
 assert.equal(countRequests(),2);
 await exists("[data-poster]");await button("관상 리포트 보기");await button("결과 QR 보기");
 await exists('a[href$="/view/'+viewToken+'"]');
 assert.equal(requestsSeen.filter(x=>x.path.endsWith("/share")).length,1);

 responseDelay=2200;
 await chooser("?timeout");await opt(true);await analysis();
 await get(()=>evaluate("document.body.textContent.includes('사진 연출을 완료하지 못했어요')"),"provider timeout");
 assert.equal(await has("[data-poster]"),false);
 assert.equal(await has('img[alt="합성하지 않은 원본 촬영 사진"]'),true);
 await button("관상 리포트 보기");await exists(".fortune-face-reading");
 assert.equal(requestsSeen.filter(x=>x.path.endsWith("/share")).length,1);

 await chooser("?next");await opt(true);await analysis();await exists(".photo-story-header");await click("#nextGuest");
 await exists(".face-capture-desk");await delay(2600);
 assert.equal(await has("[data-poster]"),false);
 assert.equal(await evaluate(expr(".face-transform-consent select")+".value"),"");
 assert(requestsSeen.some(x=>x.path.endsWith("/discard")));
 console.log("PASS: real capture/review + Face consultation, early one request, >18 s pending still shown, original-only timeout, QR consent, next guest isolation");
}finally{socket?.close();browser.kill();await local.close()}
