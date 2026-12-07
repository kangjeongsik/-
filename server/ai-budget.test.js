import assert from "node:assert/strict";
import test from "node:test";
import {reserveBudget,settleBudget,estimateTextRequest,guardedProvider} from "./ai-budget.js";

const body={model:"gpt-6.2-astra",input:"text",instructions:"instruction",max_output_tokens:300};
const request={orderId:"one",scope:"initial",orderLimit:300000,scopeLimit:300000,attemptLimit:3,amount:200000};
test("known prompt cache routing stays under the undiscounted reservation bound",()=>{
  assert.ok(estimateTextRequest({...body,prompt_cache_key:"fortune-premium-editorial-v1"}).amount>=estimateTextRequest(body).amount);
  assert.throws(()=>estimateTextRequest({...body,prompt_cache_key:"guess"}),/ai_price_unverified/);
});
test("reservation and settlement reflect order and phase bounds without returning unknown charges",()=>{
  const ledger={};
  reserveBudget(ledger,{...request,id:"a"});
  assert.throws(()=>reserveBudget(ledger,{...request,id:"b",orderId:"two"}),/ai_budget_exceeded/);
  settleBudget(ledger,"a",10000);
  assert.equal(ledger.orders.one.used,10000);
  reserveBudget(ledger,{...request,id:"b",orderId:"two"});
  settleBudget(ledger,"b",null);
  assert.equal(ledger.scopes.initial.used,210000);
  assert.equal(ledger.entries.b.status,"uncertain");
  settleBudget(ledger,"b",0);
  assert.equal(ledger.scopes.initial.used,210000);
  reserveBudget(ledger,{...request,id:"c",orderId:"three",scope:"recheck"});
  assert.equal(ledger.scopes.recheck.used,200000);
});
test("parallel attempts sharing a ledger cannot send requests beyond the reserved amount",async()=>{
  const ledger={};
  const bound=estimateTextRequest(body);
  let calls=0;
  const provider={responses:{create:async(_request,options)=>{
    assert.equal(options.maxRetries,0);calls++;
    await new Promise(resolve=>setTimeout(resolve,10));
    return {model:body.model,usage:{input_tokens:100,output_tokens:50}};
  }}};
  const guard=guardedProvider(provider,async fn=>fn(ledger),{...request,orderLimit:bound.amount,scopeLimit:bound.amount,maxInput:8000,maxOutput:500});
  const outcomes=await Promise.allSettled([guard.responses.create(body,{maxRetries:5}),guard.responses.create(body,{})]);
  assert.equal(calls,1);
  assert.equal(outcomes[1].reason.code,"ai_budget_exceeded");
  assert.equal(ledger.scopes.initial.used,Math.ceil(1.1*(100*20+50*40)));
});
test("unverified image, model, or retry cannot reach provider",async()=>{
  const ledger={};
  let calls=0;
  const provider={responses:{create:async()=>{calls++;throw Error("lost");}}};
  const guard=guardedProvider(provider,async fn=>fn(ledger),{...request,maxInput:8000,maxOutput:500,attemptLimit:1});
  await assert.rejects(async()=>guard.responses.create({...body,input:[{type:"input_image"}]},{}),/ai_price_unverified/);
  await assert.rejects(async()=>guard.responses.create({...body,model:"unknown"},{}),/ai_price_unverified/);
  await assert.rejects(async()=>guard.responses.create(body,{}),/lost/);
  await assert.rejects(async()=>guard.responses.create(body,{}),/ai_attempt_limit/);
  assert.equal(calls,1);
  assert.equal(Object.values(ledger.entries)[0].status,"uncertain");
});
