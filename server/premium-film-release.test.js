import assert from "node:assert/strict";
import {test} from "node:test";
import {premiumReportModel,premiumStarterModel,resolveReportModel,orderReportModel} from "./model-policy.js";
import {estimateTextRequest} from "./ai-budget.js";
import {prepareReport,createReport} from "./report.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";
import {consultationScenes,premiumFilmSceneMs,sceneNarrationText} from "../src/consultation-scenes.js";
import {bomisoriAllowedScripts,bomisoriUsageLimits} from "./bomisori-voice.js";

const sample=()=>({...prepareReport("premium",{person:{birth:"1990-10-08",time:"11:35",calendar:"solar",gender:"female"}},"2026-12-12","11:00:00"),compactPremium:true});
function draft(key,len){
  return Array.from({length:20},(_,i)=>key+" "+i+"번째 선택에서 어떤 행동이 내 생활에 도움이 되는지 구체적으로 살펴보세요! ").join("").slice(0,len);
}
test("Sol starts new Premium orders and Astra rescue retains verified bounded pricing",()=>{
  const old="gpt-6.2-sol";
  const settings={reportModel:old,reportModelsByProduct:{premium:old}};
  assert.equal(resolveReportModel(settings,"premium"),premiumStarterModel);
  for(const kind of ["annual","saju","tarot","couple"]) assert.equal(resolveReportModel(settings,kind),old);
  assert.equal(orderReportModel(premiumReportModel,{paidModel:old}),old);
  const priced=estimateTextRequest({model:premiumReportModel,input:"{}",instructions:"",store:false,max_output_tokens:5300});
  assert.equal(priced.rates.output,40);
  assert.ok(priced.amount>0);
});

test("premium film and full QR share one report; three paths can play within budget",async()=>{
  const p=sample();
  const sent=[];
  const provider={responses:{create:async req=>{
    sent.push(req);
    const props=req.text.format.schema.properties.sections.properties;
    const sections=Object.fromEntries(Object.entries(props).map(([key,section])=>{
      const windows=Object.keys(section.properties.highlights?.properties??{});
      return [key,{headline:key+" 먼저 확인할 한 문장입니다.",body:["summary","blessings","past"].includes(key)?[1,2,3].map(n=>draft(key+":"+n,143)).join("\n\n"):draft(key,windows.length?220:430),
        ...(windows.length?{highlights:Object.fromEntries(windows.map(slot=>[slot,{
          headline:slot+" 시기에 먼저 할 일이 있어요.",body:draft(slot,key==="decade"?305:165),...(key==="monthly"?{focus:"준비"}:{})
        }]))}:{})}];
    }));
    return {model:req.model,status:"completed",output_text:JSON.stringify({sections}),usage:{input_tokens:2000,output_tokens:1800}};
  }}};
  const report=await createReport(provider,premiumReportModel,p);
  assert.ok(sent.every(x=>x.model===premiumReportModel&&x.instructions.includes("[영상과 QR]")));
  assert.equal(sent.length,3,"No second-model summary pass");
  assert.equal(report.sections.length,12);
  assert.equal(Object.keys(report.timingNotes).length,10);
  assert.equal(report.filmEdition,"highlights-5m-v1");
  const qr=JSON.stringify(report.sections);
  const result={type:"premium",report,charts:p.charts,readingDate:p.today,timing:p.evidence.timing};
  const allowable=new Set(bomisoriAllowedScripts(result).values());
  for(const door of ["career","bonds","prosperity"]){
    const scenes=consultationScenes(result,door);
    const spoken=scenes.filter(s=>!s.finale&&!s.fork&&!s.clip&&s.text);
    assert.ok(spoken.every(s=>allowable.has(sceneNarrationText(s))));
    assert.ok(spoken.length<=bomisoriUsageLimits.calls);
    assert.ok(spoken.map(sceneNarrationText).join("").length<bomisoriUsageLimits.order);
    assert.equal(spoken.filter(s=>s.key.startsWith("summary-")).length,3);
    assert.ok(!spoken.some(s=>s.key==="decade-0"),"No duplicate time corridor opening");
    assert.equal(scenes.at(-1).key,"final");
    const ms=scenes.reduce((sum,s)=>sum+(s.finale?0:s.fork?15000:s.clip?s.previewLimitMs:premiumFilmSceneMs(s,sceneNarrationText(s))),0);
    assert.ok(ms>240000&&ms<340000,door+" "+ms);
    assert.equal(JSON.stringify(report.sections),qr);
  }
  const older=consultationScenes({...result,report:{...report,filmEdition:undefined}},"career");
  const annual=consultationScenes({type:"annual",report,annualYear:2027});
  assert.ok(older.every(s=>s.previewLimitMs===undefined));
  assert.ok(annual.every(s=>s.previewLimitMs===undefined));
});
