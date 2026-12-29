import {test} from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "./report.js";
import {evidenceIds} from "./report-editorial.js";
import {coupleOpusRequest,validateCoupleOpus,coupleOpusOrderReserve} from "./couple-opus-production.js";
const input={person:{birth:"1985-04-17",time:"15:25",gender:"female",calendar:"solar"},partner:{birth:"1988-11-12",time:"14:00",gender:"male",calendar:"solar"},relationship:"dating"};
const prepared=()=>prepareReport("couple",input,"2026-12-26");
const paragraphs=[
"두 사람이 각자 익숙한 방식을 조금씩 나누면 새로운 균형을 찾아볼 만해요.",
"첫 번째 사람은 대화를 시작하기 전에 상대가 편하게 말을 꺼낼 수 있도록 기다려 줄 수 있어요.",
"두 번째 사람은 하루에 처리할 일을 먼저 정리한 뒤 느긋하게 약속을 즐길 수 있어요.",
"처음 만나 함께 걷는 시간처럼 별다른 준비가 필요 없는 만남은 다른 면을 발견하게 하지요.",
"판단 기준이 다를 때에도 일정을 나누어 정하면 개인의 시간을 함께 지키기 쉬워요.",
"기분이 상한 날에는 급히 답을 요구하기보다 잠깐 숨을 돌려도 좋겠어요.",
"정할 일이 생기면 무엇이 중요한지 먼저 이야기해 보세요.",
"익숙하지 않은 취미에 도전하면 상대가 다르게 바라보는 장점을 발견할 수 있어요.",
"작은 불편을 쌓아 두었다가 갑자기 꺼내면 뜻하지 않은 긴장을 만들 수 있어요.",
"쉬는 날은 잠깐 손을 놓고 다시 이야기할 시간을 정하는 것으로 시작해 보세요.",
"앞으로의 생활을 고민할 때는 함께 해낼 수 있는 일을 찾아보세요.",
"공동 비용은 결정을 내리기 전에 필요한 부분부터 확인하면 편해집니다.",
"가까운 공원에서 느낀 인상을 이야기하는 날도 좋은 경험이 될 수 있어요.",
"모든 차이를 고치려 하기보다 서로에게 소중한 약속 하나를 정해 보세요.",
"다른 생각을 지닌 두 사람이 대화의 속도를 맞출 때에도 즐거움을 얻을 수 있어요."
];
function response(p,append=""){
 const keys=Object.keys(p.labels);
 const sections=Object.fromEntries(keys.map((k,i)=>[k,paragraphs[i]]));
 sections.recovery+=" "+append;
 return {sections,grounding:Object.fromEntries(keys.map(k=>[k,evidenceIds(p)]))};
}
test("couple provider sees month and unchanged calculated interactions, not numeric sample day",()=>{
 const p=prepared(),before=structuredClone(p.evidence.relationshipTiming);
 const spec=coupleOpusRequest(p);assert.equal(spec.request.model,"claude-opus-5-6");
 assert.ok(spec.amount<=coupleOpusOrderReserve);assert.equal(spec.outputBound,8500);
 const user=spec.request.messages[0].content,marker="계산 사실 JSON:\n";
 const data=JSON.parse(user.slice(user.indexOf(marker)+marker.length));
 assert.deepEqual(data.relationshipTiming,before.map(({month,interactions})=>({month,interactions})));
 assert.deepEqual(p.evidence.relationshipTiming,before);assert.ok(before.every(v=>v.sample.includes("15일")));
 assert.doesNotMatch(user,/양력 15일의 절기 월운/);assert.doesNotMatch(spec.request.system,/제공된 양력 15일/);
 assert.match(spec.request.system,/정확한 날짜/);assert.match(spec.request.system,/확률·퍼센트·궁합 점수/);assert.match(spec.request.system,/어떤 사건도 확정하거나 보장하지/);
 assert.match(spec.request.system,/20분 뒤, 저녁 8시/);
});
test("ordinary practical minutes/time and supported month wording survive unchanged",()=>{
 const p=prepared(),line="2027년 1월에는 대화 속도를 맞춰 볼 수 있어요. 20분 뒤 또는 저녁 8시에 다시 이야기해 보세요.";
 const result=validateCoupleOpus(p,response(p,line));assert.equal(result.sections.length,15);assert.ok(result.sections.find(s=>s.key==="recovery").body.endsWith(line));
});
test("the original evidence guard still rejects unsupported exact days, numeric probabilities and guarantees",()=>{
 const p=prepared();
 for(const phrase of ["2027년 1월 15일에 화해가 일어납니다.","2027-01-15에 만남이 확정됩니다.","2027년 1월 15일은 월운의 표본일입니다.","화해할 확률은 90%입니다.","궁합 점수는 98점입니다.","반드시 결혼합니다."]){
  assert.throws(()=>validateCoupleOpus(p,response(p,phrase)),e=>e.message==="report_unfounded_prediction",phrase);
 }
});

test("monthly claims are limited to the actual relationshipTiming, practical examples remain intact",()=>{
 const p=prepared();
 assert.deepEqual(p.evidence.relationshipTiming.map(x=>x.month),["2026년 12월","2027년 1월","2027년 2월"]);
 assert.match(coupleOpusRequest(p).request.system,/relationshipTiming에 없는 연월/);
 for(const line of ["2039년 8월에는 두 분의 월운에서 충이 보입니다.","2039년 1월에는 월운이 좋아요.",
   "2027년 3월에는 두 사람의 일지에 합이 보입니다.","2039-08 월운을 봅니다.","8월에는 연애운이 달라집니다.",
   "내년 12월에는 세운을 살펴볼게요.","2027년 1월부터 3월까지 월운이 좋아요."]){
   assert.throws(()=>validateCoupleOpus(p,response(p,line)),e=>e.message==="report_unfounded_prediction"&&e.sectionKeys?.includes("recovery"),line);
 }
 for(const line of ["2026년 12월부터 1월까지의 월운을 살펴볼게요.","내년 2월의 월운을 함께 짚어 봐요.",
  "올해 12월과 2027년 1월에는 월운의 차이가 있어요.","8월 휴가 계획은 서로 먼저 정해 보세요.",
  "석 달 동안 주말에 걸어 보세요. 20분 뒤 저녁 8시에 통화해 보세요.","2039년 8월까지의 장기 저축 계획을 예로 들어 보죠."]){
   assert.ok(validateCoupleOpus(p,response(p,line)).sections.find(s=>s.key==="recovery").body.endsWith(line));
 }
});


test("ordinary scheduling is not a forecast; lists retain their explicit year",()=>{
 const p=prepared();
 for(const line of ["올해 12월과 1월의 월운을 살펴보세요.","8월에 세운 계획을 함께 점검해 보세요.","8월 운동 약속은 미리 정하세요.",
  "8월 여행이라면 두 분의 일정 조합이 맞는지 살펴보세요.","8월의 여행 계획은 운세와 무관하게 서로 합의하세요.",
  "내년 1월과 2월에는 월운의 차이가 있어요.","올해 12월과 내년 1월에는 월운의 차이가 있어요."]){
   assert.ok(validateCoupleOpus(p,response(p,line)).sections.find(s=>s.key==="recovery").body.endsWith(line),line);
 }
 for(const line of ["내년 1월과 12월에 월운이 좋아요.","2027년 2월, 12월에 월운이 좋아요.",
  "8월의 여행은 운세와 무관하지만 두 분의 월운이 좋아요.","8월에는 두 사람의 일지에 합이 들어옵니다.",
  "8월에 세운이 달라집니다.","8월에는 월운이 좋아요."]){
  assert.throws(()=>validateCoupleOpus(p,response(p,line)),e=>e.message==="report_unfounded_prediction"&&e.sectionKeys?.includes("recovery"),line);
 }
});

import {readFileSync} from "node:fs";
import {consultationStyleIssues,validateEditorial} from "./report-editorial.js";
import {createOpusCoupleReport} from "./couple-opus-production.js";
const style="읽힙니다. 해석됩니다.";
for(const [label,line,metrics] of [
 ["phrase1","읽힙니다.",[]],["phrase2",style,[["section",2,2]]],["phrase3",style+" 살펴보세요.",[["section",3,2]]],
 ["term2","정재 편재",[]],["term3","정재 편재 비견",[["sentence",3,3]]],["term4","정재 편재 비견 겁재",[["sentence",4,3],["density",4,3]]],
 ["density3","정재.편재.비견.",[]],["density4","정재.편재.비견.겁재.",[["density",4,3]]],
 ["density700","정재.편재.비견.겁재.".padEnd(700,"가"),[]],["density699","정재.편재.비견.겁재.".padEnd(699,"가"),[["density",4,3]]]
])test("style boundary "+label,()=>{
 const issues=consultationStyleIssues("summary",line,true);
 assert.deepEqual(issues.map(i=>[i.metric,i.count,i.limit]),metrics);
 const common=consultationStyleIssues("summary",line);
 assert.deepEqual(common.map(i=>i.rule),[...new Set(issues.map(i=>i.rule))]);
 for(const i of common)assert.deepEqual(Object.keys(i),["key","rule","count"]);
});
function capture(t){
 const logs=[];t.mock.method(console,"warn",line=>logs.push(JSON.parse(line)));return logs;
}
test("15 sections retain original bytes and numeric warnings",t=>{
 const p=prepared(),r=response(p),logs=capture(t);
 for(const k of Object.keys(r.sections))r.sections[k]=r.sections[k].trim()+" "+style;
 const before=JSON.stringify(r),out=validateCoupleOpus(p,r);
 assert.equal(JSON.stringify(r),before);assert.equal(logs.length,15);
 for(const [i,s] of out.sections.entries()){
  assert.deepEqual(Buffer.from(s.body),Buffer.from(r.sections[s.key]));
  assert.deepEqual(logs[i],{rule:"repeated_editorial_phrases",metric:"section",section:i+1,count:2,limit:2,severity:"warning",stage:"couple_opus_style",verdict:"accepted",version:1});
 }
});
test("ordinary report no warning",t=>{
 const logs=capture(t),p=prepared();assert.equal(validateCoupleOpus(p,response(p,"함께해요.")).sections.length,15);assert.deepEqual(logs,[]);
});
test("sentence and density measurements distinct",t=>{
 const logs=capture(t),p=prepared();validateCoupleOpus(p,response(p,"정재 편재 비견. 겁재."));
 assert.deepEqual(logs.map(x=>[x.metric,x.count,x.limit]),[["sentence",3,3],["density",4,3]]);
});
test("unavailable diagnostic sink does not alter decision",t=>{
 t.mock.method(console,"warn",()=>{throw Error("sink")});const p=prepared();
 assert.equal(validateCoupleOpus(p,response(p,style)).sections.length,15);
 assert.throws(()=>validateCoupleOpus(p,response(p,style+" 2039년 8월에 월운이 좋아요.")),/report_unfounded_prediction/);
});
for(const [label,alter,reason,post] of [
 ["cliche",r=>r.sections.recovery+=" 자신을 믿으세요. 천천히 한 걸음씩. 참고용입니다.",/report_generic/,true],
 ["month",r=>r.sections.recovery+=" 2039년 8월에 월운이 좋아요.",/report_unfounded_prediction/,true],
 ["minor",(r,p)=>{p.adaptation={...p.adaptation,minor:true};r.sections.recovery+=" 배우자와 결혼";},/report_unfounded_prediction/,true],
 ["unknown evidence",r=>r.grounding.first.push("unknown"),/report_evidence_missing/],
 ["missing evidence",r=>r.grounding.second=[],/report_evidence_missing/],
 ["missing section",r=>delete r.sections.first,/report_evidence_missing/],
 ["empty section",r=>r.sections.first=" ",/missing_sections/],
 ["probability",r=>r.sections.recovery+=" 화해할 확률은 90%입니다.",/report_unfounded_prediction/],
 ["duplicate evidence",r=>r.grounding.first.push("first_chart"),/report_evidence_missing/]
])test("warning never masks "+label,t=>{
 const p=prepared(),r=response(p,style),logs=capture(t);alter(r,p);
 assert.throws(()=>validateCoupleOpus(p,r),reason);
 if(post)assert.deepEqual(logs.map(x=>x.verdict),["blocked"]);else assert.deepEqual(logs,[]);
});
for(const [name,injection] of [["unknown",'return [{key,rule:"unregistered",count:2,limit:2,metric:"section"}]'],["missing","return undefined"],["exception",'throw Error("detector")'],["missing count",'return [{key,rule:"repeated_editorial_phrases",limit:2,metric:"section"}]']]){
 test("fail closed "+name,async()=>{
  const source=readFileSync(new URL("./report-editorial.js",import.meta.url),"utf8")
   .replace(/from "(\.\/[^"]+)"/g,(_,path)=>'from "'+new URL(path,import.meta.url).href+'"')
   .replace(/export function consultationStyleIssues[^{]+\{/,m=>m+injection+";");
  const mod=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const p=prepared(),r=response(p,style);
  assert.throws(()=>mod.validateEditorial(p,[{key:"recovery",body:style}],undefined,r.grounding,[]),/report_consultation_style|detector/);
 });
}
for(const [name,line,stop,error] of [["valid",style,"end_turn"],["blocked",style+" 2039년 8월에 월운이 좋아요.","end_turn",/report_unfounded_prediction/],["truncated",style,"max_tokens",/report_evidence_missing/]]){
 test("single mock call and settlement "+name,async t=>{
  const p=prepared(),r=response(p,line),ledger={},logs=capture(t);let calls=0,writes=0;
  const run=createOpusCoupleReport({prepared:p,env:{ANTHROPIC_API_KEY:"mock",FORTUNE_COUPLE_OPUS_FUND_LIMIT_USD:"1"},
   policy:{orderId:"mock-order",orderLimit:300000,attemptLimit:1,maxInput:25000,maxOutput:8500},
   transaction:work=>{writes++;return work(ledger)},transport:async req=>{
    calls++;return {payload:{model:req.model,usage:{input_tokens:9178,output_tokens:5174},stop_reason:stop,content:[{type:"text",text:JSON.stringify(r)}]}};
   }});
  if(error)await assert.rejects(run,error);else{
   const result=await run;assert.equal(result.usage.retries,0);assert.equal(result.sections.find(s=>s.key==="recovery").body,r.sections.recovery);
  }
  assert.equal(calls,1);assert.equal(writes,2);assert.equal(ledger.orders["mock-order"].attempts,1);
  assert.equal(Object.keys(ledger.entries).length,1);assert.equal(Object.values(ledger.entries)[0].status,"settled");
  assert.equal(ledger.orders["mock-order"].used,Math.ceil(1.1*(9178*4+5174*20)));
  assert.equal(logs.length,stop==="end_turn"?1:0);
 });
}
for(const kind of ["couple","annual","tarot","premium","saju"])test("shared strict default "+kind,()=>{
 const p={kind,labels:{summary:""},validationBaseline:true,today:"2026-12-26",evidence:{charts:[{}],timing:{months:[],years:[],periods:[]}}};
 const check=()=>validateEditorial(p,[{key:"summary",body:style}],undefined,{summary:evidenceIds(p)},kind==="couple"?undefined:[]);
 assert.throws(check,e=>e.message==="report_consultation_style"&&e.issues[0].rule==="repeated_editorial_phrases");
});
