import assert from "node:assert/strict";
import test from "node:test";
import {createReport,demoReport,prepareReport} from "./report.js";
import {evidenceIds,previewOverview} from "./report-editorial.js";
import {consultationScenes} from "../src/consultation-scenes.js";

const person={name:"라온",gender:"female",birth:"1992-08-21",time:"",timeUnknown:true,calendar:"solar"};
const partner={...person,name:"지우",gender:"male",birth:"1988-11-12",time:"14:00",timeUnknown:false};
const prepare=input=>prepareReport("couple",input,"2026-12-13");
const get=(report,key)=>report.sections.find(s=>s.key===key).body;

test("couple dialogue: provider contract, seven highlights, both speakers and immutable private details",async()=>{
  const p=prepare({person,partner,relationship:"partners"});
  const sections=Object.fromEntries(demoReport(p).sections.map(s=>[s.key,s.body]));
  sections.recovery="지우 씨는 ‘내가 볼게. 그동안 많이 힘들었지?’라고 해 보세요.\n\n라온 씨는 ‘네가 알아줘서 기뻐’라고 답해 보세요.";
  let calls=0;
  const report=await createReport({responses:{create:async request=>{
    calls++;
    assert.match(request.instructions,/잘 맞는 이유가/);
    assert.match(request.instructions,/양쪽이 한 줄씩/);
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    return {status:"completed",output_text:JSON.stringify({sections,overview:previewOverview("couple"),
      grounding:Object.fromEntries(keys.map(k=>[k,evidenceIds(p)]))})};
  }}},"gpt-6.2-sol",p);
  assert.equal(calls,1);
  const result={type:"couple",report};
  const film=consultationScenes(result);
  assert.equal(new Set(film.filter(s=>s.text).map(s=>s.theme)).size,7);
  assert.equal(film.at(-2).text,sections.story.split("\n\n").at(-1));
  assert.equal(film.filter(s=>s.text===film.at(-2).text).length,1);
  assert.ok(film.some(s=>s.text?.includes("‘내가 볼게. 그동안 많이 힘들었지?’")));
  assert.ok(film.some(s=>s.text?.includes("‘네가 알아줘서 기뻐’")));
  assert.ok(!film.some(s=>/^(strengths|economy|activities)-/.test(s.key)));
  assert.equal(report.sections.length,15);
  assert.deepEqual(Object.fromEntries(report.sections.map(s=>[s.key,s.body])),sections);
  const legacy={...report,editorialVersion:undefined};
  assert.equal(consultationScenes({...result,report:legacy}).at(-2).text,legacy.coupleClosingLine);
  assert.ok(!consultationScenes({...result,partial:true}).some(s=>s.key==="couple-last-word"));
});

test("offline dialogue follows charts when order is reversed and respects relationship scope",()=>{
  for(const input of [{person,partner},{person:partner,partner:person}]){
    const report=demoReport(prepare(input));
    assert.match(get(report,"elements"),/라온 씨의 기운이 지우 씨의 기운을 돕는 토생금/);
    assert.match(get(report,"elements"),/출생 시각/);
    assert.ok(get(report,"first").startsWith(input.person.name));
    assert.ok(get(report,"second").startsWith(input.partner.name));
  }
  for(const input of [{person,partner,relationship:"friends"},{person:{...person,birth:"2012-08-21"},partner}]){
    const report=demoReport(prepare(input));
    assert.doesNotMatch(JSON.stringify(report.sections),/부부|결혼|연애|큰돈|장보기|undefined/);
  }
});
