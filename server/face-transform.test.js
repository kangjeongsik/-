import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import {createHash} from "node:crypto";
import {once} from "node:events";
import {seoulDay} from "../src/kiosk-review.js";
import {staffFaceTransformConfig} from "./staff-face-transform-config.js";
import {makeFaceTransform} from "./face-transform.js";
import {captureBytes,editConfig,editModel,editPortrait,editPrompt} from "./face-transform-provider.js";

const hash=v=>createHash("sha256").update(v).digest("hex");
const jpeg=(h,w,fill=1)=>"data:image/jpeg;base64,"+Buffer.from([
  255,216,255,226,0,6,65,66,67,68,255,192,0,8,8,h>>8,h&255,w>>8,w&255,1,255,218,0,2,
  ...Array(320).fill(fill),255,217]).toString("base64");
const photo=jpeg(500,500),image=jpeg(1536,1024),orderId="K1234567890",reportProof="b".repeat(64),
  viewToken="a".repeat(48),session="f".repeat(48);
const auth={orderId,reportProof},body={...auth,photo,style:"idol",adultSelf:true,editConsent:true};
const config={ceiling:400000,daily:1200000,key:"synthetic"};
test("unsupported credentials, mode, model, missing or unsafe limits disable the feature",()=>{
  const env={OPENAI_API_KEY:"synthetic",FORTUNE_FACE_EDIT_MODE:"rehearsal",FORTUNE_FACE_EDIT_VERIFIED_MODEL:editModel,
    FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.40",FORTUNE_FACE_EDIT_DAILY_USD:"1.20"};
  assert.deepEqual(editConfig(env,true),{...config,daily:null});
  assert.equal(editConfig(env,false),null);
  for(const key of Object.keys(env).filter(k=>k!=="FORTUNE_FACE_EDIT_DAILY_USD"))assert.equal(editConfig({...env,[key]:""},true),null);
  for(const daily of ["","6"]) {
    assert.equal(editConfig({...env,FORTUNE_FACE_EDIT_DAILY_USD:daily},true)?.daily,null);
    assert.equal(editConfig({...env,FORTUNE_FACE_EDIT_MODE:"paid",FORTUNE_FACE_EDIT_DAILY_USD:daily},false),null);
  }
  assert.equal(editConfig({...env,FORTUNE_FACE_EDIT_VERIFIED_MODEL:"unknown"},true),null);
});
test("four distinct edits use exactly one metadata-stripped capture; no source passthrough",async()=>{
  const prompts=new Set();
  for(const style of ["young","older","idol","feminine"]){
    const op=await editPortrait({style,config,bytes:captureBytes(photo),call:async(url,options)=>{
      assert.equal(url,"https://api.openai.com/v1/images/edits");
      assert.equal(options.redirect,"error");
      const data=options.body;
      assert.equal(data.get("n"),"1");assert.equal(data.getAll("image").length,1);
      assert.equal(data.get("model"),editModel);prompts.add(data.get("prompt"));
      assert.ok(!Buffer.from(await data.get("image").arrayBuffer()).includes("ABCD"));
      return Response.json({data:[{b64_json:image.split(",")[1]}],usage:{input_tokens:1000,output_tokens:5000}});
    }});
    assert.equal(op.image,image);assert.ok(op.estimate<config.ceiling);
  }
  assert.equal(prompts.size,4);assert.equal(editPrompt("constructor"),null);
  await assert.rejects(editPortrait({style:"idol",config,bytes:captureBytes(photo),
    call:async()=>Response.json({data:[{b64_json:photo.split(",")[1]}]})}));
});
async function fixture(t,opts={}){
  let now=Date.now(),calls=0;
  const trial=!!opts.trial;
  const sales=[{orderId,reportProofHash:hash(reportProof),amount:5000,provider:"terminal",productKey:"face"}];
  const state=opts.state??{};
  const api=makeFaceTransform({active:()=>true,config,trial,now:()=>now,origin:q=>q.get("origin")==="https://kiosk.test",
    menu:async()=>true,session:q=>q.get("cookie")==="active"?session:null,sales:async()=>sales,settings:async()=>({salesEnabled:true}),
    policy:(_cfg,_kind,id)=>({orderId:id,orderLimit:1500000,attemptLimit:4}),transaction:async work=>work(state),
    ledger:async()=>state,edit:async args=>{calls++;return opts.run?opts.run(args):{image,estimate:100000};},...opts});
  const id=trial?"rehearsal:"+hash(session)+":TEST-"+orderId:orderId;
  for(const age of ["neutral","teen","child",undefined])assert.equal(api.stamp(id,photo,age),null);
  const admit=(key=id)=>api.remember(key,api.stamp(key,photo,"adult",opts.staffScoped===true),{type:"face",viewToken,staffFaceContinuing:opts.staffMarker,report:{mode:"ai"},expiresAt:new Date(now+(trial?1800000:172800000)).toISOString()},{ownerFace:opts.ownerMarker===true});
  admit();
  const app=express();app.use("/api/face-transform",api.router);
  const server=app.listen(0,"127.0.0.1");t.after(()=>{server.closeAllConnections();server.close();});await once(server,"listening");
  const request=async(path="",data=body,headers={})=>{
    const res=await fetch("http://127.0.0.1:"+server.address().port+"/api/face-transform"+path,{
      method:path==="/status"?"GET":"POST",body:path==="/status"?undefined:JSON.stringify(data),
      headers:{"content-type":"application/json",origin:"https://kiosk.test",...headers}});
    assert.equal(res.headers.get("cache-control"),"private, no-store");
    assert.ok(!res.headers.get("access-control-allow-origin"));
    return {status:res.status,...await res.json()};
  };
  return {request,calls:()=>calls,advance:n=>now+=n,sales,state,admit};
}
test("disallow changed capture, wrong content, age unknown, absent consent, cross-origin, closed and mock receipts",async t=>{
  const {request,sales,calls}=await fixture(t);
  for(const patch of [{adultSelf:undefined},{adultSelf:false},{editConsent:false},{photo:jpeg(500,500,2)},
    {reportProof:"f".repeat(64)},{prompt:"other"},{style:"other"},{photo:"https://kiosk.test"}])
    assert.ok((await request("",{...body,...patch})).status>=400);
  assert.equal((await request("",body,{origin:"https://other.test"})).status,403);
  for(const patch of [{provider:"mock"},{productKey:"premium"},{refund:{}},{cancellation:{}}]){
    const saved={...sales[0]};Object.assign(sales[0],patch);assert.equal((await request()).status,403);sales[0]=saved;
  }
  assert.equal(calls(),0);
});
test("single use even across parallel requests and restart; consented QR expires and is bound to result",async t=>{
  const f=await fixture(t);
  assert.ok((await f.request("/status")).enabled);
  const replies=await Promise.all([f.request(),f.request()]);
  assert.ok(replies.some(x=>x.image===image));assert.equal(f.calls(),1);
  assert.equal((await f.request("",{...body,style:"older"})).status,409);
  assert.equal((await f.request("/share",auth)).status,403);
  const {shareKey}=await f.request("/share",{...auth,shareConsent:true});
  assert.match(shareKey,/^[0-9a-f]{64}$/u);
  await f.request("/discard",auth);
  assert.equal((await f.request("/poster",{shareKey,viewToken:"c".repeat(48)})).status,404);
  const poster=()=>f.request("/poster",{shareKey,viewToken});
  assert.equal((await poster()).image,image);assert.equal((await poster()).image,image);
  assert.ok(!JSON.stringify(f.state).includes("base64"));assert.ok(!JSON.stringify(f.state).includes(shareKey));
  f.advance(86400000);assert.equal((await poster()).status,404);
  const another=await fixture(t,{state:f.state});assert.notEqual((await another.request()).status,200);
  assert.equal(another.calls(),0);
});
test("rehearsal requires active session, matching captured result, no proof; TTL at most report lifetime",async t=>{
  const f=await fixture(t,{trial:true}),headers={cookie:"active"};
  const data={...body,orderId:"TEST-"+orderId,reportProof:undefined};
  assert.equal((await f.request("/status")).enabled,false);
  assert.equal((await f.request("/status")).reason,"session");
  assert.equal((await f.request("",data)).status,403);
  assert.equal((await f.request("",data,headers)).image,image);
  const {shareKey}=await f.request("/share",{orderId:data.orderId,shareConsent:true},headers);
  assert.equal((await f.request("/poster",{shareKey,viewToken})).image,image);
  f.advance(1800000);assert.equal((await f.request("/poster",{shareKey,viewToken})).status,404);
});
test("no edit without credentials, under frozen budget, after cancellation or 5 min",async t=>{
  for(const opts of [{config:null},{state:{frozen:true}},{state:{faceEditFrozen:true}},{config:{...config,daily:1}}]){
    const f=await fixture(t,opts);assert.equal((await f.request("/status")).enabled,false);
    assert.ok((await f.request()).status>=400);assert.equal(f.calls(),0);
  }
  const f=await fixture(t);await f.request();f.advance(300001);
  assert.equal((await f.request("/share",{...auth,shareConsent:true})).status,404);
  const cancelled=await fixture(t);await cancelled.request("/discard",auth);
  assert.equal((await cancelled.request()).status,403);assert.equal(cancelled.calls(),0);
});
test("discard in flight and timeout cannot publish or rebill",async t=>{
  for(const timeout of [1000,12]){
    let started;
    const ready=new Promise(r=>started=r);
    const f=await fixture(t,{timeout,run:async({signal})=>{started();await once(signal,"abort");return {image};}});
    const pending=f.request();await ready;
    if(timeout===1000)await f.request("/discard",auth);
    assert.ok((await pending).status>=400);
    assert.equal((await f.request("/share",{...auth,shareConsent:true})).status,404);
    assert.equal((await f.request()).status,403);assert.equal(f.calls(),1);
    assert.equal(Object.values(f.state.entries)[0].status,"uncertain");
  }
});

test("private rehearsal reports safe reason codes without a photo or any image request",async t=>{
 for(const [opts,reason] of [[{config:null},"setup"],[{state:{faceEditFrozen:true}},"paused"],[{menu:async()=>false},"menu"]]){
  const f=await fixture(t,{trial:true,...opts});
  assert.deepEqual(await f.request("/status",body,{cookie:"active"}),{status:200,enabled:false,reason});
  assert.deepEqual(await f.request("/status"),{status:200,enabled:false,reason:"session"});
  assert.equal(f.calls(),0);
 }
});

test("authenticated image rehearsal ignores exhausted photo and shared daily caps, retains order protections and accounting",async t=>{
 const now=()=>Date.parse("2026-12-16T03:00:00Z"),day=seoulDay(new Date(now()));
 const scope="face-edit:"+day,originalUsage=3600000;
 const state={scopes:{[scope]:{used:originalUsage},[day]:{used:15000000}}};
 const f=await fixture(t,{trial:true,now,state}),headers={cookie:"active"};
 const data={...body,orderId:"TEST-"+orderId,reportProof:undefined};
 assert.deepEqual(await f.request("/status",body,headers),{status:200,enabled:true,dailyLimit:null});
 assert.equal((await f.request("",data)).status,403);
 assert.equal((await f.request("",{...data,adultSelf:false},headers)).status,400);
 assert.equal((await f.request("",data,headers)).image,image);
 assert.equal((await f.request("",{...data,style:"older"},headers)).status,409);
 assert.equal(f.calls(),1);
 assert.equal(state.scopes[scope].used,originalUsage+config.ceiling);
 assert.equal(state.scopes[day].used,15000000);
 assert.equal(Object.values(state.entries)[0].actual,100000);
 const locked=await fixture(t,{trial:true,now,state:{scopes:state.scopes},policy:(_cfg,_kind,id)=>({orderId:id,orderLimit:100000,attemptLimit:4})});
 assert.equal((await locked.request("",data,headers)).status,503);
 assert.equal(locked.calls(),0);
 const production=await fixture(t,{now,state:{scopes:{[scope]:{used:originalUsage}}}});
 assert.equal((await production.request("/status")).enabled,false);
 assert.ok((await production.request()).status>=400);
 assert.equal(production.calls(),0);
});

const staffHeaders={cookie:"active"};
const staffData={...body,orderId:"TEST-"+orderId,reportProof:undefined,priorShareConsent:false};
const staffSetup={staffScoped:true,trial:true,config};
test("staff transform has separate opt-in, expiry and verified absolute USD limit",()=>{
 const env={OPENAI_API_KEY:"synthetic",FORTUNE_FACE_EDIT_MODE:"staff-pilot",FORTUNE_STAFF_FACE_TRANSFORM:"1",
   FORTUNE_FACE_EDIT_VERIFIED_MODEL:editModel,FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.65",
   FORTUNE_STAFF_FACE_TRANSFORM_EXPIRES:"2026-12-19T14:59:59Z"};
 assert.equal(staffFaceTransformConfig(env)?.ceiling,650000);
 for(const changes of [{FORTUNE_STAFF_FACE_TRANSFORM:"0"},{FORTUNE_FACE_EDIT_MODE:"rehearsal"},
  {FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.650001"},{FORTUNE_STAFF_FACE_TRANSFORM_EXPIRES:"2026-12-19T15:00:00Z"}]){
   assert.equal(staffFaceTransformConfig({...env,...changes}),null);
 }
});
test("scoped real staff cannot fall through to uncapped legacy image settings",async t=>{
 const f=await fixture(t,staffSetup);
 assert.equal((await f.request("/status",staffData,staffHeaders)).enabled,false);
 assert.equal((await f.request("",staffData,staffHeaders)).status,403);
 assert.equal(f.calls(),0);
});
test("edit requires same session, camera digest and explicit age/edit permissions; one durable pilot claim even if actual cost zero",async t=>{
 const staffPilot={...config,expires:Date.now()+90000};
 const f=await fixture(t,{...staffSetup,staffPilot,run:()=>({image,estimate:0})});
 assert.equal((await f.request("/status",staffData,staffHeaders)).enabled,true);
 assert.equal((await f.request("",staffData)).status,403);
 assert.equal((await f.request("",{...staffData,photo:jpeg(500,500,2)},staffHeaders)).status,403);
 assert.equal((await f.request("",{...staffData,editConsent:false},staffHeaders)).status,400);
 const next="TEST-K1234567891";
 f.admit("rehearsal:"+hash(session)+":"+next);
 const both=await Promise.all([f.request("",staffData,staffHeaders),f.request("",{...staffData,orderId:next},staffHeaders)]);
 assert.equal(both.filter(r=>r.status===200).length,1);
 assert.equal(f.calls(),1);
 assert.equal(f.state.staffFaceTransformPilotUsed,true);
 assert.equal((await f.request("/status",staffData,staffHeaders)).enabled,false);
 assert.equal((await f.request("/share",{orderId:staffData.orderId,shareConsent:true},staffHeaders)).status,404);
 const restarted=await fixture(t,{...staffSetup,staffPilot,state:f.state});
 assert.notEqual((await restarted.request("",staffData,staffHeaders)).status,200);
 assert.equal(restarted.calls(),0);
});
test("prior sharing requires explicit opt-in and pilot expiry invalidates poster",async t=>{
 const f=await fixture(t,{...staffSetup,staffPilot:{...config,expires:Date.now()+15000}});
 assert.equal((await f.request("",{...staffData,priorShareConsent:true},staffHeaders)).image,image);
 const {shareKey}=await f.request("/share",{orderId:staffData.orderId,shareConsent:true},staffHeaders);
 assert.match(shareKey,/^[a-f0-9]{64}$/);
 assert.equal((await f.request("/poster",{shareKey,viewToken})).image,image);
 f.advance(16000);
 assert.equal((await f.request("/poster",{shareKey,viewToken})).status,404);
});

const standingPilot={...config,continuing:true,aggregate:900000};
test("standing image parser is fail closed with separate approval and verified spend",()=>{
 const env={OPENAI_API_KEY:"synthetic",FORTUNE_FACE_EDIT_MODE:"staff-continuing",FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED:"1",
   FORTUNE_FACE_EDIT_VERIFIED_MODEL:editModel,FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.65"};
 const approved={continuing:true,imageLimit:4000000};
 assert.deepEqual(staffFaceTransformConfig(env,approved),{...config,ceiling:650000,daily:null,continuing:true,aggregate:4000000});
 assert.equal(staffFaceTransformConfig(env),null);
 assert.equal(staffFaceTransformConfig({...env,FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED:"0"},approved),null);
 assert.equal(staffFaceTransformConfig({...env,FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.650001"},approved),null);
 for(const imageLimit of [0,640000,4000001,NaN])assert.equal(staffFaceTransformConfig(env,{...approved,imageLimit}),null);
});
test("standing transform rejects missing real final report marker even with proper staff session",async t=>{
 const f=await fixture(t,{...staffSetup,staffPilot:standingPilot});
 assert.equal((await f.request("",staffData,staffHeaders)).status,403);
 assert.equal(f.calls(),0);
});
test("standing transform accepts distinct orders, survives day change/restart and stops at aggregate cap",async t=>{
 const options={...staffSetup,staffPilot:standingPilot,staffMarker:true,run:()=>({image,estimate:300000})};
 const f=await fixture(t,options);
 const attempt=(server,orderId)=>server.request("",{...staffData,orderId},staffHeaders);
 assert.equal((await attempt(f,staffData.orderId)).image,image);
 assert.equal(f.state.staffFaceTransformPilotUsed,undefined);
 const restarted=await fixture(t,{...options,state:f.state});
 assert.notEqual((await attempt(restarted,staffData.orderId)).status,200);
 assert.equal(restarted.calls(),0);
 const admit=(instance,number)=>{const id="TEST-K123456789"+number;instance.admit("rehearsal:"+hash(session)+":"+id);return id;};
 restarted.advance(2*86400000);
 assert.equal((await attempt(restarted,admit(restarted,1))).image,image);
 assert.equal((await restarted.request("/status",staffData,staffHeaders)).enabled,false);
 assert.notEqual((await attempt(restarted,admit(restarted,2))).status,200);
 assert.equal(restarted.calls(),1);
 assert.equal(f.state.scopes["face-edit:staff-continuing:v1"].used,600000);
 assert.ok(Object.values(f.state.entries).every(entry=>/^staff-edit:[a-f0-9]{64}$/.test(entry.orderId)));
});
test("unknown charge stays reserved; same receipt never silently retries, including after restart",async t=>{
 const options={...staffSetup,staffMarker:true,staffPilot:{...standingPilot,aggregate:650000}};
 const f=await fixture(t,{...options,run:()=>{throw Error("transport uncertain");}});
 assert.equal((await f.request("",staffData,staffHeaders)).status,503);
 assert.equal(f.calls(),1);
 assert.equal(f.state.scopes["face-edit:staff-continuing:v1"].used,400000);
 const restarted=await fixture(t,{...options,state:f.state});
 assert.ok((await restarted.request("",staffData,staffHeaders)).status>=400);
 assert.equal(restarted.calls(),0);
 assert.equal(Object.values(f.state.entries)[0].status,"uncertain");
});

test("owner portrait continues past the old cap while ordinary staff status and consent remain restricted",async t=>{
 const prior=await fixture(t,{...staffSetup,staffPilot:{...standingPilot,aggregate:400000},staffMarker:true});
 assert.equal((await prior.request("",staffData,staffHeaders)).status,200);
 const owner=await fixture(t,{...staffSetup,staffPilot:{...standingPilot,aggregate:400000},staffMarker:true,ownerMarker:true,state:prior.state,
   unlimitedOwner:q=>q.get("x-test-owner")==="yes",run:()=>({image,estimate:300000})});
 const headers={...staffHeaders,"x-test-owner":"yes"};
 const id="TEST-K1234567899";owner.admit("rehearsal:"+hash(session)+":"+id);
 assert.equal((await owner.request("/status",staffData,staffHeaders)).reason,"limit");
 assert.equal((await owner.request("/status",staffData,headers)).enabled,true);
 assert.equal((await owner.request("",{...staffData,orderId:id,editConsent:false},headers)).status,400);
 assert.equal((await owner.request("",{...staffData,orderId:id},headers)).status,200);
 assert.equal(owner.state.scopes["face-edit:staff-continuing:v1"].used,400000);
 const againId="TEST-K1234567898";owner.admit("rehearsal:"+hash(session)+":"+againId);
 assert.equal((await owner.request("",{...staffData,orderId:againId},headers)).status,200);
 assert.equal(owner.state.scopes["face-edit:staff-continuing:v1"].used,700000);
 assert.equal((await owner.request("",{...staffData,orderId:againId},headers)).image,image);
 assert.equal(owner.calls(),2);
});
