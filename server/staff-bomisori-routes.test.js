import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {staffBomisoriPlan,staffBomisoriRoutes,bomisoriAllowedScripts,createBomisoriVoice} from "./bomisori-voice.js";
import {sample} from "../scripts/premium-continuity-sample.mjs";
const file=readFileSync(new URL("../src/annual-theater-preview.jsx",import.meta.url),"utf8");
const fixture=await import("data:text/javascript;base64,"+Buffer.from(file.slice(file.indexOf("const monthly="),file.indexOf("export default function AnnualTheaterPreview"))).toString("base64"));
const annual={type:"annual",annualYear:2027,readingDate:"2026-12-08",report:{mode:"ai",sections:fixture.annualExampleSections("a")},viewToken:"a".repeat(48),staffVoicePaging:true};
test("current annual highlight common+one door; QR-only hashes excluded and different second door denied without provider",async()=>{
 const plan=staffBomisoriPlan(annual);assert(plan.ready);assert.equal(plan.calls,3);assert.equal(plan.characters,233);
 const routes=staffBomisoriRoutes(annual);assert.equal(routes.length,4);const paths=new Set(routes.flatMap(r=>[...r.pages.keys()]));
 assert(bomisoriAllowedScripts(annual,{staffPaging:true}).size>paths.size);
 const ledger={},calls=[];const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:"synthetic"},transaction:async f=>f(ledger),synthesize:async ({text})=>{calls.push(text);return Buffer.concat([Buffer.from("ID3"),Buffer.alloc(512)]);}});
 const expiry=Date.now()+60000,common=routes[0],wealth=routes.find(r=>r.id==="annual:wealth"),love=routes.find(r=>r.id==="annual:love");
 const extra=r=>[...r.pages.keys()].find(k=>!common.pages.has(k));
 for(const h of common.pages.keys())await service.get("fixture-annual",annual,h,expiry);
 await service.get("fixture-annual",annual,extra(wealth),expiry);
 await assert.rejects(service.get("fixture-annual",annual,extra(love),expiry),{code:"bomisori_staff_voice_route_hold"});
 const qrOnly=[...bomisoriAllowedScripts(annual,{staffPaging:true}).keys()].find(k=>!paths.has(k));
 await assert.rejects(service.get("fixture-annual",annual,qrOnly,expiry),{code:"bomisori_missing"});
 assert.equal(calls.length,3);
});
test("premium current continuity sample fits all four paths, keeps dedicated QR cue",async()=>{
 const {full}=await sample(),result={...full,staffVoicePaging:true};const plan=staffBomisoriPlan(result);assert(plan.ready);assert.equal(plan.calls,18);assert.equal(plan.characters,1355);assert.equal(staffBomisoriRoutes(result).length,4);
});

test("tarot one selected door or no-choice, no hidden fallback; couple first-to-last film within existing 30-call cap",async()=>{
 const {tarotDeck}=await import("../src/tarot-data.js");
 const {composeTarotAnswers}=await import("./tarot-answers.js");
 const {tarotQuestions}=await import("../src/tarot-question-bank.js");
 const keys=["summary","past","present","direction","connection","caution","advice"],cards=["1-6","2-2","1-3"].map(id=>({...tarotDeck.find(c=>c.id===id),reversed:true}));
 const questionId=tarotQuestions("study")[1].id;
 const tarot={type:"tarot",cards,staffVoicePaging:true,report:composeTarotAnswers({cards,evidence:{topicKey:"study",questionId},labels:Object.fromEntries(keys.map(k=>[k,k]))},{nextAction:"second"},"ai")};
 tarot.report={...tarot.report,editorialVersion:"card-answers-v3-live",qrAlternativesVersion:"all-three-v1"};
 assert.equal(staffBomisoriRoutes(tarot).length,4);assert(staffBomisoriPlan(tarot).ready);
 const {prepareReport,demoReport}=await import("./report.js");
 const birth=(gender,day,time)=>({gender,birth:day,time,calendar:"solar"});
 const p=prepareReport("couple",{person:birth("female","1992-08-21","09:10"),partner:birth("male","1988-11-12","14:00"),relationship:"partners"},"2026-12-13");
 const couple={type:"couple",staffVoicePaging:true,report:{...demoReport(p),mode:"ai"}};
 assert.equal(staffBomisoriRoutes(couple).length,1);assert(staffBomisoriPlan(couple).ready);
 let fallback=0;const voice=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:"synthetic"},transaction:async f=>f({}),synthesize:async()=>{throw Error("fixture unavailable");},fallbackVoice:async()=>{fallback++;return Buffer.alloc(512);}});
 const first=[...staffBomisoriRoutes(couple)[0].pages.keys()][0];
 await assert.rejects(voice.get("fixture-couple",couple,first,Date.now()+60000),/fixture unavailable/);assert.equal(fallback,0);
});

test("actual R5 health marker retains fourth selectable annual route",()=>{const result=structuredClone(annual);result.report.annualFocus=null;const closing=result.report.sections.find(x=>x.key==="closing");closing.body="건강운: 피곤함을 느끼는 날에는 약속을 줄이고 충분히 쉬어가세요.\n\n한 해의 마무리: 올해의 흐름을 기억하고 중요한 선택을 차분히 하세요.";const routes=staffBomisoriRoutes(result);assert.equal(routes.length,5);assert(routes.some(r=>r.id==="annual:health"));assert(staffBomisoriPlan(result).ready);});
