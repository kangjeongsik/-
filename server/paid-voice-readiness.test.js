import assert from "node:assert/strict";
import test from "node:test";
import {createVoiceMetadataCheck,paidVoiceConfigured} from "./paid-voice-readiness.js";
import {isPublicPrelaunch} from "../src/kiosk-review.js";
import {checkKioskPayment} from "../src/kiosk-order.js";

test("default prelaunch never opens; final mode must be explicit",()=>{
 const host="saju-tarot-kiosk.onrender.com";
 assert.equal(isPublicPrelaunch(host),true);
 assert.equal(isPublicPrelaunch(host,"PRODUCTION"),true);
 assert.equal(isPublicPrelaunch(host,"production"),false);
 assert.equal(isPublicPrelaunch("another-host.test","rehearsal"),true);
});
test("merchant approval and exact product/speaker readiness are separate",()=>{
 const ready={commercialApproved:true,brandedEnabled:true,tarotEnabled:true};
 for(const kind of ["saju","premium","annual","couple","tarot"]) {
   assert.equal(paidVoiceConfigured(kind,ready),true);
   assert.equal(paidVoiceConfigured(kind,{...ready,commercialApproved:false}),false);
   assert.equal(paidVoiceConfigured(kind,{...ready,handbookEnabled:false}),false);
 }
 for(const kind of ["palm","face","unknown"])assert.equal(paidVoiceConfigured(kind,ready),false);
 assert.equal(paidVoiceConfigured("tarot",{...ready,tarotEnabled:false}),false);
 assert.equal(paidVoiceConfigured("annual",{...ready,brandedEnabled:false}),false);
});
test("metadata check is read-only, shared and cache expires",async()=>{
 let now=0,calls=0,turn=0;
 const check=createVoiceMetadataCheck({apiKey:"test-only",voiceId:"approved-test",now:()=>now,fetcher:async(url,options)=>{
   calls++;assert.equal(url,"https://api.elevenlabs.io/v1/voices/approved-test");
   assert.equal(options.method,"GET");assert.equal(options.redirect,"error");assert.equal(options.body,undefined);
   return {ok:turn!==1,json:async()=>({voice_id:turn===2?"wrong":"approved-test"})};
 }});
 assert.deepEqual(await Promise.all([check(),check(),check()]),[true,true,true]);assert.equal(calls,1);
 now=1000;assert.equal(await check(),true);assert.equal(calls,1);
 now=21000;turn=1;assert.equal(await check(),false);assert.equal(calls,2);
 now=23000;assert.equal(await check(),false);assert.equal(calls,2);
 now=26000;turn=2;assert.equal(await check(),false);assert.equal(calls,3);
});
test("missing keys, network failure and unauthorized never make voice ready",async()=>{
 assert.equal(await createVoiceMetadataCheck()(),false);
 assert.equal(await createVoiceMetadataCheck({apiKey:"key",voiceId:"/wrong",fetcher:()=>assert.fail()})(),false);
 for(const fetcher of [async()=>{throw Error("offline");},async()=>({ok:false,status:401})]){
   assert.equal(await createVoiceMetadataCheck({apiKey:"key",voiceId:"fixture",fetcher})(),false);
 }
});
test("pre-charge voice rejection is definite and never appears as a stuck prior receipt",async()=>{
 const reply=await checkKioskPayment("",{kind:"saju",id:"K1234567890",amount:1000,proof:"x"},{
  send:async()=>new Response(JSON.stringify({status:"VOICE_NOT_READY",message:"결제되지 않았습니다."}),{status:503,headers:{"Content-Type":"application/json"}})
 });
 assert.equal(reply.status,"REFUSED");assert.equal(reply.message,"결제되지 않았습니다.");
});

test("customer-like validation remains a read-only-public, staff-only generation mode",()=>{
 assert.equal(isPublicPrelaunch("canonical.production.test","customer-validation"),true);
 assert.equal(paidVoiceConfigured("annual",{commercialApproved:false,brandedEnabled:true}),false);
});
