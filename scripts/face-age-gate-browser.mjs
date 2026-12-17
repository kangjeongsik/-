import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const local=await createServer({configFile:false,server:{host:"127.0.0.1",port:0}}); await local.listen();
const origin="http://127.0.0.1:"+local.httpServer.address().port+"/";
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-face-transform-"));
const browser=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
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
  if(r.method==="Runtime.exceptionThrown")console.error(JSON.stringify(r.params.exceptionDetails));if(r.method==="Log.entryAdded"&&r.params.entry.level==="error")console.error(r.params.entry.text);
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
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");await cdp("Log.enable");

 await cdp("Emulation.setDeviceMetricsOverride",{width:360,height:780,deviceScaleFactor:2,mobile:true});
 const layoutOnly=process.argv.includes("--layout-only");
 if(!layoutOnly)await cdp("Page.navigate",{url:origin+"scripts/face-age-gate-fixture.html"});
 if(!layoutOnly)await get(()=>evaluate("Boolean(document.querySelector('#face-birthdate'))"),"birth date");
 const start=()=>evaluate("document.querySelector('.face-capture-actions .photo-primary')?.disabled ?? null");
 const enter=async(date)=>{
   await evaluate("document.querySelector('#face-birthdate').click()");
   await get(()=>evaluate("Boolean(document.querySelector('dialog[open] .fortune-num-pad'))"),"Saju number keypad");
   assert.equal(await evaluate("document.querySelector('dialog[open] input').inputMode"),"numeric");
   for(const key of date.replaceAll("-",""))await evaluate("[...document.querySelectorAll('dialog[open] .fortune-num-pad button')].find(b=>b.textContent==="+JSON.stringify(key)+").click()");
   assert.equal(await evaluate("document.querySelector('dialog[open] input').value"),date);
   await evaluate("document.querySelector('dialog[open] .fortune-editor-actions .primary').click()");
   assert.equal(await evaluate("document.querySelector('#face-birthdate').textContent"),date);
   await evaluate("document.querySelector('#face-birthdate').form.requestSubmit()");
   return await evaluate("document.querySelector('#face-birthdate')?.textContent.includes("+JSON.stringify(date)+")??false")?"retained":"";
 };
 const cameraCalls=()=>evaluate("window.cameraCalls");
 if(!layoutOnly){
 assert.equal(await start(),null);
 for(const date of ["2018-01-01","2010-01-01"]){assert.equal(await enter(date),"");assert.equal(await start(),null);assert.equal(await cameraCalls(),0);}
  assert.equal(await evaluate("document.querySelector('[role=alert]').textContent.includes('해당 상품 이용 제한 연령입니다.')"),true);
 assert.equal(await evaluate("[...document.querySelectorAll('button')].some(b=>b.textContent==='다른 상품 보기')"),true);
 await enter("1990-01-01");
 assert.equal(await start(),true);
 assert.equal(await cameraCalls(),0);
 await evaluate("document.querySelector('.face-capture-portrait input').click()");
 assert.equal(await start(),false);
 await evaluate("document.querySelector('.face-capture-actions .photo-primary').click()");
 await get(async()=>await cameraCalls()===1,"adult with consent");
 assert.equal(requests.some(x=>/2018-01-01|2010-01-01|1990-01-01/.test(x.url+(x.postData??""))),false);
 console.log("Mobile viewport: child/teen blocked, adult consent required, DOB cleared and not transmitted");
 await cdp("Page.navigate",{url:origin+"scripts/face-age-gate-fixture.html?stageFixture"});
 await get(()=>evaluate("Boolean(window.acceptedStages&&document.querySelector('#face-birthdate'))"),"stage form fixture");
 for(const date of ["2018-01-01","2000-01-01","1980-01-01","1960-01-01"])assert.equal(await enter(date),"");
 assert.deepEqual(await evaluate("window.acceptedStages"),[["young"],["midlife"],["later"]]);
 assert.equal(requests.some(x=>/2000-01-01|1980-01-01|1960-01-01/.test(x.url+(x.postData??""))),false);
 console.log("Numeric DOB entry passes only coarse adult stage to its callback; no raw date requests");
 }
 await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
 await cdp("Page.navigate",{url:origin+"kiosk-review"});
 const click=async(sel)=>{await get(()=>evaluate("Boolean(document.querySelector("+JSON.stringify(sel)+"))"),sel);await evaluate("document.querySelector("+JSON.stringify(sel)+").click()");};
 const selectFace=async()=>{await click('[data-item="face"]');await get(()=>evaluate("document.querySelector('[data-item=face]').dataset.focused==='true'"),"focused face");await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='이 운명서 열기').click()");await get(()=>evaluate("Boolean(document.querySelector('.face-age-stage #face-birthdate'))"),"face age before checkout");};
 await click(".lobby-start");
 await selectFace();
  const layout=await evaluate("(()=>{const title=document.querySelector('.face-age-stage .fortune-title').getBoundingClientRect();const form=document.querySelector('.face-age-stage form').getBoundingClientRect();return {titleBottom:title.bottom,formTop:form.top,center:(form.left+form.right)/2,width:innerWidth,height:innerHeight}})()");
  assert.ok(layout.titleBottom<layout.formTop && layout.formTop<layout.height/2 && Math.abs(layout.center-layout.width/2)<5,JSON.stringify(layout));
 await enter("2018-01-01");
 assert.equal(await evaluate("document.querySelector('.face-age-notice')?.textContent.includes('다른 상품')"),true);
 await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='다른 상품 보기').click()");
 await selectFace();
 await enter("1990-01-01");
 await get(()=>evaluate("document.body.textContent.includes('촬영 안내')&&!document.querySelector('#face-birthdate')"),"adult checkout");
 assert.equal(requests.some(x=>/2018-01-01|2010-01-01|1990-01-01/.test(x.url+(x.postData??""))),false);
 console.log("Kiosk menu: age gate before checkout, other products return, adult reaches checkout");
}finally{socket?.close();browser.kill();await local.close();}