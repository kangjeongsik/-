import test from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "../server/report.js";
import {tarotOpusRequest} from "../server/tarot-opus-live.js";
import {premiumClaudeSpecs} from "../server/premium-opus-r31-candidate.js";
import {premiumSpokenFlowVersion} from "../server/premium-spoken-flow.js";
import {tarotQuestions} from "../src/tarot-question-bank.js";
test("Opus tarot keeps the approved structure, evidence limits and distinct choices",()=>{
 const cards=[{id:"2-1",reversed:false},{id:"0-9",reversed:true},{id:"M5",reversed:false}];
 const topic=Object.keys(tarotQuestions).find(k=>Array.isArray(tarotQuestions[k])&&tarotQuestions[k].some(q=>q.id==="role"))||"business";
 const w=tarotOpusRequest({...prepareReport("tarot",{topic,questionId:topic==="business"?"launch":"role",cards},"2026-12-27"),curatedTarot:true});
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
