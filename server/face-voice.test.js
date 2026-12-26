import {test} from "node:test";
import assert from "node:assert/strict";
import {faceAdvisors,faceAdvisorId} from "../src/face-advisors.js";
import {decodeFaceVoice} from "../src/face-advisor-audio.js";
import {createFaceVoiceService} from "./face-voice.js";

const env={FORTUNE_FACE_VOICE_ENABLED:"1",ELEVENLABS_API_KEY:"mock-key",FORTUNE_FACE_VOICE_DAILY_LIMIT:"2"};
const mp3=Buffer.from([73,68,51,4,0,0,0,0,0,0,255,251,0,0]).toString("base64");
function result(id,scenes=8){
  return {type:"face",expiresAt:new Date(Date.now()+30*60000).toISOString(),report:{mode:"ai",faceConsultationStatus:"ready",
    faceAdvisorId:id,consultation:{version:3,scenes:Array.from({length:scenes},(_,i)=>({
      text:"사진에서 이번에 본 모양을 옛 상징에 빗대어 이야기해 볼게요. 남은 시간을 편하게 시작해 보는 이야기를 이어갑니다."+i
    }))}}};
}
const responses=(body,{wrongVoice=false,missing=false}={})=>new Response(JSON.stringify({
  audio_base64:mp3,
  voice_segments:body.inputs.slice(0,missing?-1:undefined).map((input,i)=>({
    voice_id:wrongVoice?"different":input.voice_id,dialogue_input_index:i,start_time_seconds:i*2,end_time_seconds:i*2+1.7
  }))
}),{headers:{"content-type":"application/json"}});

test("two existing profiles and mouth-to-caption match; a repeat costs no new generation",async()=>{
  const calls=[],ledger={};
  const service=createFaceVoiceService({env,transaction:async f=>f(ledger),day:()=>"2026-12-04",
    fetcher:async (url,opts)=>{
      assert.equal(new URL(url).hostname,"api.elevenlabs.io");
      assert.match(url,/text-to-dialogue\/with-timestamps/);
      assert.equal(opts.headers["xi-api-key"],"mock-key");
      const body=JSON.parse(opts.body);calls.push(body);
      return responses(body);
    }});
  assert.equal(faceAdvisorId("윤재 선생"),"male");
  assert.equal(faceAdvisors.male.rate,.88);
  assert.equal(faceAdvisors.female.rate,.94);
  const [a,b]=await Promise.all([service.get("order-1",result("male")),service.get("order-1",result("male"))]);
  assert.strictEqual(a,b);
  const female=await service.get("order-2",result("female"));
  assert.equal(calls.length,2);
  assert.ok(calls[0].inputs.every(input=>input.voice_id==="98PBQN8XwlKnYQ6BdbDl"));
  assert.ok(calls[1].inputs.every(input=>input.voice_id==="7oLyBHyhxAjrctX6ZQlw"));
  assert.ok(calls.every(body=>body.model_id==="eleven_v4"&&!JSON.stringify(body).includes("data:image/")));
  assert.equal(decodeFaceVoice(a,8,"male")[0].points[7].index,7);
  assert.equal(decodeFaceVoice(female,8,"female")[0].points[2].start,4);
  assert.throws(()=>decodeFaceVoice(female,8,"male"),/wrong_advisor/);
  await assert.rejects(service.get("order-3",result("male")),matches("face_voice_daily_limit"));
  assert.equal(calls.length,2);
});

function matches(code){return e=>e.code===code;}
test("provider failure or changed profile never retries or quietly substitutes another voice",async()=>{
  const ledger={};let calls=0;
  const service=createFaceVoiceService({env,transaction:async f=>f(ledger),day:()=>"2026-12-04",
    fetcher:async (_url,opts)=>{calls++;return responses(JSON.parse(opts.body),{wrongVoice:true});}});
  await assert.rejects(service.get("one",result("male")),matches("face_voice_wrong_profile"));
  await assert.rejects(service.get("one",result("male")),matches("face_voice_already_requested"));
  assert.equal(calls,1);
  const disabled=createFaceVoiceService({env:{},transaction:async f=>f({})});
  await assert.rejects(disabled.get("two",result("female")),matches("face_voice_disabled"));
});

test("length-bounded voice chunks preserve absolute scene numbers",async()=>{
  const ledger={},calls=[];
  const service=createFaceVoiceService({env,transaction:async f=>f(ledger),day:()=>"2026-12-04",
    fetcher:async (_url,opts)=>{const body=JSON.parse(opts.body);calls.push(body);return responses(body);}});
  const reading=result("female",22);
  reading.report.consultation.scenes.forEach(s=>{s.text+=" 한 번 더 생각해 볼 만한 이야기가 남아요.";});
  const a=await service.get("long",reading);
  const decoded=decodeFaceVoice(a,22,"female");
  assert.equal(decoded.length,2);
  assert.deepEqual(decoded.flatMap(clip=>clip.points.map(p=>p.index)),Array.from({length:22},(_,i)=>i));
  assert.ok(calls.every(body=>body.inputs.reduce((n,i)=>n+Array.from(i.text).length,0)<=2000));
});

test("no scene alignment means no audio playback result",async()=>{
  const service=createFaceVoiceService({env,transaction:async f=>f({}),
    fetcher:async (_url,opts)=>responses(JSON.parse(opts.body),{missing:true})});
  await assert.rejects(service.get("misaligned",result("female")),matches("face_voice_alignment_unavailable"));
});

test("rehearsal alone may narrate verified shortened scenes, never observations",async()=>{
 const ledger={};let calls=0;
 const deps={env,transaction:async f=>f(ledger),day:()=>"2026-12-04",fetcher:async (_url,opts)=>{calls++;return responses(JSON.parse(opts.body));}};
 const short=result("male",2);short.report.faceConsultationStatus="shortened";
 await assert.rejects(createFaceVoiceService(deps).get("blocked",short),matches("face_voice_no_script"));
 const service=createFaceVoiceService({...deps,allowShortened:true});
 const payload=await service.get("trial",short);
 assert.equal(decodeFaceVoice(payload,2,"male")[0].points.length,2);
 const observed=result("female",2);observed.report.faceConsultationStatus="observations";
 await assert.rejects(service.get("observed",observed),matches("face_voice_no_script"));
 assert.equal(calls,1);
});

test("authenticated rehearsal has no fixed daily test count; production cap remains",async()=>{
 const ledger={};let calls=0;
 const service=createFaceVoiceService({env,uncappedRehearsal:true,transaction:async f=>f(ledger),day:()=>"2026-12-04",
   fetcher:async (_url,opts)=>{calls++;return responses(JSON.parse(opts.body));}});
 for(let i=0;i<6;i++)await service.get("test-"+i,result("female"));
 assert.equal(calls,6);
});
test("a fully transient failure allows one explicit retry; a success remains cached",async()=>{
 const ledger={};let calls=0;
 const service=createFaceVoiceService({env,transaction:async f=>f(ledger),day:()=>"2026-12-04",
   fetcher:async (_url,opts)=>{calls++;return calls===1?new Response(null,{status:503}):responses(JSON.parse(opts.body));}});
 await assert.rejects(service.get("transient",result("female")),matches("face_voice_provider_unavailable"));
 const returned=await service.get("transient",result("female"));
 assert.equal(returned,await service.get("transient",result("female")));
 assert.equal(calls,2);
});

test("preserve optional exact provider alignment without additional requests, omit altered punctuation or invalid clocks",async()=>{
 const input=result("female",6);let calls=0;
 function alignment(body,alter){
  const characters=[],character_start_times_seconds=[],character_end_times_seconds=[];
  for(const [i,row] of body.inputs.entries()){
   const chars=Array.from(row.text);
   chars.forEach((ch,j)=>{characters.push(ch);character_start_times_seconds.push(i*2+j*.02);character_end_times_seconds.push(i*2+j*.02+.01);});
  }
  if(alter==="punctuation")characters[characters.indexOf(".")]="!";
  if(alter==="clock")character_start_times_seconds[1]=-1;
  return {characters,character_start_times_seconds,character_end_times_seconds};
 }
 for(const alter of [null,"punctuation","clock"]){
  const service=createFaceVoiceService({env,transaction:async f=>f({}),fetcher:async (_url,opts)=>{
   calls++;const body=JSON.parse(opts.body),resp=await responses(body).json();
   return new Response(JSON.stringify({...resp,alignment:alignment(body,alter)}));
  }});
  const one=await service.get("mock-"+alter,input),two=await service.get("mock-"+alter,input);
  assert.strictEqual(one,two);assert.equal(one.clips[0].cues.length,6);
  assert.equal(one.clips[0].cues.every(c=>Array.isArray(c.tokenStarts)),alter===null);
 }
 assert.equal(calls,3);
});
