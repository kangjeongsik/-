// Native PC1 Chrome, original / entry and browser APIs; original report endpoint uses synthetic Korean text only.
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";
import {products} from "../src/product-catalog.js";
import {foreignJourneyCopy} from "../src/foreign-journey-copy.js";

process.env.VITE_FORTUNE_MULTILINGUAL_RELEASE="1";
process.env.VITE_FORTUNE_SITE_MODE="production";
const payloads=[],unexpected=[];
const annual=["summary","spring","summer","autumn","winter","closing","wealth","career","love",...Array.from({length:12},(_,i)=>"month"+(i+1))];
const local=await createServer({configFile:false,server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
 name:"foreign-native-entry",configureServer(server){server.middlewares.use(async(req,res,next)=>{
 const reply=(data,status=200)=>{res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.end(JSON.stringify(data));};
 if(req.method==="GET"&&req.url==="/api/settings")return reply({offers:products,storyMusic:false,storyEnabled:false,paymentStatus:"unavailable",consultantVoiceEnabled:true,voiceVolume:1});
 if(req.method==="GET"&&req.url==="/api/dev/photo-readiness")return reply({});
 if(req.method==="POST"&&req.url==="/api/report"){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const p=JSON.parse(Buffer.concat(chunks));payloads.push(p);
   const keys=p.kind==="annual"?annual:["summary"];
   return reply({id:p.orderId,type:p.kind,cards:[],charts:[],annualYear:2027,createdAt:new Date().toISOString(),report:{mode:p.mode==="demo"?"demo":"ai",sections:keys.map(key=>({key,title:"오늘의 선택",body:"한걸음씩 마음을 열어 보세요."}))}});
 }
 if(req.method==="POST"&&req.url==="/api/kiosk/heartbeat")return reply({});
 if(req.url?.startsWith("/api/")){unexpected.push(req.method+" "+req.url);return reply({},404);}
 next();
 });}
}]}).catch(e=>{throw e;});
await local.listen();
const origin=new URL(local.resolvedUrls.local[0]).origin;
const edge=path.join(process.env.ProgramFiles??"C:/Program Files","Google/Chrome/Application/chrome.exe");
assert(existsSync(edge),"Google Chrome not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-entry-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--no-first-run","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async(fn,label)=>{for(let i=0;i<150;i++){const val=await fn();if(val)return val;await delay(75);}throw Error("Timed out: "+label);};
try{
 const port=(await until(()=>readFile(path.join(profile,"DevToolsActivePort"),"utf8").catch(()=>null),"Edge startup")).split(/\r?\n/u)[0];
 const tab=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page");
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 let serial=0;const waits=new Map(),errors=[],blocked=[];
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error("CDP timeout: "+method));},120000);
  waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});
  socket.send(JSON.stringify({id,method,params}));
 });
 socket.addEventListener("message",e=>{
  const r=JSON.parse(e.data);
  if(r.method==="Runtime.exceptionThrown")errors.push(r.params.exceptionDetails.exception?.description??r.params.exceptionDetails.text);
  if(r.method==="Fetch.requestPaused"){
   const {requestId,request,resourceType}=r.params;
   if(new URL(request.url).origin!==origin){blocked.push(request.url);void cdp("Fetch.failRequest",{requestId,errorReason:"BlockedByClient"});}
   else if(resourceType==="Media")void cdp("Fetch.failRequest",{requestId,errorReason:"BlockedByClient"});
   else void cdp("Fetch.continueRequest",{requestId});
  }
  if(!waits.has(r.id))return;const h=waits.get(r.id);waits.delete(r.id);
  if(r.error)h.reject(Error(r.error.message));else h.resolve(r.result);
 });
 const run=async expression=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 const $=selector=>"document.querySelector("+JSON.stringify(selector)+")";
 const text=sel=>run($(sel)+"?.textContent");
 const click=async(sel)=>{await until(()=>run("Boolean("+$(sel)+" && !"+$(sel)+".disabled)"),sel);await run($(sel)+".click()");};
 const stage=(name,sel="")=>".foreign-journey[data-stage="+name+"]"+sel;
 const noHangul=/\p{Script=Hangul}/u;
 const localized={en:["Today's choices","Take one step at a time."],ja:["今日の選択","一歩ずつ、落ち着いて進みましょう。"],"zh-CN":["今天的选择","放松心情，循序渐进。"]};
 const renderedScript={en:/\p{Script=Latin}/u,ja:/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,"zh-CN":/\p{Script=Han}/u};
 await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Fetch.enable",{patterns:[{urlPattern:"http*",requestStage:"Request"}]});
 const entry=async(locale)=>{
  await click("button.lobby-start");
  await until(()=>run("document.querySelectorAll('[data-locale-picker] button[data-lang]').length===4"),"language picker hydration");
  assert.deepEqual(await run("Array.from(document.querySelectorAll('[data-locale-picker] button[data-lang]'),e=>e.dataset.lang)"),["ko","en","ja","zh-CN"]);
  await click("[data-lang="+JSON.stringify(locale)+"]");
 };
 const birth=async(index,value)=>{
  const selector=stage("input"," fieldset:nth-child("+index+") input[placeholder='YYYY-MM-DD']");
  await click(selector);
  for(const digit of value)await click(stage("input"," fieldset:nth-child("+index+") [data-numeric-field=birth] button[aria-label='"+digit+"']"));
  assert.equal(await run($(selector)+".value"),value.slice(0,4)+"-"+value.slice(4,6)+"-"+value.slice(6));
  await click(stage("input"," fieldset:nth-child("+index+") input[type=checkbox]"));
 };
 await cdp("Page.navigate",{url:origin+"/"});
 await until(()=>run("Boolean(document.querySelector('.lobby-start'))"),"root entry");
 // Explicit lab provision in this isolated unsigned-in profile. The public App never downloads anything.
 const packs={};
 for(const target of ['en','ja','zh']){
   // The transient activation that installs one language pack must never be
   // assumed to survive an await for the following pack.
   packs[target]=await run("(async()=>{const opts={sourceLanguage:'ko',targetLanguage:"+JSON.stringify(target)+"};const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),55000);try{const h=await Translator.create({...opts,signal:ctrl.signal});h.destroy();return await Translator.availability(opts);}catch(e){return e.name;}finally{clearTimeout(timer);}})()");
 }
 console.log("Browser-native models in dedicated validation profile:",packs);
 for(const locale of ["en","ja","zh-CN"]){for(const [round,kind] of ["saju","tarot","couple"].entries()){
   await entry(locale);
   const lobby="[data-foreign-lobby="+JSON.stringify(locale)+"]";
   await click(lobby+" [data-product="+kind+"]");
   if(kind==="tarot"){await click(stage("tarotTopics"," .foreign-options button"));await click(stage("tarotQuestions"," .foreign-options button:not([disabled])"));}
   else{await birth(1,"19860414");if(kind==="couple")await birth(2,"19890822");await click(stage("input"," .primary"));}
   assert.equal(await text(stage("pay"," p > strong")),foreignJourneyCopy[locale].noCharge);
   if(kind==="couple"){assert.equal(await run($(stage("pay"," .primary"))+".disabled"),true);await click(stage("pay"," input[type=checkbox]"));}
   const before=payloads.length;await click(stage("pay"," .primary"));await click(stage("approved"," .primary"));
   if(kind==="tarot"){for(let i=0;i<3;i++)await click(stage("tarotPick"," button:not([disabled])"));await click(stage("tarotReveal"," .primary"));}
   const rep="main.foreign-report[lang="+JSON.stringify(locale)+"]";
   const title=await until(()=>text(rep+" article h2"),"native translation");
   const subtitle=await until(()=>text(rep+" .foreign-caption"),"native onstart; real translated subtitle");
   assert.match(title,renderedScript[locale]);assert.match(subtitle,renderedScript[locale]);assert.doesNotMatch(title+subtitle,noHangul);
   assert.equal(payloads.length,before+1);assert.equal(payloads[before].kind,kind);assert.match(payloads[before].orderId,/^TEST-K/);
   console.log("NATIVE",locale,round+1,kind,JSON.stringify({title,subtitle}));
   await click(rep+" nav .primary");await until(()=>run("Boolean(document.querySelector('.lobby-start'))"),"reset");
 }}
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);assert.equal(payloads.length,9);assert.deepEqual(blocked,[]);
 console.log("9 native Chrome translation+TTS journeys passed; only synthetic original report, no provider/card/audio output.");
}finally{socket?.close();browser.kill();await local.close();}
