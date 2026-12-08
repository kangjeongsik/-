import { destinyGroups } from "./destiny-evidence.js";
import assert from "node:assert/strict";
import test from "node:test";
import { calculateSaju } from "./saju.js";
import { natalRelations, pillarRelations } from "./saju-relations.js";
import { createReport, prepareReport, validateReportText } from "./report.js";
import { consultationStyleIssues, evidenceIds, previewOverview, reportSchema, validateEditorial } from "./report-editorial.js";
import { tarotDeck } from "../src/tarot-data.js";
import { requestReport } from "../src/report-request.js";
import { chapterSections, preserveChapterSelection, readyChapterIds, readingBlocks } from "../src/premium-chapter-state.js";
import { chronicleChapters } from "../src/destiny-chronicle.js";
import { consultationScenes } from "../src/consultation-scenes.js";
import { journeyOrder } from "../src/journey-world.js";
import { explorerMedia,premiumCuts } from "../src/journey-continuity.js";
import {civilAge,trendCatalog} from "./trend-context.js";
import {journeyDoorsForStage} from "../src/journey-world.js";
import { validWishSealPrice, wishSealFields, wishSealLink, wishSeals } from "../src/wish-seal-data.js";
import {annualSaleYear,catalogFor,settlementSnapshot,validCatalog} from "../src/product-catalog.js";
import {demoReport} from "./report.js";

const today="2026-11-28";

test("store catalog enforces dates, price precedence and stable contract snapshots",()=>{
  const contract={type:"revenueShare",supply:1000,fee:100,storeBps:5000};
  const settings={catalog:{annual:{enabled:true,starts:"2026-12-01",annualMode:"seasonal"}},
    stores:{test:{catalog:{tarot:{enabled:false},saju:{price:4500,order:0}},contract}}};
  assert.ok(validCatalog(settings.catalog));
  assert.equal(validCatalog({annual:{image:"https://other.test/image.png"}}),false);
  assert.deepEqual(catalogFor(settings,"test",today).map(({key,price})=>[key,price]),[
    ["saju",4500],["couple",7000],["premium",9000]
  ]);
  assert.match(catalogFor(settings,"test","2026-12-01").find(item=>item.key==="annual").name,/신년운세/u);
  assert.equal(annualSaleYear("2026-12-01","seasonal"),2027);
  const snapshot=settlementSnapshot(4500,contract,1400);
  contract.supply=2300;
  assert.equal(snapshot.supply,1000);
  assert.equal(snapshot.storeShare,1700);
});

test("annual reading owns the selected year's twelve months, while cinema uses four seasons",()=>{
  const person={birth:"1985-04-17",time:"15:25",gender:"female"};
  const prepared=prepareReport("annual",{person,annualYear:2027},today);
  assert.equal(prepared.evidence.timing.months.length,12);
  assert.equal(prepared.evidence.timing.months[0].starts,"2027-01-01");
  assert.equal(prepared.evidence.timing.months.at(-1).endsAt,"2028-01-01");
  assert.equal(prepared.evidence.timing.years[0].year,2026);
  assert.equal(prepared.evidence.timing.years[1].year,2027);
  const report=demoReport(prepared);
  assert.equal(report.sections.filter(section=>/^month/u.test(section.key)).length,12);
  const scenes=consultationScenes({type:"annual",annualYear:2027,charts:prepared.charts,report});
  assert.ok(scenes.some(scene=>scene.key==="spring-0"));
  assert.ok(scenes.some(scene=>scene.key==="winter-0"));
  assert.ok(!scenes.some(scene=>/^month/u.test(scene.key)));
});

test("premium youth reports use adult life stages in the calculated future periods",()=>{
  const report=prepareReport("premium",{person:{birth:"2013-04-17",time:"15:25",gender:"female"}},today);
  const jobs=destinyGroups(report);
  assert.ok(jobs.find(job=>job.id==="B").input.exploration.domains.length);
  assert.ok(jobs.filter(job=>job.id.startsWith("periods")).some(job=>
    job.input.targetLife.windows.some(([,phases])=>phases.some(([age,stage])=>age>=19&&stage.startsWith("adult")))));
  assert.doesNotMatch(reportSchema(report).properties.sections.properties.period4.description,/학습·흥미·친구/u);
});

test("style repair identifies a technical cluster and repeated coaching by field",()=>{
  assert.deepEqual(consultationStyleIssues("decade","비견과 겁재, 편재에 주목하는 흐름입니다."),[
    {key:"decade",rule:"concentrated_technical_terms",count:3}
  ]);
  assert.deepEqual(consultationStyleIssues("career","업무 분담을 살펴보세요."),[
    {key:"career",rule:"repeated_editorial_phrases",count:2}
  ]);
  assert.deepEqual(consultationStyleIssues("annual","따로 움직이던 관심이 하나의 일로 모이는 흐름입니다."),[]);
});

test("five age cohorts use civil age, near horizons and bounded sourced context",()=>{
  assert.equal(civilAge("2013-04-17","2026-04-16"),12);
  assert.equal(civilAge("2013-04-17","2026-04-17"),13);
  const samples=[[2013,"teen",13],[2003,"young",23],[1985,"mid",41],[1965,"mature",61],[1950,"older",76]];
  for(const [year,stage,age] of samples){
    const prepared=prepareReport("premium",{person:{birth:`${year}-04-17`,time:"15:25",gender:"female"}},today);
    const [person]=prepared.adaptation.people;
    assert.equal(person.stage,stage);
    assert.equal(person.age,age);
    assert(person.horizon>=5&&person.horizon<=10);
    assert.equal(prepared.evidence.timing.years.length,10);
    assert.equal(prepared.evidence.timing.months.length,12);
    const groups=destinyGroups(prepared);
    for(const {id,input} of groups){
      assert.equal(input.lifeStage.stage,stage);
      assert((input.lifeStage.exploration?.length??0)<=2);
      if(!["A","B"].includes(id))assert.equal(input.lifeStage.exploration,undefined);
      assert(!JSON.stringify(input).includes("https://"));
    }
    if(stage==="teen"){
      assert.match(prepared.labels.career,/학업운/);
      assert.match(prepared.labels.love,/친구운/);
      assert.match(journeyDoorsForStage(stage)[1].topic,/학업운/);
    }
  }
  assert(trendCatalog.entries.every(entry=>entry.sources.length>0));
  const year=prepareReport("premium",{person:{birth:"2013-12-01",timeUnknown:true}},today);
  assert.equal(year.adaptation.people[0].horizon,3);
});

test("personalized movement stays consistent while discovery media is shared",()=>{
  const male=explorerMedia("male"),female=explorerMedia("female");
  for(const actor of [male,female]){
    for(const shot of [actor.crossroads,actor.forest,actor.summit,...Object.values(actor.paths)]){
      assert.match(shot,new RegExp("/"+actor.actor+"-"));
    }
    const all=journeyOrder().flatMap(location=>premiumCuts(location,actor).map(cut=>cut.clip));
    assert.equal(new Set(all).size,all.length);
    assert.equal(premiumCuts("prosperity",actor).at(-1).clip,"journey/hall");
  }
  assert.deepEqual(premiumCuts("summary",male),premiumCuts("summary",female));
});

test("cinematic reading preserves whole sentences and assigns distinct wealth and career scenes",()=>{
  const first="곁에 있는 사람은 조금 느리더라도 마음을 열 때까지 기다려주는 모습을 먼저 알아봅니다.";
  const long="마음이 흔들릴 때에도 "+("천천히 생각을 정리하고 자신에게 먼저 묻는 과정이 길어질 수 있으며 ".repeat(5))+"그 과정이 끝나면 자기만의 방향으로 걸어갑니다.";
  const result={type:"premium",charts:[],report:{sections:[
    {key:"summary",headline:first,body:first+" "+long+" "+first},
    {key:"blessings",body:long},
    {key:"wealth",body:"낯선 기회에서도 이미 다져 둔 토대를 먼저 살핀 뒤 재물을 키웁니다."},
    {key:"career",body:"익숙한 기술을 새로운 분야에 연결할 때 독립적인 성취가 두드러집니다."}
  ]}};
  const scenes=consultationScenes(result);
  assert.equal(scenes.find(scene=>scene.key==="summary-0").heading,undefined);
  assert.equal(scenes.filter(scene=>scene.text?.includes(first)).length,1);
  assert.equal(scenes.find(scene=>scene.key==="blessings-0").text,long);
  assert.match(scenes.find(scene=>scene.key==="wealth-0").category,/재물운/);
  assert.match(scenes.find(scene=>scene.key==="career-0").category,/사업운/);
});

test("journey choice keeps every location and mobile-only months cannot hold the kiosk epilogue",()=>{
  const keys=["summary","blessings","past","annual","wealth","career","love","family","benefactors","decade","closing"];
  const next={key:"period2",starts:"2032-03-14 14:00:00",startYear:2032,endYear:2041,fullAgeAtStart:38,ganZhi:"을묘"};
  const result={type:"premium",partial:true,viewToken:"share",charts:[],timing:{periods:[next],next:next.key},
    report:{sections:keys.map((key,index)=>({key,body:`합성 검증용 본문 ${index}입니다.`}))}};
  const scenes=consultationScenes(result,"bonds");
  assert.equal(new Set(journeyOrder("bonds")).size,journeyOrder("bonds").length);
  assert.deepEqual(scenes.slice(scenes.findIndex(scene=>scene.fork)+1,scenes.findIndex(scene=>scene.fork)+4).map(scene=>scene.key),
    ["travel-bonds","arrival-bonds","cut-red-thread"]);
  assert.equal(journeyOrder("bonds").at(-2),"turning");
  assert(!journeyOrder("bonds").slice(-5,-2).includes("turning"));
  assert.equal(scenes.at(-1).key,"final");
  assert.deepEqual(scenes.find(scene=>scene.clock).clock,{year:"2032",age:38,current:undefined,next:"을묘"});
  assert(!scenes.some(scene=>scene.key.startsWith("month")));
});
const person={ name:"서윤",birth:"1993-04-17",time:"15:25",gender:"female" };
const partner={ name:"지호",birth:"1995-09-20",timeUnknown:true };

test("natal evidence follows birth data and withholds unstable pillars",()=>{
  const chart=calculateSaju(person);
  assert.deepEqual(chart,calculateSaju({...person,name:"다른이름"}));
  assert.notEqual(chart.dayMaster,calculateSaju(partner).dayMaster);
  assert.ok(chart.analysis.season.mainStem&&chart.analysis.daySeat.mainGod);
  assert.equal(chart.tenGods.length,4);
  const unknown=calculateSaju({...person,timeUnknown:true});
  assert.equal(unknown.pillars[3],null);
  assert.equal(unknown.luck,null);
  assert.equal(unknown.analysis.strength.reading,"판단 유보");
  const term=calculateSaju({...person,birth:"2026-11-07",timeUnknown:true,ziSect:1});
  assert.equal(term.pillars[1],null);
  assert.equal(term.pillars[2],null);
  assert.equal(term.analysis.daySeat,null);
});

test("traditional rules keep simultaneous branch relationships and calculate stars",()=>{
  assert.deepEqual(pillarRelations("甲寅","己亥"),["천간합","육합","파"]);
  const natal=natalRelations(["甲申","丙子","壬辰","丁酉"]);
  assert.ok(natal.connections.some(item=>item.kind==="삼합"));
  assert.ok(natal.stars.some(item=>item.kind==="도화살"));
});

test("relationship changes labels and scope without modifying either chart",()=>{
  const reports=["partners","married","dating","friends"].map(relationship=>
    prepareReport("couple",{person,partner,relationship},today));
  assert.equal(new Set(reports.map(report=>report.evidence.relationshipType)).size,4);
  assert.equal(new Set(reports.map(report=>report.labels.marriage)).size,4);
  for(const report of reports)assert.deepEqual(report.charts,reports[0].charts);
  assert.match(reports[3].labels.first,/서윤/u);
  assert.ok(reports[3].evidence.comparison.daySeat.branches.every(Boolean));
});

test("daily uses civil date and tarot uses topic plus ordered orientations",()=>{
  const daily=prepareReport("saju",{person},today);
  const next=prepareReport("saju",{person},"2026-11-29");
  assert.notEqual(daily.evidence.todayCycle.ganZhi,next.evidence.todayCycle.ganZhi);
  const cards=tarotDeck.slice(0,3).map(({id},i)=>({id,reversed:i===1}));
  assert.equal(tarotDeck.length,78);
  const tarot=prepareReport("tarot",{topic:"money",question:"unused",cards},today);
  assert.equal(tarot.evidence.question,undefined);
  assert.equal(tarot.evidence.cards[1].reversed,true);
  assert.notEqual(tarot.evidence.cards[0].position,tarot.evidence.cards[1].position);
  assert.throws(()=>prepareReport("tarot",{topic:"custom",cards},today),/invalid_tarot_input/);
});

const premium=prepareReport("premium",{person},today);

function structuredFixture(prepared,request,change=()=>{}){
  const properties=request.text.format.schema.properties;
  const keys=Object.keys(properties.sections?.properties??{});
  const cardKeys=["past","present","direction"];
  const sections=Object.fromEntries(keys.map(key=>{
    const card=prepared.cards[cardKeys.indexOf(key)];
    return [key,card?`${card.name} ${card.reversed?"역방향":"정방향"}의 흐름을 확인하는 테스트 문장입니다.`:
      `${prepared.labels[key]}에서 서로 다른 흐름을 확인합니다.`];
  }));
  const fixture={...(properties.sections?{sections,grounding:Object.fromEntries(keys.map(key=>[key,evidenceIds(prepared)]))}:{}),
    ...(properties.headlines?{headlines:Object.fromEntries(keys.map(key=>[key,sections[key].slice(0,-1)]))}:{}),
    ...(properties.overview?{overview:previewOverview(prepared.kind)}:{})};
  change(fixture,keys);
  return {status:"completed",output_text:JSON.stringify(fixture)};
}

for(const kind of ["saju","tarot","couple"]){
  test(`${kind} keeps valid sections after a targeted repair fails and resumes only missing keys`,async()=>{
    const cards=tarotDeck.slice(0,3).map(({id},i)=>({id,reversed:i===1}));
    const prepared=prepareReport(kind,kind==="tarot"?{topic:"love",cards}:{person,partner},today);
    const calls=[];
    const broken=kind==="tarot"?"past":kind==="saju"?"money":"first";
    let saved,fail=true;
    const ai={responses:{create:async request=>{
      const keys=Object.keys(request.text.format.schema.properties.sections?.properties??{});
      calls.push(keys);
      if(fail&&keys.length===1)throw new Error("repair fixture");
      return structuredFixture(prepared,request,(fixture,keys)=>{
        if(fail&&keys.includes(broken))fixture.sections[broken]="";
      });
    }}};
    await assert.rejects(createReport(ai,"gpt-5.2",prepared,{onCheckpoint:draft=>{saved=draft;}}),/repair fixture/);
    assert.equal(Object.keys(saved.single.sections).length,Object.keys(prepared.labels).length-1);
    assert.deepEqual(calls.at(-1),[broken]);
    fail=false;
    const report=await createReport(ai,"gpt-5.2",prepared,{checkpoint:saved});
    assert.deepEqual(calls.at(-1),[broken]);
    assert.equal(report.sections.length,Object.keys(prepared.labels).length);
    for(const section of report.sections)if(section.key!==broken)assert.equal(section.body,saved.single.sections[section.key]);
  });
}

test("truncated premium group retains its successful split after one provider timeout",async()=>{
  const calls=[];
  let saved={},fail=true;
  const ai={responses:{create:async request=>{
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    calls.push(keys);
    if(fail&&keys.includes("month9")&&keys.includes("month12"))
      return {status:"incomplete",incomplete_details:{reason:"max_output_tokens"},output_text:'{"sections":'};
    if(fail&&keys.includes("month12"))throw Object.assign(new Error("fixture timeout"),{name:"APIConnectionTimeoutError"});
    const fixture=premiumFixture();
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([field,values])=>
      [field,Object.fromEntries(keys.map(key=>[key,values[key]]))])))};
  }}};
  await assert.rejects(createReport(ai,"gpt-5.2",premium,{onCheckpoint:draft=>{saved=draft;}}),/fixture timeout/);
  assert(saved.F.sections.monthly);
  assert(saved.months2.sections.month9);
  assert.equal(saved.months2.sections.month12,undefined);
  const before=calls.length;
  fail=false;
  const report=await createReport(ai,"gpt-5.2",premium,{checkpoint:saved});
  assert.equal(calls.length-before,1);
  assert(calls.at(-1).includes("month12"));
  assert(!calls.at(-1).includes("monthly"));
  assert.equal(report.sections.find(section=>section.key==="monthly").body,saved.F.sections.monthly);
});

test("invalid overview repairs the overview without replacing valid tarot sections",async()=>{
  const cards=tarotDeck.slice(0,3).map(({id},i)=>({id,reversed:i===1}));
  const prepared=prepareReport("tarot",{topic:"love",cards},today);
  const calls=[];
  const ai={responses:{create:async request=>{
    calls.push(request.text.format.schema.properties);
    return structuredFixture(prepared,request,(fixture,keys)=>{
      if(keys.length)fixture.overview.hook="출생시간 입력을 확인하세요.";
    });
  }}};
  const report=await createReport(ai,"gpt-5.2",prepared);
  assert.equal(calls.length,2);
  assert.deepEqual(Object.keys(calls[1]),["overview"]);
  assert.equal(report.overview.hook,previewOverview("tarot").hook);
  assert.equal(report.sections.length,Object.keys(prepared.labels).length);
});
function premiumFixture(prepared=premium){
  const sections=Object.fromEntries(Object.entries(prepared.labels).map(([key,title],index)=>[
    key,`${title.replace(/\d+\s*(?:년|개월|월)/gu,"").trim()}에서 살펴볼 수 있는 ${String.fromCharCode(0xac00+index*28)} 흐름입니다.`
  ]));
  const grounding=Object.fromEntries(Object.keys(sections).map(key=>[key,evidenceIds(prepared)]));
  const headlines=Object.fromEntries(Object.entries(sections).map(([key,body])=>[key,body.slice(0,-1)]));
  return {sections,grounding,headlines};
}

test("premium accepts calculated boundaries, normal periods and percentages",()=>{
  const {sections,grounding}=premiumFixture();
  const month=premium.evidence.timing.months[0];
  sections.month1=`절기 구간은 ${month.starts}부터 다음 절입일까지입니다.`;
  sections.annual=`올해 세운은 ${premium.evidence.timing.annualStarts.slice(0,10)} 입춘부터 이어집니다.`;
  sections.wealth="비용이 10% 늘어나는 상황을 비교할 때 먼저 수입 구조를 살펴볼 수 있습니다.";
  sections.decade="10년 단위로 보는 대운에는 현재와 다른 기운이 드러날 수 있습니다.";
  const report=validateReportText(sections,premium);
  assert.doesNotThrow(()=>validateEditorial(premium,report.sections,undefined,grounding));
});

test("premium repairs only the section with an invented date and probability",async()=>{
  const fixture=premiumFixture();
  fixture.sections.wealth="7월 21일에 수입이 늘어날 확률이 84%입니다.";
  const calls=[];
  const ai={responses:{create:async request=>{
    calls.push(request);
    const fields=Object.keys(request.text.format.schema.properties.sections.properties);
    const draft=Object.fromEntries(Object.entries(fixture).map(([name,values])=>[name,Object.fromEntries(fields.map(key=>[key,values[key]]))]));
    const output=fields.length!==1||fields[0]!=="wealth"?draft:{
      sections:{wealth:"재물 기질은 조직에서 반복하는 일과 새 기회에 자원을 쓰는 방식을 중심으로 살펴봅니다."},
      grounding:{wealth:["birth_chart"]},headlines:{wealth:"새 기회에 자원을 쓰는 방식"}
    };
    return {model:"fixture",status:"completed",output_text:JSON.stringify(output),usage:{input_tokens:10,output_tokens:10}};
  }}};
  const result=await createReport(ai,"gpt-5.2",premium);
  assert.equal(result.usage.retries,1);
  assert.equal(result.usage.repairCode,"report_unfounded_prediction");
  assert.deepEqual(result.usage.validationIssues,[{key:"wealth",rule:"numeric_date"},{key:"wealth",rule:"numeric_probability"}]);
  assert.equal(calls.length,destinyGroups(premium).length+1);
  assert.deepEqual(Object.keys(calls.at(-1).text.format.schema.properties.sections.properties),["wealth"]);
  assert.equal(result.sections[0].body,fixture.sections.summary);
  assert.equal(result.sections.length,Object.keys(premium.labels).length);
});

test("five synthetic profiles stay name-independent and carry distinct reading signals",()=>{
  const inputs=[person,partner,{birth:"1982-01-15",time:"23:46"},{birth:"1976-06-21",time:"04:32"},
    {birth:"2000-12-12",time:"08:15",gender:"female"}];
  const reports=inputs.map(person=>prepareReport("premium",{person},today));
  assert.equal(new Set(reports.map(report=>JSON.stringify(report.evidence.profiles[0]))).size,5);
  for(const [i,report] of reports.entries()){
    assert.deepEqual(report.evidence.profiles,prepareReport("premium",{person:{...inputs[i],name:"다른 이름"}},today).evidence.profiles);
    assert.equal(report.evidence.timing.months.length,12);
    assert.equal(report.evidence.timing.years.length,10);
    assert.ok(report.evidence.timing.months[0].endsAt>today);
  }
});

test("validated first chapter is available while other premium groups are still running",async()=>{
  const fixture=premiumFixture();
  let release, first;
  const remaining=new Promise(resolve=>{release=resolve;});
  const ready=new Promise(resolve=>{first=resolve;});
  const ai={responses:{create:async request=>{
    const fields=Object.keys(request.text.format.schema.properties.sections.properties);
    if(!fields.includes("summary"))await remaining;
    const subset=entries=>Object.fromEntries(fields.map(key=>[key,entries[key]]));
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([key,value])=>[key,subset(value)])))};
  }}};
  const output=createReport(ai,"gpt-5.2",premium,{onFirstChapter:first});
  const chapter=await Promise.race([ready,output.then(()=>null)]);
  release();
  assert.deepEqual(chapter?.map(({key})=>key),["summary"]);
  assert.equal((await output).sections.length,Object.keys(premium.labels).length);
});

test("premium retry reuses six durable validated areas and requests only the missing area",async()=>{
  const fixture=premiumFixture();
  let checkpoint={};
  const calls=[];
  const ai={responses:{create:async request=>{
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    calls.push(keys);
    if(keys.includes("monthly")&&calls.length<=destinyGroups(premium).length)throw new Error("provider fixture");
    const subset=value=>Object.fromEntries(keys.map(key=>[key,value[key]]));
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([key,value])=>[key,subset(value)])))};
  }}};
  await assert.rejects(createReport(ai,"gpt-5.2",premium,{onCheckpoint:draft=>{checkpoint=draft;}}),/provider fixture/);
  assert.equal(Object.keys(checkpoint).length,destinyGroups(premium).length-1);
  const result=await createReport(ai,"gpt-5.2",premium,{checkpoint});
  assert.equal(calls.length,destinyGroups(premium).length+1);
  assert.ok(calls.at(-1).includes("monthly"));
  assert.equal(result.sections.length,Object.keys(premium.labels).length);
});

test("legacy past persists while only the absent turning chapter and annual entry are generated",async()=>{
  const fixture=premiumFixture();
  fixture.sections.past=`과거의 결을 돌아보는 내용입니다. 계산상 구간은 ${premium.evidence.timing.periods[0].starts.slice(0,10)}부터 이어집니다.`;
  const savedKeys=Object.keys(premium.labels).filter(key=>!["decade","year4"].includes(key));
  const saved=Object.fromEntries(Object.entries(fixture).map(([field,values])=>
    [field,Object.fromEntries(savedKeys.map(key=>[key,values[key]]))]));
  const calls=[];
  const ai={responses:{create:async request=>{
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    calls.push(...keys);
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([field,values])=>
      [field,Object.fromEntries(keys.map(key=>[key,values[key]]))])))};
  }}};
  const final=await createReport(ai,"gpt-5.2",premium,{checkpoint:{legacy:saved}});
  assert.deepEqual(calls.sort(),["decade","year4"]);
  assert.equal(final.sections.find(section=>section.key==="past").body,fixture.sections.past);
});

test("10 of 12 chapters stay available while the failed past and decade area retries",async()=>{
  const fixture=premiumFixture();
  const calls=[];
  let failing=true,checkpoint,partial;
  const ai={responses:{create:async request=>{
    const fields=Object.keys(request.text.format.schema.properties.sections.properties);
    calls.push(fields);
    if(failing&&fields.includes("past"))throw Object.assign(new Error("fixture timeout"),{name:"APIConnectionTimeoutError"});
    const subset=value=>Object.fromEntries(fields.map(key=>[key,value[key]]));
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([key,value])=>[key,subset(value)])))};
  }}};
  const store=(draft,sections)=>{checkpoint=draft;partial={partial:true,timing:premium.evidence.timing,report:{sections}};};
  await assert.rejects(createReport(ai,"gpt-5.2",premium,{onCheckpoint:store}),error=>
    error.areaFailures.some(failure=>failure.area==="D"&&failure.code==="provider_timeout"));
  assert.equal(readyChapterIds(partial).length,8);
  assert.deepEqual(calls.filter(fields=>fields.includes("past")).length,2);
  const selected="strength";
  assert.equal(preserveChapterSelection("blessings",partial),selected);
  const beforeRetry=calls.length,frames=[];
  failing=false;
  const final=await createReport(ai,"gpt-5.2",premium,{checkpoint,onCheckpoint:(draft,sections)=>{
    store(draft,sections);frames.push(partial);
  }});
  assert.equal(readyChapterIds(frames[0]).length,8);
  assert.equal(calls.length-beforeRetry,1);
  for(const frame of frames)assert.deepEqual(chapterSections(frame,selected).map(({key})=>key),["blessings"]);
  assert.equal(readyChapterIds({...partial,partial:false,report:final}).length,9);
  for(const {id,sections} of chronicleChapters)assert.ok(chapterSections({...partial,partial:false,report:final},id)
    .every(section=>sections.includes(section.key)));
});

test("confirmed midnight and unknown birth time reach different evidence without losing chapters",async()=>{
  const known=prepareReport("premium",{person:{...person,time:"00:00",timeUnknown:false}},today);
  const unknown=prepareReport("premium",{person:{...person,time:"",timeUnknown:true}},today);
  assert.equal(known.evidence.profiles[0].timeKnown,true);
  assert.equal(unknown.evidence.profiles[0].timeKnown,false);
  assert(known.evidence.timing.periods.length>0);
  assert.equal(unknown.evidence.timing.periods.length,0);
  assert(unknown.evidence.timing.unknownLuck.firstStart[0]<=unknown.evidence.timing.unknownLuck.firstStart[1]);
  assert(unknown.labels.past&&unknown.labels.decade);
  const fixture=premiumFixture(unknown);
  const ai={responses:{create:async request=>{
    const fields=Object.keys(request.text.format.schema.properties.sections.properties);
    const subset=value=>Object.fromEntries(fields.map(key=>[key,value[key]]));
    return {status:"completed",output_text:JSON.stringify(Object.fromEntries(Object.entries(fixture).map(([key,value])=>[key,subset(value)])))};
  }}};
  const report=await createReport(ai,"gpt-5.2",unknown);
  assert.equal(readyChapterIds({report,timing:unknown.evidence.timing}).length,9);
  assert.deepEqual(readingBlocks("핵심 결론\n\n### 첫 관찰\n본문 전체\n다음 문단"),[
    {body:"핵심 결론"},{heading:"첫 관찰",body:"본문 전체\n다음 문단"}]);
});

test("lunar leap month conversion and direction use the existing calendar engine",()=>{
  const lunar={birth:"2023-02-01",time:"12:00",calendar:"lunar"};
  assert.equal(calculateSaju({...lunar,leap:false}).solarDate,"2023-02-20");
  assert.equal(calculateSaju({...lunar,leap:true}).solarDate,"2023-03-22");
  assert.equal(calculateSaju({...person,gender:"female"}).luckDirection,"순행");
  assert.equal(calculateSaju({...person,gender:"male"}).luckDirection,"역행");
});

test("wish seal preview shares only sanitized fields and has no payment product key",()=>{
  assert.equal(wishSeals.length,6);
  assert.equal(new Set(wishSeals.map(seal=>seal.petals)).size,6);
  const fields=wishSealFields({type:"gold",name:"\n서윤",element:"목",wish:"평온",birth:"1993-04-17",price:2000});
  assert.deepEqual(fields,{type:"gold",name:"서윤",wish:"평온",element:"목"});
  const url=wishSealLink("https://fortune.example",fields);
  assert.deepEqual(wishSealFields(Object.fromEntries(new URLSearchParams(new URL(url).hash.slice(1)))),fields);
  assert.equal(validWishSealPrice(-1),false);
  assert.equal(validWishSealPrice(12500),true);
});

test("month slices use the actual seasonal boundary and decade dates preserve full vs traditional age",()=>{
  const chart=prepareReport("premium",{person},"2026-11-01");
  const {timing}=chart.evidence;
  const november=timing.months[0];
  assert.equal(november.segments.length,2);
  assert.equal(november.segments[0].endsAt,november.segments[1].starts);
  assert.notEqual(november.segments[0].interaction.ganZhi,november.segments[1].interaction.ganZhi);
  const [first,next]=timing.periods;
  assert.equal(first.starts,chart.charts[0].luck.startDate);
  assert.equal(first.endsAt,next.starts);
  assert.equal(next.fullAgeAtStart,first.fullAgeAtStart+10);
  assert.notEqual(first.startAge,first.fullAgeAtStart);
  assert.ok(timing.years.some(year=>year.decades.length>0));
});

test("kiosk receives and distinguishes the partial chapter from the saved final report",async context=>{
  const sections=[{key:"summary",title:"핵심 요약",body:"검증용 상담 문장입니다."}];
  const result={type:"premium",charts:[],cards:[],viewToken:"share",report:{mode:"ai",sections}};
  const chapter={type:"premium",partial:true,report:{mode:"ai",sections}};
  const lines=JSON.stringify({chapter})+"\n"+JSON.stringify({result})+"\n";
  const bytes=new TextEncoder().encode(lines);
  context.mock.method(globalThis,"fetch",async(_url,options)=>{
    assert.equal(JSON.parse(options.body).progressive,true);
    return new Response(new ReadableStream({start(controller){
      controller.enqueue(bytes.slice(0,97));
      controller.enqueue(bytes.slice(97));
      controller.close();
    }}),{headers:{"Content-Type":"application/x-ndjson"}});
  });
  const chapters=[];
  const final=await requestReport("/api/report",{kind:"premium"},{onFirstChapter:value=>chapters.push(value)});
  assert.deepEqual(chapters,[chapter]);
  assert.deepEqual(final,result);
});

test("annual publishes validated New Year chapters ahead of the rest, without producing unrelated months",async()=>{
  const p=prepareReport("annual",{person,annualYear:2027},"2026-12-08");
  p.progressiveAnnual=true;
  let first;
  const calls=[];
  const ai={responses:{create:async request=>{
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    calls.push(keys);
    if(calls.length===2)assert.deepEqual(first,["summary","month1","month2"]);
    return structuredFixture(p,request,(fixture,keys)=>{
      for(const key of keys){
        fixture.sections[key]=p.labels[key]+" "+key+"의 서로 다른 선택을 평소 일정에서 살펴봅니다.";
        if(fixture.headlines)fixture.headlines[key]=fixture.sections[key];
      }
    });
  }}};
  const report=await createReport(ai,"gpt-5.2",p,{onCheckpoint:(_draft,sections)=>{first??=sections.map(s=>s.key);}});
  assert.deepEqual(calls[0],["summary","month1","month2"]);
  assert.equal(calls.length,2);
  assert.equal(report.sections.length,21);
});
