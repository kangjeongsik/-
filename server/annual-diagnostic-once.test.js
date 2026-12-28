import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {prepareReport} from "./report.js";
import {opusAnnualGoldenRequest} from "./annual-sonnet-review.js";
import {createOpusAnnualReport} from "./annual-opus-production.js";
import {resumeReport} from "../src/report-request.js";
const code=readFileSync(new URL("./server.js",import.meta.url),"utf8");
const once=runInNewContext(code.slice(code.indexOf("function annualTrialOnce"),code.indexOf("const annualTrial=annualTrialOnce"))+"annualTrialOnce",{setTimeout,clearTimeout});
const owner={sessionHash:"s",deviceHash:"d"},id="TEST-K1234567890";
const blank={name:"",birth:"",time:"",calendar:"solar",leap:false,gender:"female",ziSect:2,timeUnknown:false};
const input={person:{...blank,birth:"1985-04-17",time:"15:25"},partner:blank,relationship:"partners",annualYear:2027};
const args=[owner,1800000,true,id,id,input,2027];
const prepared=prepareReport("annual",input,"2026-12-26","12:00");
const spec=opusAnnualGoldenRequest(prepared);
const text="가까운 사람의 부탁을 받으면 그 자리에서 답하기보다 지금 맡은 일과 약속을 먼저 돌아보세요. 가능한 시간을 확인하세요.";
const closing="건강운: "+text+"\n\n한 해의 마무리: "+text;
async function exercise(t,extra="",options={}){
 const lines=spec.rows.map(({key,facts})=>{
  const ids=new Set();JSON.stringify(facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
  return JSON.stringify({key,witnesses:[...ids],body:key==="closing"?(options.badClosing?text:closing):text+(key==="month1"?" "+extra:"")});
 });
 if(options.spaces)lines[9]=lines[9].replace(',"body":',', "body": ');
 if(options.broken)lines[2]='{"bad"';
 const events=[{type:"message_start",message:{model:spec.wire.model,usage:{input_tokens:10121}}},
 {type:"content_block_delta",delta:{type:"text_delta",text:lines.join("\n")}},
 {type:"message_delta",delta:{stop_reason:options.stop??"end_turn"},usage:{output_tokens:6036}},{type:"message_stop"}];
 const log=t.mock.method(console,"warn",()=>{}),ledger={},store=once(),capture=store.start(...args);let calls=0;
 const generate=()=>createOpusAnnualReport({prepared,transaction:fn=>fn(ledger),policy:{attemptLimit:1,orderId:id,orderLimit:320000,maxInput:32000,maxOutput:7800},
 trialCapture:options.off?undefined:options.fail?()=>{throw Error("capture unavailable")}:capture,
 env:{ANTHROPIC_API_KEY:"fixture",FORTUNE_ANNUAL_OPUS_FUND_LIMIT_USD:"1"},transport:async()=>{calls++;return new Response(events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join(""));}});
 let report,error;try{report=await generate();}catch(e){error=e;}
 await assert.rejects(generate,{code:"ai_attempt_limit"});assert.equal(calls,1);
 const sample=store.take(owner);assert.equal(store.take(owner),null);
 if(extra&&error)assert.ok(!JSON.stringify([log.mock.calls.map(x=>x.arguments),error]).includes(extra));
 log.mock.restore();
 return {report,error,sample,spent:ledger.orders[id].used};
}
test("paid/customer, wrong receipt, wrong input and role cannot opt in",()=>{
 for(const [i,value] of [[0,null],[1,0],[2,false],[3,"K1234567890"],[4,undefined],[4,id+"1"],[5,{...input,person:{...input.person,name:"fixture"}}],[5,{...input,partner:{...blank,time:"10:00"}}],[6,2028]]){
  const a=args.slice();a[i]=value;assert.equal(once().start(...a),undefined);
 }
 assert.match(code,/if\(opusAnnual&&staffModelValidation&&!dev&&mode==="live"/);
 assert.ok(code.indexOf("!validPin(q.body.pin)")<code.indexOf("annualTrial.take(who)"));
 assert.match(code,/annualTrial.close\(who\);\s+rehearsalSessionsActive.stop/);
});
test("same session only, one take, expiry and logout even before async failure",()=>{
 for(const mode of ["take","logout","ttl","session"]){
  let now=0;const db=once(()=>now),a=args.slice();if(mode==="session")a[1]=100;
  const put=db.start(...a);assert.equal(db.start(...a),undefined);
  if(mode==="logout")db.close(owner);
  put({primary:"fixture"});
  if(mode==="session")now=100;if(mode==="ttl")now=900000;
  for(const other of [null,{...owner,sessionHash:"new"},{...owner,deviceHash:"other"}])assert.equal(db.take(other),null);
  assert.equal(Boolean(db.take(owner)),mode==="take");assert.equal(db.take(owner),null);
  assert.equal(db.start(...a),undefined);
 }
});
test("staff client binds opt-in only to first annual receipt",async t=>{
 let headers;t.mock.method(globalThis,"fetch",async(_,o)=>{headers=o.headers;return new Response('{"code":"report_evidence_missing"}',{status:502});});
 for(const [kind,receipt,expected] of [["annual",undefined,false],["annual",id+"0",false],["premium",id,false],["annual",id,true]]){
  await assert.rejects(resumeReport("/api/report",{kind,orderId:id,input},{annualTrialReceipt:receipt}));
  assert.equal(headers["X-Annual-Trial-Once"],expected?id:undefined);
 }
});
for(const extra of ["","충동구매를 피하세요."])test("valid 21, no diagnostic "+extra,async t=>{
 const a=await exercise(t,extra),b=await exercise(t,extra,{off:true});assert.equal(a.sample,null);
 assert.equal(a.report.sections.length,21);assert.deepEqual(a.report.sections,b.report.sections);assert.equal(a.spent,b.spent);
});
for(const [rule,extra] of [["AS06","조건이 맞으면 무조건 성공합니다."],["AS14","지금 결제하세요."]]){
 test(rule+" capture failure does not affect rejection or cost",async t=>{
  const a=await exercise(t,extra);assert.equal(a.sample.detail.rule,rule);assert.equal(a.sample.detail.clause,extra);
  assert.equal(a.sample.detail.month,1);assert.ok(a.sample.detail.evidence.length);assert.equal(a.sample.status,"settled");
  assert.equal(a.sample.trace,a.error.areaFailures[0].trace);assert.equal(a.sample.output,6036);
  for(const opts of [{off:true},{fail:true}]){
   const b=await exercise(t,extra,opts);assert.equal(b.sample,null);assert.equal(a.error.code,b.error.code);assert.equal(a.spent,b.spent);assert.ok(a.spent>0);
  }
 });
 test(rule+" independent record after framing error",async t=>{
  const {sample}=await exercise(t,extra,{broken:true});assert.equal(sample.primary,"invalid_json_line");assert.equal(sample.detail.rule,rule);
 });
}
test("suspect or ambiguous wording omitted",async t=>{
 for(const extra of ["이름 예시. 지금 결제하세요.","전화 000. 지금 결제하세요.","가상누구에게 지금 결제하세요.","sample@example.invalid 무조건 성공합니다.","지금 결제하세요. 지금 결제하세요."]){
  const {sample}=await exercise(t,extra);assert.ok(sample.detail);assert.equal(sample.detail.clause,undefined);assert.equal(sample.detail.match,undefined);
 }
});
test("spaces between JSON fields preserve diagnostic without accepting fragments",async t=>{
 const {sample}=await exercise(t,"이번 달에는 무조건 성공합니다.",{spaces:true});
 assert.equal(sample.detail.match,"무조건");assert.equal(sample.detail.clause,"이번 달에는 무조건 성공합니다.");
});
test("bad closing and truncated response remain errors",async t=>{
 const a=await exercise(t,"",{badClosing:true});assert.equal(a.sample.primary,"closing_format");assert.equal(a.sample.detail,null);
 const b=await exercise(t,"지금 결제하세요.",{stop:"max_tokens"});assert.equal(b.sample.stop,"max_tokens");assert.equal(b.sample.detail,null);
});
