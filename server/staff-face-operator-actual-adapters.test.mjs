import test from "node:test";import assert from "node:assert/strict";
import {authorizeRecording,claimRecording,closeRecording,withRecordingLedger,recordingRollup} from "./staff-face-operator-recording.mjs";
import {reserveBudget,settleBudget} from "./ai-budget.js";
import {reserveOwnerFaceBomiChunks} from "./staff-face-bomi.js";
test("actual existing vision/edit reserve and settle, Bomi request reserve, and permanent operator accounting",()=>{
 const state={},sessionHash="a".repeat(64),deviceHash="b".repeat(64),now=Date.now(),caseId="00000000-0000-0000-0000-000000000010",nonce="00000000-0000-0000-0000-000000000001",key="rehearsal:"+sessionHash+":TEST-K1234567890",bind={caseId,sessionHash,deviceHash,key,now};
 authorizeRecording(state,{sessionHash,deviceHash,nonce,id:caseId,now,bounds:{rate:1335.4,vision:420000,voice:1012562,edit:650000}});claimRecording(state,bind);
 for(const [scope,amount] of [["vision",420000],["edit",650000]]){const id=scope==="edit"?"face-edit:fixture":"vision-id";withRecordingLedger(state,{...bind,scope,phase:"reserve"},l=>reserveBudget(l,{id,orderId:key,scope,amount,orderLimit:amount,scopeLimit:amount,attemptLimit:1}));withRecordingLedger(state,{...bind,scope,phase:"settle"},l=>settleBudget(l,id,amount-100));}
 const campaign={continuing:true,limit:1080000,characters:1200,requestBytes:3600,orders:3,singleMaxMicros:360000,totalMaxMicros:1080000,rate:100,expires:Infinity};
 const chunks=[["가".repeat(100)],["나".repeat(100)]];
 assert.equal(withRecordingLedger(state,{...bind,scope:"voice",phase:"reserve"},l=>reserveOwnerFaceBomiChunks(l,{campaign,orderId:key,chunks,maxOrderMicros:1012562})),"ok");
 assert.notEqual(withRecordingLedger(state,{...bind,scope:"voice",phase:"reserve"},l=>reserveOwnerFaceBomiChunks(l,{campaign,orderId:key,chunks,maxOrderMicros:1012562})),"ok");
 const roll=recordingRollup(state);assert.equal(roll.vision.entries["vision-id"].actual,419900);assert.equal(roll.edit.entries["face-edit:fixture"].actual,649900);assert.equal(Object.keys(roll.voice.reservations).length,2);closeRecording(state,bind);
 assert.throws(()=>withRecordingLedger(state,{...bind,scope:"edit",phase:"reserve"},()=>{}),{code:"recording_receipt_closed"});
});