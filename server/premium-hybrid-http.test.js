import assert from "node:assert/strict";
import {test} from "node:test";
import {spawn} from "node:child_process";
import {mkdtemp,rm,realpath} from "node:fs/promises";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import http from "node:http";
import {setTimeout as delay} from "node:timers/promises";
import {prepareReport} from "./report.js";
import {consultationScenes} from "../src/consultation-scenes.js";
import {usePremiumHybrid,premiumHybridPolicy} from "./model-policy.js";

const receipt={orderId:"TEST-K20261212345123",kind:"premium",mode:"live",reportDate:"2026-12-12"};
const input={person:{birth:"1990-10-08",time:"11:35",calendar:"solar",gender:"female"}};
const year=prepareReport("premium",input,receipt.reportDate).evidence.timing.years[0].year;
const body=(key,n)=>Array.from({length:32},(_,i)=>key+" "+i+"번째 선택에서는 불편한 점과 바꿔 볼 행동을 따로 알아보세요! ").join("").slice(0,n);
const bind=server=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve(server.address().port)));
const later=()=>{let done;const promise=new Promise(resolve=>done=resolve);return {promise,done};};

test("only new Premium receipts adopt hybrid; existing receipts keep pinned processing",()=>{
 const base={kind:"premium",mode:"live",compact:true};
 assert.equal(usePremiumHybrid({...base,sale:{premiumPolicyAtPayment:premiumHybridPolicy}}),true);
 assert.equal(usePremiumHybrid({...base,sale:{reportModelAtPayment:"gpt-6.3-astra"}}),false);
 assert.equal(usePremiumHybrid({...base,rehearsal:true,saved:{draftVersion:19}}),false);
 assert.equal(usePremiumHybrid({...base,rehearsal:true,saved:{draftVersion:20,premiumPolicy:premiumHybridPolicy}}),true);
 assert.equal(usePremiumHybrid({...base,kind:"annual",rehearsal:true}),false);
});

test("same receipt reconnects during real server normal flow; one Astra repair and one QR result", {timeout:30000}, async()=>{
 const parent=await realpath(tmpdir());
 const directory=await realpath(await mkdtemp(join(parent,"fortune-hybrid-")));
 assert.equal(dirname(directory),parent);
 const caught=later(),gate=later(),calls=[];
 const mock=http.createServer(async(q,s)=>{
   let request=""; for await(const chunk of q)request+=chunk;
   const req=JSON.parse(request), props=req.text.format.schema.properties.sections.properties;
   const keys=Object.keys(props);calls.push({model:req.model,keys});
   if(req.model==="gpt-6.3-astra"){caught.done();await gate.promise;}
   const sections=Object.fromEntries(Object.entries(props).map(([key,field])=>{
     const slots=Object.keys(field.properties.highlights?.properties??{});
     return [key,{headline:(key==="annual"&&req.model==="gpt-6.2-sol"?(year+1)+"년 · ":"")+key+" 먼저 확인할 일이 있어요.",
       body:["summary","blessings","past"].includes(key)?[1,2,3].map(n=>body(key+"_"+n,142)).join("\n\n"):body(key,slots.length?220:430),
       ...(slots.length?{highlights:Object.fromEntries(slots.map(slot=>[slot,{
         headline:slot+"에서 살필 변화입니다.",body:body(slot,key==="decade"?305:165),
         ...(key==="monthly"?{focus:"준비"}:{})
       }]))}:{})}];
   }));
   s.setHeader("content-type","application/json");
   s.end(JSON.stringify({model:req.model,status:"completed",output_text:JSON.stringify({sections}),
    usage:{input_tokens:1000,output_tokens:700}}));
 });
 const backendPort=await bind(mock);
 const temp=http.createServer();const port=await bind(temp);await new Promise(resolve=>temp.close(resolve));
 const child=spawn(process.execPath,["server/server.js","--local-reports"],{env:{...process.env,
  PORT:String(port),DATABASE_URL:"",RENDER:"",RENDER_EXTERNAL_HOSTNAME:"",FORTUNE_LOCAL_DATA_DIR:directory,
  FORTUNE_OPERATIONS_FIXTURE:"0",FORTUNE_ENABLE_RESULT_CLEANUP:"0",OPENAI_API_KEY:"synthetic-mock",OPENAI_BASE_URL:"http://127.0.0.1:"+backendPort+"/v1"},
  stdio:["ignore","pipe","pipe"],windowsHide:true});
 let log=""; child.stdout.on("data",v=>log+=v); child.stderr.on("data",v=>log+=v);
 const base="http://127.0.0.1:"+port,post=(p,signal)=>fetch(base+"/api/report",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(p),signal});
 try{
   for(let i=0;;i++){try{if((await fetch(base+"/api/health")).ok)break;}catch{}if(i===80)throw Error(log);await delay(50);}
   const ctl=new AbortController();
   const initial=await post({...receipt,input,progressive:true},ctl.signal);
   assert.equal(initial.status,200,log);
   const reader=initial.body.pipeThrough(new TextDecoderStream()).getReader();
   let partials=[],buf="";
   while(partials.length<2){
     const chunk=await reader.read();assert.equal(chunk.done,false,log);buf+=chunk.value;
     const lines=buf.split("\n");buf=lines.pop();
     for(const line of lines.filter(Boolean)){const parsed=JSON.parse(line);if(parsed.chapter)partials.push(parsed.chapter);else throw Error(JSON.stringify(parsed)+" "+log);}
   }
   await Promise.race([caught.promise,delay(4000).then(()=>{throw Error(log);})]);
   assert.deepEqual(partials.map(p=>p.report.sections.length),[5,9]);
   ctl.abort();
   const collision=await Promise.all([post({...receipt,input}),post(receipt)]);
   for(const response of collision){
     assert.equal(response.status,409); assert.equal((await response.json()).code,"reading_in_progress");
   }
   gate.done();
   let completed;
   for(let tries=0;tries<80;tries++){
     const lookup=await post(receipt);
     if(lookup.ok){completed=await lookup.json();break;}
     assert.equal(lookup.status,409,log);
     await delay(60);
   }
   assert.ok(completed,log);
   assert.equal(completed.report.usage.modelPolicy,premiumHybridPolicy);
   assert.equal(completed.report.usage.astraRescues,1);
   assert.equal(completed.report.sections.length,12);
   assert.equal(Object.keys(completed.report.timingNotes).length,10);
   assert.deepEqual(partials[1].report.sections,completed.report.sections.filter(s=>partials[1].report.sections.some(p=>p.key===s.key)));
   assert.equal(completed.viewToken,partials[0].viewToken??partials[1].viewToken);
   assert.equal(consultationScenes(completed,"career").at(-1).key,"final");
   const qr=await fetch(base+"/api/public-result/"+completed.viewToken);
   assert.equal(qr.status,200);
   const publicCopy=await qr.json();
   assert.equal(publicCopy.report.sections.length,12);
   assert.equal(Object.keys(publicCopy.report.timingNotes).length,10);
   assert.equal(publicCopy.report.usage,undefined);
   assert.equal((await (await post({...receipt,input})).json()).viewToken,completed.viewToken);
   assert.equal(calls.length,5);
   assert.deepEqual(calls.filter(c=>c.model==="gpt-6.3-astra").map(c=>c.keys),[["annual"]]);
 }finally{
   gate.done();
   const closed=new Promise(resolve=>child.once("exit",resolve));child.kill();await Promise.race([closed,delay(1500)]);
   mock.closeAllConnections();await new Promise(resolve=>mock.close(resolve));
   await rm(directory,{recursive:true,force:true});
 }
});
