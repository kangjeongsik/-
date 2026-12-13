import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const local=await createServer({server:{host:"127.0.0.1",port:0}}); await local.listen();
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

 await cdp("Emulation.setDeviceMetricsOverride",{width:360,height:780,deviceScaleFactor:2,mobile:true});
 await cdp("Page.navigate",{url:origin+"scripts/face-age-gate-fixture.html"});
 await get(()=>evaluate("Boolean(document.querySelector('#face-birthdate'))"),"birth date");
 const start=()=>evaluate("document.querySelector('.face-capture-actions .photo-primary')?.disabled ?? null");
 const enter=async(date)=>evaluate("(()=>{const i=document.querySelector('#face-birthdate');i.value="+JSON.stringify(date)+";i.form.requestSubmit();return i.value})()");
 const cameraCalls=()=>evaluate("window.cameraCalls");
 assert.equal(await start(),null);
 for(const date of ["2018-01-01","2010-01-01"]){assert.equal(await enter(date),"");assert.equal(await start(),null);assert.equal(await cameraCalls(),0);}
 assert.equal(await enter("1990-01-01"),"");
 assert.equal(await start(),true);
 assert.equal(await cameraCalls(),0);
 await evaluate("document.querySelector('.face-capture-portrait input').click()");
 assert.equal(await start(),false);
 await evaluate("document.querySelector('.face-capture-actions .photo-primary').click()");
 await get(async()=>await cameraCalls()===1,"adult with consent");
 assert.equal(requests.some(x=>/2018-01-01|2010-01-01|1990-01-01/.test(x.url+(x.postData??""))),false);
 console.log("Mobile viewport: child/teen blocked, adult consent required, DOB cleared and not transmitted");
}finally{socket?.close();browser.kill();await local.close();}