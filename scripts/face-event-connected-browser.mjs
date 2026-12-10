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






 await cdp("Page.navigate",{url:origin+"scripts/face-event-connected-fixture.html"});
 const state=expr=>evaluate(expr);
 await get(()=>state("!!document.querySelector('#ready')"),"live face report fixture");
 await state("document.querySelector('#ready').click();true");
 await get(()=>state("window.proof?.precomputed"),"morph ready during regular assessment");
 const proof=await state("window.proof");
 assert.deepEqual(proof,{gallery:["배우 A","배우 B"],precomputed:true,onlyFree:true,paid:false,demo:false});
 assert.ok(await state("document.querySelector('.photo-story-transcript').textContent.includes('첫 번째 실제 상담 문단')"));
 assert.equal(await state("!!document.querySelector('.finale-connected')"),false);
 await state("document.querySelector('.consultation-skip').click();true");
 await get(()=>state("document.querySelector('.photo-story-transcript').textContent.includes('두 번째 실제 상담 문단')"),"ordinary last paragraph first");
 await state("document.querySelector('.consultation-skip').click();true");
 await get(()=>state("document.querySelector('.finale-connected h2')?.textContent==='나랑 닮은 연예인은 누구일까요?'"),"last paragraph leads to question");
 await get(()=>state("document.querySelector('.finale-connected h2')?.textContent.includes('배우 A')"),"prepared candidate reveal");
 await state("document.querySelector('.finale-connected button').click();true");
 await get(()=>state("!!document.querySelector('.photo-report')"),"ordinary report remains accessible");
 console.log("PASS: one captured photo prepares approved comparison before ending; genuine report components play reading, then prompt, morph and report; paid/demo excluded");
}finally{socket?.close();browser.kill();await local.close();}
