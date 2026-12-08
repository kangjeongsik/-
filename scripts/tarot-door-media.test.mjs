import {test} from "node:test";
import assert from "node:assert/strict";
import {tarotVisualLanes,tarotQuestionMedia,tarotDoorMedia,tarotDoorsByLane} from "../src/tarot-door-media.js";
import {tarotTopics} from "../src/tarot-topics.js";
import {tarotQuestions} from "../src/tarot-question-bank.js";
import {prepareReport} from "../server/report.js";
import {composeTarotAnswers} from "../server/tarot-answers.js";

const cards=["1-6","2-2","1-3"].map(id=>({id,reversed:true}));
test("all 40 questions preserve their 120 choices while routing uniquely to the authored lands",()=>{
 let count=0;
 for(const topic of Object.keys(tarotTopics)){
  for(const question of tarotQuestions(topic)){
    assert.equal(new Set(tarotQuestionMedia(topic,question.id)).size,3,topic+" "+question.id);
    const prepared=prepareReport("tarot",{topic,questionId:question.id,cards},"2026-12-08");
    const report=composeTarotAnswers(prepared,{},"demo");
    assert.deepEqual(report.tarotEndings.map(d=>d.title),question.doors.map(d=>d.title));
    assert.deepEqual(report.tarotEndings.map(d=>d.id),["advance","refine","pause"]);
    const inView=tarotDoorsByLane(report.tarotEndings);
    assert.deepEqual(inView.map(tarotDoorMedia),tarotVisualLanes);
    for(const door of inView)assert.equal(door.body,report.tarotEndings.find(x=>x.id===door.id).body);
    count++;
  }
 }
 assert.equal(count,40);
});

test("exact study example and semantic reorder keep chosen option identity",()=>{
 const method=composeTarotAnswers(prepareReport("tarot",{topic:"study",questionId:"method",cards},"2026-12-08"),{},"demo");
 assert.deepEqual(tarotDoorsByLane(method.tarotEndings).map(d=>[d.title,d.media]),[
  ["새 범위 시작","summit"],["오답부터 다듬기","garden"],["공부 방식 재정비","lake"]
 ]);
 const crush=composeTarotAnswers(prepareReport("tarot",{topic:"crush",questionId:"message",cards},"2026-12-08"),{},"demo");
 const waiting=tarotDoorsByLane(crush.tarotEndings).at(-1);
 assert.equal(waiting.id,"refine");
 assert.equal(waiting.title,"답을 기다리기");
 assert.equal(tarotDoorMedia(waiting),"lake");
 assert.equal(tarotDoorMedia("refine"),"garden");
 assert.equal(tarotDoorMedia({id:"refine",media:"https://wrong.test/media"}),"garden");
 assert.equal(tarotQuestionMedia("toString","constructor"),null);
});
