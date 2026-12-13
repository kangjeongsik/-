import {test} from "node:test";
import assert from "node:assert/strict";
import {faceTransformInput,faceTransformConcepts,posterShareKey,transformImage,transformClientMs} from "../src/face-transform-client.js";

const input={available:true,kind:"face",adult:true,edit:true,concept:"idol"};
test("one selected adult-self-consented style only; QR opt-in stays off unless explicit",()=>{
 assert.equal(Object.keys(faceTransformConcepts).length,4);
 for(const concept of Object.keys(faceTransformConcepts)){
   assert.deepEqual(faceTransformInput({...input,concept}),{adult:true,consent:true,concept,share:false});
   assert.equal(faceTransformInput({...input,concept,share:true}).share,true);
 }
 for(const patch of [{kind:"palm"},{available:false},{adult:false},{edit:false},{adult:"true"},{concept:"unknown"}])assert.equal(faceTransformInput({...input,...patch}),null);
});
test("poster payloads accept no remote URL, inline SVG, or non-opaque key",()=>{
 assert.equal(transformClientMs,7000);
 assert.equal(transformImage("https://example.com/test.png"),null);
 assert.equal(transformImage("data:image/svg+xml;base64,AA=="),null);
 assert.equal(transformImage("data:image/png;base64,AA=="),"data:image/png;base64,AA==");
 assert.equal(posterShareKey("ff".repeat(32)),"ff".repeat(32));
 assert.equal(posterShareKey("ff".repeat(24)),null);
 assert.equal(posterShareKey("../other"),null);
});
