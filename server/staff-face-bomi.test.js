import {test} from "node:test";
import assert from "node:assert/strict";
import {faceAdvisors} from "../src/face-advisors.js";
import {decodeFaceVoice} from "../src/face-advisor-audio.js";
import {createFaceVoiceService} from "./face-voice.js";
import {staffFaceBomiConfig,staffFaceBomiBounds,reserveStaffFaceBomi} from "./staff-face-bomi.js";

const configured={FORTUNE_STAFF_FACE_BOMI_QA:"1",FORTUNE_STAFF_FACE_BOMI_QA_USD:"1.08",
 FORTUNE_STAFF_FACE_BOMI_QA_VERIFIED_USD_PER_UNIT:"0.0003",FORTUNE_STAFF_FACE_BOMI_QA_UNTIL:"2026-12-18T12:30:00Z"};
test("Bomi campaign requires explicit authorization, rate and expiry and caps UTF-8 units",()=>{
 const c=staffFaceBomiConfig(configured);
 assert.ok(c);
 assert.equal(staffFaceBomiConfig({...configured,FORTUNE_STAFF_FACE_BOMI_QA_USD:"1.080001"}),null);
 assert.equal(staffFaceBomiConfig({...configured,FORTUNE_STAFF_FACE_BOMI_QA_VERIFIED_USD_PER_UNIT:""}),null);
 assert.equal(staffFaceBomiConfig({...configured,FORTUNE_STAFF_FACE_BOMI_QA_UNTIL:"2026-12-18T12:30:01Z"}),null);
 const ledger={};
 const reserve=(orderId,units,now=c.expires-1)=>reserveStaffFaceBomi(ledger,{campaign:c,orderId,characters:600,units,now});
 assert.equal(reserve("over",1201),"budget_limit");
 assert.equal(reserve("expired",1200,c.expires),"budget_limit");
 for(const id of ["one","two","three"])assert.equal(reserve(id,1200),"ok");
 assert.equal(reserve("one",1200),"already_requested");
 assert.equal(reserve("four",1200),"budget_limit");
 assert.equal(ledger.used,1080000);
 assert.equal(Object.keys(ledger.reservations).length,3);
});
test("scoped endpoint adapter emits only timestamped Bomi once, blocks malformed requests and retries",async()=>{
 const campaign={...staffFaceBomiBounds,expires:Date.now()+30000,limit:1080000,rate:300};
 const ledger={}, calls=[];
 const provider=async(_url,options)=>{
  const b=JSON.parse(options.body);calls.push(b);
  assert.equal(options.redirect,"error");
  assert.ok(b.inputs.every(row=>row.voice_id===faceAdvisors.female.voiceId));
  if(calls.length===2)throw new TypeError("mock timeout");
  return new Response(JSON.stringify({audio_base64:Buffer.from([73,68,51,4,0,0,0,0,0,0,255,251,0,0]).toString("base64"),
   voice_segments:b.inputs.map((item,i)=>({voice_id:item.voice_id,dialogue_input_index:i,start_time_seconds:i*2,end_time_seconds:i*2+1.5}))}));
 };
 const voice=createFaceVoiceService({env:{FORTUNE_FACE_VOICE_ENABLED:"1",ELEVENLABS_API_KEY:"mock"},campaign,allowShortened:true,transaction:async f=>f(ledger),fetcher:provider});
 const report={type:"face",staffFaceAnalysisOnly:true,expiresAt:new Date(Date.now()+30000).toISOString(),
   report:{mode:"ai",faceAdvisorId:"female",faceConsultationStatus:"shortened",consultation:{scenes:[{text:"살펴볼게요."},{text:"다음 이야기입니다."}]}}};
 await assert.rejects(voice.get("not-scoped",{...report,staffFaceAnalysisOnly:false}),{code:"face_voice_unusable_script"});
 await assert.rejects(voice.get("male",{...report,report:{...report.report,faceAdvisorId:"male"}}),{code:"face_voice_unusable_script"});
 const a=await voice.get("pass",report);
 assert.strictEqual(await voice.get("pass",report),a);
 assert.deepEqual(decodeFaceVoice(a,2,"female")[0].points.map(p=>p.start),[0,2]);
 await assert.rejects(voice.get("fail",report),/mock timeout/);
 await assert.rejects(voice.get("fail",report),{code:"face_voice_already_requested"});
 assert.equal(calls.length,2);
 assert.equal(ledger.used,2*300*report.report.consultation.scenes.reduce((sum,row)=>sum+Buffer.byteLength(row.text,"utf8"),0));
});

test("owner voices a full production script in order with one atomic reservation and no recharges",async()=>{
 const campaign={...staffFaceBomiBounds,continuing:true,expires:Date.now()+60000,limit:Number.MAX_SAFE_INTEGER,rate:300};
 const ledger={}, calls=[];
 const voice=createFaceVoiceService({env:{FORTUNE_FACE_VOICE_ENABLED:"1",ELEVENLABS_API_KEY:"mock"},campaign,uncappedRehearsal:true,transaction:async work=>work(ledger),fetcher:async(_url,options)=>{
  const inputs=JSON.parse(options.body).inputs;calls.push(inputs);
  return new Response(JSON.stringify({audio_base64:Buffer.from([73,68,51,4,0,0,0,0,0,0,255,251,0,0]).toString("base64"),voice_segments:inputs.map((item,i)=>({voice_id:item.voice_id,dialogue_input_index:i,start_time_seconds:i*2,end_time_seconds:i*2+1.5}))}));
 }});
 const row=(i)=>({text:i+"."+"Word ".repeat(24)+"End."});
 const report={type:"face",staffFaceAnalysisOnly:true,staffFaceContinuing:true,report:{mode:"ai",faceAdvisorId:"female",faceConsultationStatus:"ready",consultation:{scenes:Array.from({length:18},(_,i)=>row(i))}}};
 const result=await voice.get("full",report);
 assert.equal(result.clips.length,3);
 assert.deepEqual(calls.flat().map(a=>a.text),report.report.consultation.scenes.map(a=>a.text));
 assert.deepEqual(decodeFaceVoice(result,18,"female").flatMap(clip=>clip.points.map(p=>p.index)),[...Array(18).keys()]);
 assert.strictEqual(await voice.get("full",report),result);
 assert.equal(calls.length,3);
 assert.equal(Object.keys(ledger.reservations).length,3);
 assert.equal(ledger.used,300*calls.flat().reduce((n,a)=>n+Buffer.byteLength(a.text),0));
});
