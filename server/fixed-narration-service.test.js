import test from "node:test";
import assert from "node:assert/strict";
import {createFixedVoicePackService} from "./fixed-narration-service.js";
const result={id:"test",type:"tarot",reportLocale:"en",report:{mode:"ai"},localized:{sections:[{title:"First",body:"Take your time."}]}};
const fixture=(extra={})=>{
 const calls=[];
 const args={authorizeResult:async({request})=>request==="verified"?{result,ownerLocale:"en",expiresAt:400}:null,
 reservePack:async()=>{calls.push("reserve");return "ok";},provider:async c=>{calls.push(c.order);return Buffer.alloc(540);},now:()=>100,...extra};
 return {calls,app:createFixedVoicePackService(args)};
};
test("same paid order and locale only; checks before reserving or calling external provider",async()=>{
 const {app,calls}=fixture();
 await assert.rejects(app.get({request:"unverified",locale:"en",orderId:"test"}),/authorized/);
 await assert.rejects(app.get({request:"verified",locale:"ja",orderId:"test"}),/authorized/);
 await assert.rejects(app.get({request:"verified",locale:"en",orderId:"different"}),/authorized/);
 assert.deepEqual(calls,[]);
});
test("concurrent retries share one reservation and completed pack",async()=>{
 const {app,calls}=fixture();const req={request:"verified",locale:"en",orderId:"test"};
 const [left,right]=await Promise.all([app.get(req),app.get(req)]);
 assert.deepEqual(left,right);assert.equal(left.length,2);assert.deepEqual(calls,["reserve",0,1]);
 assert.deepEqual(await app.get(req),left);assert.deepEqual(calls,["reserve",0,1]);
});
test("failure in middle cannot return a partial voice pack",async()=>{
 let reserved=false;const {app}=fixture({reservePack:async()=>{if(reserved)return "spent";reserved=true;return "ok";},
 provider:async c=>{if(c.order===1)throw Error("missing");return Buffer.alloc(540);}});
 const req={request:"verified",locale:"en",orderId:"test"};
 await assert.rejects(app.get(req),/missing/);
 await assert.rejects(app.get(req),/budget/);
});
