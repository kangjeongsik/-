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

import {readFileSync} from "node:fs";
test("production report route imports the shared advisor constant before comparing it",()=>{
 const source=readFileSync(new URL("../server/server.js",import.meta.url),"utf8");
 assert.match(source,/import \{[^}]*\bcustomerFaceAdvisor\b[^}]*\} from "\.\.\/src\/face-advisors\.js"/);
 assert.match(source,/faceAdvisorId\(input\?\.faceAdvisorId\)!==customerFaceAdvisor/);
});
