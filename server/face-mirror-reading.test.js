import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createPhotoReport} from "./photo-report.js";
import {createRecoveredFaceReport} from "./face-recovery-report.js";
import {faceObservationExemplars} from "./face-observation-exemplars.js";
import {mirrorReading,publicMirrorFields,selectFaceObservationExemplar} from "./face-mirror-reading.js";
import {faceDigestForReport,facePlaybackForReport} from "../src/face-stage-reading.js";

const fixture=()=>JSON.parse(readFileSync(new URL("./face-recovery-fixture.json",import.meta.url),"utf8"));
const image="data:image/jpeg;base64,"+Buffer.from([0xff,0xd8,0xff,0xc0,0,8,8,0,64,0,64,1,0xff,0xd9]).toString("base64");
async function generate(evidence,faceAudience,faceExampleStage){
  const provider={responses:{create:async()=>({status:"completed",output_text:JSON.stringify(evidence)})}};
  const {report}=await createPhotoReport(provider,"gpt-5.2","face",{consent:true,image,faceAudience,faceExampleStage,faceAdvisorId:"female"},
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
  // In this older fixture only one local cue is reliably usable.
  await assert.rejects(generate(angled,"adult"),/photo_retake/);
  const mild=fixture();mild.faceShapeEvidence.view="angled";
  mild.chapters.forehead={visibility:"visible",observation:"이마의 윗선이 완만한 곡선으로 이어져 보여요.",culture:""};
  mild.chapters.eyes={visibility:"visible",observation:"흰자와 검은자의 경계가 또렷하게 보여요.",culture:""};
  mild.chapters.brows={visibility:"limited",observation:"",culture:""};
  const partial=await generate(mild,"adult");
  assert.equal(partial.quality,"partial");assert.ok(partial.sections.length>=2);
  assert.ok(partial.sections.every(x=>["forehead","eyes","chin"].includes(x.key)));
  assert.match(partial.consultation.scenes[0].text,/사진 각도/);
  assert.match(partial.sections[0].body,/정면 모양은 추정하지 않습니다/);
  checkPlayback(partial);
  const severe={...mild,quality:"unusable"};await assert.rejects(generate(severe,"adult"),/photo_retake/);
  const covered=structuredClone(mild);covered.faceShapeEvidence.noseCoverage="hidden";await assert.rejects(generate(covered,"adult"),/photo_retake/);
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

function assertFlow(report){
  const scenes=checkPlayback(report);
  const {faceDigest}=publicMirrorFields(report,report.sections);
  assert.equal(faceDigest.flow,"observation-first-v2");
  const cards=faceDigest.cards.filter(c=>c.basis);
  assert.equal(new Set(cards.map(c=>c.practice)).size,cards.length);
  for(const [i,section] of report.sections.entries()){
    const {meaning,basis,interpretation,practice}=cards[i];
    const spoken=scenes.filter(s=>s.stageFocus.includes(section.key)).map(s=>s.text).join(" ");
    assert.equal(spoken,[basis,meaning,interpretation,practice].join(" "));
    assert.ok(meaning.includes({forehead:"이마",browCenter:"명궁",brows:"눈썹",eyes:"눈매",nose:"재백궁",chin:"턱"}[section.key]));
    assert.notEqual(meaning,interpretation);
    assert.ok(practice.length<=90);
  }
  assert.equal(report.faceDigest.followupMode,"pick-one-v1");
  return cards;
}
test("live playback and public QR agree on all four steps without an extra pair of examples",async()=>{
  for(const age of ["adult","teen","child","neutral"]){
    const cards=assertFlow(await generate(fixture(),age));
    if(age!=="adult")continue;
    const eye=cards.find(c=>c.meaning.includes("눈매"));
    assert.match(eye.interpretation,/식탁/);
    assert.doesNotMatch(eye.interpretation,/책임 있는 자리/);
    assert.match(cards.find(c=>c.meaning.includes("명궁")).interpretation,/가까운 사람에게 부탁할 일을 좁혀/);
  }
});
test("strong evidence, one cue and disagreement yield different readings and endings",async()=>{
  const evidence=fixture();
  const provider={responses:{create:async()=>({status:"completed",output_text:JSON.stringify(evidence)})}};
  async function read(review){
    const {report}=await createRecoveredFaceReport(provider,"gpt-5.2","face",
      {consent:true,image,faceAudience:"adult",faceAdvisorId:"female"},null,undefined,
      {premium:true,faceConsultation:true,sourcedFace:true,faceEvidenceReview:{run:async()=>review}});
    return assertFlow(report).find(c=>c.meaning.includes("재백궁"));
  }
  const shape=evidence.faceShapeEvidence;
  const partial=await read(shape);
  assert.match(partial.interpretation,/곧은 콧등 하나/);
  shape.nose.bridgeProfile="prominent";
  const full=await read(shape);
  assert.match(full.interpretation,/넉넉한 곳간/);
  const conflict=await read({...shape,nose:{...shape.nose,tip:"not_full"}});
  assert.match(conflict.interpretation,/확인하기 어려워요/);
  assert.doesNotMatch(JSON.stringify([partial,conflict]),/넉넉한 곳간에 빗댔어요/);
  assert.equal(new Set([partial,full,conflict].map(c=>c.practice)).size,3);
  Object.assign(shape.nose,{tipDirection:"upturned",openings:"clearly_visible"});
  const combined=await read(shape);
  assert.match(combined.basis,/곧고 높고.*도톰.*위로 향해/);
  assert.match(combined.interpretation,/재물이 들어오는.*번 돈을 남기는/);
  assert.match(combined.practice,/한 달 지출 계획/);
  const onlyVisible=await read({...shape,nose:{...shape.nose,tipDirection:"unclear"}});
  assert.doesNotMatch(onlyVisible.interpretation,/재물이 들어오는 상징.*번 돈을 남기는/);
  const disagreed=await read({...shape,nose:{...shape.nose,openings:"not_clearly_visible"}});
  assert.doesNotMatch(disagreed.interpretation,/재물이 들어오는 상징/);
});
test("long observations retain symbol, complete evidence, interpretation and action instead of legacy fallback",()=>{
  const groups=["forehead","browCenter","brows","eyes","nose","chin"].map(region=>({
    region,title:region,observation:"가".repeat(131)+"요. "+"나".repeat(131)+"요.",evidence:[],
    context:"다".repeat(132)+"요."
  }));
  const source={groups,plan:{version:3,title:"기존",scenes:[]},digest:{cards:[]}};
  const {plan,digest}=mirrorReading(source,"adult");
  assert.equal(digest.flow,"observation-first-v2");
  assert.ok(plan.scenes.length<=27&&plan.scenes.length>=6);
  assert.ok(plan.scenes.every(s=>[...s.text].length<=165));
  assert.ok(plan.scenes.reduce((n,s)=>n+[...s.text].length,0)<=2450);
  for(const c of digest.cards){
    const voice=plan.scenes.filter(s=>s.stageFocus.includes(c.regions[0])).map(s=>s.text).join(" ");
    assert.equal(voice,[c.basis,c.meaning,c.interpretation,c.practice].join(" "));
  }
});
test("five distinct examples per region are selected by visible case and never by unsupported evidence",()=>{
  for(const [region,bank] of Object.entries(faceObservationExemplars)){
    assert.ok(Object.keys(bank).length>=5);
    assert.equal(new Set(Object.values(bank).map(pair=>pair[1])).size,Object.keys(bank).length);
    for(const [caseId,expected] of Object.entries(bank)){
      const observation="사진에서 실제 보이는 부분을 살폈어요.";
      const group={region,caseId,observation,title:region,evidence:[]};
      assert.deepEqual(selectFaceObservationExemplar(group),expected);
      assert.equal(selectFaceObservationExemplar({...group,disputed:true}),null);
      assert.equal(selectFaceObservationExemplar({...group,readingCertainty:"leaning"}),null);
      assert.equal(selectFaceObservationExemplar({...group,observation:""}),null);
      const other={region:region==="eyes"?"chin":"eyes",observation,title:"비교",evidence:[]};
      const {digest,plan}=mirrorReading({groups:[group,other],plan:{version:3,title:"기존",scenes:[]},digest:{cards:[]}},"adult");
      const card=digest.cards[0];
      assert.deepEqual([card.interpretation,card.practice],expected,`${region}:${caseId}`);
      const spoken=plan.scenes.filter(s=>s.stageFocus.includes(region)).map(s=>s.text).join(" ");
      assert.equal(spoken,[card.basis,card.meaning,...expected].join(" "));
    }
  }
});

test("previous mirror reports retain their original public layout",async()=>{
  const report=await generate(fixture(),"adult");
  delete report.faceDigest.flow;
  const {faceDigest}=publicMirrorFields(report,report.sections);
  assert.equal(faceDigest.flow,undefined);
  assert.ok(faceDigest.cards.every(c=>!("meaning" in c)));
});

test("adult stage changes spoken examples and public Q&A, never the science-free observed evidence",async()=>{
 const baseline=await generate(fixture(),"adult");
 const stages=["young","midlife","later"];
 const reports=await Promise.all(stages.map(stage=>generate(fixture(),"adult",stage)));
 const evidence=r=>r.sections.map(({key,observation})=>[key,observation]);
 for(const [i,report] of reports.entries()){
   checkPlayback(report);
   assert.deepEqual(evidence(report),evidence(baseline));
   const regional=r=>r.faceDigest.cards.filter(c=>c.basis).map(({id,meaning,interpretation})=>[id,meaning,interpretation]);
   assert.deepEqual(regional(report),regional(baseline));
   const publicFields=publicMirrorFields(report,report.sections);
   assert.ok(publicFields.faceDigest);
   const exposed=JSON.stringify({report,publicFields});
   assert.doesNotMatch(exposed,/faceExampleStage|birthdate/u);
   assert.ok(!Object.hasOwn(report,"lifeStage"));
   const heard=r=>r.consultation.scenes.filter(s=>s.label==="오늘 거울에서 찾을 한마디").map(s=>s.text).join(" ");
   assert.notEqual(heard(report),heard(baseline));
   assert.ok(heard(report).startsWith(heard(baseline).split(/(?<=[.!?])\s+/u)[0]));
   assert.match(report.faceDigest.cards.find(c=>c.id==="face-answer-money").interpretation,
    [/처음 고정 지출/u,/지출이 몰린 달/u,/한 번 들어온 돈은 따로/u][i]);
 }
 assert.equal(new Set(reports.map(r=>r.consultation.scenes.filter(s=>s.label==="오늘 거울에서 찾을 한마디").map(s=>s.text).join(" "))).size,3);
 const reading=({usage,...rest})=>rest;
 for(const invalid of ["1990-01-01",["later"],{stage:"later"},75])assert.deepEqual(reading(await generate(fixture(),"adult",invalid)),reading(baseline));
 assert.deepEqual(reading(await generate(fixture(),"teen","later")),reading(await generate(fixture(),"teen")));
});