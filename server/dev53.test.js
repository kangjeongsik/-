import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {photoDesign,photoSample} from "../src/photo-design.js";

test("photo sample reports carry no captured or detected biometric evidence",()=>{
  for(const kind of ["face","palm"]){
    const sample=photoSample(kind);
    assert.equal(sample.type,kind);
    assert.equal(sample.report.mode,"demo");
    assert.deepEqual(Object.keys(sample),["type","report"]);
    assert.ok(sample.report.sections.every(section=>section.title&&section.body&&!section.features));
  }
});

test("unfinished artwork is not configured as a customer poster",()=>{
  assert.equal(photoDesign.face.poster,undefined);
  assert.equal(photoDesign.palm.poster,undefined);
  assert.notEqual(photoDesign.face.title,photoDesign.palm.title);
});

test("the offline preview keeps the archived report structure without share credentials",async()=>{
  const archive=JSON.parse(await readFile(new URL("../src/preview-text-fixtures.json",import.meta.url),"utf8"));
  const counts={saju:11,tarot:7,couple:15,premium:46,annual:21};
  for(const [kind,count] of Object.entries(counts)){
    const result=archive[kind];
    assert.equal(result.type,kind);
    assert.equal(result.report.sections.length,count);
    assert.equal(result.viewToken,undefined);
    assert.equal(result.detailToken,undefined);
    assert.equal(result.report.usage,undefined);
  }
});
