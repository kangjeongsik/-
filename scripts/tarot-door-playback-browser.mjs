import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createServer} from "vite";

const names=["summit","garden","lake"];
const actual=!process.argv.includes("--fixtures");
const substitutes={summit:"clouds.mp4",garden:"altar.mp4",lake:"lake.mp4"};
if(actual)for(const lane of names)assert(existsSync("public/tarot-finale/"+lane+".mp4"),lane);
let failing=false;
const server=await createServer({server:{host:"127.0.0.1",port:0},plugins:[{
 name:"tarot-movie-test",
 configureServer(s){s.middlewares.use((req,res,next)=>{
   const parts=req.url?.split("/");
   if(parts?.[1]==="tarot-finale"&&parts[2]?.endsWith(".mp4")){
     if(failing){res.statusCode=404;res.end();return;}
     if(!actual)req.url="/premium-media/journey/continuity/"+substitutes[parts[2].slice(0,-4)];
   }
   if(req.url?.startsWith("/api/")){res.statusCode=404;res.end();return;}
   next();
 });}
}]});
await server.listen();
const origin=server.resolvedUrls.local[0];
const edge=path.join(process.env["ProgramFiles(x86)"]??"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
const profile=await mkdtemp(path.join(tmpdir(),"fortune-tarot-playback-"));
const browser=spawn(edge,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--disable-extensions",
  "--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,name){
 for(let tries=0;tries<240;tries++){const item=await fn();if(item)return item;await wait(90);}
 throw Error("Timed out: "+name);
}
let socket;
try{
 const port=(await until(()=>readFile(path.join(profile,"DevToolsActivePort"),"utf8").catch(()=>null),"Edge port")).split(String.fromCharCode(10))[0].trim();
 const tab=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page");
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 const requests=[],replies=new Map();let nextId=0;
 socket.addEventListener("message",e=>{
   const message=JSON.parse(e.data);
   if(message.method==="Network.requestWillBeSent")requests.push(message.params.request.url);
   if(!replies.has(message.id))return;
   const {resolve,reject}=replies.get(message.id);replies.delete(message.id);
   message.error?reject(Error(message.error.message)):resolve(message.result);
 });
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{
   const id=++nextId;replies.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));
 });
 const js=async expression=>{
   const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??expression);
   return r.result.value;
 };
 const click=sel=>js("(()=>{const b=document.querySelector("+JSON.stringify(sel)+");if(!b||b.disabled)return false;b.click();return true})()");
 const displayed=()=>js("document.querySelector('[data-scene]')?.dataset.scene");
 const requestLanes=()=>[...new Set(requests.flatMap(url=>names.filter(lane=>url.endsWith("/tarot-finale/"+lane+".mp4"))))];
 const sceneOf=phase=>js("document.querySelector('[data-tarot-doors]')?.dataset.phase==="+JSON.stringify(phase));
 const videoSnapshot=()=>js("(()=>{const v=document.querySelector('video[data-tarot-video]');const d=document.querySelector('[data-tarot-doors]');return {playing:d?.dataset.mediaState,lane:v?.dataset.tarotVideo,time:v?.currentTime,width:v?.videoWidth,height:v?.videoHeight,muted:v?.muted,loop:v?.loop,fit:v&&getComputedStyle(v).objectFit,ended:v?.ended,duration:v?.duration}})()");
 await cdp("Network.enable");await cdp("Page.enable");await cdp("Runtime.enable");
 async function shot(name){
   if(!process.env.FORTUNE_DOOR_QA_SHOTS)return;
   const screenshot=await cdp("Page.captureScreenshot",{format:"png"});
   await writeFile(path.join(process.env.FORTUNE_DOOR_QA_SHOTS,name+".png"),Buffer.from(screenshot.data,"base64"));
 }
 async function enter(width,reduced=false,height=850){
  requests.length=0;
  await cdp("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:reduced?"reduce":"no-preference"}]});
  await cdp("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width===390});
  await cdp("Page.navigate",{url:origin+"scripts/tarot-voice-fixture.html?depth=1&question=method"});
  await until(()=>click("#start"),"fixture start");
  await until(()=>displayed(),"first reading");
  for(let i=0;i<30;i++){
   const previous=await displayed();
   if(previous==="tarot-doors")break;
   assert(await click("nav button:last-child"),"next available at "+previous);
   await until(async()=>await displayed()!==previous,"next reading "+previous);
  }
  assert(await sceneOf("choose"));
  assert.equal(await js("document.querySelectorAll('[data-door-lane]').length"),3);
  assert.equal(await click("nav button:last-child"),false);
  assert.deepEqual(requestLanes(),[]);
  assert(await js("(()=>{const d=document.querySelector('[data-tarot-doors]').getBoundingClientRect();return [...document.querySelectorAll('[data-door-lane]')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=d.left&&r.right<=d.right})})()"));
 }
 for(const [width,height,lane] of [[390,850,"summit"],[1280,720,"garden"],[1080,1920,"lake"]]){
  await enter(width,false,height);
  await js("document.querySelector('.tarot-door-chamber').decode()");
  const layout=await js(`(()=>{
    const stage=document.querySelector("[data-tarot-doors]").getBoundingClientRect();
    const art=document.querySelector(".tarot-door-chamber").getBoundingClientRect();
    const targets=[...document.querySelectorAll("[data-door-lane]")].map((b,i)=>{
      const rect=b.getBoundingClientRect(),label=b.querySelector("strong").getBoundingClientRect();
      const x=art.x+(.23+i*.27)*art.width,y=art.y+.4*art.height;
      return {start:rect.left,end:rect.right,aligned:document.elementFromPoint(x,y)?.closest("button")===b,
        visible:label.left>=0&&label.right<=innerWidth&&label.bottom<=innerHeight&&label.top>0};
    });
    return {width:stage.width,height:stage.height,artWidth:art.width,targets};
  })()`);
  assert(Math.abs(layout.width-width)<2&&Math.abs(layout.height-height)<2&&layout.artWidth>=width-1,JSON.stringify(layout));
  assert(layout.targets.every((b,i)=>b.visible&&b.aligned&&(!i||b.start>layout.targets[i-1].end)),JSON.stringify(layout));
  await shot("hall-"+width);
  assert(await click("[data-door-lane="+lane+"]"));
  assert(await js("document.querySelectorAll('[data-door-lane]:disabled').length===3"),"retain all three lanes while opening");
  const frame=await until(async()=>{const r=await videoSnapshot();return r.playing==="playing"&&r.time>.2&&r;},"playing "+lane);
  assert(frame.time>=0&&frame.time<1.3,"opening starts in the same hall: "+frame.time);
  assert.equal(frame.lane,lane);assert.equal(frame.muted,true);assert.equal(frame.loop,false);
  if(actual){assert.equal(frame.width,1280);assert.equal(frame.height,720);assert(frame.duration>=10&&frame.duration<=11);}
  assert.equal(frame.fit,"contain");
  await shot("approach-"+width);
  assert.deepEqual(requestLanes(),[lane]);
  assert.equal(await js("document.querySelectorAll('[data-tarot-ending]').length"),0);
  await until(()=>sceneOf("vista"),"vista "+lane);
  const reveal=await videoSnapshot();
  const cue=5.9; assert(reveal.time>=cue&&reveal.time<=cue+.56,reveal.time);
  assert.equal(await js("document.querySelectorAll('[data-tarot-ending]').length"),1);
  if(width===1280)assert(await js("(()=>{const p=document.querySelector('[data-tarot-ending]');return p.getBoundingClientRect().width>=720&&parseFloat(getComputedStyle(p).fontSize)>=18})()"),"landscape ending copy wider and readable");
  const voice=await until(()=>js("window.qa.actual.find(x=>x.key==='tarot-doors')"),"chosen answer voice "+lane);
  const voiceId=40+names.indexOf(lane);
  assert.equal(voice.id,voiceId);
  assert.deepEqual(await js("window.qa.requests.filter(r=>r.id>=40).map(r=>r.id)"),[voiceId]);
  await wait(800); await shot("arrival-"+width);
  if(actual)await until(()=>js("!document.querySelector('video[data-tarot-video]')"),"hold ending still");
  assert(await click("nav button:last-child"));
  await until(()=>js("!!document.querySelector('.film-keepsake svg,.film-keepsake canvas,.film-keepsake img')"),"QR "+lane);
  assert((await js("document.querySelector('.film-world .film-art')?.style.backgroundImage")).includes(lane+".webp"));
  if(actual)assert(await js("(()=>{const i=new Image();i.src='/tarot-finale/"+lane+".webp';return i.decode().then(()=>i.naturalWidth>0)})()"));
  assert.deepEqual(requestLanes(),[lane]);
  console.log(width+"px "+lane+" full-bleed opening and cue "+reveal.time.toFixed(2)+"s, one muted clip, only selected ending, QR poster matched");
 }
 await enter(390);
 assert(await click("[data-door-lane=summit]"));
 assert(await click("nav .consultation-skip"));
 await until(()=>sceneOf("vista"),"early skip reveals selected vista");
 assert(!(await videoSnapshot()).lane,"an unfinished opening shot does not play beneath the answer");
 assert.equal(await js("document.querySelector('[data-tarot-vista]')!==null"),true);
 assert(await click("nav .consultation-skip"));
 await until(()=>js("!!document.querySelector('.film-keepsake svg,.film-keepsake canvas,.film-keepsake img')"),"early skip final QR");
 console.log("Early skip: selected still answer first, then QR");
 await enter(390,true);
 assert(await click("[data-door-lane=garden]"));
 await until(()=>sceneOf("vista"),"reduced still");
 assert.deepEqual(requestLanes(),[]);
 assert(!(await videoSnapshot()).lane);
 failing=true;
 await enter(390);
 assert(await click("[data-door-lane=lake]"));
 await until(()=>sceneOf("vista"),"missing video still");
 assert.deepEqual(requestLanes(),["lake"]);
 assert(!(await videoSnapshot()).lane);
 console.log("Reduced motion: no request; missing MP4: still fallback and ending");
}finally{socket?.close();browser.kill();await server.close();}
