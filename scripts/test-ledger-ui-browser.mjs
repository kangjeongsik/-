import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const rows=[{id:"TEST-K123456",createdAt:"2026-12-16T03:45:02Z",productKey:"face",deviceId:"pc1-test",listPriceKrw:7000,chargedKrw:0,status:"complete",estimatedCostMicroUsd:6789,estimatedCostKrw:9,voiceCostUnpriced:true,unconfirmedCostMicroUsd:150000,hasUnconfirmedCost:true}];
let role="tester",session=false;
const liveRequests=[];
const local=await createServer({server:{host:"127.0.0.1",port:0},plugins:[{name:"test-ledger-fixture",configureServer(vite){
 vite.middlewares.use(async(req,res,next)=>{
  const json=value=>{res.setHeader("Content-Type","application/json");res.end(JSON.stringify(value));};
  if(req.url==="/__test_ledger_admin"){
   res.setHeader("Content-Type","text/html; charset=utf-8");
   return res.end('<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/scripts/test-ledger-admin-fixture.jsx"></script></html>');
  }
  if(req.url==="/api/operations/access")return json({fixture:true});
  if(req.url==="/api/operations/overview"){
   return json({id:"fixture",today:"2026-12-16",role,fixture:true,version:"fixture",testTransactions:rows,accounts:[],stores:[],transactions:[],devices:[],storeSales:[],leads:[]});
  }
  if(req.url==="/api/rehearsal/session")return json({enabled:session,ready:true,remainingMs:session?100000:0});
  if(req.url==="/api/rehearsal/transactions")return json({transactions:rows});
  if(req.url==="/api/admin/rehearsal-menu"){
   let raw="";for await(const chunk of req)raw+=chunk;
   const body=JSON.parse(raw);liveRequests.push(body);
   session=body.live;return json({enabled:session,ready:true,remainingMs:session?100000:0});
  }
  return next();
 });
}}]});
await local.listen();
const origin=local.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
assert(existsSync(edge),"Microsoft Edge not installed");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-test-ledger-"));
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
 socket.addEventListener("message",e=>{
  const r=JSON.parse(e.data);
  if(!waits.has(r.id))return;
  const {resolve,reject}=waits.get(r.id);waits.delete(r.id);
  if(r.error)reject(Error(r.error.message));else resolve(r.result);
 });
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{waits.delete(id);reject(Error(method+" timeout"));},30000);waits.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}));});
 const evalPage=async expression=>{
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 const findButton=label=>"Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==="+JSON.stringify(label)+")";
 const hasText=value=>evalPage("document.body.innerText.includes("+JSON.stringify(value)+")");
 await cdp("Emulation.setDeviceMetricsOverride",{width:360,height:740,deviceScaleFactor:1,mobile:true});
 await cdp("Page.navigate",{url:origin+"operations"});
 await get(()=>hasText("테스트 결제 내역"),"tester overview");
 for(const content of ["7,000원","0원","$0.006789","$0.15","확정 원가 아님","pc1-test","거래 당시 환율 기준 9원","음성 원가는 미산정","관상"])assert(await hasText(content),content);
 assert(!(await hasText("정산 관리")));
 assert(!(await hasText("계정 관리")));
 assert(await evalPage("document.documentElement.scrollWidth <= innerWidth+1"));
 role="hq";
 await cdp("Page.navigate",{url:origin+"operations"});
 await get(()=>hasText("정산 관리"),"HQ menu");
 await evalPage(findButton("테스트 결제 내역")+".click()");
 await get(()=>hasText("TEST-K123456"),"HQ ledger");
 await evalPage(findButton("계정 관리")+".click()");
 await evalPage(findButton("계정 등록")+".click()");
 assert(await evalPage("Boolean(document.querySelector('option[value=tester]'))"));
 await cdp("Page.navigate",{url:origin+"__test_ledger_admin"});
 const button=findButton("실제 AI 테스트 시작");
 await get(()=>evalPage("Boolean("+button+" && !"+button+".disabled)"),"rehearsal start");
 assert(!(await hasText("TEST-K123456")));
 await evalPage("(()=>{const s=document.querySelector('option[value=pc1]').parentElement;s.value='pc1';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
 assert.equal(await evalPage("localStorage.getItem('fortuneRehearsalDeviceLabel')"),"pc1");
 await evalPage(button+".click()");
 await get(()=>hasText("TEST-K123456"),"kiosk ledger");
 assert.deepEqual(liveRequests[0],{pin:"fixture-not-a-secret",live:true,deviceLabel:"pc1"});
 await evalPage(findButton("실제 AI 테스트 종료")+".click()");
 await get(()=>evalPage("Boolean("+button+" && !"+button+".disabled)"),"rehearsal stopped");
 assert.deepEqual(liveRequests[1],{pin:"fixture-not-a-secret",live:false});
 assert(!(await hasText("TEST-K123456")));
 console.log("PASS operations HQ/tester and kiosk rehearsal history including 0 KRW and separate AI estimate/reserve, mobile layout, PC1 request and storage, no rows after rehearsal stop");
}finally{socket?.close();browser.kill();await local.close();}
