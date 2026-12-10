import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false}});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-tarot-voice-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const get=async(fn,label)=>{for(let i=0;i<240;i++){const val=await fn();if(val)return val;await delay(120);}throw Error("Timed out: "+label);};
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
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;waits.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");





 await cdp("Emulation.setDeviceMetricsOverride",{width:412,height:915,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:origin+"scripts/face-event-fixture.html"});
 const click=(selector,index=0)=>evaluate("(()=>{const button=document.querySelectorAll("+JSON.stringify(selector)+")["+index+"];if(!button||button.disabled)return false;button.click();return true})()");
 const until=(expr,label)=>get(()=>evaluate(expr),label);
 const file=(index,variants)=>evaluate("(async()=>{const dt=new DataTransfer();for(const [color,name] of "+JSON.stringify(variants)+"){const c=document.createElement('canvas');c.width=150;c.height=180;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,150,180);const b=await new Promise(r=>c.toBlob(r,'image/png'));dt.items.add(new File([b],name,{type:'image/png'}));}const field=document.querySelector("+JSON.stringify(index===0?"dialog input[type=file][multiple]":"dialog input[type=file]:not([multiple])")+");field.files=dt.files;field.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
 await until("document.querySelector('.face-event-entry input')?.checked===false","event defaults off");
 assert.equal(await evaluate("Boolean(document.querySelector('dialog'))"),false);
 await click(".face-event-entry input");
 await until("document.querySelector('dialog')?.open","single checkbox opens event");
 assert.ok(await evaluate("document.querySelectorAll('dialog input[type=file]')[1].disabled"));
 await file(0,[["#bc1010","행사 사진 A.png"],["#187e90","행사 사진 B.png"]]);
 await until("document.querySelector('dialog').innerText.includes('등록 사진 2장')","two references analyzed once");
 await file(1,[["#bc2020","합성 참가자.png"]]);
 await until("document.querySelector('.face-event-intro h3')?.textContent==='오늘의 얼굴 풀이'","reading starts first");
 assert.equal(await evaluate("!!document.querySelector('.face-event-match-name')"),false);
 const guest=await evaluate("window.created.at(-1)");
 await click(".face-event-intro button");
 await until("document.querySelector('.face-event-intro h3')?.textContent==='나랑 닮은 연예인은 누구일까요?'","question appears before result");
 await click(".face-event-intro button");
 await until("document.querySelector('.face-event-match-name')?.textContent.includes('행사 사진 A')","nearest actual candidate selected");
 const pixels=()=>evaluate("Array.from(document.querySelector('.face-event-morph').getContext('2d').getImageData(210,210,1,1).data)");
 const initial=await pixels();assert.ok(initial[3]===255&&initial[1]>25);
 await get(async()=>{const rgba=await pixels();return rgba[1]>17&&rgba[1]<30&&rgba[3]===255;},"intermediate mixed frame not blank");
 await get(async()=>{const rgba=await pixels();return rgba[1]<=17&&rgba[3]===255;},"final portrait");
 await click(".face-event-show button");
 assert.ok(await evaluate("window.revoked.includes("+JSON.stringify(guest)+")"));
 assert.ok(await evaluate("document.querySelector('dialog').innerText.includes('등록 사진 2장')"));
 await click(".face-event-setup > button");
 await file(0,[["#000000","얼굴 없는 예시.png"]]);
 await until("document.querySelector('dialog [role=status]')?.textContent.includes('정면 얼굴')","invalid imagery is not advertised as a match");
 await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));true");
 await click("dialog header button");
 await until("!document.querySelector('dialog')&&!document.querySelector('.face-event-entry input').checked","exit flips switch off");
 assert.equal(requests.filter(x=>x.method==="POST"||x.url.includes("/api/")).length,0);

 const real=await evaluate("(async()=>{const mod=await import('/src/face-event-match.js');const pair=new Image();pair.src='/src/assets/advisors/advisor-pair.webp';await pair.decode();const mk=async(side,delta)=>{const c=document.createElement('canvas');c.width=320;c.height=390;const ctx=c.getContext('2d');ctx.drawImage(pair,side*768+80+delta,12,620,740,0,0,320,390);const image=new Image();image.src=c.toDataURL('image/jpeg');await image.decode();return mod.readEventFace(image);};const a=await mk(0,0),b=await mk(1,0),guest=await mk(1,13);const best=mod.pickClosestFace(guest?.ratios,[{...a,name:'A'},{...b,name:'B'}]);return [!!a?.marks,!!b?.marks,!!guest?.marks,best?.name];})()");
 assert.deepEqual(real,[true,true,true,"B"]);
 console.log("PASS: actual on-device model processes two fictional advisor assets and matches a re-cropped test portrait");
 console.log("PASS: one checkbox, registered references once, nearest scored match, reading–question–morph, real intermediate canvas frame, next guest and no uploads");
}finally{socket?.close();browser.kill();await local.close();}
