import {test} from "node:test";
import assert from "node:assert/strict";
import {guardedProvider} from "./ai-budget.js";
import {staffFaceConfig,staffFaceActive,staffFaceHasCapacity,staffFacePolicy,admitStaffFace} from "./staff-face-qa.js";
import {staffFaceBomiConfig,reserveStaffFaceBomi} from "./staff-face-bomi.js";
import {staffFaceContinuingConfig} from "./staff-face-continuing.js";

const env={FORTUNE_STAFF_FACE_CONTINUING:"1",FORTUNE_STAFF_FACE_CONTINUING_VISION_USD:"0.90",
 FORTUNE_STAFF_FACE_CONTINUING_BOMI_USD:"0.25",FORTUNE_STAFF_FACE_CONTINUING_IMAGE_USD:"4",
 FORTUNE_STAFF_FACE_CONTINUING_BOMI_VERIFIED_USD_PER_UNIT:"0.0001"};
const vision={model:"gpt-5.2",maxImageTokens:50000};
test("continuing requires explicit aggregated budget and verified pricing; no date-based expiry",()=>{
 assert.equal(staffFaceContinuingConfig({}),null);
 for(const patch of [
  {FORTUNE_STAFF_FACE_CONTINUING:"0"},{FORTUNE_STAFF_FACE_CONTINUING_VISION_USD:"4.000001"},
  {FORTUNE_STAFF_FACE_CONTINUING_BOMI_USD:"2.000001"},{FORTUNE_STAFF_FACE_CONTINUING_IMAGE_USD:"4.000001"},
  {FORTUNE_STAFF_FACE_CONTINUING_BOMI_VERIFIED_USD_PER_UNIT:"NaN"},
  {FORTUNE_STAFF_FACE_CONTINUING_BOMI_VERIFIED_USD_PER_UNIT:"0.000301"}
 ])assert.equal(staffFaceContinuingConfig({...env,...patch}),null);
 assert.equal(staffFaceActive(staffFaceConfig(env),vision,Date.parse("2027-01-01")),true);
 assert.equal(staffFaceBomiConfig(env).expires,Infinity);
 const dated=staffFaceConfig({FORTUNE_STAFF_FACE_QA:"1",FORTUNE_STAFF_FACE_QA_USD:"1.50",FORTUNE_STAFF_FACE_QA_UNTIL:"2026-12-18T12:30:00Z"});
 assert.equal(staffFaceActive(dated,vision,Date.parse("2027-01-01")),false);
});

test("multiple distinct paid analysis attempts use one persistent lifetime scope; unknown charge never frees money",async()=>{
 let ledger={};
 let calls=0;
 const ai={responses:{create:async()=>{calls++;throw Error("mock uncertain");}}};
 const cfg=staffFaceConfig(env);
 const request={model:"gpt-5.2",store:false,max_output_tokens:6500,input:[{role:"user",content:[
  {type:"input_text",text:"Mock only."},{type:"input_image",image_url:"data:image/jpeg;base64,/9j/AA==",detail:"high"}
 ]}]};
 const attempt=async id=>guardedProvider(ai,async fn=>fn(ledger),staffFacePolicy(id,cfg,vision),
  state=>admitStaffFace(state,{orderId:id,config:cfg,vision},Date.parse("2027-01-01"))).responses.create(request);
 await assert.rejects(attempt("a"),/mock uncertain/);
 ledger=JSON.parse(JSON.stringify(ledger)); // persisted state loaded in another process.
 await assert.rejects(attempt("a"),{code:"ai_attempt_limit"});
 await assert.rejects(attempt("b"),/mock uncertain/);
 await assert.rejects(attempt("c"),{code:"ai_budget_exceeded"});
 assert.equal(calls,2);
 assert.equal(Object.keys(ledger.entries).length,2);
 assert.ok(Object.values(ledger.entries).every(row=>row.status==="uncertain"));
 assert.ok(ledger.scopes["staff-face-verified-continuing-v1"].used<=900000);
 assert.equal(staffFaceHasCapacity({...ledger,entries:{}},cfg),false);
 assert.equal(staffFaceHasCapacity({orders:[]},cfg),false);
});

test("standing Bomi sustains separate orders and preserves debits after restart and new dates",()=>{
 const cfg=staffFaceBomiConfig(env);
 let ledger={};
 const hold=(orderId,day)=>reserveStaffFaceBomi(ledger,{campaign:cfg,orderId,characters:400,units:1000,now:Date.parse(day)});
 assert.equal(hold("one","2026-12-19"),"ok");
 ledger=JSON.parse(JSON.stringify(ledger));
 assert.equal(hold("one","2026-12-20"),"already_requested");
 assert.equal(hold("two","2026-12-21"),"ok");
 assert.equal(hold("three","2026-12-22"),"budget_limit");
 assert.equal(ledger.used,200000);
 ledger.used=0;
 assert.equal(hold("corrupt","2026-12-22"),"budget_limit");
});
