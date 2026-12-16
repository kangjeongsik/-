import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createPhotoReport} from "./photo-report.js";
import {publicMirrorFields} from "./face-mirror-reading.js";
import {faceDigestForReport,facePlaybackForReport} from "../src/face-stage-reading.js";

const fixture=()=>JSON.parse(readFileSync(new URL("./face-recovery-fixture.json",import.meta.url),"utf8"));
const image="data:image/jpeg;base64,"+Buffer.from([0xff,0xd8,0xff,0xc0,0,8,8,0,64,0,64,1,0xff,0xd9]).toString("base64");
async function generate(evidence,faceAudience){
  const provider={responses:{create:async()=>({status:"completed",output_text:JSON.stringify(evidence)})}};
  const {report}=await createPhotoReport(provider,"gpt-5.2","face",{consent:true,image,faceAudience,faceAdvisorId:"female"},
    null,undefined,{premium:true,faceConsultation:true,recoveredFace:true});
  return report;
}
function checkPlayback(report){
  const {scenes}=facePlaybackForReport(report);
  assert.ok(scenes.length>=6&&scenes.length<=27);
  assert.ok(scenes.reduce((n,s)=>n+[...s.text].length,0)<=2450);
  assert.ok(scenes.every(s=>[...s.text].length<=165&&!/[\n\r]|undefined|\[object/u.test(s.text)));
  for(const s of report.sections)assert.ok(scenes.some(x=>x.anchor===s.key&&x.text.includes(s.observation)));
  const fields=publicMirrorFields(report,report.sections);
  const digest=faceDigestForReport({mode:"ai",...fields});
  assert.equal(digest.cards.length,report.sections.length+3);
  assert.deepEqual(digest.cards.map(c=>c.interpretation),report.faceDigest.cards.map(c=>c.interpretation));
  assert.deepEqual(digest.cards.filter(c=>c.basis).map(c=>c.basis),report.sections.map(s=>s.observation));
  return scenes;
}
test("live photo entry assembles supported chapters, bookends and full QR from observations alone",async()=>{
  const evidence=fixture();
  for(const [region,observation] of Object.entries({
    forehead:"이마의 윗경계가 머리카락에 일부 가려져도, 보이는 범위에서 이마 윗선이 완만한 곡선으로 보여요.",
    browCenter:"두 눈썹 사이의 여백이 비교적 또렷하게 보여요.",
    eyes:"양쪽 눈이 가로로 길게 보이고, 흰자와 검은자의 경계가 또렷해 보여요.",
    chin:"턱끝이 둥근 곡선으로 마무리되고, 아래턱 윤곽이 각지게 꺾이지 않고 부드럽게 이어져 보여요."
  }))evidence.chapters[region]={visibility:"visible",observation,culture:""};
  const report=await generate(evidence,"adult");
  const scenes=checkPlayback(report);
  assert.equal(scenes.length,14);
  assert.match(scenes[0].text,/왜 매번 나만 하지/);
  const eyes=report.faceDigest.cards.find(c=>c.regions?.[0]==="eyes");
  const eyesSpoken=scenes.filter(s=>s.anchor==="eyes").map(s=>s.text).join(" ");
  assert.ok(eyesSpoken.includes(eyes.interpretation),"speak the visible feature’s interpretation, not only examples");
  assert.ok(eyesSpoken.indexOf(eyes.basis)<eyesSpoken.indexOf(eyes.interpretation));
  assert.match(scenes.at(-1).text,/우리 같이 할까/);
  assert.match(report.sections.find(g=>g.key==="eyes").body,/판단을 믿어서/);
  assert.match(report.faceDigest.cards.at(-1).interpretation,/같은 질문이 세 번/);
  assert.match(report.faceDigest.cards.at(-2).interpretation,/근거가 부족/);
});
test("other ages and observations do not inherit the example's specific historical reading",async()=>{
  for(const audience of ["adult","neutral","teen","child"]){
    const report=await generate(fixture(),audience);
    checkPlayback(report);
    assert.doesNotMatch(JSON.stringify(report),/판단을 믿어서|석 달 하고 나면|옛 관상책은 이 두 모습/);
    if(audience==="teen"||audience==="child")assert.doesNotMatch(JSON.stringify(report),/회사에서|내가 사장|월급|프로젝트 기획/);
  }
  const angled=fixture();
  angled.faceShapeEvidence.view="angled";
  await assert.rejects(generate(angled,"adult"),/photo_retake/);
});
test("only revised, ready report text crosses QR boundary; legacy reports are unchanged",async()=>{
  const report=await generate(fixture(),"adult");
  Object.assign(report.faceDigest.cards[0],{basis:"hidden",usage:"hidden",geometry:"hidden",image:"hidden"});
  const data=publicMirrorFields(report,report.sections);
  assert.equal(data.faceDigest.edition,"mirror-v1");
  assert.doesNotMatch(JSON.stringify(data),/hidden|faceAdvisor|faceShapeEvidence|region|usage|data:image/);
  assert.deepEqual(publicMirrorFields({...report,faceConsultationStatus:"observations"},report.sections),{});
  delete report.faceDigest.edition;
  assert.deepEqual(publicMirrorFields(report,report.sections),{});
});
