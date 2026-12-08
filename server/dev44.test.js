import assert from "node:assert/strict";
import test from "node:test";
import {createReport,prepareReport,premiumOutputLimit} from "./report.js";
import {destinyGroups} from "./destiny-evidence.js";
import {guardedProvider} from "./ai-budget.js";
import {paymentReadiness} from "./payment.js";
import {captureGeometry} from "../src/photo-landmarks.js";
import {cameraProblem,stopKioskCamera} from "../src/kiosk-devices.js";

const person={birth:"1985-04-17",time:"15:25",gender:"female"};
const date="2026-11-30";
const model="gpt-6.2-astra";

test("annual keeps 21 sections and saves good months before a budgeted single-field repair",async()=>{
  const prepared=prepareReport("annual",{person,annualYear:2027},date);
  const checkpoints=[];
  const requests=[];
  const ledger={};
  const provider={responses:{create:async(body,options)=>{
    assert.equal(options.maxRetries,0);
    const fields=body.text.format.schema.properties.sections.required;
    const evidence=JSON.parse(body.input);
    const repair=Boolean(evidence.repair);
    requests.push({fields,tokens:body.max_output_tokens,sentMonths:evidence.timing.months.length});
    const sections={},grounding={};
    for(const field of fields){
      sections[field]=/^month\d+$/u.test(field)?`2027년 ${field.slice(5)}월에 살펴보는 ${prepared.labels[field]}의 흐름입니다.`:`2027년 1월부터 12월까지 살펴보는 ${prepared.labels[field]}의 흐름입니다.`;
      grounding[field]=field==="summary"?["birth_chart","seasonal_timing"]:["seasonal_timing"];
    }
    if(!repair)sections.month3="3월 15일 계약이 확정됩니다. 성공 확률은 80%입니다.";
    return {model,status:"completed",usage:{input_tokens:1000,output_tokens:500,input_tokens_details:{cached_tokens:500}},
      output_text:JSON.stringify({sections,grounding})};
  }}};
  const guarded=guardedProvider(provider,async work=>work(ledger),{
    orderId:"annual",scope:"recheck",orderLimit:1500000,scopeLimit:5000000,maxInput:64000,maxOutput:10500,attemptLimit:4
  });
  const result=await createReport(guarded,model,prepared,{onCheckpoint:(_,sections)=>checkpoints.push(sections.map(({key})=>key))});
  assert.equal(result.sections.length,21);
  assert.equal(result.sections.filter(({key})=>/^month\d+$/u.test(key)).length,12);
  assert.deepEqual(result.usage.validationIssues,[{key:"month3",rule:"numeric_date"},{key:"month3",rule:"numeric_probability"}]);
  assert.equal(result.usage.cached,1000);
  assert.equal(checkpoints[0].length,20);
  assert.ok(!checkpoints[0].includes("month3"));
  assert.deepEqual(requests[1],{fields:["month3"],tokens:1600,sentMonths:1});
  assert.equal(Object.values(ledger.entries).filter(({status})=>status==="settled").length,2);
});

test("premium keeps all groups and output ceilings",()=>{
  const report=prepareReport("premium",{person},date);
  const groups=destinyGroups(report);
  assert.equal(groups.length,18);
  assert.equal(new Set(groups.flatMap(({keys})=>keys)).size,46);
  assert.ok(groups.every(({keys})=>premiumOutputLimit(keys)>=2660&&premiumOutputLimit(keys)<=4500));
});

test("missing devices stay unconfirmed and camera cleanup stops every track",()=>{
  assert.equal(paymentReadiness("nice",true),"unavailable");
  assert.equal(paymentReadiness("mock",false),"unavailable");
  assert.equal(paymentReadiness("mock",true),"mock");
  assert.match(cameraProblem({name:"NotAllowedError"}),/권한이 거부/u);
  assert.match(cameraProblem({name:"NotFoundError"}),/USB 연결/u);
  assert.ok(captureGeometry({landmarks:[]},"palm","right").error);
  const stopped=[];
  stopKioskCamera({getTracks:()=>[1,2].map(id=>({stop:()=>stopped.push(id)}))});
  assert.deepEqual(stopped,[1,2]);
});
