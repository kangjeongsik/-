import assert from "node:assert/strict";
import {test} from "node:test";
import {consultationScenes,narrationUnits,sceneNarrationText,timingScenes} from "../src/consultation-scenes.js";
const quoted='상대가 “나는 이런 곳이 좋은데, 너는 어디가 편해?” 하고 자기 취향과 내 선택을 함께 존중해 주면, 당신도 솔직하게 답하기 편할 수 있어요.';
const headline="혼자 찾던 답을 다른 사람에게 물어보면 빠진 부분이 보일 수 있어요.";
const body="새 방법을 계속 찾기보다 믿을 만한 설명을 얻어 내 방식에 붙이기 좋은 해예요. 아직 답을 못 얻은 질문을 먼저 적어 보세요.";
const time="2032-05-01 00:00:00";
const result={type:"premium",lifeStage:"mid",readingDate:"2026-12-05",charts:[{gender:"female"}],
  timing:{referenceTime:"08:00:00",current:"p1",next:"p2",
    periods:[{key:"p1",starts:"2022-05-01 00:00:00",endsAt:time},{key:"p2",starts:time,endsAt:"2042-05-01 00:00:00"}],
    years:[{key:"y1",year:2029,interaction:{ganZhi:"기유"}}]},
  report:{plainLanguage:true,sections:[
    {key:"love",headline:"서로의 취향을 편하게 말해도 괜찮아요.",body:"좋아하는 게 꼭 같아야 대화가 즐거운 건 아니에요. 각자 왜 좋아하는지 궁금해할 때 오히려 마음이 움직이기 쉬워요. "+quoted},
    {key:"benefactors",headline:"누가 힘을 줄까요?",body:"내가 고를 여지를 남겨 두는 사람에게 마음을 열기 쉬워요."}
  ],timingNotes:{y1:{headline,body:headline+" "+body},p2:{headline,body}}}};

test("quotation, speaker's words and their outcome remain together after a Korean question mark",()=>{
  assert.deepEqual(narrationUnits(quoted),[quoted]);
  const words='그날이 좋았다면 “오늘 이야기 재미있었어. 다음에 또 걸을래?” 하고 먼저 말을 건네 보세요.';
  assert.deepEqual(narrationUnits(words),[words]);
  assert.deepEqual(narrationUnits('제대로 닫히지 않은 “질문은 읽지 않아요.'),[]);
  for(const path of [undefined,"prosperity","career","bonds"]){
    const scene=consultationScenes(result,path).find(s=>s.key==="love-0");
    assert.ok(sceneNarrationText(scene).includes(quoted));
  }
});

test("timing scene title is displayed as a title but spoken exactly once, including older notes with repeated title",()=>{
  const scenes=timingScenes(result,"turning").filter(s=>s.text);
  assert.equal(scenes.length,2);
  for(const scene of scenes){
    assert.equal(scene.timeReading.topic,headline);
    assert.ok(scene.timeReading.flow.startsWith("새 방법을"));
    assert.equal(sceneNarrationText(scene).split(headline).length-1,1);
  }
  assert.equal(sceneNarrationText({bridge:headline,text:headline+" "+body}),headline+" "+body);
});

test("plain-language consultation opens with its reading instead of a generic bridge",()=>{
  const passage="부업 제안이 오면 퇴근 뒤에 몇 시간을 써야 하는지 보세요.";
  const result={type:"premium",report:{plainLanguage:true,sections:[{key:"wealth",title:"재물",headline:passage,body:passage}]}};
  const scenes=consultationScenes(result,"prosperity");
  const spoken=scenes.filter(scene=>sceneNarrationText(scene).includes(passage));
  assert.ok(spoken.length>0);
  assert.ok(spoken.every(scene=>sceneNarrationText(scene).startsWith(passage)));
  const baseline=consultationScenes({...result,report:{...result.report,plainLanguage:false}},"prosperity").find(scene=>scene.text?.includes(passage));
  assert.ok(baseline?.bridge);
  assert.ok(!sceneNarrationText(baseline).startsWith(passage));
});
test("plain time scenes pause after unpunctuated headlines and read past dates aloud",()=>{
  const bare="일정이 겹쳐도 무리 없이 맡을 수 있을지 살펴보세요";
  const annual={...result,report:{...result.report,timingNotes:{...result.report.timingNotes,y1:{headline:bare,body}}}};
  assert.ok(sceneNarrationText(timingScenes(annual,"turning").find(s=>s.key==="corridor-y1")).startsWith(bare+". "));
  const episode={type:"premium",report:{plainLanguage:true,sections:[{key:"past",headline:"예전 일을 돌아보세요.",body:"2002-04-26부터 달라진 일상을 떠올려 보세요."}]}};
  assert.ok(sceneNarrationText(consultationScenes(episode).find(s=>s.key==="past-0")).startsWith(episode.report.sections[0].headline+" 2002년 4월 26일부터"));
});