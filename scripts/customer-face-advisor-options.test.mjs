import test from "node:test";
import assert from "node:assert/strict";
import {customerFaceAdvisor,customerFaceAdvisorOptions,faceAdvisors,faceAdvisorId} from "../src/face-advisors.js";
const advisors=Object.entries(faceAdvisors).map(([id,profile])=>({id,...profile}));
test("owner selection offers only the advisor the production face endpoint accepts",()=>{
 const scoped=customerFaceAdvisorOptions(advisors,true);
 assert.equal(scoped.length,1);
 assert.equal(faceAdvisorId(scoped[0].name),customerFaceAdvisor);
 assert.equal(customerFaceAdvisor,"female");
});
test("ordinary advisor choices remain unchanged",()=>{
 assert.deepEqual(customerFaceAdvisorOptions(advisors,false).map(a=>a.id),["male","female"]);
});
