import assert from "node:assert/strict";
import test from "node:test";
import {localProductModels,orderReportModel,premiumReportModel,premiumStarterModel,resolveReportModel} from "./model-policy.js";
import {modelComparisonSample,ownerOverview,productCostOverview} from "./operations.js";
import {prepareReport} from "./report.js";
import {destinyGroups} from "./destiny-evidence.js";
import {consultationScenes} from "../src/consultation-scenes.js";
import {palmCaptureHasDetail} from "../src/kiosk-devices.js";

const astra="gpt-6.2-astra",sol="gpt-6.2-sol";

test("reviewed local product defaults respect overrides and paid order models",()=>{
  assert.deepEqual(localProductModels,{saju:sol,premium:premiumStarterModel,tarot:sol,couple:sol,annual:astra});
  for(const [kind,model] of Object.entries(localProductModels)){
    assert.equal(resolveReportModel({},kind,{local:true}),model);
    assert.equal(resolveReportModel({},kind,{local:false}),kind==="premium"?premiumStarterModel:astra);
    assert.equal(resolveReportModel({reportModelsByProduct:{[kind]:astra}},kind,{local:true,environment:sol}),kind==="premium"?premiumStarterModel:astra);
  }
  assert.equal(resolveReportModel({}, "premium",{local:true,environment:astra}),premiumStarterModel);
  assert.equal(orderReportModel(sol,{paidModel:astra}),astra);
  assert.equal(orderReportModel(astra,{paidModel:astra,comparison:sol}),sol);
});

test("comparison uses the verified archive model and leaves missing values unmeasured",()=>{
  const record={mode:"actual_api",kind:"annual",totalMs:76430,report:{sections:[{}],
    usage:{model:sol,input:9701,output:2915,cached:0,estimatedUsd:.048552,retries:0,validationIssues:[]}}};
  assert.equal(modelComparisonSample(record,"annual",astra),null);
  assert.equal(modelComparisonSample({...record,mode:"demo"},"annual",sol),null);
  assert.equal(modelComparisonSample(record,"annual",sol).output,2915);
  assert.equal(modelComparisonSample(null,"annual",sol),null);
});

test("HQ records requested models and validation issues while owner cost stays private",()=>{
  const sale={amount:7000,productKey:"annual",storeId:"store",settlement:{type:"direct",fee:100},
    reportAttempts:[{aiKrw:90,modelSelection:{atPayment:astra,atReading:sol,requested:astra},
      usage:{model:astra,estimatedUsd:.048,validationIssues:[{key:"month1",rule:"numeric_date"}]}}]};
  const cost=productCostOverview([sale],{}).annual;
  assert.equal(cost.modelSelections[[astra,sol,astra].join(" / ")],1);
  assert.equal(cost.validationErrors,1);
  assert.equal(cost.contributionRevenue,7000);
  assert.equal(cost.contributionKrw,6810);
  assert.doesNotMatch(JSON.stringify(ownerOverview([sale],"store")),/astra|estimatedUsd|aiKrw|modelSelection/u);
});

test("photo results group observations, camera avoids describing sub-HD frames as detailed",()=>{
  const sections=[{key:"outline",title:"얼굴 윤곽",body:"관찰 항목 설명"},{key:"eyes",title:"눈 주변",body:"전통문화 해설"}];
  const scenes=consultationScenes({type:"face",report:{mode:"ai",sections}});
  assert.equal(scenes[0].facts.length,2);
  assert.equal(scenes[1].finale,true);
  assert.equal(palmCaptureHasDetail(640,480),false);
  assert.equal(palmCaptureHasDetail(720,1280),true);
});

test("five text product schemas preserve their report contracts",()=>{
  const person={birth:"1985-04-17",gender:"female",time:"15:25"};
  const date="2026-11-30";
  const counts={saju:11,premium:46,tarot:7,couple:15,annual:21};
  const inputs={saju:{person},premium:{person},tarot:{topic:"business",cards:[2,3,4].map(index=>
    ({id:`M${index}`,reversed:false}))},couple:{person,partner:person},annual:{person}};
  for(const [kind,count] of Object.entries(counts)){
    const prepared=prepareReport(kind,inputs[kind],date);
    assert.equal(Object.keys(prepared.labels).length,count);
    if(kind==="premium")assert.equal(destinyGroups(prepared).length,18);
    if(kind==="annual")assert.equal(Object.keys(prepared.labels).filter(key=>/^month\d+$/u.test(key)).length,12);
  }
});
