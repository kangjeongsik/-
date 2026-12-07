import assert from "node:assert/strict";
import {once} from "node:events";
import {test} from "node:test";
import express from "express";
import {randomBytes} from "node:crypto";
import {createLocalResultCache} from "./report-sharing.js";
import {attachRenderField,renderFieldAuth} from "./render-field.js";

const env={RENDER:"true",RENDER_EXTERNAL_URL:"https://test-kiosk.onrender.com",
  FORTUNE_RENDER_FIELD_KEY:randomBytes(32).toString("base64url"),FORTUNE_RENDER_FIELD_DAILY_USD:"1"};
const header=(cookie,origin=env.RENDER_EXTERNAL_URL)=>({origin,...(cookie?{cookie}:{}),"content-type":"application/json","sec-fetch-site":"same-origin"});
const jpeg="data:image/jpeg;base64,"+Buffer.from([0xff,0xd8,0xff,0xc0,0,8,8,0,64,0,64,1,0xff,0xd9]).toString("base64");

test("signed staff session rejects rotation, expiry and tampering",()=>{
  let now=Date.now();
  const auth=renderFieldAuth(env,()=>now);
  const token=auth.issue(),q={get:()=>"__Host-fortune_field="+token};
  assert.ok(auth.session(q));
  assert.ok(!auth.session({get:()=>"__Host-fortune_field="+token.slice(0,-1)+"Z"}));
  assert.ok(!renderFieldAuth({...env,FORTUNE_RENDER_FIELD_KEY:randomBytes(32).toString("base64url")}).session(q));
  assert.ok(!renderFieldAuth({...env,RENDER:"false"}).enabled);
  now+=8*60*60*1000+1000;
  assert.equal(auth.session(q),null);
});
test("staff login gates readiness and reports; isolated daily ledger gets only photo requests",async()=>{
  const app=express();app.use(express.json());
  const ledger={},cache=createLocalResultCache();
  let attempts=0;
  const provider={responses:{create:async body=>{
    attempts++;
    assert.equal(body.store,false);
    const keys=Object.keys(body.text.format.schema.properties.chapters.properties);
    const chapters=Object.fromEntries(keys.map(key=>[key,{visibility:["life","head"].includes(key)?"visible":"limited",
      observation:key==="life"?"엄지 아래를 감싸는 긴 선이 손목 쪽에 가까이까지 이어집니다.":key==="head"?"가운데를 지나 오른쪽 아래로 기울어진 선이 이어집니다.":"",culture:""}]));
    return {status:"completed",model:"gpt-5.2-2025-12-11",output_text:JSON.stringify({quality:"partial",hand:"right",chapters,linePoints:{}}),
      usage:{input_tokens:900,output_tokens:400,input_tokens_details:{cached_tokens:0}}};
  }}};
  attachRenderField(app,{env,version:"27.0.0-dev.117",ai:provider,cache,budgetReady:true,assetReady:()=>true,
    vision:()=>({model:"gpt-5.2",maxImageTokens:1081,rates:[1.75,14,.175]}),day:()=>"2026-12-04",budget:async work=>work(ledger)});
  const server=app.listen(0,"127.0.0.1");await once(server,"listening");
  const url="http://127.0.0.1:"+server.address().port+"/api/render-field";
  const post=(path,body,cookie,extra={})=>fetch(url+path,{method:"POST",body:JSON.stringify(body),headers:{...header(cookie),...extra}});
  try{
    assert.equal((await fetch(url+"/readiness")).status,401);
    assert.equal((await post("/session",{key:env.FORTUNE_RENDER_FIELD_KEY},null,{origin:"https://unrelated.example"})).status,403);
    assert.equal((await post("/session",{key:"bad"})).status,401);
    const logged=await post("/session",{key:env.FORTUNE_RENDER_FIELD_KEY});
    assert.equal(logged.status,200);
    const set=logged.headers.get("set-cookie");
    assert.match(set,/HttpOnly/);assert.match(set,/Secure/);assert.match(set,/SameSite=Strict/);
    const cookie=set.split(";")[0];
    assert.equal((await (await fetch(url+"/readiness",{headers:header(cookie)})).json()).ready,true);
    const req={kind:"palm",orderId:"TEST-K202612041234",input:{consent:true,hand:"right",image:jpeg}};
    assert.equal((await post("/report",req,cookie)).status,403);
    const result=await (await post("/report",req,cookie,{"x-fortune-photo-consent":"manual"})).json();
    assert.equal(result.report.mode,"ai");assert.equal(attempts,1);assert.equal(cache.get(result.viewToken).id,req.orderId);
    assert.doesNotMatch(JSON.stringify(cache.get(result.viewToken)),/data:image|sessionPalmTraces/);
    assert.equal((await post("/report",req,cookie,{"x-fortune-photo-consent":"manual"})).status,200);
    assert.equal(attempts,1);assert.equal(Object.keys(ledger.orders).length,1);
  }finally{server.close();}
});
