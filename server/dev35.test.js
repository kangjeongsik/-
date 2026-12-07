import assert from "node:assert/strict";
import test from "node:test";
import {catalogFor} from "../src/product-catalog.js";
import {recordSettlement,commissionPayment,updateLead} from "./operations.js";
import {photoInput,photoImageMetrics,createPhotoReport} from "./photo-report.js";
import {guardedProvider} from "./ai-budget.js";

test("device prices and disabled offers take precedence while other products inherit",()=>{
  const settings={catalog:{saju:{price:5000}},stores:{north:{catalog:{saju:{price:4200}},devices:{one:{catalog:{saju:{price:3500},tarot:{enabled:false}}}}}}};
  const offers=catalogFor(settings,"north","2026-11-30",false,"one");
  assert.equal(offers.find(p=>p.key==="saju").price,3500);
  assert.equal(offers.some(p=>p.key==="tarot"),false);
  assert.equal(offers.some(p=>p.key==="premium"),true);
  assert.equal(offers.some(p=>p.key==="face"),false);
  assert.equal(catalogFor(settings,"north","2026-11-30").find(p=>p.key==="saju").price,4200);
});
test("settlement advances once and a refunded order cannot settle",()=>{
  const row={amount:5000,settlement:{storeShare:2000}};
  assert.throws(()=>recordSettlement({...row,provider:"mock"},"confirm",null,"now"),/invalid_state/u);
  assert.throws(()=>recordSettlement(row,"paid","wire-1","later"),/invalid_state/u);
  const confirmed=recordSettlement(row,"confirm",null,"now");
  const paid=recordSettlement(confirmed,"paid","wire-1","later");
  assert.equal(paid.payout.amount,2000);
  assert.equal(recordSettlement(paid,"paid","wire-1","again"),paid);
  assert.throws(()=>recordSettlement(paid,"paid","wire-2","again"),/invalid_state/u);
  const refunded=recordSettlement(row,"refund","refund-1","now");
  assert.equal(refunded.refund.amount,5000);
  assert.throws(()=>recordSettlement(refunded,"confirm",null,"later"),/invalid_state/u);
});
test("commission formula is fixed after a single recorded payment",()=>{
  const lead=updateLead(null,{id:"shop",account:"Sample",stage:"installed",contractValue:100000,commissionBps:1200},{id:"hq",role:"hq"},"now");
  const paid=commissionPayment(lead,"record-1","later");
  assert.equal(paid.commissionPayment.amount,12000);
  assert.equal(commissionPayment(paid,"record-1","again"),paid);
  assert.throws(()=>commissionPayment(paid,"record-2","again"),/invalid_state/u);
});
test("photo consent is required and simulated vision needs a continuous palm trace",async()=>{
  const input={image:"data:image/jpeg;base64,/9j/AAAA",hand:"right",consent:true};
  const model="gpt-6.2-sol",ledger={};
  assert.throws(()=>photoInput({...input,consent:false},"palm"),/invalid_input/u);
  let output={usable:false,features:[]};
  let calls=0;
  const provider={responses:{create:async (request,options)=>{
    calls++;
    assert.equal(request.store,false);
    assert.equal(options.maxRetries,0);
    assert.equal(request.input[0].content[1].image_url,input.image);
    return {model,status:"completed",usage:{input_tokens:100,output_tokens:20,input_tokens_details:{cached_tokens:0}},
      output_text:JSON.stringify(output)};
  }}};
  const policy={orderId:"fixture",orderLimit:1500000,maxInput:64000,maxOutput:800,attemptLimit:3};
  const transaction=async work=>work(ledger);
  await assert.rejects(createPhotoReport(guardedProvider(provider,transaction,policy),model,"palm",input),/ai_price_unverified/u);
  assert.equal(calls,0);
  const guarded=guardedProvider(provider,transaction,{...policy,verifiedImage:{model,maxImageTokens:4096}});
  await assert.rejects(createPhotoReport(guarded,model,"palm",input),/photo_retake/u);
  output={usable:true,features:[{key:"life",x:.3,y:.5}]};
  await assert.rejects(createPhotoReport(guarded,model,"palm",input),/photo_retake/u);
  output.features[0]={...output.features[0],shape:"curved",trace:[{x:.4,y:.35},{x:.3,y:.5},{x:.37,y:.65}]};
  output.features.push({key:"head",x:.5,y:.5});
  const result=await createPhotoReport(guarded,model,"palm",input,[2,10,.1]);
  assert.equal(result.features.length,1);
  assert.equal(result.report.sections[0].key,"life");
  assert.match(result.report.sections[0].observation,/굽은 주름/u);
  assert.match(result.report.sections[0].observation,/엄지 밑/u);
  assert.equal(result.report.usage.estimatedUsd,.0004);
  assert.equal(calls,3);
  assert.equal(ledger.orders.fixture.attempts,3);
  assert.ok(!JSON.stringify(result).includes(input.image));
  assert.ok(!JSON.stringify(result).includes("trace"));
});
test("photo audit measures JPEG dimensions and rejects missing frame headers",()=>{
  const frame=Buffer.from("ffd8ffc00008080200040001ffd9","hex");
  const data=bytes=>"data:image/jpeg;base64,"+bytes.toString("base64");
  assert.deepEqual(photoImageMetrics(data(frame)),{bytes:frame.length,width:1024,height:512});
  assert.equal(photoImageMetrics(data(frame.subarray(0,5))).width,null);
});
