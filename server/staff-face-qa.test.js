import test from "node:test";
import assert from "node:assert/strict";
import {guardedProvider} from "./ai-budget.js";
import {admitStaffFace,staffFaceActive,staffFaceConfig,staffFaceHasCapacity,staffFacePolicy} from "./staff-face-qa.js";

const env={FORTUNE_STAFF_FACE_QA:"1",FORTUNE_STAFF_FACE_QA_USD:"1.50",FORTUNE_STAFF_FACE_QA_UNTIL:"2026-12-18T12:30:00Z"};
const config=staffFaceConfig(env);
const vision={model:"gpt-5.2",maxImageTokens:50000};
const now=Date.parse("2026-12-18T12:01:00Z");
const request={model:"gpt-5.2",store:false,max_output_tokens:6500,input:[{role:"user",content:[
  {type:"input_text",text:"Synthetic no-image-data test. Mock only."},
  {type:"input_image",image_url:"data:image/jpeg;base64,/9j/AA==",detail:"high"}
]}]};

test("requires explicit bounded opt-in, model, verified image ceiling, and original campaign deadline",()=>{
  assert.equal(staffFaceConfig({}),null);
  assert.equal(staffFaceConfig({...env,FORTUNE_STAFF_FACE_QA_USD:"1.500001"}),null);
  assert.equal(staffFaceConfig({...env,FORTUNE_STAFF_FACE_QA_UNTIL:"2026-12-18T12:30:01Z"}),null);
  assert.equal(staffFaceActive(config,vision,now),true);
  assert.equal(staffFaceActive(config,vision,config.endsAt),false);
  assert.equal(staffFaceActive(config,{...vision,maxImageTokens:64000},now),false);
  assert.equal(staffFaceActive(config,{...vision,maxImageTokens:0},now),false);
  assert.equal(staffFaceActive(config,{...vision,model:"gpt-6.3-astra"},now),false);
});

test("exact guarded model call admitted at most once each and only for three distinct orders, including failed attempts",async()=>{
  const ledger={};
  let calls=0;
  const fake={responses:{create:async(body,options)=>{
    assert.equal(body.store,false);
    assert.equal(options.maxRetries,0);
    if(++calls===2)throw Error("mock transport timeout");
    return {model:"gpt-5.2-2025-12-11",usage:{input_tokens:8000,output_tokens:1000}};
  }}};
  const run=async(orderId,at=now)=>guardedProvider(fake,async action=>action(ledger),staffFacePolicy(orderId,config,vision),
    state=>admitStaffFace(state,{orderId,config,vision},at)).responses.create(request);
  await assert.rejects(run("closed",config.endsAt),{code:"ai_budget_unconfigured"});
  assert.equal(calls,0);
  await run("1");
  await assert.rejects(run("1"),{code:"ai_attempt_limit"});
  await assert.rejects(run("2"),/mock transport timeout/);
  await assert.rejects(run("2"),{code:"ai_attempt_limit"});
  await run("3");
  await assert.rejects(run("4"),{code:"ai_budget_exceeded"});
  assert.equal(calls,3);
  assert.equal(staffFaceHasCapacity(ledger,config),false);
  assert.ok(Object.values(ledger.entries).every(e=>e.amount<=420000));
  assert.equal(Object.values(ledger.entries).filter(e=>e.status==="uncertain").length,1);
  assert.ok(Object.values(ledger.scopes)[0].used<=1500000);
});

