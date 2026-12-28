import test from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "../server/report.js";
import {tarotOpusRequest} from "../server/tarot-opus-live.js";
import {premiumClaudeSpecs} from "../server/premium-opus-r31-candidate.js";
import {premiumSpokenFlowVersion} from "../server/premium-spoken-flow.js";
import {tarotQuestions} from "../src/tarot-question-bank.js";
test("Opus tarot keeps the approved structure, evidence limits and distinct choices",()=>{
 const cards=[{id:"2-1",reversed:false},{id:"0-9",reversed:true},{id:"M5",reversed:false}];
 const topic="work";assert.ok(tarotQuestions(topic).some(q=>q.id==="role"));
 const w=tarotOpusRequest({...prepareReport("tarot",{topic,questionId:"role",cards},"2026-12-27"),curatedTarot:true});
 assert.equal(w.model,"claude-opus-5-6"); assert.equal(w.max_tokens,11200);
 const p=JSON.parse(w.messages[0].content);
 assert.equal(p.cards.length,3);assert.equal(p.doors.length,3);
 for(const s of ["310~350","첫 문장부터","visualAnchor 범위","자리와 정역","작은 행동","가정으로만","선택의 갈림점","관찰 기준","같은 조언"])assert.ok(w.system.includes(s),s);
});
test("R3.1 single Opus request restores display and career writing limits",()=>{
 const p={...prepareReport("premium",{person:{birth:"1985-04-17",gender:"female",time:"15:25"}},"2026-12-26"),compactPremium:true,premiumSpokenFlow:premiumSpokenFlowVersion};
 const specs=premiumClaudeSpecs(p); assert.equal(specs.length,1);
 const w=specs[0].wire;assert.equal(w.model,"claude-opus-5-6");assert.equal(w.max_tokens,10000);
 assert.equal(JSON.parse(w.messages[0].content).requestedOrder.length,12);
 for(const s of ["4600-character","4900 hard maximum","never beyond 540","distinct rationale","explicit calculated wealth evidence"])assert.ok(w.system.includes(s),s);
});

test("role: image evidence follows verified art, never just card ID",()=>{
 const p={...prepareReport("tarot",{topic:"work",questionId:"role",cards:["2-11","1-9","0-3"].map(id=>({id,reversed:true}))},"2026-12-27"),curatedTarot:true};
 const w=tarotOpusRequest(p),a=JSON.parse(w.messages[0].content);
 assert.deepEqual(a.cards.map(c=>c.visualAnchor),["검을 든 기사와 흰 말","사람들 위로 휘어진 열 개의 잔","꽃줄로 연결된 네 지팡이"]);
 assert.equal(a.doors[1].title,"범위 먼저 조율");
 assert.ok(Buffer.byteLength(JSON.stringify(w))+4096<=14300);
 const wrong={...p,cards:p.cards.map(c=>({...c,artKey:"unknown"}))};
 assert.ok(JSON.parse(tarotOpusRequest(wrong).messages[0].content).cards.every(c=>!c.visualAnchor));
});
test("R3.1 single writer and per-chapter instructions agree with wire targets",()=>{
 const p={...prepareReport("premium",{person:{birth:"1992-04-17",gender:"female",calendar:"solar",time:"",timeUnknown:true}},"2026-12-25","12:00"),compactPremium:true,premiumSpokenFlow:premiumSpokenFlowVersion,readingReview:{mode:"candidate-year",focus:"",plainLanguage:true}};
 const [{wire:w,inputBound}]=premiumClaudeSpecs(p),b=JSON.parse(w.messages[0].content);
 assert.equal(b.visibleTarget,4600);assert.equal(b.targets.career,470);assert.ok(inputBound<=140000);
 assert.doesNotMatch(w.system,/4750|두 상담자/);
 for(const g of b.groups){
  const expected=g.keys.map(k=>b.targets[k]);
  const sizes=Array.from(g.instructions.matchAll(/약 ([0-9]+)자/g),m=>Number(m[1]));
  assert.deepEqual(sizes,[...expected,...g.keys.filter(k=>k!=="career").map(k=>b.targets[k])]);
 }
});
