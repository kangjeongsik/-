import {test} from "node:test";
import assert from "node:assert/strict";
import {faceReadingDigest,faceStageReading} from "../src/face-stage-reading.js";
import {observedFaceReading} from "../src/face-reading-long.js";
import {photoConsultationSample} from "../src/photo-scenarios.js";
import {photoStoryCaptionSchedule,photoStoryPlayback} from "../src/photo-stage-cues.js";

const keys=["forehead","browCenter","brows","eyes","nose","cheeks","lips","chin"];
function profile(lines){
  return lines.map((observation,i)=>({key:keys[i],visibility:"visible",observation}));
}
const first=profile([
  "이마 중앙의 여백이 양옆보다 넓게 드러납니다.","두 눈썹 사이의 간격이 좁게 보입니다.",
  "눈썹 끝에서 선이 옅어지고 얇아집니다.","두 눈의 끝이 안쪽과 비슷한 높이에 놓여 있습니다.",
  "코끝이 둥글게 이어지는 모양이 보입니다.","양쪽 광대에서 옆으로 가는 선이 완만합니다.",
  "양쪽 입꼬리가 살짝 위로 향하는 모양입니다.","턱끝이 아래에서 둥글게 이어지는 모양입니다."
]);
const second=profile([
  "머리카락과 이마 윗부분 사이에 완만한 곡선이 보입니다.","두 눈썹 사이의 간격이 넓게 보입니다.",
  "눈썹 끝까지 비슷한 굵기가 이어지고 중간에 각이 있습니다.","눈 바깥 끝이 위로 조금 올라갑니다.",
  "미간에서 이어지는 콧대가 반듯하게 내려갑니다.","양쪽 광대에서 얼굴 폭이 넓게 드러납니다.",
  "입꼬리가 입술 가운데와 비슷한 높이에 놓여 있습니다.","턱끝이 짧고 평평하게 이어집니다."
]);
const body=plan=>plan.scenes.filter(scene=>scene.stageFocus.length===1&&scene.pause!==340);
const adultOnly=/협업|직장|이사|이직|월급|프로젝트|계약|출장|투자/u;

test("opposite observations change the substance of all eight chapters and the combined story",()=>{
  const a=faceStageReading(first,{audience:"neutral"});
  const b=faceStageReading(second,{audience:"neutral"});
  assert.equal(body(a).length,16);
  assert.equal(body(b).length,16);
  assert.equal(body(a).filter((scene,i)=>scene.text===body(b)[i].text).length,0);
  assert.ok(a.scenes.some(scene=>scene.label.includes("남겨 둔 것과 다시 돌아올 힘")));
  assert.ok(b.scenes.some(scene=>scene.label.includes("골라 잡은 하나를 내 것으로")));
  assert.deepEqual(a,faceStageReading(first,{audience:"neutral"}));
});

test("audience changes examples and the summary cards, not observations or face position",()=>{
  const adult=faceStageReading(first,{audience:"adult"});
  const child=faceStageReading(first,{audience:"child"});
  const teen=faceStageReading(first,{audience:"teen"});
  assert.deepEqual(adult.scenes.filter(s=>s.pause===340),child.scenes.filter(s=>s.pause===340));
  assert.deepEqual(adult.scenes.map(s=>s.stageFocus),child.scenes.map(s=>s.stageFocus));
  assert.notEqual(adult.scenes.find(s=>s.anchor==="cheeks"&&s.pause===650).text,child.scenes.find(s=>s.anchor==="cheeks"&&s.pause===650).text);
  assert.notEqual(child.scenes.find(s=>s.anchor==="cheeks"&&s.pause===650).text,teen.scenes.find(s=>s.anchor==="cheeks"&&s.pause===650).text);
  assert.notEqual(faceReadingDigest(first,{audience:"child"}).cards[0].practice,faceReadingDigest(first,{audience:"adult"}).cards[0].practice);
  for(const audience of ["child","teen",undefined,"unknown"]){
    for(const set of [first,second,...Array.from({length:5},(_,i)=>photoConsultationSample("face",i).report.sections)]){
      const script=faceStageReading(set,{audience}).scenes.map(s=>s.text).join("\n");
      const summary=faceReadingDigest(set,{audience}).cards.map(s=>s.practice).join("\n");
      assert.doesNotMatch(script+"\n"+summary,adultOnly);
    }
  }
});

test("unseen, negated and vague observations do not activate a specific reading",()=>{
  const sections=first.map(row=>row.key==="nose"?{...row,visibility:"limited"}:
    row.key==="chin"?{...row,observation:"턱끝이 둥글지 않고 비교적 짧게 보입니다."}:row);
  const observed=observedFaceReading(sections);
  assert.equal(observed.find(row=>row.key==="chin").variant,undefined);
  assert.equal(observed.find(row=>row.key==="nose").observed,"");
  const plan=faceStageReading(sections);
  assert.ok(!plan.scenes.some(s=>s.stageFocus.includes("nose")||s.stageFocus.includes("noseTip")));
  assert.ok(!plan.scenes.some(s=>s.label.includes("오래 가게 해 주는 나만의 속도")));
  assert.ok(plan.scenes.some(s=>s.anchor==="coverage"&&s.text.includes("코")));
  const sparse=faceStageReading(first.slice(0,1));
  assert.equal(sparse.readingTargetMs,undefined);
});

test("grounded representative readings retain the 4.5-minute caption target",()=>{
  for(const sections of [first,second,...Array.from({length:5},(_,i)=>photoConsultationSample("face",i).report.sections)]){
    for(const audience of ["child","teen","adult","neutral"]){
      const plan=faceStageReading(sections,{audience}),playback=photoStoryPlayback("face",plan);
      assert.equal(plan.readingTargetMs,270000);
      const intervals=photoStoryCaptionSchedule(playback.scenes,plan.readingTargetMs);
      assert.equal(intervals.reduce((a,b)=>a+b,0),270000);
    }
  }
});
