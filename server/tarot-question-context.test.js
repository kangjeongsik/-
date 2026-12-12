import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {tarotDeck,tarotTopics} from "../src/tarot-data.js";
import {tarotQuestions} from "../src/tarot-question-bank.js";
import {consultationScenes} from "../src/consultation-scenes.js";
import {bomisoriAllowedScripts} from "./bomisori-voice.js";
import {createReport,demoReport,prepareReport} from "./report.js";

const fixed=[{id:"0-13",reversed:false},{id:"M2",reversed:true},{id:"3-1",reversed:false}];
const make=(topic,questionId,cards=fixed)=>({...prepareReport("tarot",{topic,questionId,cards},"2026-12-12"),curatedTarot:true});
const byRole=report=>Object.fromEntries(report.sections.map(({key,body})=>[key,body]));
const finance=/지출|비용|금액|결제|수익|매출|거래|정산|(?:^|\s)돈(?:이|을|과|에|으|보|은|도|만|\s)|기한/u;
test("Three of Pentacles keeps cooperation but speaks about the relationship",()=>{
 const cards=[{id:"M14",reversed:false},{id:"M12",reversed:false},{id:"3-2",reversed:true}];
 const r=demoReport(make("love","say",cards));
 const scene=byRole(r).direction;
 assert.match(scene,/펜타클 3 역방향/);
 assert.match(scene,/서로 무엇을 기대했는지/);
 assert.doesNotMatch(scene,/작업 기준|협업|업무 분담/);
});
const directRomance=/고백|호감/u;
test("same three cards and same door role answer romance and spending appropriately",async()=>{
 const inputs=[make("love","say"),make("money","purchase")],captured=[];
 const ai={responses:{create:async request=>{
   captured.push({instructions:request.instructions,input:JSON.parse(request.input)});
   return {model:"gpt-6.2-sol",status:"completed",output_text:'{"nextAction":"second","emphasis":"direction"}',usage:{input_tokens:500,output_tokens:28}};
 }}};
 for(const [i,p] of inputs.entries()){
   const sample=demoReport(p),live=await createReport(ai,"gpt-6.2-sol",p);
   assert.equal(live.mode,"ai");
   assert.deepEqual(live.sections,sample.sections,"visual and saved report use the same reviewed text");
   assert.deepEqual(live.tarotEndings,sample.tarotEndings);
   const sections=byRole(live),selected=live.tarotEndings.find(door=>door.id==="advance");
   assert.deepEqual(Object.keys(sections),["summary","past","present","direction","connection","caution","advice"]);
   assert.match(sections.past,/완드 킹 정방향/);
   assert.match(sections.present,/여사제 역방향/);
   assert.match(sections.direction,/펜타클 2 정방향/);
   assert.match(selected.body,/펜타클 2 정방향/);
   assert.equal(Boolean(finance.test(sections.direction)),Boolean(i));
   assert.equal(Boolean(finance.test(selected.body)),Boolean(i));
   assert.match(sections.direction,i?/조건을 적어 비교/:/내 마음을 알리는 말/);
   const spoken=bomisoriAllowedScripts({type:"tarot",cards:p.cards,report:live});
   assert.equal(spoken.get(createHash("sha256").update(selected.body).digest("hex")),selected.body);
   const sceneText=consultationScenes({type:"tarot",cards:p.cards,report:live}).map(s=>s.text).filter(Boolean).join(" ");
   assert(sceneText.includes(sections.direction.split("\n\n")[0]));
 }
 for(const [i,r] of captured.entries()){
   assert.match(r.instructions,/고른 질문/);
   assert.equal(r.input.options.first,demoReport(inputs[i]).tarotEndings[0].title);
   assert.equal(r.input.cards.map(c=>c.position).join(","),"past,present,direction");
   assert.equal(Boolean(finance.test(r.input.cards[2].meaning)),Boolean(i));
   assert(r.input.questionContext.direction);
 }
});
test("all romance questions keep monetary advice out of the reviewed deck; financial topics avoid generic romance advice",()=>{
 for(const [topic,notRelevant] of [["love",finance],["crush",finance],["reunion",finance],["money",directRomance],["business",directRomance]])
  for(const q of tarotQuestions(topic))
   for(let n=0;n<tarotDeck.length;n++)
    for(const reversed of [false,true]){
     const cards=[0,1,2].map(i=>({id:tarotDeck[(n+i)%78].id,reversed}));
     const r=demoReport(make(topic,q.id,cards));
     // Deadline is valid in the app's deliberate financial or scheduling lens;
     // here the invariant is to avoid unrelated monetary advice in romance.
     const check=["love","crush","reunion"].includes(topic)
       ?/지출|비용|금액|결제|수익|매출|거래|정산|(?:^|\s)돈(?:이|을|과|에|으|보|은|도|만|\s)/u:notRelevant;
     for(const part of [...r.sections,...r.tarotEndings])
      assert(!check.test(part.body),topic+"/"+q.id+"/"+n+"/"+reversed+": "+part.body);
    }
});

