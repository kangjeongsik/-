import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
import {annualTheaterProgram,annualHighlightTimeline,annualCinematicSpeech} from "../src/annual-theater.js";
import {annualMobileReportModel} from "../src/annual-mobile-report-model.js";
import {staffBomisoriPlan,staffBomisoriRoutes,bomisoriAllowedScripts} from "./bomisori-voice.js";
import {annualR5CardNote} from "../src/annual-focus.js";
const f=readFileSync(new URL("../src/annual-theater-preview.jsx",import.meta.url),"utf8");
const {annualExampleSections}=await import("data:text/javascript;base64,"+Buffer.from(f.slice(f.indexOf("const monthly="),f.indexOf("export default function AnnualTheaterPreview"))).toString("base64"));
const clean="한 해를 마무리하며, 2,000원도 생활비라는 점을 생각하세요. 약속을 지키는 한 해를 만들어 가세요.";
const base="건강운: 몸을 돌보는 시간을 마련하세요.\n\n한 해의 마무리: "+clean;
const make=(focus,note,legacy=false)=>({type:"annual",annualYear:2027,readingDate:"2026-12-08",report:{mode:"ai",...(!legacy?{annualFocus:focus}:{}),sections:annualExampleSections("a").map(s=>s.key==="closing"?{...s,body:base+(note?"\n\n"+note:"")}:s)},staffVoicePaging:true});
const scenarios=[null,...["wealth","career","love","health"].map(topic=>({version:1,year:2027,favorable:{topic:"wealth",month:7},tend:{topic,month:4,place:"월지",relation:"충"}}))];
for(const focus of scenarios)test("known optional suffix absent across film, speech, QR; raw unchanged: "+(focus?.tend.topic??"neutral"),()=>{
 const note=annualR5CardNote(focus),r=make(focus,note),before=JSON.stringify(r),plain=make(focus,"");
 const program=annualTheaterProgram(r),epilogue=program.script.at(-1),raw=annualTheaterProgram(plain).script.at(-1);
 assert.equal(epilogue.full,clean);assert.deepEqual(epilogue,raw);assert.equal(program.branches.length,4);
 const speech=annualCinematicSpeech(r,epilogue);assert.equal(speech,annualCinematicSpeech(plain,raw));assert(!speech.includes("행운카드"));assert(speech.includes("2,000원"));
 const q=annualMobileReportModel(r);assert.equal(q.closing.body,base);assert.equal(q.months.length,12);assert.equal(JSON.stringify(r),before);
 assert(staffBomisoriPlan(r).ready);assert.deepEqual(staffBomisoriPlan(r),staffBomisoriPlan(plain));
 const routes=staffBomisoriRoutes(r);assert.equal(routes.length,5);
 const allowed=bomisoriAllowedScripts(r,{staffPaging:true});assert([...allowed.values()].every(t=>!t.includes("2,000원 선택 상품")));
 const h=createHash("sha256").update(speech).digest("hex");assert(allowed.has(h));assert(routes.every(route=>route.pages.has(h)));
});
test("legacy saved report unaffected except exact deterministic suffix, and no-note closing retains text and amount",()=>{
 for(const r of [make(null,"",true),make(null,"",false)]){
  const original=JSON.stringify(r),program=annualTheaterProgram(r),q=annualMobileReportModel(r);assert(program.script.at(-1).full.includes("2,000원"));assert.equal(q.closing.body,base);assert.equal(JSON.stringify(r),original);
 }
});
