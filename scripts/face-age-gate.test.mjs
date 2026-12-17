import test from "node:test";
import assert from "node:assert/strict";
import {faceAgeBand,faceConsultationStage,adultFaceConsultationStage,faceAgeGateVersion,facePhotoGatePassed,seoulBirthDate} from "../src/face-age-gate.js";
const now=new Date("2026-12-12T15:30:00Z");
test("age transitions on birthdays in Korea, not UTC",()=>{
  assert.equal(seoulBirthDate(now),"2026-12-13");
  assert.deepEqual(["2012-12-14","2012-12-13","2007-12-14","2007-12-13"].map(d=>faceAgeBand(d,now)),["child","teen","teen","adult"]);
});
test("rejects bad dates, future dates and unexpected input",()=>{
  for (const d of ["","2027-01-01","2009-02-29","2000-04-31","2001-00-01","2001-01-00","2001-01-01junk",null])
    assert.equal(faceAgeBand(d,now),"");
  assert.equal(faceAgeBand("2000-02-29",now),"adult");
});
test("real photo requires the current gate, photo consent and adult band",()=>{
  const accepted={faceAgeGate:faceAgeGateVersion,consent:true,faceAudience:"adult"};
  assert.equal(facePhotoGatePassed(accepted),true);
  for(const invalid of [{...accepted,faceAgeGate:undefined},{...accepted,faceAudience:"teen"},{...accepted,faceAudience:"child"},{...accepted,faceAudience:"neutral"},{...accepted,consent:false},null])
    assert.equal(facePhotoGatePassed(invalid),false);
});
test("adult life context moves on Seoul birthdays and never accepts a minor or raw input as stage",()=>{
 assert.deepEqual(["2007-12-14","2007-12-13","1991-12-14","1991-12-13","1971-12-14","1971-12-13","2027-01-01"].map(d=>faceConsultationStage(d,now)),
   ["","young","young","midlife","midlife","later",""]);
 for(const invalid of [19,"adult","teen","1990-01-01","",null,{},["young"]])assert.equal(adultFaceConsultationStage(invalid),"");
 for(const valid of ["young","midlife","later"])assert.equal(adultFaceConsultationStage(valid),valid);
});