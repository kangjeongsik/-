import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {acceptsCustomerFaceKey,customerFaceOnly,ownerFaceBudget} from "./customer-face-preview.js";
import {rehearsalSessions} from "./rehearsal-live.js";
import {staffFaceHasCapacity,staffFacePolicy} from "./staff-face-qa.js";
import {reserveStaffFaceBomi} from "./staff-face-bomi.js";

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

test("only the verified owner crosses the prior cumulative vision and voice limits",()=>{
 const config={continuing:true,limit:4_000_000,rate:100,expires:Infinity};
 const vision={model:"gpt-5.2",maxImageTokens:2880};
 const scope=staffFacePolicy("id",config,vision).scope;
 const billed={scopes:{[scope]:{used:4_000_000}},entries:{sample:{scope,amount:4_000_000,actual:4_000_000,status:"settled"}}};
 assert.equal(staffFaceHasCapacity(billed,ownerFaceBudget(config,false)),false);
 assert.equal(staffFaceHasCapacity(billed,ownerFaceBudget(config,true)),true);
 assert.equal(staffFaceHasCapacity({...billed,frozen:true},ownerFaceBudget(config,true)),false);
 assert.equal(staffFacePolicy("id",ownerFaceBudget(config,true),vision).scopeLimit,Number.MAX_SAFE_INTEGER);
 const voice={...config,limit:50_000};
 const ledger={};
 const request={characters:100,units:500};
 assert.equal(reserveStaffFaceBomi(ledger,{...request,campaign:voice,orderId:"first"}),"ok");
 assert.equal(reserveStaffFaceBomi(ledger,{...request,campaign:voice,orderId:"owner"}),"budget_limit");
 assert.equal(reserveStaffFaceBomi(ledger,{...request,campaign:ownerFaceBudget(voice,true),orderId:"owner"}),"ok");
 assert.equal(reserveStaffFaceBomi(ledger,{...request,campaign:ownerFaceBudget(voice,true),orderId:"owner"}),"already_requested");
 assert.equal(ledger.used,100_000);
});
