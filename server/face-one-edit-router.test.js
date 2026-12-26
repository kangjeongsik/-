import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {createHash} from "node:crypto";
import express from "express";
import {makeFaceTransform} from "./face-transform.js";
const hash=x=>createHash("sha256").update(x).digest("hex");
const jpeg=(h,w,fill)=>"data:image/jpeg;base64,"+Buffer.from([255,216,255,192,0,8,8,h>>8,h&255,w>>8,w&255,1,255,218,0,2,...Array(320).fill(fill),255,217]).toString("base64");
const photo=jpeg(500,500,1),changed=jpeg(500,500,2),image=jpeg(1536,1024,3),
  orders=["TEST-K1234567890","TEST-K1234567891"],token="f".repeat(48),view="a".repeat(48),config={ceiling:650000,daily:null,key:"synthetic"};
async function fixture(t,fail=false){
 const old={historic:123},ledger={},before=JSON.stringify(old);let calls=0;
 // The one-recording router branch may use the new campaign even without old staff edit setup.
 const api=makeFaceTransform({trial:true,staffScoped:true,staffPilot:null,active:()=>true,
   session:q=>q.get("cookie")==="active"?token:null,origin:q=>q.get("origin")==="https://kiosk.test",menu:async()=>true,
   settings:async()=>({salesEnabled:false}),sales:async()=>[],policy:()=>({}),ledger:async()=>old,transaction:async f=>f(old),
   single:{config,rate:async()=>1335.4,ledger:async()=>ledger,transaction:async f=>f(ledger)},
   edit:async({style})=>{calls++;assert.equal(style,"young");if(fail)throw Error("fixture uncertainty");return {image,estimate:200000};}});
 const app=express();app.use("/api/face-transform",api.router);
 const srv=app.listen(0,"127.0.0.1");t.after(()=>{srv.closeAllConnections();srv.close()});await once(srv,"listening");
 const admit=(i,choice={style:"young",share:true})=>{
   const id="rehearsal:"+hash(token)+":"+orders[i];
   api.remember(id,api.stamp(id,photo,"adult",true,true),{type:"face",viewToken:view,staffFaceOpusSingleRecording:true,report:{mode:"ai"},expiresAt:new Date(Date.now()+1800000).toISOString()},{choice});
 };
 const body=i=>({orderId:orders[i],photo,style:"young",adultSelf:true,editConsent:true,priorShareConsent:true});
 const call=async(path="",data=body(0),auth=true)=>{
   const res=await fetch("http://127.0.0.1:"+srv.address().port+"/api/face-transform"+path,{method:path==="/status"?"GET":"POST",headers:{"content-type":"application/json",origin:"https://kiosk.test",...(auth?{cookie:"active"}:{})},body:path==="/status"?undefined:JSON.stringify(data)});
   assert.equal(res.headers.get("cache-control"),"private, no-store");return {status:res.status,...await res.json()};
 };
 return {admit,body,call,ledger,calls:()=>calls,oldUnchanged:()=>assert.equal(JSON.stringify(old),before)};
}
test("staff one-edit actual HTTP router: no successful report, wrong capture/style/share, auth failure, second order rejected; QR consent",async t=>{
 const f=await fixture(t);assert.equal((await f.call("/status")).singleRecording,true);
 assert.equal((await f.call()).status,403);f.admit(0);f.admit(1);
 for(const p of [{photo:changed},{style:"older"},{priorShareConsent:false},{editConsent:false}])assert((await f.call("",{...f.body(0),...p})).status>=400);
 assert.equal((await f.call("",f.body(0),false)).status,403);assert.equal(f.calls(),0);
 const [a,b]=await Promise.all([f.call("",f.body(0)),f.call("",f.body(1))]);assert.equal([a,b].filter(x=>x.image===image).length,1);assert.equal(f.calls(),1);
 const winner=a.image===image?0:1;assert.equal((await f.call("/status")).enabled,false);
 assert((await f.call("",f.body(1-winner))).status>=400);assert.equal(f.calls(),1);assert.equal((await f.call("/share",{orderId:orders[winner]})).status,403);
 const share=await f.call("/share",{orderId:orders[winner],shareConsent:true});assert(share.shareKey);
 assert.equal((await f.call("/poster",{shareKey:share.shareKey,viewToken:view},false)).image,image);
 assert(!JSON.stringify(f.ledger).includes(photo));assert(!JSON.stringify(f.ledger).includes(image));f.oldUnchanged();
});
test("uncertain provider spends the only reservation and cannot retry distinct order",async t=>{
 const f=await fixture(t,true);f.admit(0);f.admit(1);assert.equal((await f.call()).status,503);assert.equal(f.calls(),1);
 assert((await f.call("",f.body(1))).status>=400);assert.equal(f.calls(),1);assert.equal(Object.values(f.ledger.entries)[0].status,"uncertain");f.oldUnchanged();
});
