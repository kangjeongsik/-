
import test from "node:test";
import assert from "node:assert/strict";
import {rehearsalSessions,rehearsalBudget,rehearsalOrder,rehearsalTrialMs} from "./rehearsal-live.js";
test("owner test sessions are short-lived, browser-scoped, and revoked on logout",()=>{
 let tc=10;
 const auth=rehearsalSessions(()=>tc);
 const req=(cookie="")=>({get:()=>cookie});
 const emitted={};
 const res={cookie(name,token,options){Object.assign(emitted,{name,token,options});},clearCookie(name){emitted.cleared=name;}};
 assert.equal(auth.get(req()),null);
 auth.start(req(),res);
 const cookie=req("other=one; "+emitted.name+"="+emitted.token);
 assert.equal(auth.get(cookie),emitted.token);
 assert.equal(emitted.options.secure,true);
 assert.equal(emitted.options.httpOnly,true);
 assert.equal(emitted.options.sameSite,"strict");
 assert.equal(auth.get(req(emitted.name+"="+"9".repeat(48))),null);
 auth.stop(cookie,res);
 assert.equal(auth.get(cookie),null);
 auth.start(req(),res);
 const expired=req(emitted.name+"="+emitted.token);
 tc+=rehearsalTrialMs;
 assert.equal(auth.get(expired),null);
});
test("rehearsal uses a separate TEST order format and clamps spending",()=>{
 assert.equal(rehearsalOrder.test("K1234567890123"),false);
 assert.equal(rehearsalOrder.test("TEST-K1234567890123"),true);
 assert.equal(rehearsalBudget({orderLimit:null},"annual","trial","day").orderLimit,1500000);
 assert.equal(rehearsalBudget({orderLimit:99999999},"premium","trial","day").orderLimit,6000000);
 assert.equal(rehearsalBudget({orderLimit:100000},"premium","trial","day").orderLimit,100000);
 assert.equal(rehearsalBudget({},"face","trial","day").scopeLimit,15000000);
});

test("a new test session retains the same browser device and can only label PC1 on authorized start",()=>{
 const auth=rehearsalSessions(()=>10);
 const list={};const res={cookie(k,v){list[k]=v;},clearCookie(k){delete list[k];}};
 const req=()=>({get:()=>Object.entries(list).map(([k,v])=>k+"="+v).join("; ")});
 assert.equal(auth.device(req()),null);
 auth.start(req(),res,{deviceLabel:"pc1"});
 assert.equal(auth.device(req()).label,"pc1-test");
 const first=auth.device(req()).key;
 auth.stop(req(),res);
 assert.equal(auth.device(req()),null);
 auth.start(req(),res,{deviceLabel:"pc1"});
 assert.equal(auth.device(req()).key,first);
 assert.equal(auth.device({get:()=>""}),null);
});
