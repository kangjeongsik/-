// Isolated profiles and synthetic text only. Default never installs language packs or emits speaker sound.
// --provision-isolated asks only the separate, unsigned-in Edge QA profile to obtain official packs.
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import path from "node:path";
import {tmpdir} from "node:os";
const server=createServer((req,res)=>{res.setHeader("Content-Type","text/html; charset=utf-8");res.end('<html><body><button>Start</button></body></html>');});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url="http://127.0.0.1:"+server.address().port;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const provision=process.argv.includes("--provision-isolated");
const requestedBrowser=process.argv.find(s=>s.startsWith("--browser="))?.slice(10);
const apps=[["Chrome",path.join(process.env.ProgramFiles||"C:/Program Files","Google/Chrome/Application/chrome.exe")],["Edge",path.join(process.env["ProgramFiles(x86)"]||"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe")]];
try{for(const [name,bin] of apps){if(!existsSync(bin)||(requestedBrowser?name!==requestedBrowser:provision&&name!=="Edge"))continue;
 const profile=await mkdtemp(path.join(tmpdir(),"fg-foreign-device-"));
 const browser=spawn(bin,["--headless=new","--mute-audio","--disable-gpu",...(provision?[]:["--disable-background-networking"]),"--disable-extensions","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});let ws;
 try{
 let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(path.join(profile,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];}catch{await wait(150);}}
 if(!port)throw Error("fresh-profile DevTools port unavailable");
 const tab=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page");
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((yes,no)=>{ws.onopen=yes;ws.onerror=no;});
 let id=0;const waiters=new Map();ws.onmessage=e=>{const r=JSON.parse(e.data),f=waiters.get(r.id);if(f){waiters.delete(r.id);r.error?f.no(Error(r.error.message)):f.yes(r.result);}};
 const cdp=(method,params={})=>new Promise((yes,no)=>{const n=++id;waiters.set(n,{yes,no});ws.send(JSON.stringify({id:n,method,params}));});
 await cdp("Page.enable");await cdp("Page.navigate",{url});await wait(350);
 const expr=async(source,gesture=false)=>{
 const r=await cdp("Runtime.evaluate",{expression:source,returnByValue:true,awaitPromise:true,userGesture:gesture});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||"browser evaluate");return r.result.value;};
 const report=await expr(`(async()=>{const s=speechSynthesis,delay=ms=>new Promise(r=>setTimeout(r,ms));let all=[];for(let i=0;i<10&&!all.length;i++){all=s.getVoices();await delay(150);}
 const out={hasTranslator:!!globalThis.Translator,localVoices:all.filter(x=>x.localService).map(x=>({lang:x.lang,name:x.name})),targets:{}};
 for(const [k,lang] of [['en','en'],['ja','ja'],['zh-CN','zh']]){
  let status='unavailable';try{if(globalThis.Translator)status=await Translator.availability({sourceLanguage:'ko',targetLanguage:lang});}catch{}out.targets[k]={translation:status,voiceRuns:[]};}
 return out;})()`);
 for(const [locale,target] of Object.entries(report.targets)){
  const p=JSON.stringify(locale);
  if(provision&&["available","downloadable"].includes(target.translation)){
    // Only staff explicitly using --provision-isolated may initiate browser vendor language downloads.
    target.modelProbe=await expr(`(async()=>{const key=${p},tgt=key==='zh-CN'?'zh':key;let handle;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),50000);let bytes=0;try{handle=await Translator.create({sourceLanguage:'ko',targetLanguage:tgt,signal:ctrl.signal,monitor:m=>m.addEventListener('downloadprogress',e=>{bytes=e.loaded;if(e.total>0&&e.total>600*1024*1024)ctrl.abort();})});const samples=['오늘은 새로운 생각을 구체적인 계획으로 정리해 보세요.','상대방의 이야기를 충분히 들은 뒤에 질문을 정해 보세요.','마음을 가라앉히고 지금 중요한 일 한 가지를 골라 보세요.'];const output=[];for(const source of samples)output.push(await handle.translate(source,{signal:ctrl.signal}));return {state:'translated',output};}catch(err){return {state:'blocked',reason:err.name+': '+err.message,progress:bytes};}finally{clearTimeout(timer);handle?.destroy();}})()`,true);
  }
  for(let i=0;i<3;i++){
   const one=await expr(`(async()=>{const key=${p},s=speechSynthesis;const accepted=key==='en'?/^(en|en-us|en-gb|en-au|en-ca)$/i:key==='ja'?/^ja(-jp)?$/i:/^(zh-cn|zh-hans(-cn)?|cmn-cn)$/i;const v=s.getVoices().find(x=>x.localService&&accepted.test(x.lang));if(!v)return {state:'not-exposed'};
   const u=new SpeechSynthesisUtterance({en:'Welcome to Fortune Gate.',ja:'運命の扉へようこそ。','zh-CN':'欢迎来到命运之门。'}[key]);u.voice=v;u.lang=v.lang;
   return await new Promise(resolve=>{let began=false,start=performance.now();const end=state=>{clearTimeout(t);u.onstart=u.onend=u.onerror=null;resolve({state,began,elapsedMs:Math.round(performance.now()-start)});};const t=setTimeout(()=>{end('timeout');s.cancel();},5300);u.onstart=()=>{began=true;};u.onend=()=>end('ended');u.onerror=e=>end(e.error||'error');s.speak(u);});})()`,true);
   target.voiceRuns.push(one);if(one.state==='not-exposed')break;
  }
  console.log(name,locale,JSON.stringify(target));
 }
 console.log(name,"exposedLocalVoices",JSON.stringify(report.localVoices));
 }catch(error){console.log(name,"probe-error",error.message);}finally{ws?.close();browser.kill();}
}}finally{await new Promise(r=>server.close(r));}
