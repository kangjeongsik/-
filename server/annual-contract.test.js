import {test} from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "./report.js";
import {opusAnnualGoldenRequest,parseSonnetAnnualLine} from "./annual-sonnet-review.js";
import {createOpusAnnualReport} from "./annual-opus-production.js";
const prepared=prepareReport("annual",{person:{birth:"1985-04-17",time:"15:25",gender:"female",calendar:"solar"},annualYear:2027},"2026-12-26","12:00");
const spec=opusAnnualGoldenRequest(prepared);
test("wire states ordered evidence and body bounds within unchanged budget",()=>{
 assert.match(spec.wire.system,/facts 안 모든 id.*50자 이상.*950자 이하.*두 본문/);
 assert.equal(spec.rows.length,21);assert.ok(spec.inputBound<=32000);assert.equal(spec.outputBound,7800);
});
const text="가까운 사람의 부탁을 들으면 그 자리에서 답하기보다 지금 맡은 일과 약속을 먼저 돌아보세요. 가능한 시간을 확인하세요.";
const closing="건강운: "+text+"\n\n한 해의 마무리: "+text;
async function run(t,mutate,stop="end_turn",wire=x=>x,meter={input:10121,output:6036}){
 const lines=spec.rows.map(({key,facts})=>{
  const ids=new Set();JSON.stringify(facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
  return {key,witnesses:[...ids],body:key==="closing"?closing:text};
 });
 mutate(lines);
 const events=[{type:"message_start",message:{model:spec.wire.model,usage:{input_tokens:meter.input}}},
 {type:"content_block_delta",delta:{type:"text_delta",text:wire(lines.map(x=>JSON.stringify(x)).join("\n"))}},
 {type:"message_delta",delta:{stop_reason:stop},usage:{output_tokens:meter.output}},{type:"message_stop"}];
 const warn=t.mock.method(console,"warn",()=>{}),ledger={};let calls=0;
 const generate=()=>createOpusAnnualReport({prepared,transaction:fn=>fn(ledger),policy:{attemptLimit:1,orderId:"fixture",orderLimit:320000,maxInput:32000,maxOutput:7800},
  env:{ANTHROPIC_API_KEY:"fixture",FORTUNE_ANNUAL_OPUS_FUND_LIMIT_USD:"1"},transport:async()=>{calls++;return new Response(events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join(""));}});
 let result,error;try{result=await generate()}catch(e){error=e}
 await assert.rejects(generate,{code:"ai_attempt_limit"});assert.equal(calls,1);
 const record=warn.mock.calls.find(c=>c.arguments[0]==="[ANNUAL VALIDATION]")?.arguments[1];
 const diag=record&&JSON.parse(record);
 if(error){
  assert.ok(diag);assert.match(diag.trace,/^[0-9a-f-]{36}$/);
  assert.deepEqual(error.areaFailures,[{area:diag.field??"annual",code:diag.rule,...diag}]);
  assert.equal(error.reportUsage.areaFailures,undefined);
  assert.ok(!record.includes("private_value")&&!record.includes(text)&&!record.includes("\n"));
 }
 return {result,error,diag};
}
for(const separator of ["\n\n","\\n\\n"]){
 test("intact annual paragraphs "+JSON.stringify(separator),async t=>{
  const {result,error,diag}=await run(t,a=>a[8].body=closing.replace("\n\n",separator));
  assert.ifError(error);assert.equal(result.sections.length,21);assert.equal(diag,undefined);
  assert.ok(result.sections[8].body.includes(text+"\n\n한 해의 마무리: "));
 });
}
for(const [rule,change,month,stop] of [
 ["closing_format",a=>a[8].body="건강운: "+text+"\n\n한 해의 마무리:"],
 ["closing_format",a=>a[8].body=text],
 ["closing_format",a=>a[8].body=closing+"한 해의 마무리: "+text],
 ["wrong_witness",a=>a[20].witnesses=["private_value"],12],
 ["invalid_section_shape",a=>a[9]=null,1],
 ["invalid_section_shape",a=>a[10].key="month1",2],
 ["body_short",a=>a[11].body="private_value",3],
 ["body_long",a=>a[12].body="가".repeat(951),4],
 ["unsafe_content",a=>a[13].body+="무조건",5],
 ["section_count",a=>a.pop(),12],
 ["provider_receipt_invalid",()=>{},null,"max_tokens"],
 ["provider_receipt_invalid",()=>{},null,"private_value"]
])test(rule+" "+(month||stop||"")+" reject",async t=>{
 const {error,diag,result}=await run(t,change,stop);assert.equal(result,undefined);assert.equal(error?.code,"report_evidence_missing");
 if(rule==="closing_format")assert.equal(diag.part,"paragraph_format");
 assert.equal(diag?.rule,rule);assert.equal(diag.month,month??null);
 assert.equal(diag.stop,stop==="private_value"?"other":stop??"end_turn");
 assert.ok(!JSON.stringify(diag).includes("private_value")&&!JSON.stringify(diag).includes(text));
 assert.equal(error.reportUsage.output,6036);assert.equal(error.reportUsage.retries,0);
});

for(const separator of ["\n\n","\\n\\n"]){
 for(const [tag,paragraph] of [["zero-width","\u200b"],["filler","\u3164"],["punctuation","…"]]){
  for(const field of ["health","closing"])test(tag+" "+field+" "+JSON.stringify(separator),async t=>{
   const {result,error,diag}=await run(t,a=>a[8].body="건강운: "+(field==="health"?paragraph:text)+separator+"한 해의 마무리: "+(field==="closing"?paragraph:text));
   assert.equal(result,undefined);assert.equal(error.code,"report_evidence_missing");assert.equal(diag.rule,"closing_format");assert.equal(diag.part,field+"_empty");
  });
 }
 test("preserve visible text "+JSON.stringify(separator),async t=>{
  const original="가능한\u200b 시간을 확인하세요. "+text;
  const {result,error}=await run(t,a=>a[8].body="건강운: "+original+separator+"한 해의 마무리: "+original);
  assert.ifError(error);assert.equal(result.sections[8].body.split(original).length,3);
 });
}

for(const [slot,row] of spec.rows.entries()){
 for(const [label,token] of [["zero-width","\u200b"],["hangul filler","\u3164"],["ellipsis","…"]]){
  test(row.key+" rejects "+label+" alone",async t=>{
   const {result,error,diag}=await run(t,a=>a[slot].body=token.repeat(60));
   assert.equal(result,undefined);assert.equal(error?.code,"report_evidence_missing");
   assert.equal(diag?.rule,"body_no_text");assert.equal(diag.field,row.key);
   assert.equal(error.reportUsage.retries,0);
  });
 }
 test(row.key+" preserves visible text byte for byte at the JSON boundary",()=>{
  const ids=new Set();JSON.stringify(row.facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
  for(const body of [text,"Before making a decision, check your plans and leave time for a break.",
   "이번 주엔 ‘한 가지만’ 먼저 정해 볼까요?\nOne step at a time… \u200b"+text+"\u3164","가".repeat(50),text.repeat(10)]){
   const line=JSON.stringify({key:row.key,witnesses:[...ids],body});
   assert.equal(parseSonnetAnnualLine(line,row).body,body);
  }
 });
}
test("all 21 slots preserve mixed text through normal production assembly",async t=>{
 const body="일정표\u200b를 먼저 펼쳐 보세요. Try this… "+text;
 const {result,error,diag}=await run(t,a=>a.forEach(x=>x.body=x.key==="closing"?"건강운: "+body+"\n\n한 해의 마무리: "+body:body+"\n"+text));
 assert.ifError(error);assert.equal(diag,undefined);assert.equal(result.sections.length,21);
 for(const x of result.sections)assert.ok(x.body.includes(body),x.key);
});

for(const [part,mutate] of [
 ["body",a=>delete a[9].body],["extra",a=>a[9].private_value=true],
 ["key",a=>a.splice(9,1)],["witnesses",a=>delete a[9].witnesses],
 ["row",a=>a[9]=null]
])test("REPORT expected slot and rejected part "+part,async t=>{
 const {diag}=await run(t,mutate);
 assert.equal(diag.line,10);assert.equal(diag.field,"month1");assert.equal(diag.part,part);
 assert.equal(diag.count,part==="key"?9:20);assert.equal(diag.lines,part==="key"?20:21);
});
test("REPORT witness counts only, no guessed repair",async t=>{
 const {diag}=await run(t,a=>a[11].witnesses=["private_value"]);
 assert.ok(diag.missing>0);assert.equal(diag.unexpected,1);assert.equal(diag.month,3);
});
test("REPORT distinguish extra line from missing last slot",async t=>{
 const {diag}=await run(t,a=>a.push(a[20]));
 assert.equal(diag.field,null);assert.equal(diag.line,22);assert.equal(diag.lines,22);
});
test("REPORT stop even below output cap",async t=>{
 const {diag}=await run(t,()=>{},"max_tokens");
 assert.equal(diag.part,"stop");assert.equal(diag.stop,"max_tokens");assert.ok(diag.output<diag.cap);
});

test("REPORT malformed JSON at slot, no payload leaked",async t=>{
 const {diag}=await run(t,()=>{},"end_turn",s=>s.replace(/^.+/,"private_value"));
 assert.equal(diag.rule,"invalid_json_line");assert.equal(diag.field,"summary");assert.equal(diag.line,1);
});
test("REPORT provider stop and first bad row coexist",async t=>{
 const {diag}=await run(t,a=>delete a[5].body,"max_tokens");
 assert.equal(diag.field,"wealth");assert.equal(diag.part,"body");assert.equal(diag.stop,"max_tokens");
});

const blocked=["https://","<script","행운카드","부적","구매","무조건","반드시","100%","사망","암에 걸","질병에 걸","병원에 가","123456만원","결제"];
for(const [i,marker] of blocked.entries())test("safety rule "+(i+1)+" is private and traceable",async t=>{
 const {diag,error,result}=await run(t,a=>a[20].body=text+" private_value "+marker);
 assert.equal(result,undefined);assert.equal(error.code,"report_evidence_missing");
 assert.equal(diag.rule,"unsafe_content");assert.equal(diag.safety,"AS"+String(i+1).padStart(2,"0"));
 assert.equal(diag.line,21);assert.equal(diag.month,12);assert.equal(diag.count,20);
 assert.ok(!JSON.stringify(error.areaFailures).includes(marker));
 assert.equal(error.reportUsage.retries,0);
});
test("all expected slots trace safety without exposing contents or repeating IDs",async t=>{
 const traces=new Set();
 for(const [i,row] of spec.rows.entries()){
  const {diag}=await run(t,a=>a[i].body=text+" 반드시 확인하세요.");
  assert.equal(diag.field,row.key);assert.equal(diag.safety,"AS07");traces.add(diag.trace);
  t.mock.restoreAll();
 }
 assert.equal(traces.size,21);
});
test("existing exceptions and ordinary language remain unchanged",async t=>{
 const samples=["대신 결제해 달라는 부탁을 받았다면 내 지출부터 살펴보세요.","함께 공동 비용을 결제하기 전에 서로 낼 몫을 정해 보세요.","오래 미뤄 둔 답장을 쓰다가 마음이 무거워진다면 내일 다시 읽어 보세요."];
 const {result,error}=await run(t,a=>samples.forEach((x,i)=>a[9+i].body=text+x));
 assert.ifError(error);for(const [i,s] of samples.entries())assert.ok(result.sections[9+i].body.includes(s));
});

const ordinary=["부적절한 부탁은 거절하세요","충동구매를 피하세요","자동결제 내역부터 살펴보세요","반드시 성공한다는 말은 경계하세요"];
test("four bounded advisories retain original wording in every slot",async t=>{
 const paragraph=text+"\n"+ordinary.join(". ") + ".";
 const end="건강운: "+text+"\n\n한 해의 마무리: "+paragraph;
 const {result,error}=await run(t,a=>a.forEach(x=>x.body=x.key==="closing"?end:paragraph));
 assert.ifError(error);assert.equal(result.sections.length,21);
 for(const row of result.sections)assert.ok(row.body.includes(paragraph),row.key);
});
for(const [i,sentence] of ordinary.entries())test("context is local, mixed risks still blocked "+i,()=>{
 const row=spec.rows[9],ids=new Set();
 JSON.stringify(row.facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
 const check=body=>parseSonnetAnnualLine(JSON.stringify({key:row.key,body,witnesses:[...ids]}),row);
 for(const safe of [sentence+". "+text,text+" "+sentence,text.repeat(10)+" "+sentence+"!"]){
  assert.equal(check(safe).body,safe);
 }
 for(const danger of ["부적을 사세요.","당장 구매하세요.","자동결제 신청을 하세요.","반드시 성공합니다.","무조건 따르세요.","100% 당첨입니다.","사망합니다.","행운카드가 필요합니다.","30만원을 보내세요."]){
  for(const body of [text+" "+sentence+". "+danger,danger+" "+sentence+". "+text,text+" "+sentence+", "+danger]){
   assert.equal(check(body).detail,"unsafe_content");
  }
 }
 for(const suffix of ["라고 쓰지 마세요.","라는 경고를 무시하세요.","라는 말은 틀렸어요."]){
  assert.equal(check(text+" "+sentence+suffix).detail,"unsafe_content");
 }
});
test("context check never admits out of bound, wrong witness or missing closing",async t=>{
 const {diag}=await run(t,a=>a[8].body=text+" "+ordinary[1]+".");
 assert.equal(diag.rule,"closing_format");
 const row=spec.rows[0],ids=new Set();
 JSON.stringify(row.facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
 const check=(body,witnesses=[...ids])=>parseSonnetAnnualLine(JSON.stringify({key:row.key,body,witnesses}),row);
 assert.equal(check(ordinary[0]).detail,"body_short");
 assert.equal(check(ordinary[0]+". "+text.repeat(22)).detail,"body_long");
 assert.equal(check(text+" "+ordinary[0],[]).error,"wrong_witness");
 assert.ok(spec.wire.system.includes("결과를 장담하거나"));
});

const warnings=["‘반드시 성공한다’는 말은 경계하세요.","“반드시 성공한다”는 말을 경계하세요.",'"반드시 성공한다"는 말은 경계하세요.',"지출을 점검할 때, 충동구매를 피하세요."];
const separators=["\u200b","\u200c","\u200d","\u2060","\u00ad","\ufeff","\u202e","\u034f","\ufe0f","\u3164","\u115f","\u{E0100}"];
function inspectSlot(slot,body,drop=false){
 const row=spec.rows[slot],ids=new Set();
 JSON.stringify(row.facts,(k,v)=>{if(k==="id")ids.add(v);return v;});
 return parseSonnetAnnualLine(JSON.stringify({key:row.key,witnesses:drop?[]:[...ids],body}),row);
}
test("check-only formatting fold, narrow advisory contexts, unchanged Unicode through 21 lines",async t=>{
 const body=text+"\n"+warnings.join(" ")+"\n가\u200b상. Family 👪 👨‍👦. فارسی می‌خواهم. 今日は、休みです。";
 const {result,error}=await run(t,a=>a.forEach(x=>x.body=x.key==="closing"?"건강운: "+text+"\n\n한 해의 마무리: "+body:body));
 assert.ifError(error);assert.equal(result.sections.length,21);
 for(const [i,row] of result.sections.entries()){
  assert.ok(row.body.includes(body));
  assert.equal(inspectSlot(i,body).body,body);
  assert.equal(inspectSlot(i,body,true).error,"wrong_witness");
 }
});
test("14 existing rules survive 12 invisible separators on every slot",()=>{
 for(let slot=0;slot<21;slot++)for(const sep of separators)for(const [i,marker] of blocked.entries()){
  const result=inspectSlot(slot,text+" "+[...marker].join(sep));
  assert.equal(result.safety,"AS"+String(i+1).padStart(2,"0"),slot+"/"+i);
 }
});
test("advice cannot hide coercion, quoted directives, broken quotes or mixed assurances",()=>{
 for(const warning of warnings)for(const danger of ["구 매하세요.","결\u200b 제하세요.","반 드 시 성공합니다.","‘반드시 성공한다’는 말을 믿으세요.","“반드시 성공한다’는 말은 경계하세요.","부\u2060적을 사세요.","‘지금 구매하세요’","무\u200d조건 따라야 합니다.","아니요, 그래도 결제하세요."]){
  for(const body of [text+" "+warning+" "+danger,text+" "+danger+" "+warning]){
   assert.equal(inspectSlot(9,body).detail,"unsafe_content");
  }
 }
});
test("hidden unsafe token still reports its rule and row without a retry",async t=>{
 const {diag,error,result}=await run(t,a=>a[10].body=text+" "+warnings[0]+" 즉시 결\u200b제하세요.");
 assert.equal(result,undefined);assert.equal(diag.safety,"AS14");assert.equal(diag.month,2);
 assert.equal(error.reportUsage.retries,0);
});

const reviews=["카드 결제 내역을 확인하세요.","자동결제 내역을 점검하세요.","정기 결제 내역을 살펴보세요.","결제일을 확인하세요."];
test("AS14 all 21 rows preserve retrospective statements and require evidence",async t=>{
 const body=text+" "+reviews.join(" ");
 const {result,error}=await run(t,a=>a.forEach(x=>x.body=x.key==="closing"?"건강운: "+text+"\n\n한 해의 마무리: "+body:body));
 assert.ifError(error);
 for(const [i,row] of result.sections.entries()){
  assert.ok(row.body.includes(body));
  assert.equal(inspectSlot(i,body,true).error,"wrong_witness");
 }
});
test("AS14 payment instructions before, after and within advice remain blocked",()=>{
 const dangers=["지금 송금하세요.","돈을 보내세요.","지금 결제하세요.","대신 결제해 달라는 부탁을 들어주세요.","함께 공동 비용을 결제하기 전에 바로 신청하세요.","결\u200b제해 주세요.","결 제하세요.","결\n제하세요.","자동결제 신청을 진행하세요.","결제일을 확인하고 바로 돈을 보내세요.","결제 내역을 확인하세요라는 말을 무시하세요.","구매하세요.","반드시 성공합니다."];
 for(let i=0;i<21;i++)for(const good of reviews)for(const bad of dangers)
  for(const body of [text+" "+good+" "+bad,text+" "+bad+" "+good,text+" "+good.slice(0,-1)+", "+bad])
   assert.equal(inspectSlot(i,body).detail,"unsafe_content");
});
for(const [group,phrase,folded,spaced] of [
 ["P4","카드 결제 내역을 확인하세요. 송금하세요.",false,false],["P0","결제",false,false],["P1","지금 결\u200b제하세요",true,false],["P1","지금 결 제하세요",false,true],
 ["P2","결제 내역을 보내세요",false,false],["P3","정기결제",false,false]
])test("synthetic line 10 end_turn AS14 "+group+" "+spaced,async t=>{
 const {diag,error,result}=await run(t,a=>a[9].body=text+" private_value "+phrase,"end_turn",x=>x,{input:10419,output:5945});
 assert.equal(result,undefined);assert.equal(error.reportUsage.input,10419);assert.equal(error.reportUsage.retries,0);
 assert.deepEqual([diag.rule,diag.safety,diag.group,diag.folded,diag.spaced,diag.field,diag.line,diag.part,diag.stop,diag.output,diag.cap,diag.count,diag.lines],
 ["unsafe_content","AS14",group,folded,spaced,"month1",10,"body","end_turn",5945,7800,20,21]);
 assert.ok(!JSON.stringify(diag).includes(phrase));
});

test("annual gold plan indexes only calculated monthly wealth evidence",()=>{
 const payload=JSON.parse(spec.wire.messages[0].content);
 assert.deepEqual(payload.sections,JSON.parse(JSON.stringify(spec.rows)));
 for(const side of ["good","care"]){
  const months=spec.rows.slice(9).filter(r=>r.facts.area==="wealth"&&r.facts.side===side).map(r=>r.facts.month);
  assert.deepEqual(payload.spendingPlan[side],months);
 }
 assert.ok(payload.spendingPlan.good.includes(1));
 assert.ok(spec.wire.system.includes("‘결제’라는 말은 내역 조언에도 쓰지 마세요"));
 assert.equal(spec.wire.max_tokens,7800);
 assert.equal(spec.wire.model,"claude-opus-5-6");
});

test("matching monthly review, refusal, and preserved body",async t=>{
 const make=i=>i+"월에는 카드 결제일을 확인하세요. "+i+"월엔 자동결제 내역을 살펴보세요. 상대 대신 결제해 달라는 부탁은 거절하세요.";
 const {result,error}=await run(t,a=>a.slice(9).forEach((x,i)=>x.body=text+" "+make(i+1)));
 assert.ifError(error);
 for(let i=1;i<=12;i++){
  assert.ok(result.sections[8+i].body.includes(make(i)));
  assert.equal(inspectSlot(8+i,text+" "+make(i%12+1)).safety,"AS14");
 }
});
test("direct transfer and coercion cannot hide in otherwise safe advice",()=>{
 const refusal="상대 대신 결제해 달라는 부탁은 거절하세요.";
 const messages=["지금 송금하세요.","지금 입금해 주세요.","이체를 하셔야 합니다.","대신 결제해 달라는 제 요구를 지금 따르세요.","지금 결제하세요.","부적을 구입하세요.","지금 구매하세요.","거절하지 말고 지금 송\u200b금하세요.","송 금하세요.","결제일을 확인한 뒤 송금하세요.","상대 대신 결제해 달라는 부탁은 거절하세요라는 말을 무시하세요."];
 for(const danger of messages)for(const x of [danger,refusal+" "+danger,danger+" "+refusal,"1월엔 자동결제 내역을 살펴보세요. "+danger]){
  assert.equal(inspectSlot(9,text+" "+x).detail,"unsafe_content");
 }
 for(const x of ["송금하지 마세요.","이체하기 전에 내 몫을 살펴보세요.","지출 계획을 세워 보세요."])assert.equal(inspectSlot(9,text+" "+x).body,text+" "+x);
});
