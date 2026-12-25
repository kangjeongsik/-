import test from "node:test";
import assert from "node:assert/strict";
import {faceAnalysisIssue,faceRetakeDetails} from "./face-analysis-status.js";
test("recognized face retake hints provide specific guidance without changing the retake decision",()=>{
  for(const [hint,phrase] of [["uncover_nose","코 주변"],["look_forward","카메라를 정면"],["show_details","얼굴 전체"]]){
    assert.deepEqual(faceRetakeDetails("face","photo_retake",hint),{retakeHint:hint});
    const feedback=faceAnalysisIssue("photo_retake",false,hint);
    assert.equal(feedback.retake,true);
    assert.ok(feedback.text.includes(phrase));
    assert.ok(faceAnalysisIssue("photo_retake",true,hint).text.includes("photo_retake"));
  }
});
test("untrusted hint, palm, network and invalid-input errors cannot alter guidance or retry policy",()=>{
  const generic=faceAnalysisIssue("photo_retake",false);
  for(const hint of ["unknown",{},"__proto__","<private detail>",undefined]){
    assert.deepEqual(faceRetakeDetails("face","photo_retake",hint),{});
    assert.deepEqual(faceAnalysisIssue("photo_retake",false,hint),generic);
  }
  assert.deepEqual(faceRetakeDetails("palm","photo_retake","look_forward"),{});
  assert.deepEqual(faceRetakeDetails("face","network_error","look_forward"),{});
  assert.equal(faceAnalysisIssue("network_error",false,"look_forward").retake,false);
  assert.deepEqual(faceAnalysisIssue("invalid_input",false,"look_forward"),faceAnalysisIssue("invalid_input",false));
});
