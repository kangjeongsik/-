import assert from "node:assert/strict";
import {createServer} from "vite";
import {readFile,mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawn} from "node:child_process";
const root=join(process.env.USERPROFILE,"fortune-dec18-fixed-language-voice");
const locale=["en","ja","zh-CN"];
const kinds=["saju","tarot","couple","annual","premium"];
const scripts={"en":"Welcome to Fortune Gate. Take your time. The answer doesn't have to come all at once. Your first card points to something you've been putting off. Before you look for a new answer, ask yourself which decision you've already made but haven't said out loud. Take that thought with you. And if you'd like to revisit your reading, scan the QR code on the screen.","ja":"運命の扉へ、ようこそ。焦らなくても大丈夫ですよ。最初のカードには、ずっと後回しにしてきたことが表れています。新しい答えを探す前に、心の中ではもう決めているのに、まだ言葉にしていないことはないか、考えてみてください。あとから鑑定を読み返したいときは、画面の二次元コードを読み取ってくださいね。","zh-CN":"欢迎来到命运之门。慢慢来，不用急着找答案。第一张牌指向一件你一直放在一边的事。先别急着找新的答案，不妨问问自己：有没有一个决定，你心里早就有了，只是还没说出口？如果想回头再看这次解读，扫一下屏幕上的二维码就好。"};
const source=`
import React from "react";
import {createRoot} from "react-dom/client";
import ForeignReport from "/src/foreign-report.jsx";
import ForeignFixedNarration from "/src/foreign-fixed-narration.jsx";
import {fixedVoiceProfiles} from "/src/fixed-language-voice.mjs";
import {readSubtitleLines} from "/src/foreign-report-local.js";
const copy={en:["Opening","Take time.","Middle","Listen closely.","Closing","Keep this thought."],ja:["始まり","ゆっくり進みます。","途中","よく聞いてください。","終わり","心にとめてください。"],"zh-CN":["开场","慢慢来。","过程","请仔细听。","结束","记住这个想法。"]};
const words={start:"Start",ready:"Preparing",unavailable:"Failure"};
const scripts=${JSON.stringify(scripts)};
const qs=new URLSearchParams(location.search);
const locale=qs.get("l"),kind=qs.get("k"),real=kind==="real";
const chars=copy[locale],sections=[0,2,4].map(i=>({title:chars[i],body:chars[i+1]}));
const lines=real?[scripts[locale]]:sections.flatMap(x=>readSubtitleLines(x.title+(locale==="en"?". ":"。")+x.body,locale));
function wav(){
 const n=4000,b=new ArrayBuffer(44+n*2),d=new DataView(b);
 const s=(at,t)=>Array.from(t).forEach((c,i)=>d.setUint8(at+i,c.charCodeAt(0)));
 s(0,"RIFF");d.setUint32(4,36+n*2,true);s(8,"WAVE");s(12,"fmt ");d.setUint32(16,16,true);
 d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);
 d.setUint32(28,16000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);
 s(36,"data");d.setUint32(40,n*2,true);
 for(let i=500;i<n-200;i++)d.setInt16(44+i*2,Math.sin(i*.32)*6800,true);return b;
}
const voicePack=async({order,signal})=>{
 if(!real&&order===lines.length-1)await new Promise(resolve=>setTimeout(resolve,900));
 const bytes=real?await (await fetch("/voice/"+locale+".mp3",{signal})).arrayBuffer():wav();
 window.loaded++;
 return {order,locale,voice:fixedVoiceProfiles[locale].name,text:lines[order],bytes};
};
window.loaded=0;window.trace=[];window.last=null;window.expected=lines;window.done=false;
const mount=document.getElementById("root");
const read=()=>{const c=mount.querySelector("[data-cue]");const n=c?.getAttribute("data-cue")??null;
 if(n!==null&&n!==window.last)window.trace.push({n:Number(n),text:c.textContent,loaded:window.loaded});
 window.last=n;};
new MutationObserver(read).observe(mount,{subtree:true,childList:true,attributes:true,characterData:true});
const v=real?React.createElement(ForeignFixedNarration,{numberedLines:[{text:lines[0]}],locale,voicePack,words,onComplete:()=>{window.done=true;}}):React.createElement(ForeignReport,{
 result:{id:kind,type:kind,viewToken:"ab".repeat(24),reportLocale:locale,localized:{sections}},locale,voicePack
});
createRoot(mount).render(v);
`;
const server=await createServer({server:{host:"127.0.0.1",port:0,hmr:false},plugins:[{name:"test-fixed-voice",
 resolveId(id){if(id==="/fgtest.mjs")return id;},load(id){if(id==="/fgtest.mjs")return source;},
 configureServer(s){s.middlewares.use(async(q,r,next)=>{
  const mp3=q.url.match(/^\/voice\/(en|ja|zh-CN)\.mp3$/);
  if(mp3){r.setHeader("content-type","audio/mpeg");r.end(await readFile(join(root,mp3[1]+".mp3")));return;}
  if(q.url.startsWith("/fgtest?")){r.setHeader("content-type","text/html");r.end('<!DOCTYPE html><meta charset="utf-8"><main id="root"></main><script type="module" src="/fgtest.mjs"></script>');return;}
  if(q.url==="/api/settings"){r.setHeader("content-type","application/json");r.end('{"shareOrigin":"https://example.com"}');return;}
  next();
 });}
}]});
await server.listen();const origin=server.resolvedUrls.local[0];
const edge=join(process.env["ProgramFiles(x86)"],"Microsoft/Edge/Application/msedge.exe");
const profile=await mkdtemp(join(tmpdir(),"fg-fixed-edge-"));
const engine=spawn(edge,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--no-first-run","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,ms=12000){for(let t=Date.now();Date.now()-t<ms;){const v=await fn();if(v)return v;await sleep(70);}throw Error("wait timed out");}
let base;const ws=[];
try{
 const p=(await wait(()=>readFile(join(profile,"DevToolsActivePort"),"utf8").catch(()=>null))).split(/\r?\n/)[0];base="http://127.0.0.1:"+p;
 async function page(){
  const t=await (await fetch(base+"/json/new?about:blank",{method:"PUT"})).json();
  const w=new WebSocket(t.webSocketDebuggerUrl);ws.push(w);
  await new Promise((r,j)=>{w.onopen=r;w.onerror=j});let n=0;const jobs=new Map();
  w.onmessage=e=>{const z=JSON.parse(e.data);if(jobs.has(z.id)){jobs.get(z.id)(z);jobs.delete(z.id);}};
  const cdp=(method,params={})=>new Promise((r,j)=>{const id=++n;const tm=setTimeout(()=>{jobs.delete(id);j(Error(method+" timeout"));},20000);jobs.set(id,z=>{clearTimeout(tm);z.error?j(Error(z.error.message)):r(z.result);});w.send(JSON.stringify({id,method,params}));});
  async function e(expression){const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||expression);return r.result.value;}
  return {cdp,e,close(){w.close();return fetch(base+"/json/close/"+t.id).catch(()=>{});}};
 }
 const reused=await page();
 async function run(l,k,rep){
  const t=reused;try{
   const u=new URL("fgtest?l="+encodeURIComponent(l)+"&k="+k+"&rep="+rep,origin).href; await t.cdp("Page.navigate",{url:u}); await wait(()=>t.e("location.href==="+JSON.stringify(u)+" && document.readyState===\"complete\""));
   await wait(()=>t.e("Boolean(document.querySelector('[data-fixed-foreign-voice] button'))"));
   assert.equal(await t.e("Boolean(document.querySelector('[data-cue]'))"),false);
   await t.e("document.querySelector('[data-fixed-foreign-voice] button').click()");
   await wait(()=>t.e("['failed','done'].includes(document.querySelector('[data-fixed-foreign-voice]')?.dataset.fixedForeignVoice)"),k==="real"?36000:12000);
   const {state,trace,expected}=await t.e("({state:document.querySelector('[data-fixed-foreign-voice]').dataset.fixedForeignVoice,trace:window.trace,expected:window.expected})");
   assert.equal(state,"done",l+" "+k);assert.deepEqual(trace.map(x=>x.n),expected.map((_,i)=>i));assert.deepEqual(trace.map(x=>x.text),expected);assert.ok(trace.every(x=>x.loaded===expected.length));
   assert.equal(await t.e("Boolean(document.querySelector('[data-cue]'))"),false);
   console.log(l,k,rep,"PASS",expected.length);
  }finally{}
 }
 if(process.argv[3])await run(process.argv[2],"real",Number(process.argv[3])); else for(let i=1;i<=3;i++)for(const l of locale.filter(l=>l===process.argv[2]))await run(l,"real",i);
}finally{for(const w of ws)try{w.close()}catch{}engine.kill();await server.close();}
