import assert from "node:assert/strict";
import test from "node:test";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {newTarotReceipt,tarotLivePolicy,tarotReceiptLimits} from "../server/tarot-release.js";
const input={topic:"business",questionId:"launch",cards:[{id:"2-1",reversed:false},{id:"0-9",reversed:true},{id:"M5",reversed:false}]};
const setup=JSON.parse(await readFile(new URL("./fixtures/tarot-live-sol-synthetic.json",import.meta.url),"utf8"));
test("Tarot release scopes model policy and safety budget to new question receipts",()=>{
 const base={kind:"tarot",mode:"live",prepared:{curatedTarot:true,evidence:{questionId:"launch"}}};
 assert(newTarotReceipt({...base,sale:{tarotPolicyAtPayment:tarotLivePolicy}}));
 assert(newTarotReceipt({...base,rehearsal:true}));
 for(const variant of [{sale:{}},{kind:"premium",rehearsal:true},{mode:"demo",rehearsal:true},{rehearsal:true,enabled:false}])
  assert.equal(newTarotReceipt({...base,...variant}),false);
 assert.equal(tarotReceiptLimits({orderLimit:null,maxInput:64000,maxOutput:10500,attemptLimit:4},{paid:true}).orderLimit,null);
});
test("HTTP: Sol + targeted Astra, same receipt reused, opaque selected QR keeps only its detail", {timeout:25000},async()=>{
 const source=setup.data;
 const keys=["advance","refine","pause"];
 const content=(key)=>{
  if(keys.includes(key))return source.doors.find(x=>x.id===key);
  if(key==="summary")return {spoken:source.spoken.summary};
  const role=["past","present","direction"].indexOf(key);
  return {spoken:source.spoken[key],qr:source.qr[key],...(role>=0?source.evidence[role]:{})};
 };
 const calls=[],holder=await mkdtemp(join(tmpdir(),"fortune-tarot-rc-"));
 const mock=createServer(async(req,res)=>{
   let b="";for await(const c of req)b+=c;
   const x=JSON.parse(b),fields=Object.keys(x.text.format.schema.properties);
   calls.push({model:x.model,fields});
   const reply=Object.fromEntries(fields.map(k=>[k,content(k)]));
   if(x.model==="gpt-6.2-sol")reply.past={...reply.past,reversed:!reply.past.reversed};
   res.setHeader("Content-Type","application/json");
   res.end(JSON.stringify({status:"completed",model:x.model,output_text:JSON.stringify(reply),usage:{input_tokens:2000,output_tokens:1300}}));
 });
 const bind=server=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve(server.address().port)));
 const providerPort=await bind(mock),slot=createServer(),port=await bind(slot);await new Promise(resolve=>slot.close(resolve));
 const child=spawn(process.execPath,["server/server.js","--local-reports"],{env:{...process.env,RENDER:"",DATABASE_URL:"",
  RENDER_EXTERNAL_HOSTNAME:"",PORT:String(port),OPENAI_API_KEY:"synthetic",OPENAI_BASE_URL:"http://127.0.0.1:"+providerPort+"/v1",
  FORTUNE_TAROT_TEST_LIVE:"1",FORTUNE_LOCAL_DATA_DIR:holder,FORTUNE_OPERATIONS_FIXTURE:"0",FORTUNE_ENABLE_RESULT_CLEANUP:"0"},
  windowsHide:true,stdio:["ignore","pipe","pipe"]});
 let log="";child.stdout.on("data",x=>log+=x);child.stderr.on("data",x=>log+=x);
 const base="http://127.0.0.1:"+port;
 const payload={kind:"tarot",mode:"live",orderId:"TEST-K20261212340009",input};
 const post=body=>fetch(base+"/api/report",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
 try{
  for(let i=0;i<120;i++){try{if((await fetch(base+"/api/health")).ok)break;}catch{}if(i===119)throw Error(log);await delay(60);}
  assert.deepEqual(input.cards,setup.cards);
  const r=await post(payload);const data=await r.json();assert.equal(r.status,200,JSON.stringify(data)+" "+log);
  assert.equal(data.report.editorialVersion,"card-answers-v3-live");
  assert.deepEqual(calls.map(c=>c.model),["gpt-6.2-sol","gpt-6.3-astra"]);
  assert.deepEqual(calls[1].fields,["past"]);
  assert.equal(data.report.sections.find(x=>x.key==="present").body,source.spoken.present);
  const lookup=await (await post({...payload,input:undefined})).json();
  assert.equal(lookup.viewToken,data.viewToken);assert.deepEqual(lookup.tarotShareKeys,data.tarotShareKeys);assert.equal(calls.length,2);
  const url=base+"/api/public-result/"+data.viewToken;
  const common=await (await fetch(url)).json();
  assert.equal(common.report.sections.length,7);assert(!("tarotShareKeys" in common));assert(!("tarotEndings" in common.report));assert(!("usage" in common.report));
  for(const id of keys){
   const r=await fetch(url+"?tarotPath="+data.tarotShareKeys[id]);assert.equal(r.status,200);
   const q=await r.json();assert.equal(q.report.sections.length,8);assert.equal(q.report.sections.at(-1).body,data.report.tarotEndings.find(x=>x.id===id).qrBody);
   assert.equal(q.report.sections[0].body,data.report.sections[0].body);
  }
  for(const suffix of ["?tarotPath=advance","?tarotPath="+"a".repeat(48),"?tarotPath=a&tarotPath=b"])
   assert.equal((await fetch(url+suffix)).status,404);
 }finally{
  const end=new Promise(resolve=>child.once("exit",resolve));child.kill();await Promise.race([end,delay(2000)]);
  mock.closeAllConnections();await new Promise(resolve=>mock.close(resolve));
  await rm(holder,{recursive:true,force:true});
 }
});
