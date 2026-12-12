import assert from "node:assert/strict";
import {test} from "node:test";
import {prepareReport,createReport,premiumOutputLimit} from "./report.js";
import {destinyGroups} from "./destiny-evidence.js";
import {compactGroups,compactRequest,premiumFocus,compactReport,hasPremiumJargon} from "./premium-compact.js";
import {compactPremium,compactTimeline} from "../src/premium-compact.js";
import {consultationScenes,timingScenes,sceneNarrationText} from "../src/consultation-scenes.js";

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

test("premium opening grounds temperament in the natal chart without guessing the birth hour",()=>{
  for(const plainLanguage of [false,true])for(const timeUnknown of [false,true]){
    const prepared={...prepare({...person,timeUnknown}),readingReview:{plainLanguage}};
    const request=compactRequest(prepared,compactGroups[0],premiumFocus(prepared));
    assert.match(request.instructions,/태어날 때부터/);
    assert.match(request.instructions,/태어난 날과 계절/);
    assert.match(request.instructions,/모르면 시각에 따른 기질을 추측하지 말고/);
    assert.doesNotMatch(request.instructions,/처음 보는 나와 가까운 사람이 보는 나/);
    assert.equal(request.input.charts[0].timeUnknown,timeUnknown);
    assert.equal(request.input.charts[0].pillars[3]==null,timeUnknown);
    assert.doesNotMatch(compactRequest(prepared,compactGroups[1],premiumFocus(prepared)).instructions,/태어날 때부터/);
  }
});

test("compact premium narrates the natal opening in order before strengths; daily saju is unchanged",()=>{
  const lines=[
    "태어날 때부터 서두르기보다 기준을 세우고 움직이는 기질을 지닌 분으로 읽혀요. 선택의 갈피가 잡히면 오래 집중하고 방향을 쉽게 바꾸지 않는 모습이 두드러져요.",
    "태어난 계절의 기운과 태어난 날의 기운을 함께 보면 처음부터 답을 내기보다 상황을 한 번 정리한 뒤 내 기준을 세울 때 편하게 움직이는 성향이 읽혀요.",
    "태어난 시간에서 보이는 기운은 이런 차분함에 변화를 더해 줘요. 준비하는 동안은 말이 적어도 결정을 내린 뒤에는 필요한 일을 차례대로 밀어붙이는 흐름이에요."
  ];
  const report={plainLanguage:true,schemaVersion:"premium-12-v1",sections:[
    {key:"summary",body:lines.join("\n\n")},{key:"blessings",body:"당신의 강점은 다음 장에서 정리합니다."}
  ]};
  const visible=consultationScenes({type:"premium",partial:true,report}).filter(scene=>scene.text);
  assert.deepEqual(visible.slice(0,3).map(scene=>scene.text),lines);
  assert.equal(visible[0].category,"나의 기본 모습");
  assert.match(visible[3].key,/^blessings-/);
  const daily={sections:[{key:"today",title:"오늘의 종합운",body:lines.join("\n\n")}]};
  assert.equal(consultationScenes({type:"saju",report:daily}).filter(scene=>scene.key.startsWith("today-")).length,2);
});

test("long natal paragraph is shortened only for playback; QR report keeps every sentence",()=>{
  const paragraphs=[
    "태어날 때부터 차분하게 살피고 납득한 일에 오래 마음을 두는 기질로 읽혀요. 처음 시작할 때는 다른 때보다 자기 속도가 편해요.",
    "태어난 날과 계절의 흙은 익숙한 것을 바탕으로 새로 들어온 생각을 하나씩 받아들이는 흐름을 보여 줘요.",
    "답을 내기까지는 시간이 조금 걸려도, 이유가 분명해지면 주변 말에 따라 판단을 자주 바꾸지는 않아요. 이것저것 번갈아 살필 때보다 마음이 간 한 가지를 오래 들여다볼 때 생각이 더 또렷해지는 편이에요. 마지막에는 무엇이 낯설었는지 처음부터 다시 떠올리고, 전에 비슷한 선택을 해 본 적이 있는지 조용히 되짚어 볼 수 있는 성향으로도 읽힙니다."
  ];
  const summary={key:"summary",body:paragraphs.join("\n\n")};
  const result={type:"premium",partial:true,report:{schemaVersion:"premium-12-v1",plainLanguage:true,sections:[summary]}};
  const pages=consultationScenes(result).filter(scene=>scene.key.startsWith("summary-"));
  assert.deepEqual(pages.map(scene=>scene.key),["summary-0","summary-1","summary-2"]);
  assert.deepEqual(pages.slice(0,2).map(scene=>scene.text),paragraphs.slice(0,2));
  assert.ok(paragraphs[2].startsWith(pages[2].text));
  assert.ok(pages[2].text.length<paragraphs[2].length);
  assert.ok(pages[2].text.endsWith("."));
  assert.equal(result.report.sections[0].body,paragraphs.join("\n\n"));
  const noBreaks={...result,report:{...result.report,sections:[{...summary,body:paragraphs.join(" ")}]}};
  assert.equal(consultationScenes(noBreaks).filter(scene=>scene.key.startsWith("summary-")).length,3);
});

test("premium strengths speaks all three requested topics rather than only the opening",()=>{
  const three=[
    "의견이 여러 갈래로 나뉘면 무엇부터 정해야 할지 먼저 살피는 편으로 읽혀요.",
    "서로 다른 의견을 하나로 뭉뚱그리지 않고, 지금 합의된 점과 더 정할 점을 나눠 말하는 힘이 있어요.",
    "결정할 일이 많을 때에도 전부 정리하고 시작하려 하면, 바로 해볼 수 있는 것까지 기다리게 될 수 있어요."
  ];
  const report={plainLanguage:true,schemaVersion:"premium-12-v1",sections:[
    {key:"summary",body:"태어날 때부터 자기 속도로 살피는 기질을 지닌 분으로 읽혀요."},
    {key:"blessings",body:three.join("\n\n")}
  ]};
  const scenes=consultationScenes({type:"premium",partial:true,report}).filter(scene=>scene.key.startsWith("blessings-"));
  assert.deepEqual(scenes.map(s=>s.text),three);
  assert.equal(scenes[0].category,"나의 성격·강점·단점");
});

test("only personality chapter uses the brief screen cut, while its QR copy stays complete",()=>{
  const paragraphs=[
    "갑자기 계획이 바뀌면 무엇을 남길지 먼저 살펴보는 편이에요.",
    "섞여 들어온 요청에서 먼저 정할 일과 기다려도 될 일을 나눌 수 있어요. 처음엔 선택지가 많아 복잡해 보여도 각자가 맡을 일을 정리하면 여러 사람이 다시 움직이기 쉬워집니다. 예시로 같은 시간에 도착하기 어려운 사람이 있으면 함께 시작해야 할 일은 뒤로 두고 각자 시작할 수 있는 일은 앞에 배치할 수 있겠어요.",
    "다만 끝을 잘 맺으려다가 다른 사람이 맡을 일까지 스스로 맡아 부담이 불어날 수 있어요."
  ];
  const body=paragraphs.join("\n\n");
  const report={plainLanguage:true,schemaVersion:"premium-12-v1",sections:[{key:"summary",body},{key:"blessings",body}]};
  const scenes=consultationScenes({type:"premium",partial:true,report});
  // Use separate text for summary so the existing cross-chapter repeat filter
  // cannot affect the example.
  const solo=consultationScenes({type:"premium",partial:true,report:{...report,sections:[{key:"summary",body:"태어날 때 타인의 재촉보다 스스로 납득한 방향으로 움직이는 기질로 읽혀요."},{key:"blessings",body}]}});
  assert.equal(solo.filter(s=>s.key.startsWith("blessings-")).length,3);
  assert.ok(solo.find(s=>s.key==="blessings-1").text.length<scenes.find(s=>s.key==="summary-1").text.length);
  assert.equal(report.sections[1].body,body);
});


test("premium memory forest keeps the two calculated periods in order and leaves the QR body untouched",()=>{
  const prepared=prepare(person);
  const focus=premiumFocus(prepared);
  for(const plainLanguage of [false,true]){
    const request=compactRequest({...prepared,readingReview:{plainLanguage}},compactGroups[0],focus);
    assert.match(request.instructions,/타고난 기질과 2장의 성격·강점·단점/);
    assert.match(request.instructions,/과거 구간을 오래된 순서/);
    assert.deepEqual(request.input.past,focus.past);
  }
  const copy=[
    "처음엔 남의 설명을 듣기보다 손으로 직접 해볼 때 내 것이 되기 쉬운 시기였어요.",
    "나중에는 익숙한 방법도 불편하면 순서를 바꾸는 쪽으로 강점이 넓어지는 시기예요. 같은 일을 여러 번 확인해야 한다면 더 빨리 끝내는 데서 멈추지 않고 누구나 확인할 수 있게 기준을 적어두는 식이에요. 다만 고칠 곳을 먼저 봤다고 해서 모든 일을 혼자 맡을 필요는 없어요.",
    "두 시기를 잇는 기준은 직접 익힌 방법이 다음 사람도 쓸 수 있느냐는 거예요."
  ];
  const past={key:"past",body:copy.join("\n\n")};
  const report={schemaVersion:"premium-12-v1",plainLanguage:true,sections:[past]};
  const result={type:"premium",readingDate:prepared.today,timing:prepared.evidence.timing,report};
  const scenes=consultationScenes(result).filter(scene=>scene.key.startsWith("past-"));
  assert.equal(scenes.length,3);
  assert.deepEqual(scenes.map(s=>s.category),["그때의 나","달라진 나","지금까지 이어진 힘"]);
  assert.deepEqual(scenes.map(s=>s.facts?.[0]?.[1]),[...focus.past.map(p=>p.starts.slice(0,10)+" ~ "+p.endsAt.slice(0,10)),undefined]);
  assert.ok(copy[1].startsWith(scenes[1].text));
  assert.ok(scenes[1].text.length<copy[1].length);
  assert.equal(past.body,copy.join("\n\n"));
  const withoutClock=consultationScenes({...result,timing:undefined}).filter(scene=>scene.key.startsWith("past-"));
  assert.equal(withoutClock.length,3);
  assert.ok(withoutClock.every(s=>!s.facts));
  const tarot=consultationScenes({type:"tarot",report:{sections:[past]}}).filter(scene=>scene.key.startsWith("past-"));
  assert.ok(tarot.length<3);
  assert.ok(tarot.every(s=>!s.facts));
});

test("premium crossroads speaks only the current takeaway before the three choices and preserves QR detail",()=>{
  const prepared=prepare(person),focus=premiumFocus(prepared);
  const timing=compactGroups.at(-1);
  const request=compactRequest(prepared,timing,focus);
  assert.ok(request.instructions.includes("현재 구간 "+focus.current.key+" 전용"));
  assert.match(request.instructions,/두 문장을 합쳐 110자 안팎/);
  assert.doesNotMatch(compactRequest(prepared,{...timing,keys:["annual","monthly"]},focus).instructions,/현재의 갈림길 화면/);
  const lead="지금은 혼자 잘하는 일보다 다른 사람도 이어서 할 수 있게 만드는 힘을 키울 때예요. 내가 빠지면 멈추는 일 한 가지를 골라 다른 사람에게 순서대로 맡겨 보세요.";
  const detail="지금 모든 일을 다 내놓으라는 뜻은 아니에요. 마지막 확인은 내가 하더라도 처음부터 끝까지 다 해야 하는 일인지는 구별해 보세요.";
  const highlights={
    [focus.current.key]:{headline:"내 손을 떠나도 이어지는 일",body:lead+"\n\n"+detail},
    [focus.next.key]:{headline:"다음 장은 별개",body:"새로운 시기에는 익숙한 분야에서 쌓은 경험을 다른 자리에서도 써볼 만해요. 새 역할에서 원하는 조건 한 가지를 먼저 확인해 보세요."}
  };
  const report=compactReport({decade:{headline:"시기의 변화",body:"비슷한 일을 계속하더라도 어느 부분에서 힘을 쓰면 더 편해지는지는 시기에 따라 달라질 수 있어요. 지금 고를 기준과 다음에 챙길 기준을 나눠볼게요.",highlights}},focus,{complete:false,plainLanguage:true});
  const reportBody=report.sections.find(s=>s.key==="decade").body;
  assert.ok(reportBody.includes(detail));
  const result={type:"premium",readingDate:prepared.today,timing:prepared.evidence.timing,report};
  const scenes=consultationScenes(result);
  const current=scenes.find(scene=>scene.key==="current-daeun");
  assert.equal(current.text,lead);
  assert.ok(!current.text.includes(detail));
  assert.equal(current.period.range,focus.current.starts.slice(0,10)+" ~ "+focus.current.endsAt.slice(0,10));
  assert.equal(scenes[scenes.indexOf(current)+1].key,"fork");
  assert.equal(report.sections.find(s=>s.key==="decade").body,reportBody);
  const legacy={...result,report:{...report,schemaVersion:undefined}};
  assert.notEqual(timingScenes(legacy,"present")[0].text,lead);
});

test("premium three paths keep topic-specific short narration, selected-first order, and the full QR text",()=>{
  const p=prepare(person),focus=premiumFocus(p);
  const identity=compactRequest({...p,readingReview:{plainLanguage:true}},compactGroups[0],focus);
  const ties=compactRequest({...p,readingReview:{plainLanguage:true}},compactGroups[1],focus);
  assert.match(identity.instructions,/다시 돈을 내는 이유/);
  assert.match(identity.instructions,/실제 결정권/);
  assert.match(ties.instructions,/놓친 점을 제때/);
  assert.match(ties.instructions,/이야기를 마치고 싶은지/);
  assert.doesNotMatch(compactRequest(p,compactGroups[2],focus).instructions,/재물·전환·인연 중 요청된 편/);
  const youth=prepare({birth:"2013-07-19",gender:"male",time:"04:10"});
  assert.match(compactRequest(youth,compactGroups[0],premiumFocus(youth)).instructions,/시간·도구·도움/);
  assert.doesNotMatch(compactRequest(youth,compactGroups[0],premiumFocus(youth)).instructions,/작은 유료 시범/);
  const copy={
    wealth:"돈이 다시 들어오는 이유부터 확인해 보세요. 남는 돈과 내 시간을 함께 살펴보세요.",
    career:"일을 바꿀 수 있는 자리가 더 어울릴 수 있어요. 결정할 수 있는 범위를 먼저 물어보세요.",
    love:"가까운 관계에서는 의견을 한 박자 늦춰 보세요. 조언이 필요한지 먼저 물어보세요.",
    benefactors:"놓친 점을 제때 말해 주는 사람이 힘이 돼요. 작은 일에서 서로 맡은 몫을 지키는지 보세요."
  };
  const details="이 뒤에 따라오는 자세한 설명은 화면에서는 줄이고 운명서 본문에는 그대로 남겨 둡니다.";
  const report={schemaVersion:"premium-12-v1",plainLanguage:true,sections:Object.entries(copy).map(([key,text])=>({key,body:text+"\n\n"+details}))};
  const result={type:"premium",readingDate:date,report};
  for(const door of ["prosperity","career","bonds"]){
    const scenes=consultationScenes(result,door);
    const paths=scenes.filter(scene=>Object.hasOwn(copy,scene.key?.split("-")[0]));
    assert.equal(paths[0]?.theme,door);
    for(const path of paths)assert.equal(path.text,copy[path.key.split("-")[0]]);
  }
  assert.ok(report.sections.every(s=>s.body.endsWith(details)));
});

test("premium time corridor gives its wealth year two actionable lines and preserves the full report",()=>{
  const prepared=prepare(person),focus=premiumFocus(prepared);
  const request=compactRequest(prepared,compactGroups[2],focus);
  assert.match(request.instructions,/진행·보류 기준/);
  assert.match(request.instructions,/돈을 내는 재의뢰가 있고 비용을 빼도 남으면/);
  assert.doesNotMatch(compactRequest(prepared,{...compactGroups[2],keys:["monthly"]},focus).instructions,/시간의 회랑 연도별 기준/);
  const transition={key:"next",starts:"2029-06-08 04:10:00",endsAt:"2039-06-08 04:10:00",fullAgeAtStart:43};
  const years=[2026,2027,2028,2029,2032].map(year=>({year,key:"y"+year,interaction:{}}));
  const signal={key:"y2032",starts:"2032-02-04 15:48:59",endsAt:"2033-02-03 21:41:36"};
  const lead="최근 거래를 실제 입금액과 직접비로 비교해 남는 일 하나를 골라보세요.";
  const threshold="다음 달에도 유료 재의뢰가 있고 비용을 빼도 남으면 그 일만 조금 늘리고, 아니면 지금 규모를 유지하세요.";
  const detail="입금되지 않은 견적과 이미 받은 대금은 같은 표에 합치지 않는 것이 중요한 이유도 살펴보세요.";
  const timingNotes=Object.fromEntries([...years,transition].map(({key})=>[key,{headline:"돈을 남기는 방법",body:lead+" "+threshold+"\n\n"+detail}]));
  const report={schemaVersion:"premium-12-v1",plainLanguage:true,sections:[{key:"annual",body:timingNotes.y2032.body}],timingNotes};
  const result={type:"premium",report,readingDate:date,timing:{periods:[transition],next:transition.key,years,candidates:{wealth:[signal]}}};
  const time=timingScenes(result,"turning");
  assert.deepEqual(time.filter(scene=>scene.year).map(scene=>scene.year),[2026,2027,2029,2032]);
  assert.equal(time.find(s=>s.year===2029).boundary,"2029-06-08");
  const wealth=time.find(s=>s.year===2032);
  assert.equal(wealth.category,"재물에서 눈여겨볼 해");
  assert.match(wealth.timeReading.topic,/^2032년은 재물운이 눈에 띄게/);
  assert.equal(wealth.timeReading.flow,"이 시기에는 이렇게 해보세요. "+lead);
  assert.ok(wealth.text.startsWith(wealth.timeReading.topic));
  const consecutive={...result,timing:{...result.timing,
    years:[...years,{key:"y2033",year:2033,interaction:{}}],
    candidates:{wealth:[signal,{key:"y2033",starts:"2033-02-03 21:41:36",endsAt:"2034-02-04 03:41:10"}]}
  }};
  const both=timingScenes(consecutive,"turning").find(s=>s.year===2032);
  assert.match(both.timeReading.topic,/^2032~2033년은/);
  assert.equal(sceneNarrationText(both).split("2032~2033").length-1,1);
  const other={...consecutive,timing:{...consecutive.timing,candidates:{wealth:[{...signal,key:"y2027"}]}}};
  assert.match(timingScenes(other,"turning").find(s=>s.year===2027).timeReading.topic,/^2027년은/);
  assert.ok(timingScenes(other,"turning").every(s=>!s.text?.includes("재물운이 가장")));
  assert.ok(timingScenes({...other,timing:{...other.timing,candidates:{wealth:[]}}},"turning").every(s=>!s.text?.includes("재물운이 눈에 띄게")));
  assert.match(timingScenes({...consecutive,focusYears:6},"turning").find(s=>s.year===2032).timeReading.topic,/^2032년은/);
  assert.equal(timingScenes({...consecutive,lifeStage:"teen"},"turning").find(s=>s.year===2032).timeReading.topic,"돈을 남기는 방법");
  assert.equal(wealth.timeReading.advice,threshold);
  assert.ok(!wealth.text.includes(detail));
  assert.equal(report.sections[0].body,timingNotes.y2032.body);
  assert.ok(report.sections[0].body.endsWith(detail));
  assert.ok(!timingScenes({...result,focusYears:4},"turning").some(s=>s.year===2032));
  assert.ok(!timingScenes({...result,report:{...report,schemaVersion:undefined}},"turning").some(s=>s.year===2032));
});

test("premium final reading delivers one memorable line and then the book finale, with QR copy intact",()=>{
  const prepared=prepare(person),focus=premiumFocus(prepared);
  const request=compactRequest(prepared,compactGroups[1],focus);
  assert.match(request.instructions,/나는 어떤 하루를 보내고 싶은가/);
  assert.doesNotMatch(compactRequest(prepared,compactGroups[0],focus).instructions,/나는 어떤 하루를 보내고 싶은가/);
  assert.match(request.instructions,/closing\.headline은 듣는 순간 자기 이야기/);
  const punch="다음 정상은 일을 더 많이 해내는 곳이 아니라, 잘해낸 만큼 내 시간이 돌아오는 곳이에요.";
  const lead="직접 해보고 더 나은 답을 찾는 힘이 정식님의 강점이에요. 앞으로는 ‘이 일을 잘해낸 뒤에, 나는 어떤 하루를 보내고 싶은가?’를 떠올려 보세요. 그 하루가 마음에 들지 않는다면 목표를 놓기 전에 일하는 방식부터 바꿔보세요.";
  const detail="자세한 풀이는 남에게 맞추느라 바꾸지 않아도 될 생활을 구별하는 기준까지 보여 드려요.";
  const report={plainLanguage:true,schemaVersion:"premium-12-v1",sections:[{key:"closing",headline:punch+" 이 문장은 낭독하지 않습니다.",body:lead+"\n\n"+detail}]};
  const scenes=consultationScenes({type:"premium",report});
  const closing=scenes.find(s=>s.key==="closing-0");
  assert.equal(closing.title,"미래의 정상");
  assert.equal(closing.text,punch);
  assert.equal(sceneNarrationText(closing),punch);
  assert.equal(closing.heading,undefined);
  assert.ok(report.sections[0].body.startsWith(lead));
  assert.ok(scenes.findIndex(s=>s.key==="final")>scenes.indexOf(closing));
  assert.equal(scenes.find(s=>s.key==="final").title,"운명의 서");
  assert.ok(report.sections[0].body.endsWith(detail));
  assert.ok(!consultationScenes({type:"premium",partial:true,report}).some(s=>s.finale));
});

test("premium benchmark examples are only shown for requested sections and never substituted for a person's reading",()=>{
  const a=prepare(person),b=prepare({birth:"1994-04-16",gender:"male",time:"06:55"});
  for(const plainLanguage of [false,true]){
    for(const group of compactGroups){
      const forA=compactRequest({...a,readingReview:{plainLanguage}},group,premiumFocus(a));
      const forB=compactRequest({...b,readingReview:{plainLanguage}},group,premiumFocus(b));
      assert.match(forA.instructions,/예시를 지워도 결론과 행동이 분명한지/);
      assert.match(forA.instructions,/생애 전체, 특정 대운, 특정 분야의 기회 연도를 섞지 않는다/);
      assert.match(forA.instructions,/진행할 기준과 보류할 조건/);
      for(const key of compactGroups.flatMap(g=>g.keys)){
        assert.equal(forA.instructions.includes(key+" · 예시에 기대는 문장:"),group.keys.includes(key));
      }
      assert.notDeepEqual(forA.input.charts[0].pillars,forB.input.charts[0].pillars);
      assert.ok(!JSON.stringify(forA.input).includes("모범답안 기준"));
    }
  }
});

test("premium allows the ordinary Korean verb in 세운 계획 but still rejects astrology jargon",()=>{
  assert.equal(hasPremiumJargon("함께 세운 계획을 바꿔야 한다면 물어보세요."),false);
  assert.equal(hasPremiumJargon("내가 세운 목표를 다시 읽어 보세요."),false);
  assert.equal(hasPremiumJargon("세운이 바뀌는 시기예요."),true);
  assert.equal(hasPremiumJargon("병오 세운의 변화예요."),true);
});
