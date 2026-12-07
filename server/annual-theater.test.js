import assert from "node:assert/strict";
import test from "node:test";
import {annualTheaterProgram,mentionedMonths} from "../src/annual-theater.js";
import {annualSaleYear,catalogFor} from "../src/product-catalog.js";
const make=(sn=4,cn=6,ln=9)=>({type:"annual",annualYear:2027,report:{mode:"ai",sections:[
 ...Object.entries({summary:"올해의 이야기",spring:`${sn}월은 미뤄왔던 일에 도전하기 좋아요.`,summer:`${cn}월에는 하던 일을 발전시키기 좋아요.`,autumn:`${ln}월은 마음을 전하기 좋아요.`,winter:"12월은 내년 준비에 좋아요.",wealth:"11월엔 반복 지출부터 보세요.",career:`${sn}월은 시작하고 ${cn}월은 발전시켜요.`,love:`${ln}월은 마음을 표현하기 좋아요.`,closing:"천천히 시작해 보세요."}).map(([key,headline])=>({key,headline,body:headline+" 내 상황에 맞는 일 하나부터 골라보세요."})),
 ...Array.from({length:12},(_,i)=>({key:"month"+(i+1),body:"월별 원문 "+(i+1)}))
]}});
test("preserves purchased year and derives month changes from the supplied story",()=>{
 const a=annualTheaterProgram(make()),b=annualTheaterProgram(make(5,7,10));
 assert.equal(a.year,2027);assert.deepEqual(a.script.map(x=>x.id),["summary","spring","summer","autumn","winter","closing"]);
 assert.deepEqual(a.branches.map(x=>[x.id,x.months.map(m=>m.id)]),[["wealth",[11]],["career",[4,6]],["love",[9]]]);
 assert.deepEqual(b.branches.slice(1).map(x=>x.months.map(m=>m.id)),[[5,7],[10]]);
 assert.deepEqual(a.script[1].months,[{id:4,title:"4월",body:"월별 원문 4"}]);
});
test("never guesses missing month content, wrong season or missing product result",()=>{
 const a=make(8);
 a.report.sections=a.report.sections.filter(x=>x.key!=="month9");
 const p=annualTheaterProgram(a);assert.deepEqual(p.script[1].months,[]);assert.deepEqual(p.branches[2].months,[]);
 assert.equal(annualTheaterProgram({...a,type:"premium"}),null);
 assert.equal(annualTheaterProgram({...a,annualYear:undefined}),null);
 a.report.sections=a.report.sections.filter(x=>x.key!=="love");assert.equal(annualTheaterProgram(a),null);
});
test("recognizes natural month notation without a fixed per-topic month",()=>{
 assert.deepEqual(mentionedMonths("4월에 시작하고 7월에는 발전시키기 좋아요."),[4,7]);
 assert.deepEqual(mentionedMonths("3·5월은 시작, 9월은 고민"),[3,5]);
 assert.deepEqual(mentionedMonths("13월, 1월간은 제외"),[]);
 assert.deepEqual(mentionedMonths("11~12월, 그 뒤 1월"),[11,12]);
});
test("new seasonal title follows December/January year, without enabling sales",()=>{
 const settings={catalog:{annual:{annualMode:"seasonal"}}};
 assert.equal(annualSaleYear("2026-12-07","seasonal"),2027);
 assert.equal(annualSaleYear("2027-01-07","seasonal"),2027);
 for(const date of ["2026-12-07","2027-01-07"]){
  assert.equal(catalogFor(settings,"test",date).some(x=>x.key==="annual"),false);
  assert.match(catalogFor(settings,"test",date,true).find(x=>x.key==="annual").name,/2027 신년운세/u);
 }
});
import {theaterMediaFor} from "../src/annual-theater.js";
test("feature clips follow confirmed month IDs, never text guess or previous scene",()=>{
 assert.equal(theaterMediaFor({id:"summary"}),"opening");
 assert.equal(theaterMediaFor({id:"closing"}),"closing");
 const scene={id:"love",months:[{id:9},{id:11}]};
 assert.equal(theaterMediaFor(scene),"m09");
 assert.equal(theaterMediaFor(scene,11),"m11");
 assert.equal(theaterMediaFor(scene,6),"m09");
 assert.equal(theaterMediaFor({id:"spring",months:[{id:13},{id:"04"}]}),null);
 assert.equal(theaterMediaFor(null),null);
});
