import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {acceptsCustomerFaceKey,customerFaceOnly} from "./customer-face-preview.js";
import {rehearsalSessions} from "./rehearsal-live.js";

const key="ab".repeat(32);
const digest=createHash("sha256").update(key,"ascii").digest("hex");
test("owner capability accepts only the exact key against the configured digest",()=>{
  assert.equal(acceptsCustomerFaceKey(key,digest),true);
  for(const invalid of [undefined,null,"",key.toUpperCase(),"cd".repeat(32),key+" "])assert.equal(acceptsCustomerFaceKey(invalid,digest),false);
  assert.equal(acceptsCustomerFaceKey(key,undefined),false);
  assert.equal(acceptsCustomerFaceKey(key,key),false);
});
test("owner preview session token cannot authenticate an employee route and expires",()=>{
  let now=1000;
  const customer=rehearsalSessions(()=>now,{ttlMs:100,customerFace:true});
  const staff=rehearsalSessions(()=>now,{ttlMs:100});
  const response={cookies:new Map(),cookie(name,value,options){this.cookies.set(name,{value,options});},clearCookie(){}};
  const request=()=>({get:name=>name==="cookie"?[...response.cookies].map(([k,{value}])=>k+"="+value).join("; "):undefined});
  customer.start(request(),response);
  for(const {options} of response.cookies.values()){
    assert.equal(options.httpOnly,true);assert.equal(options.secure,true);assert.equal(options.sameSite,"strict");assert.equal(options.path,"/");
  }
  assert.ok(customer.get(request()));assert.ok(customer.device(request()));assert.equal(staff.get(request()),null);assert.equal(staff.device(request()),null);
  now=1100;assert.equal(customer.get(request()),null);assert.equal(customer.remainingMs(request()),0);
});
test("a customer preview authorizes face only",()=>{
  assert.equal(customerFaceOnly("private-session","face"),true);
  for(const kind of ["saju","palm","premium","tarot","annual","couple",null])assert.equal(customerFaceOnly("private-session",kind),false);
  assert.equal(customerFaceOnly(null,"saju"),true);
});
