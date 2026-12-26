import test from "node:test";
import assert from "node:assert/strict";
import {singleFaceEditConfig,singleFaceEditReady,singleFaceEditChoice,oneEditConsentVersion} from "./staff-face-one-edit.js";
const env={FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE:"1",FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE_IMAGE:"1",FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED:"1",FORTUNE_FACE_EDIT_MODE:"staff-continuing",FORTUNE_FACE_EDIT_VERIFIED_MODEL:"gpt-image-2.5-sunburst",FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.65",OPENAI_API_KEY:"synthetic"};
test("explicit enable, exact verified model, 1000 won worst reserve and fresh separate ledger only",()=>{
 const c=singleFaceEditConfig(env);assert.equal(c.ceiling,650000);
 assert.equal(Math.ceil(c.ceiling*1335.4*1.15/1e6),999);
 assert(singleFaceEditReady(c,1335.4,{}));assert(!singleFaceEditReady(c,1400,{}));
 for(const key of ["FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE","FORTUNE_STAFF_FACE_OPUS_RECORDING_ONE_IMAGE","FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED","FORTUNE_FACE_EDIT_VERIFIED_MODEL","OPENAI_API_KEY"])assert.equal(singleFaceEditConfig({...env,[key]:""}),null);
 assert.equal(singleFaceEditConfig({...env,FORTUNE_FACE_EDIT_VERIFIED_MAX_USD:"0.66"}),null);
 for(const ledger of [{orders:{spent:{}}},{entries:{unknown:{}}},{scopes:{used:{}}},{orders:[]},{faceEditFrozen:true},{frozen:true},null])assert(!singleFaceEditReady(c,1335.4,ledger));
});
test("only exact early adult/self provider retention consent & selected style; share independent",()=>{
 const x={adult:true,consent:true,style:"young",share:false,retention:oneEditConsentVersion};assert.deepEqual(singleFaceEditChoice(x),{style:"young",share:false});
 for(const patch of [{adult:false},{consent:false},{style:"constructor"},{retention:"other"},{share:1},{unexpected:true}])assert.equal(singleFaceEditChoice({...x,...patch}),null);
 assert.deepEqual(singleFaceEditChoice({...x,share:true}),{style:"young",share:true});
});
