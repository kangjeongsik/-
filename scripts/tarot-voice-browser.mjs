import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const root=process.cwd();
const local=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{
 name:"tarot-voice-browser-qa",configureServer(server){server.middlewares.use((req,res,next)=>{
   if(req.url==="/api/dev/photo-readiness"&&req.method==="GET"){
    res.setHeader("Content-Type","application/json");res.end(JSON.stringify({fieldCheck:true,localPhotoAvailable:false}));return;
   }
   if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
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
  const data=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if(data.exceptionDetails)throw Error(data.exceptionDetails.exception?.description??expression);
  return data.result.value;
 };
 await cdp("Page.enable");await cdp("Network.enable");await cdp("Runtime.enable");


const selector=key=>"document.querySelector('[data-scene]')?.dataset.scene==="+JSON.stringify(key);
const at=key=>get(()=>evaluate(selector(key)),key);
const click=css=>evaluate("(()=>{const b=document.querySelector("+JSON.stringify(css)+");if(!b||b.disabled)return false;b.click();return true})()");
const latest=key=>evaluate("window.qa.actual.filter(x=>x.key==="+JSON.stringify(key)+").at(-1)");
async function start(slow,width) {
 await cdp("Emulation.setDeviceMetricsOverride",{width,height:850,deviceScaleFactor:1,mobile:width===390});
 await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html"+(slow==="offline"?"?offline=1":slow?"?slow=1":"")});
 await get(()=>click("#start"),"start");
 await get(()=>evaluate("(()=>{if(document.querySelector('[data-scene]'))return true;const v=document.querySelector('video');if(!v)return false;v.dispatchEvent(new Event('ended'));return true;})()"),"clip or reading");
 await at("summary-0");assert(await click("nav button:last-child"));
 await at("past-0");
}
if(!process.env.FORTUNE_DOOR_LAYOUT_ONLY){
await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:850,deviceScaleFactor:1,mobile:true});
await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html?opening=1"});
await get(()=>click("#start"),"start live opening");
await get(()=>evaluate("window.qa.openingRequested && window.qa.actual.some(x=>x.mode==='prepared')"),"recorded Bomisori plays");
const opening=await evaluate("window.qa.decodeOpening()");
assert(opening.duration>=5&&opening.duration<=30,JSON.stringify(opening));
assert.equal(await evaluate("window.qa.actual.some(x=>x.mode==='local')"),false);
console.log("390 live opening uses exact bundled audio; decoded "+opening.duration.toFixed(2)+"s");
for(const width of [390,1280]){
 await start(false,width);
 for(const key of ["past-0","direction-0"]){
   if(key==="direction-0"){
     for(let i=0;i<4&&!(await evaluate(selector(key)));i++){
       await click("nav button:last-child");await delay(70);
     }
     await at(key);
   }
   const audio=await get(()=>latest(key),key+" audio");
   const seen=await evaluate("window.qa.changes.find(x=>x.key==="+JSON.stringify(key)+").at");
   const elapsed=Math.round(audio.at-seen);assert.equal(audio.mode,"prepared");assert(elapsed>=820&&elapsed<=1150,elapsed);
   console.log(width+" "+key+" prepared audio "+elapsed+"ms");
 }
 let before=await evaluate("window.qa.actual.length");
 assert(await click("nav button:first-child"));await at("present-0");
 assert(await click("nav button:last-child"));await at("direction-0");
 assert(await click("nav button:first-child"));await at("present-0");
 assert(await click("nav button:last-child"));await at("direction-0");
 await get(async()=>await evaluate("window.qa.actual.length")===before+1,"latest scene audio only");
 const rows=await evaluate("window.qa.actual.slice("+before+")");assert.deepEqual(rows.map(x=>x.key),["direction-0"]);
 assert.equal(await evaluate("window.qa.requests.filter(x=>x.id===window.qa.actual.find(x=>x.key==='direction-0').id).length"),1);
 before=await evaluate("window.qa.actual.length");
 assert(await click("nav button:nth-child(3)"));assert(await click("nav button:first-child"));await delay(1400);
 assert.equal(await evaluate("window.qa.actual.length"),before);
}
await start(true,390);
const slowAudio=await get(()=>latest("past-0"),"delayed branded voice");
const seen=await evaluate("window.qa.changes.find(x=>x.key==='past-0').at");const elapsed=Math.round(slowAudio.at-seen);
assert.equal(slowAudio.mode,"prepared");assert(elapsed>=1900&&elapsed<5100,elapsed);
console.log("390 slow asset uses prepared branded voice "+elapsed+"ms");
await start("offline",390);
await get(()=>evaluate("!!document.querySelector('footer [role=status]')"),"visible narration error");
assert.equal(await evaluate("window.qa.actual.some(x=>x.mode==='local')"),false);
}
for(const width of [390,1280,844]){
 await cdp("Emulation.setDeviceMetricsOverride",{width,height:width===844?390:850,deviceScaleFactor:1,mobile:width!==1280});
 await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html?depth=1"});
 await get(()=>click("#start"),"start expanded");
 await at("summary-0");
 assert(await click("nav button:nth-child(3)")); // inspect without waiting on speech
 const titles=[],keys=[];
 for(let i=0;i<18;i++){
   const current=await evaluate("(()=>{const s=document.querySelector('[data-scene]');const p=s.querySelector('.film-reading'),nav=document.querySelector('nav[aria-label]');return {key:s.dataset.scene,title:s.querySelector('h1').textContent,card:!!s.querySelector('.film-card'),aboveNav:!p||p.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top+1,qr:!!s.querySelector('.film-keepsake svg,.film-keepsake canvas,.film-keepsake img')}})()");
   keys.push(current.key);
   if(titles.at(-1)!==current.title)titles.push(current.title);
   if(/^(past|present|direction)-/u.test(current.key))assert(current.card,current.key);
   assert(current.aboveNav,width+" "+current.key+" reading touches controls");
   if(current.key==="tarot-doors"){

     const geometry=await evaluate(`(() => {
       const host=document.querySelector('[data-tarot-door-choice]'),stage=host.querySelector('.tarot-door-stage');
       const boxes=[...stage.querySelectorAll('.tarot-door-arch')].map(e=>e.getBoundingClientRect());
       const labels=[...stage.querySelectorAll('.tarot-door-label')].map(e=>e.getBoundingClientRect());
       const footer=host.querySelector('.film-controls').getBoundingClientRect();
       const bleed=host.querySelector('.tarot-door-bleed').getBoundingClientRect();
       return {width:stage.clientWidth,view:innerWidth,height:boxes[0].height,
         fits:boxes.every(b=>b.left>=0&&b.right<=innerWidth)&&labels.every(b=>b.bottom<=footer.top+1),
         floor:bleed.bottom>=host.getBoundingClientRect().bottom-1,
         wide:boxes.at(-1).right-boxes[0].left};
     })()`);
     assert(geometry.width>=geometry.view-2&&geometry.fits&&geometry.floor,JSON.stringify(geometry));
     assert(geometry.height>=Math.min(width===390?250:width===1280?375:105,geometry.view*.72),JSON.stringify(geometry));
     assert(geometry.wide>=geometry.view*(width===390?.92:width===1280?.58:.32),JSON.stringify(geometry));
     console.log(width+"px full-width door selection; art height "+Math.round(geometry.height)+"px");
     if(process.env.FORTUNE_DOOR_QA_SHOTS){
       await evaluate("Promise.all([...document.images].map(img=>img.decode().catch(()=>{})))");
       const shot=await cdp("Page.captureScreenshot",{format:"png"});
       await writeFile(path.join(process.env.FORTUNE_DOOR_QA_SHOTS,"fortune-doors-rc26-"+width+".png"),Buffer.from(shot.data,"base64"));
     }
     assert.equal(await evaluate("document.querySelectorAll('[data-tarot-door]').length"),3);
     assert.equal(await evaluate("document.querySelectorAll('[data-tarot-ending]').length"),0);
     assert.equal(await click("nav button:last-child"),false);
     const chosen=width===390?"refine":"advance";
     assert(await click('[data-tarot-door="'+chosen+'"]'));
     await get(()=>evaluate("!!document.querySelector('[data-tarot-ending="+chosen+"]')"),"selected ending");
     assert.equal(await evaluate("document.querySelectorAll('[data-tarot-ending]').length"),1);
     assert(await evaluate("!!document.querySelector('[data-tarot-vista="+chosen+"]')"));
   }
   if(current.key==="final"){
     await get(()=>evaluate("!!document.querySelector('.film-keepsake svg,.film-keepsake canvas,.film-keepsake img')"),"final report QR");
     break;
   }
   assert(await click("nav button:last-child"));
   await get(async()=>!await evaluate(selector(current.key)),"next expanded page");
 }
 assert.equal(keys.at(-1),"final");
 assert(titles.indexOf("카드가 남기는 질문")===titles.indexOf("세 장이 잇는 이야기")+1);
 assert(titles.indexOf("선택의 갈림길")===titles.indexOf("카드가 남기는 질문")+1);
 assert(keys.filter(key=>key==="tarot-doors").length===1);
 console.log(width+"px expanded study flow: "+titles.join(" → ")+"; QR visible");
}
}finally{socket?.close();browser.kill();await local.close()}
