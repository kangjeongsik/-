import assert from "node:assert/strict";
import {test} from "node:test";
import {prepareReport} from "./report.js";
import {computedPremiumYear,optimizedPremiumPreview} from "./premium-cost-preview.js";
import {consultationScenes} from "../src/consultation-scenes.js";
import {openingVoiceScripts,premiumOpeningBufferMs,canStartPremiumOpening} from "../src/consultation-start.js";

const review={mode:"candidate-year",focus:"",plainLanguage:true};
const p={...prepareReport("premium",{person:{birth:"1990-10-08",time:"11:35",calendar:"solar",gender:"female"}},"2026-12-12","11:00:00"),
  compactPremium:true,readingReview:review};
const year=p.evidence.timing.years[0].year;
const headline="먼저 어떤 역할까지 맡을지 살펴보세요.";
const line=(key,n)=>key+" "+n+"번째 선택에서는 불편한 점과 바꿔 볼 행동을 따로 알아보세요! ";
const body=(key,n)=>Array.from({length:32},(_,i)=>line(key,i)).join("").slice(0,n);
function provider(calls,{wrong=false}={}){
 return {responses:{async create(req,options){
  const keys=Object.keys(req.text.format.schema.properties.sections.properties);
  assert.equal(req.store,false);
  assert.equal(options.maxRetries,0);
  calls.push({model:req.model,keys});
  const s=Object.fromEntries(Object.entries(req.text.format.schema.properties.sections.properties).map(([key,section])=>{
    const windows=Object.keys(section.properties.highlights?.properties??{});
    return [key,{headline:wrong&&key==="annual"&&req.model==="gpt-6.2-sol"?(year+1)+"년 · "+headline:key+" "+headline,
      body:["summary","blessings","past"].includes(key)?[1,2,3].map(n=>body(key+"_"+n,142)).join("\n\n"):body(key,windows.length?220:430),
      ...(windows.length?{highlights:Object.fromEntries(windows.map(slot=>[slot,{
        headline:slot+"에서 살필 변화입니다.",body:body(slot,key==="decade"?305:165),...(key==="monthly"?{focus:"준비"}:{})}]))}:{})}];
  }));
  return {model:req.model,status:"completed",output_text:JSON.stringify({sections:s}),usage:{input_tokens:1000,output_tokens:730}};
 }}};
}

test("computed labels are idempotent and conflicting prose is rejected",()=>{
 const note={headline,body:"여기에는 지워지면 안 되는 실제 풀이가 있어요.\n\n다른 문단도 유지합니다."};
 const result=computedPremiumYear(note,year,review);
 assert.equal(result.headline,year+"년 · "+headline);
 assert.equal(result.body,note.body);
 assert.deepEqual(computedPremiumYear(result,year,review),result);
 assert.throws(()=>computedPremiumYear({...note,body:(year+1)+" 년은 "+note.body},year,review),/report_title_or_period_mismatch/u);
 assert.throws(()=>computedPremiumYear({...note,headline:(year+1)+"년은 "+headline},year,review),/report_title_or_period_mismatch/u);
});
test("all models use the same contract and the normal route need not escalate",async()=>{
 for(const [mode,model] of [["sol","gpt-6.2-sol"],["hybrid","gpt-6.2-sol"],["astra","gpt-6.3-astra"]]){
  const calls=[],checkpoints=[];
  const result=await optimizedPremiumPreview(provider(calls),p,{mode,progress:(_,r)=>checkpoints.push(r.sections.length)});
  assert.equal(result.error,undefined);
  assert.deepEqual(checkpoints,[5,9]);
  assert.equal(result.report.sections.length,12);
  assert.equal(Object.keys(result.report.timingNotes).length,10);
  assert.equal(result.report.filmEdition,"highlights-5m-v1");
  assert.equal(calls.length,3);
  assert.ok(calls.every(c=>c.model===model));
  const scene=consultationScenes({type:"premium",readingDate:p.today,charts:p.charts,
      timing:p.evidence.timing,report:result.report},"career");
  assert.equal(scene.at(-1).key,"final");
 }
});
test("a persistent wrong-year Sol chapter falls back only for that chapter",async()=>{
 const calls=[];
 const r=await optimizedPremiumPreview(provider(calls,{wrong:true}),p,{mode:"hybrid"});
 assert.equal(r.error,undefined);
 assert.equal(r.report.sections.length,12);
 assert.deepEqual(calls.filter(x=>x.model==="gpt-6.3-astra").map(x=>x.keys),[["annual"]]);
 assert.equal(r.sectionModels.annual,"gpt-6.3-astra");
 assert.equal(Object.values(r.sectionModels).filter(model=>model==="gpt-6.2-sol").length,11);
 const solRun=await optimizedPremiumPreview(provider([],{wrong:true}),p,{mode:"sol"});
 assert.equal(solRun.report,null);
 assert.equal(solRun.error,"report_title_or_period_mismatch");
});

test("a recovered journal reuses completed requests and does not reissue an unconfirmed repair",async()=>{
 const calls=[];
 let captured;
 const original=await optimizedPremiumPreview(provider(calls,{wrong:true}),p,{mode:"hybrid",persist:(book,journal)=>{
   captured=structuredClone({book,journal});
 }});
 assert.ok(original.report);
 const repeats=[];
 const resumed=await optimizedPremiumPreview(provider(repeats,{wrong:true}),p,{mode:"hybrid",
   checkpoint:captured.book,journal:captured.journal});
 assert.deepEqual(resumed.report,original.report);
 assert.equal(repeats.length,0);
 const unsafe=structuredClone(captured);
 // Snapshot where the Astra call had been dispatched but no reply was recorded.
 unsafe.journal["timing:annual:2"]={state:"pending"};
 const ambiguous=await optimizedPremiumPreview(provider(repeats,{wrong:true}),p,{mode:"hybrid",
   checkpoint:unsafe.book,journal:unsafe.journal});
 assert.equal(ambiguous.error,"premium_attempt_unconfirmed");
 assert.equal(repeats.length,0);
});

test("prepares opening first then overlaps calendar and relationships without reissuing on resume",async()=>{
  const calls=[],checkpoints=[],writes=[],schedule=[],coverage=[];
  let calendarStarted,relationshipsStarted;
  const calendarLatch=new Promise(r=>{calendarStarted=r;});
  const relationsLatch=new Promise(r=>{relationshipsStarted=r;});
  const mock=provider(calls),base=mock.responses.create;
  mock.responses.create=async (req,options)=>{
    const keys=Object.keys(req.text.format.schema.properties.sections.properties);
    if(keys.includes("summary"))schedule.push("opening");
    if(keys.includes("decade")){schedule.push("timing");calendarStarted();await relationsLatch;}
    if(keys.includes("love")){schedule.push("relationships");relationshipsStarted();await calendarLatch;}
    return base(req,options);
  };
  const result=await optimizedPremiumPreview(mock,p,{mode:"hybrid",parallelBackChapters:true,
    persist:(book,journal)=>{writes.push(structuredClone({book,journal}));},
    progress:(_book,report)=>{
      checkpoints.push(report.sections.length);schedule.push("checkpoint:"+report.sections.length);
      const draft={id:"synthetic",type:"premium",readingDate:p.today,charts:p.charts,timing:p.evidence.timing,report,partial:true};
      assert.ok(openingVoiceScripts(draft).length>=1);
      coverage.push(premiumOpeningBufferMs(draft));
      assert.ok(canStartPremiumOpening(draft),"Buffered preview should be playable");
      assert.equal(canStartPremiumOpening({...draft,failed:true}),false);
      assert.equal(canStartPremiumOpening({...draft,report:{...report,sections:report.sections.slice(0,2)}}),false);
    }
  });
  assert.equal(result.error,undefined);
  assert.equal(result.report.sections.length,12);
  assert.equal(calls.length,3);
  assert.deepEqual(checkpoints,[5,9]);
  assert.ok(coverage[0]>=35000,"Simulated buffer: "+coverage.join(", "));
  assert.deepEqual(schedule,["opening","checkpoint:5","timing","relationships","checkpoint:9"]);
  const final=writes.at(-1);
  assert.ok(Object.values(final.journal).every(x=>x.state==="ready"));
  const repeated=[];
  const resumed=await optimizedPremiumPreview(provider(repeated),p,{mode:"hybrid",parallelBackChapters:true,checkpoint:final.book,journal:final.journal});
  assert.equal(resumed.error,undefined);
  assert.deepEqual(resumed.report,result.report);
  assert.equal(repeated.length,0);
});
