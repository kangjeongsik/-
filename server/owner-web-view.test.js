import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import {remoteOwnerService} from "./owner-web-live.js";
const now=()=>1780000000000;
test("separate read-only portal session scopes and financial action denial",async()=>{
 const fullToken=randomBytes(32).toString("hex"),viewToken=randomBytes(32).toString("hex");
 const hash=t=>createHash("sha256").update(t).digest("hex");
 const state={members:{one:{storeId:"direct1",tenantId:"smartviewplus",revision:"rev1",active:true,hqVerified:true},view1:{storeId:"direct1",tenantId:"smartviewplus",revision:"rev1",active:true,hqVerified:true,accessScope:"view"}},sessions:{[hash(fullToken)]:{id:"one",revision:"rev1",expiresAt:now()+60000},[hash(viewToken)]:{id:"view1",revision:"rev1",expiresAt:now()+60000,scope:"view"}},banks:{direct1:{approved:{status:"verified",bankLabel:"Private Bank",masked:"****9999"}}}};
 const store={read:async()=>state,change:async f=>f(state)};
 const opts={enabled:true,store,readSettings:async()=>({stores:{direct1:{name:"Direct1"}}}),readSales:async()=>[],now};
 const full=remoteOwnerService(opts),view=remoteOwnerService({...opts,readOnly:true});
 const query={month:"2026-05"};
 assert.equal((await full.remote("sales-status",query,viewToken)).status,401);
 assert.equal((await view.remote("sales-status",query,fullToken)).status,401);
 const d=await view.remote("dashboard",query,viewToken);assert.equal(d.status,200);assert(!JSON.stringify(d).includes("Private Bank"));assert(!Object.hasOwn(d.body,"bank"));
 assert.equal((await view.remote("bank-request",{},viewToken)).status,403);
 assert.equal((await view.remote("invoice-register",{},viewToken)).status,403);
 assert.equal((await view.hq("review-bank",{},{role:"hq",id:"hq1"})).status,403);
 assert.equal((await view.hq("list",{},{role:"owner",id:"one"})).status,403);
 assert.deepEqual((await view.hq("list",{},{role:"hq",id:"hq1"})).body.banks,[]);
 const disabled=remoteOwnerService({...opts,enabled:false,readOnly:true});assert.equal((await disabled.remote("sales-status",query,viewToken)).status,404);
});

import express from "express";
import http from "node:http";
import {installRemoteOwnerReadOnly} from "./owner-web-view.js";
test("actual query-only route hides financial UI and refuses unauthorized action",async()=>{
 const token=randomBytes(32).toString("hex");
 const state={members:{one:{storeId:"direct1",tenantId:"smartviewplus",revision:"rev1",active:true,hqVerified:true,accessScope:"view"}},sessions:{[createHash("sha256").update(token).digest("hex")]:{id:"one",revision:"rev1",expiresAt:now()+60000,scope:"view"}}};
 const store={read:async()=>state,change:async f=>f(state)};
 const opts={enabled:true,store,readSettings:async()=>({stores:{direct1:{name:"Direct1"}}}),readSales:async()=>[],now,readOnly:true};
 const service=remoteOwnerService(opts),app=express();app.use(express.json());
 const wrap=f=>(q,s,next)=>Promise.resolve(f(q,s,next)).catch(next);
 installRemoteOwnerReadOnly(app,{service,expectedOrigin:"https://owner.test",transport:async()=>true,authorizeHq:async(q,s)=>{s.sendStatus(403);return null},asyncRoute:wrap});
 const server=await new Promise(resolve=>{const h=app.listen(0,"127.0.0.1",()=>resolve(h))});
 try{
  const query=(path,method="POST",body={month:"2026-05"},cookie="fortune_remote_owner_view="+token)=>new Promise((resolve,reject)=>{
   const req=http.request("http://127.0.0.1:"+server.address().port+path,{method,headers:{host:"owner.test",origin:"https://owner.test","sec-fetch-site":"same-origin","content-type":"application/json",cookie}},res=>{let raw="";res.setEncoding("utf8");res.on("data",c=>raw+=c);res.on("end",()=>resolve({status:res.statusCode,raw}));});
   req.on("error",reject);if(method==="POST")req.end(JSON.stringify(body));else req.end();
  });
  const page=await query("/store-owner-view","GET");assert.equal(page.status,200);assert(page.raw.includes("/api/store-owner-view/"));assert(page.raw.includes("#bank,#invoice{display:none!important}"));
  assert.equal((await query("/api/store-owner-view/sales-status")).status,200);
  assert.equal((await query("/api/store-owner-view/bank-request")).status,403);
  assert.equal((await query("/api/store-owner-view/invoice-register")).status,403);
  assert.equal((await query("/api/store-owner-view/sales-status","POST",{month:"2026-05"},"fortune_remote_owner="+token)).status,401);
  assert.equal((await query("/api/operations/owner-view/hq","GET")).status,403);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test("new view membership cannot enroll/login/recover through full service even with correct credentials",async()=>{
 const state={},store={read:async()=>state,change:async f=>f(state)};
 const opts={enabled:true,store,readSettings:async()=>({stores:{direct1:{name:"Direct1"}}}),readSales:async()=>[],now};
 const view=remoteOwnerService({...opts,readOnly:true}),full=remoteOwnerService(opts),hq={role:"hq",id:"hq1"};
 const input={id:"viewmember",storeId:"direct1",supplierReference:"synthetic-ref",hqVerified:true,payeeVerified:true};
 const provision=await view.hq("provision",input,hq);assert.equal(provision.status,200);assert.equal(state.members.viewmember.accessScope,"view");
 const password="synthetic-"+randomBytes(20).toString("hex"),enroll={username:"viewmember",activation:provision.body.activation,password,confirmation:password};
 assert.equal((await full.remote("enroll",enroll,null)).status,401);
 assert.equal((await full.hq("reset",{id:"viewmember"},hq)).status,409);
 assert.equal((await full.hq("revoke",{id:"viewmember"},hq)).status,409);
 assert.equal((await view.remote("enroll",enroll,null)).status,200);
 assert.equal((await full.remote("login",{username:"viewmember",password},null)).status,401);
 const logged=await view.remote("login",{username:"viewmember",password},null);assert.equal(logged.status,200);
 assert.equal((await full.remote("sales-status",{month:"2026-05"},logged.token)).status,401);
 assert.equal((await view.remote("sales-status",{month:"2026-05"},logged.token)).status,200);
 assert.deepEqual((await full.hq("list",{},hq)).body.members,[]);
 assert.equal((await view.hq("revoke",{id:"viewmember"},hq)).status,200);
 assert.equal((await view.remote("sales-status",{month:"2026-05"},logged.token)).status,401);
 const fullProvision=await full.hq("provision",{...input,id:"fullmember"},hq);assert.equal(fullProvision.status,200);
 assert.equal((await view.remote("enroll",{...enroll,username:"fullmember",activation:fullProvision.body.activation},null)).status,401);
 assert.equal((await view.hq("reset",{id:"fullmember"},hq)).status,409);
 assert.equal((await full.remote("enroll",{...enroll,username:"fullmember",activation:fullProvision.body.activation},null)).status,200);
});
