import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {prepareReport} from "./report.js";
import {opusAnnualGoldenRequest,streamOpusAnnualGolden} from "./annual-sonnet-review.js";
import {photoCulturePrompt} from "./face-recovery-culture.js";
import {faceConsultationPrompt} from "./face-ai-consultation.js";
import {repetitionCounts} from "./reading-repetition.js";

test("Gold text and all 21 witnesses survive, repeated copy warns once without a retry",async t=>{
 const person={birth:"1985-04-17",time:"15:25",gender:"female",calendar:"solar"};
 const prepared=prepareReport("annual",{person,annualYear:2027},"2026-12-26","12:00");
 const spec=opusAnnualGoldenRequest(prepared);
 assert.equal(spec.wire.model,"claude-opus-5-6");
 const system=spec.wire.system,original=system.slice(system.indexOf("[상담 문체 강화:"),system.lastIndexOf("\n21개 항목을 대조"));
 assert.equal(createHash("sha256").update(original.trim()).digest("hex"),"b2d19998be6be69daf8c87837ef02113ff7cd6d8a390a1bb8a3ff8de776622f4");
 assert.ok(spec.inputBound<=32000&&spec.rows.length===21&&JSON.parse(spec.wire.messages[0].content).natalAnchors);
 const body="이 시기에는 가까운 사람의 부탁을 들으면 그 자리에서 답하기보다 지금 맡은 일과 약속을 먼저 돌아보세요.";
 const text=spec.rows.map(row=>{
   const ids=new Set();
   JSON.stringify(row.facts,(k,v)=>{if(k==="id")ids.add(v);return v});
   return JSON.stringify({key:row.key,body,witnesses:[...ids]});
 }).join("\n")+"\n";
 const events=[{type:"message_start",message:{model:spec.wire.model,usage:{input_tokens:1000}}},
   {type:"content_block_delta",delta:{type:"text_delta",text}},
   {type:"message_delta",delta:{stop_reason:"end_turn"},usage:{output_tokens:2000}},{type:"message_stop"}];
 const warn=t.mock.method(console,"warn",()=>{});
 let calls=0;
 const result=await streamOpusAnnualGolden({prepared,transport:async()=>{
   calls++;return new Response(events.map(event=>"data: "+JSON.stringify(event)+"\n\n").join(""));
 }});
 assert.equal(calls,1);assert.equal(result.complete,true,JSON.stringify(result.issues));
 assert.equal(result.sections.length,21);
 assert.deepEqual(warn.mock.calls.map(c=>c.arguments),[["[reading repetition]","annual",{body:20,sentence:20,opening:20}]]);
});
test("different follow-ups with same opening and distinct original sections",()=>{
 assert.deepEqual(repetitionCounts(["먼저 살펴볼게요. 첫 장입니다.","먼저  살펴볼게요. 둘째 장입니다."]),{body:0,sentence:1,opening:1});
 assert.deepEqual(repetitionCounts(["1월을 봅니다.","11월을 봅니다."]),{body:0,sentence:0,opening:0});
});
test("face: verified observations first, no generated narrator in source mode",()=>{
 const {prompt,schema}=photoCulturePrompt("face",undefined,{faceConsultation:true,sourceFirst:true,audience:"adult"});
 assert.match(prompt,/윤곽·간격·방향/);assert.match(prompt,/우선 모양만 기록/);
 assert.ok(!schema.properties.faceConsultation);
 const legacy=faceConsultationPrompt("adult");
 assert.match(legacy,/첫 문장을 대조/);assert.match(legacy,/전통 상징/);assert.match(legacy,/개인정보/);
});
