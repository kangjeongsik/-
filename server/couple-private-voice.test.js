import {test} from "node:test";
import assert from "node:assert/strict";
import {prepareReport} from "./report.js";
import {createCertificate} from "./couple.js";
import {validateCoupleOpus} from "./couple-opus-production.js";
import {evidenceIds} from "./report-editorial.js";
import {staffBomisoriPlan,bomisoriAllowedScripts} from "./bomisori-voice.js";
import {consultationScenes,privateCoupleSpokenScenes,sceneNarrationText} from "../src/consultation-scenes.js";
import {openingVoiceScripts} from "../src/consultation-start.js";
import {bomisoriScriptPages} from "../src/bomisori-script-pages.js";
import {createHash} from "node:crypto";
const paragraphs=[
"두 사람이 각자 익숙한 방식을 조금씩 나누면 새로운 균형을 찾아볼 만해요.",
"첫 번째 사람은 대화를 시작하기 전에 상대가 편하게 말을 꺼낼 수 있도록 기다려 줄 수 있어요.",
"두 번째 사람은 하루에 처리할 일을 먼저 정리한 뒤 느긋하게 약속을 즐길 수 있어요.",
"처음 만나 함께 걷는 시간처럼 별다른 준비가 필요 없는 만남은 다른 면을 발견하게 하지요.",
"판단 기준이 다를 때에도 일정을 나누어 정하면 개인의 시간을 함께 지키기 쉬워요.",
"기분이 상한 날에는 급히 답을 요구하기보다 잠깐 숨을 돌려도 좋겠어요.",
"정할 일이 생기면 무엇이 중요한지 먼저 이야기해 보세요.",
"익숙하지 않은 취미에 도전하면 상대가 다르게 바라보는 장점을 발견할 수 있어요.",
"작은 불편을 쌓아 두었다가 갑자기 꺼내면 뜻하지 않은 긴장을 만들 수 있어요.",
"쉬는 날은 잠깐 손을 놓고 다시 이야기할 시간을 정하는 것으로 시작해 보세요.",
"앞으로의 생활을 고민할 때는 함께 해낼 수 있는 일을 찾아보세요.",
"공동 비용은 결정을 내리기 전에 필요한 부분부터 확인하면 편해집니다.",
"가까운 공원에서 느낀 인상을 이야기하는 날도 좋은 경험이 될 수 있어요.",
"모든 차이를 고치려 하기보다 서로에게 소중한 약속 하나를 정해 보세요.",
"다른 생각을 지닌 두 사람이 대화의 속도를 맞출 때에도 즐거움을 얻을 수 있어요."
];
function fixture(names){
 const input={person:{name:names[0],birth:"1985-04-17",time:"15:25",gender:"female",calendar:"solar"},partner:{name:names[1],birth:"1988-11-12",time:"14:00",gender:"male",calendar:"solar"},relationship:"dating"};
 const p=prepareReport("couple",input,"2026-12-26");const keys=Object.keys(p.labels);
 const report=validateCoupleOpus(p,{sections:Object.fromEntries(keys.map((k,i)=>[k,paragraphs[i]])),grounding:Object.fromEntries(keys.map(k=>[k,evidenceIds(p)]))});
 return {id:"TEST-K123456789111",type:"couple",certificate:createCertificate(p,input),charts:p.charts.map(({counts,pillars,dayElement,timeUnknown})=>({counts,pillars,dayElement,timeUnknown:Boolean(timeUnknown)})),comparison:p.evidence.comparison,relationshipType:p.evidence.relationshipType,viewToken:"a".repeat(48),report};
}
const hash=s=>createHash("sha256").update(s).digest("hex");
for(const names of [["",""],["가상하나","가상두리"]])test("real couple scene/plan private label handling "+Boolean(names[0]),()=>{
 const result=fixture(names),original=structuredClone(result),scenes=consultationScenes(result);
 assert.deepEqual(result,original);assert.deepEqual(scenes.at(-1).heading,result.certificate.names.join(" · "));
 const plan=staffBomisoriPlan(result);assert.equal(plan.ready,true,JSON.stringify(plan));assert.equal(plan.omitted,0);
 const allowed=bomisoriAllowedScripts(result,{staffPaging:true});
 for(const text of openingVoiceScripts(result))for(const page of bomisoriScriptPages(text))assert.equal(allowed.get(hash(page)),page);
 const privateNames=result.certificate.names;
 for(const scene of scenes.filter(s=>!s.clip&&!s.finale))for(const name of privateNames)assert.ok(!sceneNarrationText(scene).includes(name));
});
test("exact known labels only; QR/visual certificate retained; other personal patterns fail closed",()=>{
 const original=[{text:"가상하나 님은 가상두리 씨와 대화를 나눠요. 010-1234-5678."},{text:"가상하나와친구라는 비정상 연결은 추측하지 않아요."},{finale:true,heading:"가상하나 와 가상두리"}];
 const result=privateCoupleSpokenScenes(original,["가상하나","가상두리"]);assert.equal(result[0].text,"첫 번째 분은 두 번째 분과 대화를 나눠요. 010-1234-5678.");assert.equal(result[1].text,original[1].text);assert.equal(result[2],original[2]);
 const bad=fixture(["가상하나","가상두리"]);bad.report.sections[0].body+=" 연락 010-1234-5678.";assert.equal(staffBomisoriPlan(bad).ready,false);
});
