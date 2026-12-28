import {createOpusPremiumReport} from "./premium-opus-production.js";
import {prepareReport} from "./report.js";
import {premiumClaudeSpecs,validatePremiumClaudeStreams} from "./premium-opus-r31-candidate.js";
import {premiumSpokenFlowVersion} from "./premium-spoken-flow.js";
import test from "node:test";
import assert from "node:assert/strict";
const p={...prepareReport("premium",{person:{birth:"1992-04-17",gender:"female",calendar:"solar",time:"",timeUnknown:true}},"2026-12-25","12:00"),compactPremium:true,premiumSpokenFlow:premiumSpokenFlowVersion,readingReview:{mode:"candidate-year",focus:"",plainLanguage:true}};
const [s]=premiumClaudeSpecs(p);
const note=n=>({headline:"작은 발걸음",body:"지금 할 일을 살펴보세요. ".repeat(n)});
const base=s.keys.map(key=>({key,...note(s.windows[key].length?5:31),...(s.windows[key].length?{highlights:Object.fromEntries(s.windows[key].map(k=>[k,note(5)]))}:{})}));
for(const [name,fn] of Object.entries({ok:()=>{},oversize:b=>{for(const x of b)if(!x.highlights)x.body=note(46).body;},unknown:b=>b[0].key="private_value",broken:b=>b[0]="private_value",omit:b=>b.pop(),body44:b=>b[0].body="가".repeat(44),short:b=>b[0].body="가".repeat(50),headline:b=>b[0].headline="가".repeat(116),badField:b=>b[0].extra=true,missingMonth:b=>delete b[10].highlights,shortMonth:b=>Object.values(b[10].highlights)[0].body="짧음",duplicate:b=>b.push(b[0]),repeat:b=>b[0].body="가".repeat(45)+". "+b[0].body+"가".repeat(45)+".",maxTokens:b=>b.pop()})){
test(name,async()=>{
const b=structuredClone(base);fn(b);let calls=0;
const transport=async()=>{calls++;return new Response([{type:"message_start",message:{model:s.model,usage:{input_tokens:100}}},{type:"content_block_delta",delta:{type:"text_delta",text:b.map(v=>typeof v==="string"?v:JSON.stringify(v)).join("\n")}},{type:"message_delta",delta:{stop_reason:name==="maxTokens"?"max_tokens":"end_turn"},usage:{output_tokens:100}},{type:"message_stop"}].map(v=>"data: "+JSON.stringify(v)+"\n\n").join(""))};
if(name==="broken"){
  const ledger={},logs=[],old=console.warn;
  const generate=()=>createOpusPremiumReport({prepared:p,transport,transaction:async fn=>fn(ledger),
   policy:{orderId:"synthetic",orderLimit:850000,attemptLimit:1},env:{ANTHROPIC_API_KEY:"fixture",FORTUNE_PREMIUM_OPUS_FUND_LIMIT_USD:"1"}});
  try{
    console.warn=(...args)=>logs.push(args);
    await assert.rejects(generate,e=>e.code==="missing_sections"&&!JSON.stringify(e.reportUsage).includes("private_value")&&!e.reportUsage.failureDiagnostic);
    await assert.rejects(generate,{code:"ai_attempt_limit"});
  }finally{console.warn=old}
  assert.equal(calls,1);
  assert.deepEqual(logs,[["[PREMIUM VALIDATION]",{rule:"invalid_json",section:null,missingCount:1,stop:"end_turn",output:100,cap:10000,firstChapterMs:null}]]);
  return;
}
const r=await validatePremiumClaudeStreams({prepared:p,transport,approveMicroUsd:s.reserveMicroUsd});
assert.equal(calls,1);
if(name==="oversize"){
 assert.equal(r.complete,true);assert.equal(r.report.sections.length,12);
 assert.ok(r.report.lengthWarnings.some(x=>x.target===4900&&x.bodySize>4900));return;
}
assert.equal(r.complete,name==="ok");
if(r.complete)return assert.equal(r.failureDiagnostic,undefined);
const rules={unknown:"premium_claude_shape",broken:"invalid_json",omit:"missing_sections",body44:"body_short",short:"length_outside_target",headline:"headline_long",badField:"premium_claude_shape",missingMonth:"premium_claude_windows",shortMonth:"body_short",duplicate:"premium_claude_shape",repeat:"repeated_content",maxTokens:"provider_response_failed"};
const stop=name==="maxTokens"?"max_tokens":"end_turn";
const section=["unknown","broken"].includes(name)?null:["omit","maxTokens"].includes(name)?"closing":["missingMonth","shortMonth"].includes(name)?"monthly":"summary";
assert.deepEqual(r.failureDiagnostic,{rule:rules[name],section,missingCount:name==="duplicate"?0:1,stop,output:100,cap:10000,firstChapterMs:r.firstOpeningMs});
assert.equal(r.issues.at(-1).reason,name==="duplicate"?"premium_claude_shape":name==="maxTokens"?"provider_response_failed":"missing_sections");
});
}
