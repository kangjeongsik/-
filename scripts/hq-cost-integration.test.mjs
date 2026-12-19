import assert from "node:assert/strict";
import test from "node:test";
import {createHash} from "node:crypto";
import {createServer as tcp} from "node:net";
import {mkdtemp,writeFile,readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {spawn} from "node:child_process";
import {setTimeout as delay} from "node:timers/promises";
import {build as bundle} from "esbuild";
import {pathToFileURL} from "node:url";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createBomisoriVoice} from "../server/bomisori-voice.js";
import {createFxStore,fxSelection,refreshDailyFx,recordProviderVoice} from "../server/hq-cost-fx.mjs";
import {beginTestTransaction,finishTestTransaction,noteTestProviderVoice,testTransactions,noteTestVoice} from "../server/rehearsal-transactions.js";
const hash=s=>createHash("sha256").update(s).digest("hex");
const fixtureVoice={scene:hash("known"),characters:500,provider:"ElevenLabs",model:"eleven_v4"};
const rate={source:"bok-ecos",date:"2026-12-18",rate:1300};
const ecb={source:"ecb-eur-cross",purpose:"prospective_internal_estimate_only",publicationDate:"2026-12-18",checkedAt:"2026-12-19T11:00:00.000Z",refKrwPerUsd:1345.04858};
const result={type:"saju",report:{mode:"ai",sections:[],overview:{hook:"Test narration only."}}};
const testOrder={key:"rehearsal:fixture:TEST-K000000000001",receipt:"TEST-K000000000001",productKey:"premium",device:{key:"private-browser",label:"pc1-test"},price:5000,now:Date.now()};
test("durable daily claim and latest official quote survive scheduler restart; manual override retained",async()=>{
 let persisted={};const storage={read:async()=>persisted,change:async work=>{const data=structuredClone(persisted);await work(data);persisted=data;}};
 let fetches=0;let service=createFxStore(storage);
 const payload={StatisticSearch:{row:[{STAT_CODE:"731Y001",ITEM_CODE1:"0000001",TIME:"20261218",UNIT_NAME:"원",DATA_VALUE:"1300"}]}};
 const fetcher=async()=>{fetches++;return Response.json(payload);},now=new Date("2026-12-19T11:00:00Z");
 assert.equal((await refreshDailyFx({store:service,apiKey:"",fetcher,now})).state,"not_configured");
 assert.equal((await refreshDailyFx({store:service,apiKey:"sample",fetcher,now})).state,"previous_official_day");
 service=createFxStore(storage);
 assert.equal((await refreshDailyFx({store:service,apiKey:"sample",fetcher,now})).state,"already_ran");
 assert.equal(fetches,1);assert.equal(fxSelection(await service.read(),{}, {enabled:true,now}).rate,1300);
 const existing={exchangeRate:1400};
 assert.equal(fxSelection(await service.read(),existing,{enabled:true,now}).rate,1400);
 assert.deepEqual(existing,{exchangeRate:1400});
 assert.equal(fxSelection(await service.read(),{}, {enabled:false,now}).rate,null);
});
test("real Bomi service callback only on provider success, once despite concurrent/cached reads",async()=>{
 const ledger={},audit=[];let calls=0;const order="rehearsal:fixture";
 const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:"synthetic-only"},transaction:async work=>work(ledger),
  synthesize:async()=>{calls++;return Buffer.alloc(700,1);},onProviderAudio:(receipt,event)=>audit.push([receipt,event])});
 const cue=hash(result.report.overview.hook),until=Date.now()+30000;
 await Promise.all([service.get(order,result,cue,until),service.get(order,result,cue,until)]);
 await service.get(order,result,cue,until);await Promise.resolve();
 assert.equal(calls,1);assert.equal(audit.length,1);assert.equal(audit[0][0],order);
 assert.deepEqual(audit[0][1],{provider:"ElevenLabs",model:"eleven_v4",scene:cue,characters:result.report.overview.hook.length});
 assert.equal(JSON.stringify(audit).includes(result.report.overview.hook),false);
 const failed=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:"synthetic"},transaction:async work=>work({}),
  synthesize:async()=>{throw Error("supplier");},onProviderAudio:()=>assert.fail("failed provider not audited")});
 await assert.rejects(failed.get("another",result,cue,until));
});
test("receipt and Bomi snapshot never revalue and incomplete estimates never fake zero",()=>{
 const ledger={};
 const id=beginTestTransaction(ledger,{...testOrder,exchangeRate:1300,fxSnapshot:rate});
 beginTestTransaction(ledger,{...testOrder,exchangeRate:1500,fxSnapshot:{...rate,rate:1500}});
 finishTestTransaction(ledger,id,{complete:true,estimatedUsd:.25});
 noteTestVoice(ledger,testOrder.key);
 assert.equal(noteTestProviderVoice(ledger,testOrder.key,fixtureVoice),true);
 assert.equal(noteTestProviderVoice(ledger,testOrder.key,fixtureVoice),false);
 const [p]=testTransactions(ledger);
 assert.equal(p.estimatedCostKrw,325);assert.equal(p.estimatedVoiceCostKrw,52);assert.equal(p.chargedKrw,0);assert.equal(p.fxRateDate,rate.date);
 const legacy={};const q=beginTestTransaction(legacy,{...testOrder,exchangeRate:null});finishTestTransaction(legacy,q,{complete:true,estimatedUsd:.3});
 noteTestVoice(legacy,testOrder.key);const [r]=testTransactions(legacy);
 assert.equal(r.estimatedCostKrw,null);assert.equal(r.estimatedVoiceCostKrw,null);assert.equal(r.hasUnconfirmedCost,true);
});
test("real HQ HTTP overview and actual React components show KRW splits, protect scope and keep manual setting unchanged",{timeout:45000},async()=>{
 const dir=await mkdtemp(resolve("qa-tmp","ops-"));
 const slot=tcp();const port=await new Promise(r=>slot.listen(0,"127.0.0.1",()=>r(slot.address().port)));await new Promise(r=>slot.close(r));
 const operators={qa:{role:"hq",token:"mock-hq-only-".repeat(4)},other:{role:"owner",storeId:"default",token:"mock-owner-only-".repeat(4)}};
 const h={provider:"fixture",amount:5000,productKey:"premium",orderId:"K000000000001",createdAt:new Date().toISOString(),settlement:{type:"direct",exchangeRate:1300}};
 const sales=[{...h,reportAttempts:[{aiKrw:325,usage:{estimatedUsd:.25}}],providerInvoice:{amountUsd:.5}},
   {...h,orderId:"K000000000002",settlement:{type:"direct",exchangeRate:1600},reportAttempts:[{aiKrw:480,usage:{estimatedUsd:.3}}],
    providerInvoice:{amountUsd:.5,fxSnapshot:{rate:1300}}}];
 recordProviderVoice(sales[0],fixtureVoice);
 const estimateOnly={...h,orderId:"K000000000003",settlement:{type:"direct",exchangeRate:null},ecbEstimateFx:ecb,reportAttempts:[{aiKrw:null,usage:{estimatedUsd:.2}}],providerInvoice:{amountUsd:1}};
 recordProviderVoice(estimateOnly,fixtureVoice);sales.push(estimateOnly);
 const rehearsal={},id=beginTestTransaction(rehearsal,{...testOrder,exchangeRate:1300,fxSnapshot:rate});
 finishTestTransaction(rehearsal,id,{complete:true,estimatedUsd:.25});noteTestProviderVoice(rehearsal,testOrder.key,fixtureVoice);
 const second=beginTestTransaction(rehearsal,{...testOrder,key:testOrder.key+"-other",receipt:"TEST-K000000000002",exchangeRate:null});finishTestTransaction(rehearsal,second,{complete:true,estimatedUsd:.2});
 const third=beginTestTransaction(rehearsal,{...testOrder,key:testOrder.key+"-ecb",receipt:"TEST-K000000000003",exchangeRate:null,ecbEstimateFx:ecb});
 finishTestTransaction(rehearsal,third,{complete:true,estimatedUsd:.2});noteTestProviderVoice(rehearsal,testOrder.key+"-ecb",fixtureVoice);
 const settings=JSON.stringify({exchangeRate:1500});
 await Promise.all([writeFile(join(dir,"sales.json"),JSON.stringify(sales)),writeFile(join(dir,"rehearsalAiBudget.json"),JSON.stringify(rehearsal)),writeFile(join(dir,"settings.json"),settings),writeFile(join(dir,"costFxEcos.json"),JSON.stringify({lastGood:rate}))]);
 const env={...process.env,PORT:String(port),FORTUNE_OPERATORS_JSON:JSON.stringify(operators),FORTUNE_OPERATIONS_FIXTURE:"1",FORTUNE_LOCAL_DATA_DIR:dir,
  RENDER:"",DATABASE_URL:"",OPENAI_API_KEY:"",ELEVENLABS_API_KEY:"",FORTUNE_ECOS_FX:"1",FORTUNE_ECOS_API_KEY:"",FORTUNE_SHARE_LISTEN:"0"};
 const app=spawn(process.execPath,[resolve("server/server.js"),"--local-reports"],{env,cwd:process.cwd(),windowsHide:true,stdio:["ignore","pipe","pipe"]});
 let log="";app.stderr.on("data",buf=>log+=buf);const base="http://127.0.0.1:"+port;
 try{
  let ready=false;for(let i=0;i<220;i++){try{if((await fetch(base+"/api/health",{signal:AbortSignal.timeout(150)})).ok){ready=true;break}}catch{} if(app.exitCode!==null)break;await delay(40);}
  assert.ok(ready,log);
  const post=credential=>fetch(base+"/api/operations/overview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential})});
  assert.equal((await post()).status,401);
  const response=await post(operators.qa.token);assert.equal(response.status,200,log);
  const data=await response.json();assert.equal(data.costFx.state,"manual");assert.equal(data.costFx.autoEnabled,false);
  assert.equal(data.productCosts.premium.knownAiKrw,805);assert.equal(data.productCosts.premium.voiceKrw,52);
  assert.equal(data.productCosts.premium.billedKrw,650);assert.equal(data.productCosts.premium.billedKrwOrders,1);
  assert.deepEqual(data.ecbReference,{enabled:false});
  assert.equal(data.productCosts.premium.ecbAnalysisKrw,269);assert.equal(data.productCosts.premium.ecbVoiceKrw,54);
  const example=data.testTransactions.find(r=>r.id==="TEST-K000000000003");
  assert.equal(example.estimatedCostKrw,null);assert.equal(example.estimatedVoiceCostKrw,null);
  assert.deepEqual(example.ecbReference,{analysisKrw:269,voiceKrw:54,publicationDate:"2026-12-18"});
  assert.equal(data.testTransactions.length,3);assert.equal(data.testTransactions.find(r=>r.id===testOrder.receipt).estimatedVoiceCostKrw,52);
  const owner=await (await post(operators.other.token)).json();assert.equal(owner.ecbReference,undefined);assert.equal(owner.costFx,undefined);assert.equal(owner.productCosts,undefined);
  assert.equal(await readFile(join(dir,"settings.json"),"utf8"),settings);
  assert.equal((await fetch(base+"/api/settings")).status,200);
  const viewFile=join(dir,"render-view.mjs");
  await bundle({stdin:{contents:'export {Costs} from "./src/operations.jsx"; export {TestTransactionHistory} from "./src/test-transaction-history.jsx";',resolveDir:process.cwd()},bundle:true,platform:"node",format:"esm",packages:"external",outfile:viewFile,loader:{".css":"empty"},define:{"import.meta.env.DEV":"false"}});
  const {Costs,TestTransactionHistory}=await import(pathToFileURL(viewFile).href);
  const liveLabel={enabled:true,sourceLink:"https://www.ecb.europa.eu/",schedule:"20:00",publicationDate:"2026-12-18",nextCheckAt:"2026-12-19T11:00:00.000Z",activeForNewEstimates:true};
  const ops=renderToStaticMarkup(React.createElement(Costs,{data:{...data,ecbReference:liveLabel},busy:false}));
  const history=renderToStaticMarkup(React.createElement(TestTransactionHistory,{transactions:data.testTransactions}));
  for(const s of ["805원","52원","650원","수동 환율 적용","269원","54원","현재 한국환율 아님","오후 8:00"])assert(ops.includes(s),s);
  for(const s of ["325원","52원","2026-12-18","확인 대기","269원","54원","정산 제외"])assert(history.includes(s),s);
  assert.equal(/\$0\./u.test(ops+history),false);
 }finally{if(app.exitCode===null){const end=new Promise(r=>app.once("exit",r));app.kill();await Promise.race([end,delay(1500)]);}}
});
