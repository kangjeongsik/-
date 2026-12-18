import {test} from "node:test";
import assert from "node:assert/strict";
import {guardedProvider} from "./ai-budget.js";
import {staffFaceConfig,staffFaceActive,staffFaceHasCapacity,admitStaffFace,staffFacePolicy} from "./staff-face-qa.js";
import {staffFaceBomiConfig,reserveStaffFaceBomi} from "./staff-face-bomi.js";

const env={FORTUNE_STAFF_FACE_PILOT:"1",FORTUNE_STAFF_FACE_PILOT_UNTIL:"2026-12-19T00:30:00Z",
 FORTUNE_STAFF_FACE_PILOT_BOMI_USD:"0.24",FORTUNE_STAFF_FACE_PILOT_BOMI_VERIFIED_USD_PER_UNIT:"0.0001"};
const now=Date.parse("2026-12-19T00:00:00Z");
const vision={model:"gpt-5.2",maxImageTokens:45000};
const scope="staff-face-verified-20261218";

test("single pilot requires fresh explicit opt-in and endpoint rate with hard KST ending",()=>{
 assert.equal(staffFaceConfig({...env,FORTUNE_STAFF_FACE_PILOT:"0"}),null);
 assert.equal(staffFaceConfig({...env,FORTUNE_STAFF_FACE_PILOT_BOMI_VERIFIED_USD_PER_UNIT:undefined}),null);
 assert.equal(staffFaceBomiConfig({...env,FORTUNE_STAFF_FACE_PILOT_BOMI_VERIFIED_USD_PER_UNIT:"0.000301"}),null);
 assert.equal(staffFaceBomiConfig({...env,FORTUNE_STAFF_FACE_PILOT_UNTIL:"2026-12-19T15:00:00Z"}),null);
 const cfg=staffFaceConfig(env);
 assert.equal(staffFaceActive(cfg,vision,now),true);
 assert.equal(staffFaceActive(cfg,vision,cfg.startsAt-1),false);
 assert.equal(staffFaceActive(cfg,vision,cfg.endsAt),false);
});

test("one new guarded vision call retains old usage and cannot self-reopen on retry or another order",async()=>{
 const cfg=staffFaceConfig(env);
 const ledger={orders:{old:{used:39501,attempts:1}},scopes:{[scope]:{used:39501}}};
 const request={model:"gpt-5.2",store:false,max_output_tokens:6500,input:[{role:"user",content:[
  {type:"input_text",text:"Mock only."},{type:"input_image",image_url:"data:image/jpeg;base64,/9j/AA==",detail:"high"}
 ]}]};
 let calls=0;
 const ai={responses:{create:async()=>{calls++;return {model:"gpt-5.2",usage:{input_tokens:5000,output_tokens:2000}};}}};
 const run=async orderId=>guardedProvider(ai,async op=>op(ledger),staffFacePolicy(orderId,cfg,vision),
  state=>admitStaffFace(state,{orderId,config:cfg,vision},now)).responses.create(request);
 assert.equal(staffFaceHasCapacity(ledger,cfg),true);
 await assert.rejects(run("old"),{code:"ai_attempt_limit"});
 await run("pilot");
 await assert.rejects(run("other"),{code:"ai_budget_exceeded"});
 await assert.rejects(run("pilot"),{code:"ai_attempt_limit"});
 assert.equal(calls,1);
 assert.equal(ledger.orders.old.used,39501);
 assert.equal(ledger.singleFacePilotOrder,"pilot");
 assert.ok(ledger.scopes[scope].used>39501);
 assert.equal(staffFaceHasCapacity(ledger,cfg),false);
});

test("one Bomi reservation independently preserves old spend and accepts only the approved UTF-8 bound",()=>{
 const campaign=staffFaceBomiConfig(env);
 const ledger={used:12340,reservations:{old:{amount:12340}}};
 const reserve=(orderId,units,at=now)=>reserveStaffFaceBomi(ledger,{campaign,orderId,characters:833,units,now:at});
 assert.equal(reserve("too_many",2401),"budget_limit");
 assert.equal(reserve("late",2021,campaign.expires),"budget_limit");
 assert.equal(reserve("voice",2021),"ok");
 assert.equal(ledger.used,214440);
 assert.deepEqual(ledger.reservations.old,{amount:12340});
 assert.equal(reserve("once_more",2021),"budget_limit");
 assert.equal(reserve("voice",2021),"already_requested");
});
