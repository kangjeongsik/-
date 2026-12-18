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
const allLocales=["en","ja","zh-CN"];const locales=(process.argv[2]??process.env.FORTUNE_QA_LOCALE)?[process.argv[2]??process.env.FORTUNE_QA_LOCALE]:allLocales;assert(locales.every(x=>allLocales.includes(x)));const guardOnly=process.argv[3]==="guards"; const total=guardOnly?0:locales.length*15;
const annual=["summary","spring","summer","autumn","winter","closing","wealth","career","love",...Array.from({length:12},(_,i)=>"month"+(i+1))];
const local=await createServer({configFile:false,server:{host:"127.0.0.1",port:0,hmr:false,watch:null},plugins:[{
 name:"foreign-entry-isolated-qa",configureServer(server){server.middlewares.use(async(req,res,next)=>{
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
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-entry-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async(fn,label)=>{for(let i=0;i<550;i++){const val=await fn();if(val)return val;await delay(75);}throw Error("Timed out: "+label);};
try{
 const port=(await until(()=>readFile(path.join(profile,"DevToolsActivePort"),"utf8").catch(()=>null),"Edge startup")).split(/\r?\n/u)[0];
 const tab=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page");
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 let serial=0;const waits=new Map(),errors=[],blocked=[];
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error("CDP timeout: "+method));},90000);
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
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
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
 await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`
  const localized=${JSON.stringify(localized)};
  const baseTimeout=window.setTimeout.bind(window);window.setTimeout=(cb,ms,...args)=>baseTimeout(cb,(ms>=27750&&ms<=28000||ms>=29750&&ms<=30000)?Math.max(50,ms/100):ms,...args);
  globalThis.__spoken=[];
  globalThis.__missingVoice=false;
  globalThis.__missingPack=false;
  const voices=["ko-KR","en-US","ja-JP","zh-CN"].map(lang=>({lang,localService:true,name:lang}));
  Object.defineProperty(globalThis,"SpeechSynthesisUtterance",{configurable:true,value:class {constructor(text){this.text=text;}}});
  const engine=new EventTarget();engine.getVoices=()=>globalThis.__missingVoice?[]:voices;
  let handles=[];
  engine.speak=(u)=>{globalThis.__spoken.push({lang:u.lang,text:u.text});
    handles.push(setTimeout(()=>u.onstart?.(),8),setTimeout(()=>u.onend?.(),120));};
  engine.cancel=()=>{handles.forEach(clearTimeout);handles=[];};
  Object.defineProperty(globalThis,"speechSynthesis",{configurable:true,value:engine});
  Object.defineProperty(globalThis,"Translator",{configurable:true,value:{
    availability:async()=>globalThis.__missingPack?"downloadable":"available",
    create:async({targetLanguage})=>({translate:async value=>localized[targetLanguage==="zh"?"zh-CN":targetLanguage][value==="오늘의 선택"?0:1],destroy(){}})
  }});
 `});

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
 if(!guardOnly){
 await entry(locales[0]);
 for(const locale of locales){
  for(let n=1;n<=3;n++){
   for(const kind of ["saju","tarot","couple","premium","annual"]){
    const before=payloads.length;
    const lobby="[data-foreign-lobby="+JSON.stringify(locale)+"]";
    const offer=lobby+" [data-product="+kind+"]";
    await until(()=>run($(offer)+"?.disabled===false"),locale+" "+kind+" offered");
    for(const camera of ["face","palm"]){
      assert.equal(await run($(lobby+" [data-product="+camera+"]")+".disabled"),true);
      await run($(lobby+" [data-product="+camera+"]")+".click()");
    }
    assert.equal(payloads.length,before);
    assert.doesNotMatch(await text(lobby),noHangul);
    await click(offer);
    if(kind==="tarot"){
      await click(stage("tarotTopics"," .foreign-options button"));
      await click(stage("tarotQuestions"," .foreign-options button:not([disabled])"));
    }else{
      await birth(1,"19860414");
      if(kind==="couple")await birth(2,"19890822");
      await click(stage("input"," .primary"));
    }
    await until(()=>text(stage("pay")),kind+" checkout");
    assert.equal(await text(stage("pay"," p > strong")),foreignJourneyCopy[locale].noCharge);
    assert.doesNotMatch(await text(stage("pay")),noHangul);
    if(kind==="couple"){
     assert.equal(await run($(stage("pay"," .primary"))+".disabled"),true);
     await click(stage("pay"," input[type=checkbox]"));
    }
    await click(stage("pay"," .primary"));
    await click(stage("approved"," .primary"));
    if(kind==="tarot"){
      for(let i=0;i<3;i++)await click(stage("tarotPick"," button:not([disabled])"));
      await until(()=>run("Boolean(document.querySelector('.foreign-journey[data-stage=tarotReveal] figure'))"),"revealed cards");const orientation = await until(()=>run("Array.from(document.querySelectorAll('.foreign-journey[data-stage=tarotReveal] figure'), x=>[x.querySelector('figcaption')?.textContent, /180/.test(x.querySelector('img')?.style.transform||'')])"),"revealed orientations");assert.equal(orientation.length,3);const copy=foreignJourneyCopy[locale];for(const [label,reversed] of orientation)assert.equal(label,reversed?copy.reversed:copy.upright);
      await click(stage("tarotReveal"," .primary"));
    }
    const report="main.foreign-report[lang="+JSON.stringify(locale)+"]";
    await until(()=>text(report+" article h2"),locale+" "+kind+" translated result");
    assert.equal(await text(report+" article h2"),localized[locale][0]);
    assert.match(await until(()=>text(report+" .foreign-caption"),locale+" "+kind+" subtitle after voice start"),renderedScript[locale]);
    assert.doesNotMatch(await text(report),noHangul);
    const p=payloads[before];
    assert.equal(payloads.length,before+1);
    assert.equal(p.kind,kind);
    assert.match(p.orderId,/^TEST-K\d+$/u);
    assert.match(await run("new Intl.NumberFormat("+JSON.stringify(locale)+",{style:'currency',currency:'KRW',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(5000)"),/\u20a9/u);
    if(kind==="tarot"){
      assert.equal(p.input.cards.length,3);
      assert.equal(new Set(p.input.cards.map(({id})=>id)).size,3);
      assert.equal(typeof p.input.questionId,"string");
    }else{
      assert.equal(p.input.person.birth,"1986-04-14");
      assert.equal(p.input.person.timeUnknown,true);
      if(kind==="couple")assert.equal(p.input.partner.birth,"1989-08-22");
    }
    if(kind==="premium"||kind==="annual")assert.equal(p.progressive,true);
    const voice=await run("globalThis.__spoken.at(-1)");
    assert.match(voice.lang,{en:/^en/,ja:/^ja/,"zh-CN":/^zh-CN/}[locale]);
    assert.doesNotMatch(voice.text,noHangul);
    console.log(locale+" "+kind+" "+n+"/3 PASS (zero-payment report/translator/speech fixtures)");
    if(kind==="annual")console.log("annual: walking chapters");
    if(kind==="annual")for(let i=1;i<annual.length;i++)await click(report+" nav .primary");
    await click(report+" nav .primary");
    if(kind==="annual")console.log("annual: exit click sent");
    const nextLocale=kind==="annual"&&n===3?(locales[locales.indexOf(locale)+1]??null):locale;
    if(kind==="annual"){
      await until(()=>run("Boolean(document.querySelector('button.lobby-start'))"),"annual returned to attract");
      if (nextLocale) {
      const suffix="?fixture-round="+locale+"-"+n;
      await cdp("Page.navigate",{url:origin+"/"+suffix});
      await until(()=>run("location.search==="+JSON.stringify(suffix)),"fresh renderer after annual");
      }
    }
    if(nextLocale)await entry(nextLocale);
    if(kind==="annual")console.log("annual: next entry/reset checked");
   }
  }
 }
 }
 assert.equal(payloads.length,total);
 console.log("checking guard after final reset");
 await run("globalThis.__missingPack=true"); console.log("pack fixture selected");
 await entry("en"); console.log("en selected");
 const unavailable="[data-foreign-lobby] [data-locale-status=unavailable]";
 await until(()=>text(unavailable),"locale unavailable without installed pack"); console.log("pack guard observed");
 assert.equal(await run("document.querySelectorAll('[data-foreign-lobby] [data-product]:not([disabled])').length"),0);
 await click("[data-foreign-lobby] .fg-lobby-actions > button:last-child"); console.log("back clicked");
 await run("globalThis.__missingPack=false; globalThis.__missingVoice=true");
 await click("[data-lang=ja]"); console.log("ja selected");
 await until(()=>text(unavailable),"locale unavailable without local voice");
 assert.equal(payloads.length,total);
 assert.equal(await run("globalThis.__spoken.some(o=>o.lang.startsWith('ko'))"),false);
 await click("[data-foreign-lobby] .fg-lobby-actions > button:last-child"); console.log("back clicked");await click("[data-lang=ko]");
 await until(()=>run("document.documentElement.lang==='ko' && !document.querySelector('[data-foreign-lobby]')"),"original Korean lobby preserved");
 assert.deepEqual(unexpected,[]);
 assert.deepEqual(errors,[]);
 console.log(total+"/"+total+" account-free browser fixtures; camera gates, unready packs/voices, Korean route and reset verified. Blocked outbound: "+blocked.length);
}finally{socket?.close();browser.kill();await local.close();}
