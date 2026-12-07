import assert from "node:assert/strict";
import {test} from "node:test";
import {photoConsultationSample} from "../src/photo-scenarios.js";
import {composePhotoConsultation} from "../src/photo-consultation.js";
import {photoKnowledge,photoSources} from "../src/photo-knowledge.js";
import {photoHumor} from "../src/photo-humor.js";
import {photoReadinessIssue} from "../src/photo-readiness.js";

test("ten cases have grounded scenes, source records, and varied scripted humor",()=>{
  assert.deepEqual(Object.values(photoKnowledge).map(list=>list.length),[20,20]);
  for(const list of Object.values(photoKnowledge))for(const [,term,source,locator,note,scope] of list)
    assert.ok(term&&photoSources[source]&&locator&&note&&scope);
  assert.ok(photoHumor.length>=150);
  assert.equal(new Set(photoHumor.map(item=>item.text)).size,photoHumor.length);
  const outlines=[];
  for(const kind of ["face","palm"])for(let i=0;i<5;i++){
    const {report}=photoConsultationSample(kind,i);
    const plan=report.consultation;
    assert.equal(report.sections.length,12);
    assert.equal(plan.jokes.length,5);
    assert.equal(new Set(plan.jokes).size,5);
    assert.ok(plan.sources.length>=4);
    const visible=new Set(report.sections.filter(item=>item.visibility==="visible").map(item=>item.key));
    assert.ok(plan.scenes.every(scene=>visible.has(scene.anchor)&&scene.text.length<=130));
    const copy=plan.scenes.map(scene=>scene.text);
    assert.equal(new Set(copy).size,copy.length);
    const duration=plan.scenes.reduce((total,scene)=>total+Math.max(3200,Array.from(scene.text).length*230)+scene.pause,0);
    assert.ok(duration>=180000&&duration<=300000,kind+" "+i+" caption timing "+duration);
    const primary=plan.scenes.filter(scene=>["observation","tradition"].includes(scene.role)).reduce((sum,scene)=>sum+scene.text.length,0);
    assert.ok(primary/copy.join("").length>=.60);
    outlines.push([plan.takeaway,plan.jokes.join(","),plan.scenes[0].text]);
  }
  assert.equal(new Set(outlines.map(x=>x[1])).size,10);
  assert.ok(new Set(outlines.map(x=>x[2])).size>=6);
});

test("existing orders are stable and ambiguous or hidden connections cannot drive a claim",()=>{
  const {report}=photoConsultationSample("palm",2);
  assert.deepEqual(composePhotoConsultation("palm",report.sections,"order-1"),composePhotoConsultation("palm",report.sections,"order-1"));
  const ambiguous=report.sections.map(section=>section.key==="sun"?{...section,observation:"운명선에서 갈라져 나오는지는 불확실합니다."}:section);
  const incomplete=composePhotoConsultation("palm",ambiguous,"order-1");
  assert.ok(!incomplete.scenes.some(item=>item.text.includes("운명선에서 갈라져 약지")));
  const hidden=ambiguous.map(section=>section.key==="sun"?{...section,visibility:"limited"}:section);
  assert.ok(!composePhotoConsultation("palm",hidden,"order-1").focus.some(item=>item.key==="sun"));
  assert.equal(photoReadinessIssue({version:"27.0.0-dev.97",photoSchema:"photo-culture-v2",maxOutputTokens:3500,
    keyConfigured:true,manualEnabled:true,ready:true}),"");
  assert.equal(photoReadinessIssue({version:"27.0.0-dev.91",ready:true}),"version_mismatch");
});
