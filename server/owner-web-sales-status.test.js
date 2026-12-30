import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import express from "express";
import http from "node:http";
import {remoteOwnerService,installRemoteOwnerWeb} from "./owner-web-live.js";
const now=()=>Date.parse("2026-12-30T15:01:00Z");
test("actual Express read-only sales status scopes KST today/month and revokes session",async()=>{
 const token=randomBytes(32).toString("hex");
 const state={members:{one:{storeId:"direct1",tenantId:"smartviewplus",revision:"rev1",active:true,hqVerified:true}},sessions:{[createHash("sha256").update(token).digest("hex")]:{id:"one",revision:"rev1",expiresAt:now()+60000}}};
 const store={read:async()=>state,change:async f=>f(state)};
 const settings={stores:{direct1:{name:"Direct1"},other:{name:"Other"}}};
 const row={storeId:"direct1",deviceId:"kiosk1",businessDate:"2026-12-31",provider:"fixture",amount:10000,settlement:{storeShare:5000,type:"revenueShare",storeBps:5000},orderId:"private-order",reportProofHash:"private-proof"};
 const sales=[{...row,adjustments:[{candidate:true,amount:1111,shareDeduction:500}]},{...row,amount:6000,settlement:{storeShare:3000},refundRecords:[{amount:2000}]},{...row,amount:4000,cancellation:{reference:"fixture"}},{...row,provider:"mock",amount:999999},{...row,storeId:"other",amount:888888},{...row,businessDate:"2026-12-30",amount:3000,settlement:{storeShare:1000}}];
 const service=remoteOwnerService({enabled:true,store,readSettings:async()=>settings,readSales:async()=>sales,now});
 const app=express();app.use(express.json());
 const wrap=f=>(q,s,next)=>Promise.resolve(f(q,s,next)).catch(next);
 installRemoteOwnerWeb(app,{service,expectedOrigin:"https://owner.test",transport:async()=>true,authorizeHq:async(q,s)=>{s.sendStatus(403);return null},asyncRoute:wrap});
 const server=await new Promise(resolve=>{const handle=app.listen(0,"127.0.0.1",()=>resolve(handle))});
 try{
  const url="http://127.0.0.1:"+server.address().port+"/api/store-owner/sales-status";
  const query=async(body={month:"2026-12"},withCookie=true,origin="https://owner.test")=>new Promise((resolve,reject)=>{
   const req=http.request(url,{method:"POST",headers:{host:"owner.test",origin,"sec-fetch-site":"same-origin","content-type":"application/json",...(withCookie?{cookie:"fortune_remote_owner="+token}:{})}},res=>{
    let raw="";res.setEncoding("utf8");res.on("data",c=>raw+=c);res.on("end",()=>resolve({status:res.statusCode,headers:{get:k=>res.headers[k]},json:async()=>JSON.parse(raw)}));
   });req.on("error",reject);req.end(JSON.stringify(body));
  });
  assert.equal((await query({},false)).status,401);
  assert.equal((await query({month:"2026-12",storeId:"other"})).status,400);
  assert.equal((await query({month:"2026-12"},true,"https://wrong.test")).status,403);
  const r=await query();assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");const body=await r.json();
  assert.equal(body.today,"2026-12-31");
  assert.deepEqual(body.daily,{count:3,gross:20000,refund:2000,cancelled:4000,net:14000,pending:7000,confirmed:0,paid:0,unappliedAdjustmentCount:1,unappliedAdjustmentAmount:1111,unrated:0});
  assert.equal(body.monthly.net,17000);assert.equal(body.monthly.count,4);
  assert(!JSON.stringify(body).includes("private"));assert(!JSON.stringify(body).includes("other"));assert(!JSON.stringify(body).includes("kiosk1"));
  sales.push({...row,amount:1000,settlement:{storeShare:500}});
  assert.equal((await (await query()).json()).daily.net,15000);
  state.members.one.active=false;assert.equal((await query()).status,401);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
