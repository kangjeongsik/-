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
 const file=(index)=>evaluate("(async()=>{const c=document.createElement('canvas');c.width=32;c.height=40;const ctx=c.getContext('2d');ctx.fillStyle='#9b6a45';ctx.fillRect(0,0,32,40);const b=await new Promise(r=>c.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([b],'synthetic.png',{type:'image/png'}));const field=document.querySelectorAll('dialog input[type=file]')["+index+"];field.files=dt.files;field.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
 await until("document.querySelector('.face-event-entry input')?.checked===false","event defaults to off");
 assert.equal(await evaluate("Boolean(document.querySelector('dialog'))"),false);
 await click(".face-event-entry input");await click(".face-event-entry button");
 await until("document.querySelector('dialog')?.open","private admin event opened");
 assert.equal(await evaluate("[...document.querySelectorAll('dialog input[type=file]')].every(x=>x.disabled)"),true);
 await click("dialog input[type=checkbox]",0);await file(0);
 await until("!document.querySelector('.face-event-actions button:nth-child(2)').disabled","approved reference enables no-photo mode");
 assert.equal(await evaluate("document.querySelector('.face-event-actions button').disabled"),true);
 await click(".face-event-actions button",1);
 await until("document.querySelector('.face-event-show img')?.naturalWidth===32","no-photo reveal plays");
 assert.equal(await evaluate("!!document.querySelector('.face-event-source')"),false);
 await click(".face-event-show button");
 await click("dialog input[type=checkbox]",1);
 assert.equal(await evaluate("document.querySelectorAll('dialog input[type=file]')[1].disabled"),true);
 await click("dialog input[type=checkbox]",2);await file(1);
 await until("!document.querySelector('.face-event-actions button').disabled","both consent checks required");
 await click(".face-event-actions button");
 await until("document.querySelector('.face-event-source')?.naturalWidth===32","participant photo appears locally");
 const guest=await evaluate("document.querySelector('.face-event-source').src");
 await click(".face-event-show button");
 assert.ok(await evaluate("window.revoked.includes("+JSON.stringify(guest)+")"));
 assert.equal(await evaluate("document.querySelectorAll('dialog input[type=file]')[1].disabled"),true);
 assert.equal(await evaluate("!!document.querySelector('.face-event-source')"),false);
 await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));true");
 await until("!document.querySelector('dialog')&&!document.querySelector('.face-event-entry input').checked","hide closes and resets mode");
 assert.equal(requests.filter(x=>x.method==="POST"||x.url.includes("/api/")).length,0);
 console.log("PASS: off by default, reference rights, photo opt-in, no-photo reveal, next-guest clearing, no network writes, hidden closes");
}finally{socket?.close();browser.kill();await local.close();}
