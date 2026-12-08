import assert from "node:assert/strict";
import test from "node:test";
import {rehearsalSessions,rehearsalTrialMs} from "../server/rehearsal-live.js";
import {normalizeRehearsalSession,rehearsalStatus} from "../src/rehearsal-status.js";

test("active UI requires hydrated authorization, positive lifetime and server readiness",()=>{
 assert.deepEqual(rehearsalStatus(null),{label:"확인 중",canToggle:false});
 assert.deepEqual(rehearsalStatus(null,true),{label:"상태 확인 불가",canToggle:false});
 assert.deepEqual(rehearsalStatus(normalizeRehearsalSession({enabled:false,ready:true})),{label:"연결 종료",canToggle:true});
 assert.deepEqual(rehearsalStatus(normalizeRehearsalSession({enabled:false,ready:false})),{label:"연결 종료",canToggle:false});
 assert.deepEqual(rehearsalStatus(normalizeRehearsalSession({enabled:true,ready:false,remainingMs:10})),{label:"연결 준비 안 됨",canToggle:true});
 assert.deepEqual(rehearsalStatus(normalizeRehearsalSession({enabled:true,ready:true,remainingMs:10})),{label:"실연결",canToggle:true});
 for(const raw of [{},null,{enabled:true,ready:true,remainingMs:0},{enabled:true,ready:true,remainingMs:-1}]){
   assert.throws(()=>normalizeRehearsalSession(raw),/Invalid rehearsal session/);
 }
});

test("remaining session time is browser-cookie scoped and reaches exactly zero",()=>{
 let now=1700000000000, cookie="";
 const sessions=rehearsalSessions(()=>now);
 const request=()=>({get:key=>key==="cookie"?cookie:""});
 const response={cookie:(key,value)=>{cookie=key+"="+value;},clearCookie:()=>{cookie="";}};
 assert.equal(sessions.remainingMs(request()),0);
 sessions.start(request(),response);
 assert.equal(sessions.remainingMs(request()),rehearsalTrialMs);
 assert.equal(sessions.remainingMs({get:()=>""}),0);
 now+=rehearsalTrialMs-1;
 assert.equal(sessions.remainingMs(request()),1);
 now++;
 assert.equal(sessions.remainingMs(request()),0);
 assert.equal(sessions.get(request()),null);
 sessions.start(request(),response);
 sessions.stop(request(),response);
 assert.equal(sessions.remainingMs(request()),0);
});
