import test from "node:test";
import assert from "node:assert/strict";
import {KEEPSAKE_PRICE,keepsakeStyles,keepsakeSelection,keepsakeRecommendation,eligibleKeepsake,keepsakePreviewPath} from "./keepsake-offer-policy.js";
const base={report:{mode:"ai"},viewToken:"a".repeat(48),charts:[{counts:{"목":2,"화":2,"토":2,"금":2,"수":0}}]};
test("annual only modern at 2000; premium both",()=>{
 assert.deepEqual(keepsakeStyles("annual"),["modern"]);assert.deepEqual(keepsakeStyles("premium"),["traditional","modern"]);
 assert.equal(keepsakeSelection("annual","traditional","wealth"),null);assert.equal(keepsakeSelection("premium","traditional","wealth").price,2000);
 assert.equal(KEEPSAKE_PRICE,2000);assert.equal(keepsakeSelection("couple","modern","wealth"),null);
});
test("invalid styles and traversal are rejected",()=>{
 for(const s of ["../server","__proto__","not-real"])assert.equal(keepsakePreviewPath("premium",s,"wealth"),null);
 assert.equal(keepsakePreviewPath("premium","modern","../secret"),null);
});
test("only complete authorized-type report with token is eligible",()=>{
 assert(eligibleKeepsake({...base,type:"annual"}));assert(eligibleKeepsake({...base,type:"premium"}));
 for(const r of [{...base,type:"couple"},{...base,type:"annual",partial:true},{...base,type:"premium",failed:true},{...base,type:"annual",viewToken:"bad"},{...base,type:"annual",report:{mode:"demo"}}])assert.equal(eligibleKeepsake(r),false);
});
test("symbolic recommendation derives from actual uniquely least count, not invented scoring",()=>{
 assert.equal(keepsakeRecommendation(base).wish,"relationship");assert.equal(keepsakeRecommendation(base).element,"물");
 assert.equal(keepsakeRecommendation({}),null);assert.equal(keepsakeRecommendation({charts:[{counts:{"목":0,"화":0,"토":1,"금":1,"수":1}}]}),null);
 assert.equal(keepsakeRecommendation({charts:[{counts:{"목":-1,"화":2,"토":2,"금":2,"수":2}}]}),null);
});
test("view token must be a primitive string",()=>{
 assert.equal(eligibleKeepsake({...base,type:"annual",viewToken:[base.viewToken]}),false);
});
