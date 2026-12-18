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
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--no-first-run","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:["ignore","ignore","pipe"]});
let socket; let launchError=""; browser.stderr?.on("data",d=>{launchError=(launchError+d).slice(-3000)});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async(fn,label)=>{for(let i=0;i<550;i++){const val=await fn();if(val)return val;await delay(75);}throw Error("Timed out: "+label);};
try{
 const port=(await until(()=>readFile(path.join(profile,"DevToolsActivePort"),"utf8").catch(()=>null),"Chrome startup")).split(/\r?\n/u)[0];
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
 await cdp("Page.addScriptToEvaluateOnNewDocument",{source:"const baseTimeout=window.setTimeout.bind(window);window.setTimeout=(cb,ms,...args)=>baseTimeout(cb,(ms>=27750&&ms<=28000||ms>=29750&&ms<=30000)?Math.max(50,ms/100):ms,...args);"});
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
 const anchors=[["payment-negation", "\uC9C0\uAE08\uC740 \uACB0\uC81C\uD558\uC9C0 \uB9C8\uC138\uC694."],["reversed", "\uC774 \uD0C0\uB85C \uCE74\uB4DC\uB294 \uC5ED\uBC29\uD5A5\uC785\uB2C8\uB2E4. \uC815\uBC29\uD5A5\uC774 \uC544\uB2D9\uB2C8\uB2E4."]];
 for(const target of ["en","ja","zh"]){const out=await run("(async()=>{const t=await Translator.create({sourceLanguage:\x27ko\x27,targetLanguage:"+JSON.stringify(target)+"});try{return await Promise.all("+JSON.stringify(anchors)+".map(async ([kind,text])=>[kind,await t.translate(text)]));}finally{t.destroy();}})()");
 const dict=Object.fromEntries(out);
 const neg={en:/\b(?:do not|don\x27t|not to|should not|avoid)\b/i,ja:/(?:\u306A\u3044|\u307E\u305B\u3093|\u63A7\u3048|\u7981\u6B62|\u305B\u305A|\u306A\u3044\u3067)/u,zh:/(?:\u4E0D\u8981|\u8BF7\u52FF|\u4E0D\u5F97|\u4E0D\u5E94|\u522B|\u7981\u6B62)/u};
 const reverse={en:/reversed|upside.down|inverted/i,ja:/\u9006|\u53CD\u8EE2/u,zh:/\u9006|\u53CD\u5411|\u5012/u};
 assert.match(dict["payment-negation"],neg[target],target+" payment prohibition exact test");
 assert.match(dict.reversed,reverse[target],target+" card reversal exact test");
 console.log("NATIVE SEMANTIC FIXTURE",target,JSON.stringify(dict));}
 for(const locale of ["en","ja","zh-CN"]){for(const [round,kind] of ["saju","tarot","couple"].entries()){
   await entry(locale);
   const lobby="[data-foreign-lobby="+JSON.stringify(locale)+"]";
   await click(lobby+" [data-product="+kind+"]");
   if(kind==="tarot"){await click(stage("tarotTopics"," .foreign-options button"));await click(stage("tarotQuestions"," .foreign-options button:not([disabled])"));}
   else{await birth(1,"19860414");if(kind==="couple")await birth(2,"19890822");await click(stage("input"," .primary"));}
   assert.equal(await text(stage("pay"," p > strong")),foreignJourneyCopy[locale].noCharge);
   if(kind==="couple"){assert.equal(await run($(stage("pay"," .primary"))+".disabled"),true);await click(stage("pay"," input[type=checkbox]"));}
   const before=payloads.length;await click(stage("pay"," .primary"));await click(stage("approved"," .primary"));
   if(kind==="tarot"){for(let i=0;i<3;i++)await click(stage("tarotPick"," button:not([disabled])"));await until(()=>run("Boolean(document.querySelector('.foreign-journey[data-stage=tarotReveal] figure'))"),"revealed cards");const orientation = await until(()=>run("Array.from(document.querySelectorAll('.foreign-journey[data-stage=tarotReveal] figure'), x=>[x.querySelector('figcaption')?.textContent, /180/.test(x.querySelector('img')?.style.transform||'')])"),"revealed orientations");assert.equal(orientation.length,3);const copy=foreignJourneyCopy[locale];for(const [label,reversed] of orientation)assert.equal(label,reversed?copy.reversed:copy.upright);await click(stage("tarotReveal"," .primary"));}
   const rep="main.foreign-report[lang="+JSON.stringify(locale)+"]";
   const title=await until(()=>text(rep+" article h2"),"native translation");
   const subtitle=await until(()=>text(rep+" .foreign-caption"),"native onstart; real translated subtitle");
   assert.match(title,renderedScript[locale]);assert.match(subtitle,renderedScript[locale]);assert.doesNotMatch(title+subtitle,noHangul);
   assert.equal(payloads.length,before+1);assert.equal(payloads[before].kind,kind);assert.match(payloads[before].orderId,/^TEST-K/);
   const request=payloads[before];
   if(kind==="tarot"){assert.equal(request.input.cards.length,3);assert.equal(new Set(request.input.cards.map(x=>x.id)).size,3);}
   else{
     assert.equal(request.input.person.birth,"1986-04-14");
     assert.equal(request.input.person.timeUnknown,true);
     assert.equal(request.input.person.time,"");
     if(kind==="couple"){assert.equal(request.input.partner.birth,"1989-08-22");assert.equal(request.input.partner.timeUnknown,true);}
   }
   assert.match(await run("new Intl.NumberFormat("+JSON.stringify(locale)+",{style:\x27currency\x27,currency:\x27KRW\x27,currencyDisplay:\x27narrowSymbol\x27,maximumFractionDigits:0}).format(5000)"),/\u20a9/u);
   console.log("NATIVE",locale,round+1,kind,JSON.stringify({title,subtitle}));
   await click(rep+" nav .primary");await until(()=>run("Boolean(document.querySelector('.lobby-start'))"),"reset");
 }}
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);assert.equal(payloads.length,9);assert.deepEqual(blocked,[]);
 console.log("9 native Chrome translation+TTS journeys passed; only synthetic original report, no provider/card/audio output.");
}catch(error){if(launchError)console.error(launchError);throw error;}finally{socket?.close();browser.kill();await local.close();}
