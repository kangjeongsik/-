import assert from "node:assert/strict";
import {test} from "node:test";
import {prepareReport,createReport,premiumOutputLimit} from "./report.js";
import {destinyGroups} from "./destiny-evidence.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";
import {compactPremium,compactTimeline} from "../src/premium-compact.js";
import {consultationScenes,timingScenes} from "../src/consultation-scenes.js";

const date="2026-11-30";
const prepare=person=>({...prepareReport("premium",{person},date),compactPremium:true});
const person={birth:"1985-04-17",gender:"female",time:"15:25"};
const body=(id,length)=>Array.from({length:25},(_,i)=>
  `${id} 단계 ${i}에서 일상의 선택 기준을 기록하고 현실의 반응을 확인해 보세요! `).join("").slice(0,length);
const replies=[];
function reply(request,options,log=[]){
  assert.equal(options.maxRetries,0);
  assert.equal(request.store,false);
  assert.equal(request.text.format.name,"fortune_premium_12_v1");
  log.push(request);
  const props=request.text.format.schema.properties.sections.properties;
  const sections=Object.fromEntries(Object.entries(props).map(([key,section])=>{
    const slots=Object.keys(section.properties.highlights?.properties??{});
    return [key,{headline:key+" 선택을 살펴봅니다",body:body(key,slots.length?220:435),
      ...(slots.length?{highlights:Object.fromEntries(slots.map(slot=>[slot,{
        headline:slot+" 전환의 의미",body:body(slot,key==="decade"?350:172),...(key==="monthly"?{focus:"준비"}:{})
      }]))}:{})}];
  }));
  return {model:request.model,status:"completed",output_text:JSON.stringify({sections}),
    usage:{input_tokens:2000,output_tokens:1900,input_tokens_details:{cached_tokens:500}}};
}
const ai={responses:{create:async(request,options)=>reply(request,options,replies)}};

test("compact premium uses three guarded-compatible requests and feeds the existing cinematic",async()=>{
  const prepared=prepare(person);
  const progress=[];
  const result=await createReport(ai,"gpt-6.2-sol",prepared,{onCheckpoint:(draft,sections,areas,report)=>{
    assert.equal(report.schemaVersion,"premium-12-v1");
    progress.push({draft,sections,areas});
  }});
  assert.deepEqual(progress.map(item=>item.sections.length),[5,9,12]);
  assert.deepEqual(replies.map(item=>item.max_output_tokens),compactGroups.map(group=>group.tokens));
  const oldCaps=destinyGroups({...prepared,compactPremium:false}).reduce((total,group)=>total+premiumOutputLimit(group.keys),0);
  assert.ok(oldCaps>2*replies.reduce((sum,item)=>sum+item.max_output_tokens,0));
  assert.equal(result.usage.attempts.length,3);
  assert.equal(result.usage.retries,0);
  assert.equal(result.usage.input,6000);
  assert.ok(result.usage.estimatedUsd>0);
  const finished={type:"premium",charts:prepared.charts,readingDate:date,timing:prepared.evidence.timing,report:result};
  assert.ok(compactPremium(finished));
  assert.equal(compactTimeline(finished).years.length,4);
  assert.equal(compactTimeline(finished).months.length,4);
  assert.ok(timingScenes(finished,"present")[0]?.text);
  assert.ok(timingScenes(finished,"turning").some(scene=>scene.key.startsWith("corridor-")&&scene.text));
  assert.ok(consultationScenes(finished).some(scene=>scene.key.startsWith("arrival-")));
  const resumed=await createReport(ai,"gpt-6.2-sol",prepared,{checkpoint:progress[1].draft});
  assert.equal(resumed.usage.attempts.length,1);
  assert.deepEqual(resumed.sections,result.sections);
  console.log(`legacy maximum output ${oldCaps}; compact maximum output ${compactGroups.reduce((sum,group)=>sum+group.tokens,0)}`);
});

test("grounded timing contrasts stay tied to selected evidence, age and chapter",()=>{
  const adult=prepare(person),focus=premiumFocus(adult);
  const timing=compactGroups.find(({id})=>id==="timing");
  const full=compactRequest(adult,timing,focus);
  const annual=compactRequest(adult,{...timing,keys:["annual","monthly"]},focus);
  const decade=compactRequest(adult,{...timing,keys:["decade"]},focus);
  const identity=compactRequest(adult,compactGroups[0],focus);
  assert.match(full.instructions,/targetLife의 당시 나이·생활 단계/);
  assert.match(full.instructions,/다른 시기에 그대로 붙여도 자연스러운 결론/);
  assert.match(full.instructions,/계산 자료에 없는 시점이나 분야는 덧붙이지 않는다/);
  assert.match(full.instructions,/첫 문장은 듣는 사람이 바로 알아들을 판단부터/);
  assert.match(full.instructions,/실제로 겪었다고 단정하지 말고/);
  assert.match(decade.instructions,/지금의 근거로 막히는 이유와 바꿔 볼 조치/);
  assert.match(decade.instructions,/다음 시기의 별도 근거로 다시 시도할 조건과 풀린 신호/);
  assert.match(decade.instructions,/근거가 한쪽뿐이면 다른 쪽은 시기나 사건을 꾸며 메우지 않는다/);
  assert.match(annual.instructions,/문의보다 유료 수요가 확인되는지/);
  assert.match(annual.instructions,/보수 조건을 바꿀 때인지 새 수입원을 비교/);
  assert.match(annual.instructions,/시기·전통 풀이의 이유 한 줄·생활 대안을 앞에 둔다/);
  assert.match(annual.instructions,/감기·질환·발병·회복·수명이나 의학적 인과는 예측하지 않는다/);
  assert.match(annual.instructions,/권하는 선택 하나, 지금 미룰 선택 하나, 판단을 바꿀 신호 하나/);
  assert.doesNotMatch(annual.instructions,/맡을 일의 범위를 넓힐 조건/);
  assert.match(decade.instructions,/맡을 일의 범위를 넓힐 조건/);
  assert.doesNotMatch(decade.instructions,/보수 조건을 바꿀 때인지 새 수입원을 비교/);
  assert.doesNotMatch(identity.instructions,/시기별 풀이 점검/);
  assert.match(identity.instructions,/현재 자리에서 역할·근무 조건을 안정시키는 경우/);
  assert.match(identity.instructions,/이직에 필요한 경험을 준비하는 경우와 실제 지원/);
  assert.match(identity.instructions,/기존 수입을 끊지 않고 작은 규모로 사업 수요를 시험/);
  assert.match(identity.instructions,/직무군은 근거로 설명할 수 있는 것만/);
  assert.match(identity.instructions,/자율성·협업 환경에서 계산상 강점/);
  assert.match(identity.instructions,/보수나 단가를 바꿀 여지, 새 수입원을 시험할 여지, 고정비·수입 변동/);
  assert.match(annual.instructions,/고정비·수입 공백을 조심할 시기/);
  assert.match(annual.instructions,/근거가 약하면 시점을 찍지 않는다/);
  for(const key of timing.keys){
    const slots=Object.keys(full.schema.properties.sections.properties[key].properties.highlights.properties);
    const evidence=full.input[key];
    assert.deepEqual(slots,evidence.map(item=>item.key));
    for(const item of evidence)assert.ok(full.input.targetLife[item.key]);
  }
  const youth=prepare({birth:"2009-02-02",gender:"male",timeUnknown:true});
  const youthRequest=compactRequest(youth,timing,premiumFocus(youth));
  assert.match(youthRequest.instructions,/현재 미성년이라면 수입·직책 예시는 쓰지 않고/);
  assert.doesNotMatch(compactRequest(youth,compactGroups[0],premiumFocus(youth)).instructions,/직업·근로소득 구분/);
  assert.equal(youthRequest.input.birthTimeUnknown,true);
  assert.deepEqual(youthRequest.input.decade,[]);
});

test("computed highlights vary across charts and preserve an unknown birth time",()=>{
  const first=premiumFocus(prepare(person));
  const other=premiumFocus(prepare({birth:"2009-02-02",gender:"male",timeUnknown:true}));
  assert.deepEqual(other.months.length,4);
  assert.notDeepEqual(first.months.map(item=>item.key),other.months.map(item=>item.key));
  assert.equal(other.current,undefined);
  assert.equal(other.next,undefined);
});


test("parallel compact drafts overlap, but checkpoint and opening order remain stable", {timeout:5000}, async()=>{
  const requests=[],blocks=new Map(),progress=[];
  let reached;
  const started=new Promise(resolve=>{reached=resolve;});
  const make={responses:{create:async(request,options)=>{
    const key=Object.keys(request.text.format.schema.properties.sections.properties)[0];
    requests.push(key);
    await new Promise(resolve=>{blocks.set(key,resolve);if(blocks.size===3)reached();});
    return reply(request,options);
  }}};
  const reading=createReport(make,"gpt-6.2-sol",prepare(person),{
    onCheckpoint:(_draft,sections)=>progress.push("checkpoint:"+sections.length),
    onFirstChapter:sections=>progress.push("opening:"+sections.length)
  });
  await started;
  assert.deepEqual(requests,["summary","love","decade"]);
  blocks.get("decade")();
  blocks.get("love")();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(progress,[], "later drafts must not be visible before the opening");
  blocks.get("summary")();
  const result=await reading;
  assert.deepEqual(progress,["checkpoint:5","opening:5","checkpoint:9","checkpoint:12"]);
  assert.equal(result.usage.attempts.length,3);
  assert.equal(result.usage.retries,0);
});

test("paid successful drafts are reused and validated in order when an earlier group fails", async()=>{
  const firstCalls=[], retryCalls=[], progress=[];
  let saved;
  const failOpening={responses:{create:async(request,options)=>{
    const key=Object.keys(request.text.format.schema.properties.sections.properties)[0];
    firstCalls.push(key);
    if(key==="summary")throw Object.assign(new Error("test provider authentication"),{status:401});
    return reply(request,options);
  }}};
  await assert.rejects(createReport(failOpening,"gpt-6.2-sol",prepare(person),{
    onCheckpoint:(draft,sections)=>{saved=draft;assert.deepEqual(sections,[]);}
  }), error=>error.status===401&&error.reportUsage.attempts.length===3);
  assert.deepEqual(firstCalls,["summary","love","decade"]);
  assert.deepEqual(Object.keys(saved.__compactPrefetchedInitials),["relationships","timing"]);
  const resume={responses:{create:async(request,options)=>{
    retryCalls.push(Object.keys(request.text.format.schema.properties.sections.properties)[0]);
    return reply(request,options);
  }}};
  const result=await createReport(resume,"gpt-6.2-sol",prepare(person),{
    checkpoint:saved,onCheckpoint:(_draft,sections)=>progress.push(sections.length)
  });
  assert.deepEqual(retryCalls,["summary"]);
  assert.deepEqual(progress,[5,9,12]);
  assert.equal(result.sections.length,12);
});

test("candidate-year keeps sequential validated context instead of prefetching", async()=>{
  const keys=[];
  const mock={responses:{create:async request=>{
    keys.push(Object.keys(request.text.format.schema.properties.sections.properties)[0]);
    throw Object.assign(new Error("test provider authentication"),{status:401});
  }}};
  await assert.rejects(createReport(mock,"gpt-6.2-sol",{
    ...prepare(person),readingReview:{mode:"candidate-year",plainLanguage:true}
  }), error=>error.status===401 && error.reportUsage.attempts.length===1);
  assert.deepEqual(keys,["summary"]);
});

test("split timing keeps annual and monthly together, the same evidence and output ceiling", async()=>{
  const requests=[],publication=[];
  const ai={responses:{create:async(request,options)=>reply(request,options,requests)}};
  const prepared=prepare(person);
  const baseline=await createReport(ai,"gpt-6.2-sol",prepared,{premiumTimingSplit:false});
  requests.length=0;
  const report=await createReport(ai,"gpt-6.2-sol",prepared,{premiumTimingSplit:true,
    onCheckpoint:(_draft,sections,areas)=>publication.push([sections.length,areas])
  });
  assert.deepEqual(publication,[[5,["identity"]],[9,["identity","relationships"]],[12,["identity","relationships","timing"]]]);
  assert.deepEqual(report.sections,baseline.sections);
  assert.deepEqual(report.timingSelection,baseline.timingSelection);
  assert.deepEqual(report.timingNotes,baseline.timingNotes);
  assert.equal(requests.length,4);
  const timing=requests.slice(2);
  assert.deepEqual(timing.map(request=>Object.keys(request.text.format.schema.properties.sections.properties)),[["decade"],["annual","monthly"]]);
  assert.deepEqual(JSON.parse(timing[0].input),JSON.parse(timing[1].input), "both requests retain the complete computational context");
  assert.equal(timing.reduce((sum,request)=>sum+request.max_output_tokens,0),compactGroups.at(-1).tokens);
  assert.deepEqual(report.usage.attempts.filter(x=>x.group==="timing").map(x=>x.phase),["initial-decade","initial-annual-monthly"]);
});

test("a split timing timeout leaves the other draft reusable without an automatic duplicate request", async()=>{
  const initial=[],resumed=[];
  let saved;
  const constrained={responses:{create:async(request,options)=>{
    const key=Object.keys(request.text.format.schema.properties.sections.properties)[0];
    initial.push(key);
    if(key==="annual")throw Object.assign(Error("mock provider timeout"),{name:"APIConnectionTimeoutError"});
    return reply(request,options);
  }}};
  const prepared=prepare(person);
  await assert.rejects(createReport(constrained,"gpt-6.2-sol",prepared,{premiumTimingSplit:true,
    onCheckpoint:(draft,sections)=>{saved=draft;if(draft.__compactTimingPrefetch)assert.deepEqual(sections,[]);}
  }),error=>error.reportUsage.retries===0);
  assert.deepEqual(initial,["summary","love","decade","annual"]);
  assert.deepEqual(Object.keys(saved.__compactTimingPrefetch),["decade"]);
  const recovered={responses:{create:async(request,options)=>{
    resumed.push(Object.keys(request.text.format.schema.properties.sections.properties)[0]);
    return reply(request,options);
  }}};
  const report=await createReport(recovered,"gpt-6.2-sol",prepared,{premiumTimingSplit:true,checkpoint:saved});
  assert.deepEqual(resumed,["annual"]);
  assert.equal(report.sections.length,12);
});
