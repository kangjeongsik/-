import test from "node:test";
import assert from "node:assert/strict";
import {prepareReport,reportFailure,withProviderSlot} from "./report.js";
import {createLiveTarot,liveTarotInput} from "./tarot-live.js";
import {tarotQuestions} from "../src/tarot-question-bank.js";
import {estimateTextRequest} from "./ai-budget.js";

const cards=[{id:"2-1",reversed:false},{id:"0-9",reversed:true},{id:"M5",reversed:false}];
const prep=(topic="business",questionId="launch")=>({
  ...prepareReport("tarot",{topic,questionId,cards},"2026-12-12"),curatedTarot:true
});
const sol="gpt-6.2-sol",astra="gpt-6.3-astra";
const sample=(s,n)=>Array.from({length:n},(_,i)=>" "+(i+1)+s).join("");
function fixture(){
  const d={summary:{spoken:"주문부터 전달까지 책임질 수 있는 수량이 분명하다면, 지금 소량으로 먼저 판매해 보세요."}};
  for(const key of ["past","present","direction","connection","caution","advice"]){
    const c=liveTarotInput(prep()).cards.find(c=>c.position===key);
    const label=c?.label??key;
    d[key]={...c&&{id:c.id,reversed:c.reversed},spoken:label+sample("시험 판매 조건을 확인해 보세요.",6),
      qr:label+sample("구매자가 직접 결제할 수 있는지 보세요.",10)};
  }
  for(const id of ["advance","refine","pause"])d[id]={id,when:id+" 어떤 점을 우선할 때인지 보세요.",
    tradeoff:id+" 원하는 답을 얻지만 시간은 조금 필요해요.",spoken:id+sample("판매 기준부터 확인하세요.",10),qr:id+sample("먼저 상품의 가격을 정해 보세요.",24)};
  return d;
}
function mock(...outputs){
  const calls=[];
  const ai={responses:{async create(body,options){
    calls.push(body);
    assert.equal(options.maxRetries,0);
    assert.ok(estimateTextRequest(body).inputBound<=22000);
    const data=outputs.shift();
    if(data instanceof Error)throw data;
    return {model:body.model,status:"completed",usage:{input_tokens:100,output_tokens:200},
      ...typeof data==="string"?{output_text:data}:data?.output?data:{output_text:JSON.stringify(data)}};
  }}};
  return {calls,run:()=>createLiveTarot(ai,prep(),{withProviderSlot,reportFailure})};
}
test("Sol alone; film and QR share the conclusion and preserve authored door identity and media",async()=>{
  const m=mock(fixture()),r=await m.run();
  assert.deepEqual(m.calls.map(c=>c.model),[sol]);
  assert.equal(r.mode,"ai");assert.equal(r.editorialVersion,"card-answers-v3-live");
  assert.equal(r.sections.length,7);assert.equal(r.sections[0].qrBody,r.sections[0].body);
  assert.notEqual(r.sections[1].qrBody,r.sections[1].body);
  assert.deepEqual(r.tarotEndings.map(d=>[d.id,d.media]),[["advance","summit"],["refine","lake"],["pause","garden"]]);
  for(const d of r.tarotEndings)assert.ok(d.qrBody.startsWith(d.when+"\n\n"+d.tradeoff+"\n\n"+d.id));
  assert.doesNotMatch(m.calls[0].input,/기존 고객/);
  assert.equal(r.usage.estimatedUsd,0.0022);
});
test("Astra replaces only failed sections and mismatched door; ignores overbroad patch",async()=>{
  const d=fixture(),replacement=fixture();
  d.present.qr=d.present.qr.replace("역방향","정방향");
  d.refine.id="pause";
  replacement.past.spoken="덮어쓰지 않음";
  const m=mock(d,replacement),r=await m.run();
  assert.deepEqual(m.calls.map(c=>c.model),[sol,astra]);
  assert.deepEqual(m.calls[1].text.format.schema.required,["present","refine"]);
  assert.ok(m.calls[1].max_output_tokens<5600);
  assert.equal(r.sections[1].body,d.past.spoken);
  assert.equal(r.sections[2].qrBody,replacement.present.qr);
  assert.equal(r.usage.estimatedUsd,0.011);
});
test("one whole fallback only for unusable response",async()=>{
  const m=mock("broken",fixture());
  const r=await m.run();
  assert.equal(r.usage.retries,1);assert.equal(m.calls[1].text.format.schema.required.length,10);
});
test("unrepaired copy fails closed with two billed attempts",async()=>{
  const d=fixture();d.refine.when=d.pause.when;
  const m=mock(d,d);
  await assert.rejects(m.run,e=>e.message==="repeated_content"&&e.reportUsage.attempts.length===2);
  assert.equal(m.calls.length,2);
});
test("no fallback on budget, configuration errors or refusals",async()=>{
  for(const fail of [Object.assign(Error("budget"),{code:"ai_budget_exceeded"}),Object.assign(Error("auth"),{status:401}),
      {output:[{content:[{type:"refusal"}]}]}]){
    const m=mock(fail);await assert.rejects(m.run);assert.equal(m.calls.length,1);
  }
});
test("40 question contexts stay distinct, three routes each, including non-standard lane ordering",()=>{
  const questions=new Set();
  for(const topic of ["love","crush","reunion","money","work","study","business","relationships","career","general"]){
    for(const q of tarotQuestions(topic)){
      const context=liveTarotInput(prep(topic,q.id));
      assert.equal(context.question,q.title);
      assert.deepEqual(context.cards.map(c=>c.id),cards.map(c=>c.id));
      assert.equal(new Set(context.doors.map(d=>d.media)).size,3);
      questions.add(context.question);
    }
  }
  assert.equal(questions.size,40);
});

test("duplicate sentences are repaired in their section only",async()=>{
  const d=fixture();d.advice.spoken="지금 바로 해야 할 일을 확인하세요. ".repeat(4);
  const m=mock(d,fixture());await m.run();assert.deepEqual(m.calls[1].text.format.schema.required,["advice"]);
});

test("off-topic business reading is corrected, not published as romance",async()=>{
  const d=fixture();d.present.qr+=" 짝사랑을 고백하세요.";
  const m=mock(d,fixture());const r=await m.run();
  assert.equal(r.usage.repairCode,"tarot_scope_mismatch");
  assert.deepEqual(m.calls[1].text.format.schema.required,["present"]);
});
