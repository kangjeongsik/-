import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {claimKioskOrder,clearKioskOrderIfOwned,readKioskOrder,checkKioskPayment} from "../src/kiosk-order.js";
import {requestReport,resumeReport} from "../src/report-request.js";
import {eligibleKeepsake,keepsakeSelection} from "../src/keepsake-offer-policy.js";
import {canTranslatePrivateReport,readSubtitleLines} from "../src/foreign-report-local.js";
const file=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
const order={id:"K1234567890123",proof:"a".repeat(64),kind:"premium",amount:5000};
const foreign={...order,id:"K1234567890124",proof:"b".repeat(64)};
test("same-receipt claim is lookup-only; stale or unknown storage cannot be overwritten",async t=>{
  let value=null, writes=0;
  const saved=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>value,setItem:(_,v)=>{writes++;value=v;},removeItem:()=>{value=null;}}});
  t.after(()=>saved?Object.defineProperty(globalThis,"localStorage",saved):delete globalThis.localStorage);
  let held=false;
  const locks={async request(name,options,fn){assert.equal(name,"fortune.pendingOrder.v1");assert.equal(options.ifAvailable,true);if(held)return fn(null);held=true;try{await Promise.resolve();return fn({name});}finally{held=false;}}};
  const claims=await Promise.all([claimKioskOrder(order,null,locks),claimKioskOrder(foreign,null,locks)]);
  assert.deepEqual(claims,[true,false]);assert.equal(writes,1);assert.deepEqual(readKioskOrder(),order);
  assert(await claimKioskOrder(order,order,null));assert.equal(writes,1);
  assert(!await claimKioskOrder(foreign,null,locks));assert(!await claimKioskOrder(foreign,order));assert(!await claimKioskOrder(order,foreign));assert.deepEqual(readKioskOrder(),order);assert.equal(writes,1);
  assert.deepEqual(await clearKioskOrderIfOwned(order,null),order);assert.equal(writes,1);
  assert.equal(await clearKioskOrderIfOwned(order,locks),null);assert(await claimKioskOrder(foreign,null,locks));assert.deepEqual(await clearKioskOrderIfOwned(order,locks),foreign);assert.equal(await clearKioskOrderIfOwned(foreign,locks),null);assert.equal(writes,2);
  value="{invalid";assert(!await claimKioskOrder(foreign,null,locks));assert.equal(value,"{invalid");assert.equal(writes,2);
  value=null;assert(!await claimKioskOrder(order,order));assert.equal(writes,2);
  await assert.rejects(claimKioskOrder(order,null,null),{message:"receipt_lock_unavailable"});assert.equal(writes,2);
});

test("real receipt final and partial report payload identity is enforced; never display other receipt",async t=>{
  const valid={id:order.id,type:order.kind,charts:[],cards:[],report:{mode:"ai",sections:[{key:"summary",title:"Summary",body:"Ready"}]}};
  const payload={kind:order.kind,mode:"live",orderId:order.id,reportProof:order.proof};
  let out={...valid,id:foreign.id};let requestBody=[];
  t.mock.method(globalThis,"fetch",async(_,opts)=>{requestBody.push(JSON.parse(opts.body));return Response.json(out)});
  await assert.rejects(requestReport("/report",payload),{message:"invalid_response"});
  out={...valid,id:undefined};await assert.rejects(requestReport("/report",payload),{message:"invalid_response"});
  out=valid;assert.deepEqual(await resumeReport("/report",{...payload,input:{dummy:true}},{checkFirst:true}),valid);
  assert.equal(requestBody.at(-1).input,undefined);
});
test("NDJSON mismatched paid partial is never displayed but correct final works",async t=>{
 const valid={id:order.id,type:order.kind,charts:[],cards:[],report:{mode:"ai",sections:[{key:"summary",title:"Summary",body:"Ready"}]}};
 const chapter={...valid,partial:true};const seen=[];
 t.mock.method(globalThis,"fetch",async()=>new Response([JSON.stringify({chapter:{...chapter,id:foreign.id}}),JSON.stringify({chapter}),JSON.stringify({result:valid}),""].join("\n"),{headers:{"Content-Type":"application/x-ndjson"}}));
 assert.deepEqual(await requestReport("/report",{kind:order.kind,orderId:order.id,mode:"live"},{onFirstChapter:c=>seen.push(c)}),valid);
 assert.deepEqual(seen,[chapter]);
});
test("payment status lookup and confirm use same receipt proof, never a second confirmation on recovery",async()=>{
 const calls=[];const send=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return Response.json({ok:true,status:"PAID",orderId:order.id,amount:order.amount})};
 assert.equal((await checkKioskPayment("",order,{recovering:false,send})).status,"PAID");
 assert.equal((await checkKioskPayment("",order,{recovering:true,send})).status,"PAID");
 assert.deepEqual(calls.map(c=>c.url),["/api/payment/confirm","/api/payment/status"]);
 assert.deepEqual(calls[0].body,calls[1].body);
 const src=await file("src/main.jsx");const h=src.slice(src.indexOf("async function approvePayment()"),src.indexOf("async function sendPhoto("));
 assert(h.indexOf("claimKioskOrder(order,recoverable)")<h.indexOf("checkKioskPayment(API,order"));
 assert.match(h,/await claimKioskOrder\(order,recoverable\);if\(paymentLock.current!==approval\)return;/u);
 assert.match(h,/const status=await fetch\("\/api\/rehearsal\/session"[\s\S]*?if\(paymentLock.current!==approval\)return;/u);
});
test("completed eligible premium/annual report opens QR without mandatory merchandise, preview stays disabled",async()=>{
 for(const type of ["premium","annual"]){assert(eligibleKeepsake({type,report:{mode:"ai"},viewToken:"a".repeat(48)}));assert.equal(keepsakeSelection(type,"modern","wealth").price,2000);}
 const annual=await file("src/annual-theater.jsx"),premium=await file("src/consultation-film.jsx"),preview=await file("src/keepsake-offer.jsx");
 assert.match(annual,/const showQr=closingComplete;/u);assert.match(premium,/const premiumQrActive=premiumEnd;/u);
 for(const src of [annual,premium]){assert.doesNotMatch(src,/showKeepsake|<KeepsakeOffer/u);assert.match(src,/<ReportQrCode/u);}
 assert.match(preview,/className="keepsake-buy" type="button" disabled/u);
});
test("new health diagnostic distinguishes legacy tariff, requested configuration and unconfigured Opus",async()=>{
 const src=await file("server/server.js");const start=src.indexOf("function healthOpusRoutes()"),end=src.indexOf('app.get("/api/health"',start);
 const config={premium:true,couple:true,annual:true,tarot:true,face:true};const ready={...config};const ctx={process:{env:{}},requiresOpusNewReceipt:()=>true,paidBillingPolicy:x=>x,paidBillingEnabled:()=>false,tarotLiveEnabled:true};
 for(const kind of Object.keys(config)){ctx[kind+"OpusRequested"]=()=>config[kind];ctx[kind+"OpusAtPayment"]=()=>ready[kind]?{}:null;ctx[kind+"OpusPolicy"]=kind+"-opus";}
 ctx.annualOpusStatus=()=>({paidModelConfigured:ready.annual});ctx.faceOpusConfigured=()=>ready.face;
 const run=vm.runInNewContext(src.slice(start,end)+"\nhealthOpusRoutes",ctx);
 const result=run();assert.equal(result.tarot.configuredPolicy,"tarot-opus");assert(Object.values(result).every(r=>r.configurationReady&&r.model==="claude-opus-5-6"));
 ready.tarot=false;assert.equal(run().tarot.configuredPolicy,null);assert.equal(run().tarot.configurationReady,false);
 config.face=false;assert.equal(run().face.model,null);assert.equal(run().face.required,true);
 assert.match(src,/tarotPolicy:tarotLiveEnabled\?tarotLivePolicy:null/u);
});
test("foreign long token stays bounded and retry is opt-in only on complete non-expired mobile",async()=>{
 for(const locale of ["en","ja","zh-CN"]){const text="A".repeat(501);const lines=readSubtitleLines(text,locale);assert(lines.every(x=>x.length<=170));assert.equal(lines.join(""),text);}
 const src=await file("src/foreign-report.jsx");assert.match(src,/const next=await handle\(result\);\s*if\(!localizedSections\(next,locale\).length\)throw Error/u);
 assert(canTranslatePrivateReport({mobile:true,result:{},expired:false,pending:false}));
 for(const props of [{mobile:false,result:{}},{mobile:true,result:null},{mobile:true,result:{partial:true}},{mobile:true,result:{},expired:true},{mobile:true,result:{},pending:true}])assert(!canTranslatePrivateReport(props));
});


test("server confirm serializes exact existing receipt and never calls provider for duplicates, conflict or new prelaunch",async()=>{
 const src=await file("server/server.js");
 const start=src.indexOf('app.post("/api/payment/confirm",'),end=src.indexOf('\n}));',start+1)+5;
 const routeSource=src.slice(start,end);
 let route,providerCalls=0,writes=0,chain=Promise.resolve();
 const sales=[{orderId:order.id,productKey:order.kind,amount:order.amount,reportProofHash:order.proof,provider:"synthetic"}];
 const ctx={app:{post(_,fn){route=fn}},asyncRoute:fn=>fn,localReports:false,publicPrelaunch:true,
 paymentFields:body=>body,proofHash:proof=>proof,readSettings:async()=>({}),
 withSalesLock(fn){const task=chain.then(()=>fn(sales,async()=>{writes++}));chain=task.catch(()=>{});return task;},
 confirmPayment(){providerCalls++;throw Error("unexpected provider")}};
 vm.runInNewContext(routeSource,ctx);
 const call=async fields=>{const q={body:fields};const s={statusCode:200,set(){},status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};await route(q,s);return s;};
 const good={orderId:order.id,productKey:order.kind,amount:order.amount,reportProof:order.proof};
 const [a,b]=await Promise.all([call(good),call(good)]);
 assert.equal(a.statusCode,200);assert.equal(b.statusCode,200);assert.equal(a.body.reused,true);assert.equal(b.body.reused,true);
 assert.equal((await call({...good,reportProof:foreign.proof})).statusCode,409);
 assert.equal((await call({...good,orderId:foreign.id})).statusCode,403);
 assert.equal(writes,0);assert.equal(providerCalls,0);assert.equal(sales.length,1);
});
test("definitive AI-not-ready refusal is distinguished from ambiguous transport failure",async()=>{
 const reply=(status,body)=>async()=>Response.json(body,{status});
 assert.equal((await checkKioskPayment("",order,{recovering:false,send:reply(503,{status:"AI_NOT_READY"})})).status,"REFUSED");
 assert.equal((await checkKioskPayment("",order,{recovering:false,send:reply(502,{status:"AI_NOT_READY"})})).status,"UNCONFIRMED");
 assert.equal((await checkKioskPayment("",order,{recovering:true,send:reply(503,{status:"AI_NOT_READY"})})).status,"UNCONFIRMED");
});
test("fresh PAID acknowledgement must name the exact receipt and amount",async()=>{
 const confirm=body=>checkKioskPayment("",order,{recovering:false,send:async()=>Response.json({ok:true,status:"PAID",...body})});
 assert.equal((await confirm({orderId:order.id,amount:order.amount})).status,"PAID");
 for(const body of [{},{orderId:foreign.id,amount:order.amount},{orderId:order.id,amount:1},{orderId:order.id,amount:String(order.amount)}])assert.equal((await confirm(body)).status,"UNCONFIRMED");
 const recovery=await checkKioskPayment("",order,{recovering:true,send:async()=>Response.json({status:"PAID"})});assert.equal(recovery.status,"PAID");
});
