import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {once} from "node:events";
import {randomBytes} from "node:crypto";
import {test} from "node:test";
import express from "express";
import {assembleFaceConsultation,faceConsultationOutputLimit,recoverFaceConsultation} from "./face-ai-consultation.js";
import {attachRenderField} from "./render-field.js";
import {createLocalResultCache} from "./report-sharing.js";
import {photoCulture,photoOutputLimit} from "../src/photo-culture.js";
import {facePlaybackForReport,faceDigestForReport} from "../src/face-stage-reading.js";
import {photoStoryPlayback,photoStoryCaptionSchedule,photoStageCue} from "../src/photo-stage-cues.js";

const image="data:image/jpeg;base64,"+Buffer.from([0xff,0xd8,0xff,0xc0,0,8,8,0,64,0,64,1,0xff,0xd9]).toString("base64");
const source={
  forehead:"발제 아래 이마 중앙의 여백이 넓게 열려 있습니다.",
  eyes:"양쪽 눈의 바깥 경계가 안쪽과 비슷한 높이에 놓여 있습니다.",
  nose:"코끝이 둥글고 콧대 아래에서 양옆으로 좁은 곡선이 이어집니다.",
  cheeks:"광대에서 얼굴 옆으로 가는 선이 완만하게 연결됩니다.",
  chin:"턱 끝이 둥글게 닫히고 양옆 윤곽과 자연스럽게 이어집니다."
};
const keys=Object.keys(source);
const directSections=keys.map(key=>({key,visibility:"visible",observation:source[key]}));
const bases=["어제 함께 하던 그림을 아직 끝내지 못했을 때 오늘 꺼내 놓으면 새로운 선 하나가 보일 수 있어요.",
  "상대가 조용한 모습을 보고 무엇을 좋아할지 알겠다고 생각하기보다 재미있던 순간을 먼저 물어보면 어때요?",
  "한꺼번에 여러 약속을 잡기보다 아직 무엇이 즐거웠는지 느낄 수 있는 한 가지를 남겨 두어도 좋겠어요."];
const titles=["오래 두고 꺼내는 기회","같이 볼 때 보이는 다른 쪽","다음에도 돌아올 수 있는 속도"];
const verifiedFixture=()=>({
  headline:"서두르지 않고 남겨 둔 것이 다음에 다시 꺼낼 즐거움이 됩니다.",
  chapters:bases.map((base,i)=>({title:titles[i],
    takeaway:base,practice:"오늘 다 하려 하지 말고 다시 꺼내 하고 싶은 일을 가볍게 한 가지 골라 보세요.",
    scenes:Array.from({length:6},(_,j)=>{
      const k=keys[(i*6+j)%keys.length];
      return {evidence:[{region:k,quote:source[k]}],text:base+" 옛 그림 속 "+(i+1)+"번째 묶음에서 "+(j+1)+"번째 발견을 이어 보면 놓쳤던 장면이 새롭게 보이는 것 같아요."};
    })}))
});

test("verified live narration stays byte-for-byte the generated script with quoted, visible anchors",()=>{
  const draft=verifiedFixture();
  const result=assembleFaceConsultation(draft,directSections,"child");
  assert.ok(result);
  const report={mode:"ai",faceConsultationStatus:"ready",...{consultation:result.plan,faceDigest:result.digest}};
  const plan=facePlaybackForReport(report);
  assert.strictEqual(plan,result.plan);
  assert.deepEqual(plan.scenes.map(scene=>scene.text),draft.chapters.flatMap(chapter=>chapter.scenes.map(scene=>scene.text)));
  assert.deepEqual(photoStageCue("face",plan.scenes[0]).regions,["forehead"]);
  assert.equal(photoStoryCaptionSchedule(photoStoryPlayback("face",plan).scenes,plan.readingTargetMs).reduce((n,v)=>n+v,0),270000);
  assert.equal(faceDigestForReport(report).headline,draft.headline);
  assert.equal(faceDigestForReport(report).cards[1].interpretation,draft.chapters[1].takeaway);
});

test("reject unsupported anchors, invented quotes, age-inappropriate lines, same lines and missing coverage",()=>{
  const checks=[
    d=>{d.chapters[0].scenes[0].evidence[0]={region:"lips",quote:source.forehead};},
    d=>{d.chapters[0].scenes[0].evidence[0].quote="이마에 날카롭게 깎인 모서리가 선명하게 있습니다";},
    d=>{d.chapters[0].scenes[0].text="직장에서 새로운 프로젝트를 이끌며 이사를 준비하세요. 업무에서도 도움이 됩니다.";},
    d=>{d.chapters[0].scenes[0].text=d.chapters[0].scenes[1].text;},
    d=>{for(const c of d.chapters)for(const s of c.scenes)s.evidence=[{region:"nose",quote:source.nose}];}
  ];
  for(const modify of checks){const d=verifiedFixture();modify(d);assert.equal(assembleFaceConsultation(d,directSections,"child"),null);}
  for(const status of ["unavailable",undefined]){
    const report={mode:"ai",faceConsultationStatus:status,sections:directSections};
    assert.equal(facePlaybackForReport(report),null);
    assert.deepEqual(faceDigestForReport(report).cards,[]);
  }
  assert.equal(facePlaybackForReport({mode:"demo",sections:directSections},{sample:true}).version,3);
});

test("limited photos get a shorter grounded script without timing padding",()=>{
  const draft=verifiedFixture(),limited=directSections.slice(0,2),valid=new Set(limited.map(s=>s.key));
  draft.chapters=draft.chapters.slice(0,1);
  draft.chapters[0].scenes=draft.chapters[0].scenes.map((s,i)=>({...s,evidence:[{region:limited[i%2].key,quote:limited[i%2].observation}]}));
  const r=assembleFaceConsultation(draft,limited);
  assert.ok(r);
  assert.equal(r.plan.readingTargetMs,undefined);
  assert.ok(r.plan.scenes.every(s=>s.stageFocus.every(key=>valid.has(key))));
});

test("Render staff path uses one vision request for face and preserves the palm request format",async()=>{
  const app=express();app.use(express.json());
  const env={RENDER:"true",RENDER_EXTERNAL_URL:"https://test.example",FORTUNE_RENDER_FIELD_KEY:randomBytes(32).toString("base64url"),FORTUNE_RENDER_FIELD_DAILY_USD:"1",FORTUNE_FACE_VOICE_ENABLED:"1",ELEVENLABS_API_KEY:"test-only"};
  const seen=[],voiceCalls=[],ledger={},cache=createLocalResultCache();
  const provider={responses:{create:async body=>{
    const face=body.text.format.name==="fortune_face_culture_v2";
    const prompt=body.input[0].content[0].text;
    assert.equal(body.input[0].content.length,2);
    assert.equal(body.store,false);
    assert.doesNotMatch(prompt,/faceExampleStage|앞으로 내 시간을/u);
    assert.equal(body.max_output_tokens,face?faceConsultationOutputLimit:photoOutputLimit);
    assert.equal(Boolean(body.text.format.schema.properties.faceConsultation),false);
    assert.equal(Boolean(body.text.format.schema.properties.faceShapeEvidence),face);
    seen.push(face?"face":"palm");
    const obs=face?source:{life:"엄지 아래쪽을 감싼 주름이 손바닥 중앙을 향해 굽어 있습니다.",head:"손바닥 중앙을 따라 이어지는 주름이 약지 아래로 기웁니다."};
    const chapters=Object.fromEntries(photoCulture[face?"face":"palm"].map(([key])=>[key,{
      visibility:obs[key]?"visible":"limited",observation:obs[key]??"",culture:""
    }]));
    const evidence=JSON.parse(readFileSync(new URL("./face-recovery-fixture.json",import.meta.url),"utf8"));
    if(face&&seen.length===2)evidence.faceShapeEvidence.view="angled";
    if(!face)assert.doesNotMatch(prompt,/faceConsultation|어린이가 듣는다/);
    return {status:"completed",model:"gpt-5.2-2025-12-11",usage:{input_tokens:990,output_tokens:2200,input_tokens_details:{cached_tokens:0}},
      output_text:JSON.stringify(face?evidence:{quality:"partial",hand:"right",chapters,linePoints:{}})};
  }}};
  attachRenderField(app,{env,version:"27.0.0-dev.120",ai:provider,cache,budgetReady:true,assetReady:()=>true,
    vision:()=>({model:"gpt-5.2",maxImageTokens:1081,rates:[1.75,14,.175]}),day:()=>"2026-12-04",budget:async work=>work(ledger),
    voiceFetch:async (_url,opts)=>{
      const body=JSON.parse(opts.body);voiceCalls.push(body);
      return new Response(JSON.stringify({
        audio_base64:Buffer.from([73,68,51,4,0,0,0,0,0,0,255,251,0,0]).toString("base64"),
        voice_segments:body.inputs.map((item,i)=>({voice_id:item.voice_id,dialogue_input_index:i,
          start_time_seconds:i*2,end_time_seconds:i*2+1.8}))
      }));
    }});
  const server=app.listen(0,"127.0.0.1");await once(server,"listening");
  const base="http://127.0.0.1:"+server.address().port+"/api/render-field";
  try{
    let token;
    const post=(route,data)=>fetch(base+route,{method:"POST",headers:{"content-type":"application/json",
      origin:env.RENDER_EXTERNAL_URL,"sec-fetch-site":"same-origin","x-fortune-photo-consent":"manual",...(token?{cookie:token}:{})},
      body:JSON.stringify(data)});
    const login=await post("/session",{key:env.FORTUNE_RENDER_FIELD_KEY});
    assert.equal(login.status,200);token=login.headers.get("set-cookie").split(";")[0];
    const input={image,consent:true,faceAudience:"child",faceAdvisorId:"female"};
    const face={kind:"face",orderId:"TEST-K202612041001",input};
    const load=async request=>{const r=await post("/report",request);assert.equal(r.status,200);return r.json();};
    const result=await load(face);
    assert.equal(result.report.faceConsultationStatus,"ready");
    assert.equal(result.report.faceNarrationFlavor,"source-first");
    assert.ok(result.report.consultation.scenes.length>=6);
    assert.doesNotMatch(JSON.stringify(result.report.consultation),/월급|재테크|결혼 준비/);
    assert.deepEqual(cache.get(result.viewToken).report.faceDigest,result.report.faceDigest);
    assert.doesNotMatch(JSON.stringify(cache.get(result.viewToken)),/data:image|faceAudience|sessionFacePortrait/);
    assert.equal((await load(face)).viewToken,result.viewToken);
    assert.equal(seen.length,1);
    assert.equal(result.report.faceAdvisorId,"female");
    const spoken={orderId:face.orderId,voiceId:"an-unapproved-id",text:"attacker-selected text"};
    const validVoice=await post("/face-voice",spoken);
    assert.equal(validVoice.status,200);
    assert.equal((await validVoice.json()).advisor,"female");
    const firstVoiceCallCount=voiceCalls.length;
    assert.ok(firstVoiceCallCount>0&&firstVoiceCallCount<=2);
    assert.equal((await post("/face-voice",spoken)).status,200);
    assert.equal(voiceCalls.length,firstVoiceCallCount);
    const utterances=voiceCalls.flatMap(call=>call.inputs);
    assert.equal(utterances.length,result.report.consultation.scenes.length);
    assert.ok(utterances.every((item,i)=>item.voice_id==="7oLyBHyhxAjrctX6ZQlw"&&item.text===result.report.consultation.scenes[i].text));
    const secondLogin=await post("/session",{key:env.FORTUNE_RENDER_FIELD_KEY});
    const firstToken=token;token=secondLogin.headers.get("set-cookie").split(";")[0];
    assert.equal((await post("/face-voice",spoken)).status,404);
    token=firstToken;
    const rejected=await post("/report",{...face,orderId:"TEST-K202612041002"});
    assert.equal(rejected.status,422);
    assert.deepEqual(await rejected.json(),{code:"photo_retake",retakeHint:"look_forward"});
    assert.equal(voiceCalls.length,firstVoiceCallCount);
    const palm=await load({kind:"palm",orderId:"TEST-K202612041003",input:{image,consent:true,hand:"right"}});
    assert.equal(palm.report.faceConsultationStatus,undefined);
    assert.equal((await post("/face-voice",{orderId:palm.id})).status,404);
    const later=await load({...face,orderId:"TEST-K202612041004",input:{...input,faceAudience:"adult",faceExampleStage:"later"}});
    assert.match(later.report.consultation.scenes.slice(0,3).map(s=>s.text).join(" "),/앞으로 내 시간을 어디에/u);
    assert.doesNotMatch(JSON.stringify(cache.get(later.viewToken)),/data:image|faceExampleStage|faceAudience/u);
    assert.deepEqual(seen,["face","face","palm","face"]);
  }finally{server.close();}
});

test("a bad line is dropped without discarding the other verified scenes or generating a voice",()=>{
  const draft=verifiedFixture();
  draft.chapters[0].scenes[0].evidence[0].quote="사진에 없었던 문장입니다.";
  draft.chapters[0].scenes[1].text="직장에서 새로운 프로젝트를 이끌며 이사를 준비하세요. 업무에서도 도움이 됩니다.";
  assert.equal(assembleFaceConsultation(draft,directSections,"teen"),null);
  const {status,plan}=recoverFaceConsultation(draft,directSections,"teen");
  assert.equal(status,"shortened");
  assert.equal(plan.scenes.length,16);
  assert.doesNotMatch(JSON.stringify(plan),/직장|프로젝트|사진에 없었던/);
  assert.deepEqual(plan.scenes[0].stageFocus,["nose"]);
  assert.equal(plan.readingTargetMs,undefined);
});
test("when the script is unusable, this photo's validated observations stage before the report",()=>{
  const {status,plan}=recoverFaceConsultation({chapters:[]},[
    ...directSections,
    {key:"brows",visibility:"limited",observation:"사진에 실제 확인되지 않은 부분입니다."},
    {key:"eyes",visibility:"visible",observation:"사진 속 사람의 나이는 스무 살 정도입니다."},
  ],"neutral");
  assert.equal(status,"observations");
  assert.deepEqual(plan.scenes.map(s=>s.anchor),["forehead","eyes","nose","cheeks","chin"]);
  assert.ok(plan.scenes.every(s=>s.text===source[s.anchor]));
  assert.strictEqual(facePlaybackForReport({mode:"ai",faceConsultationStatus:status,consultation:plan}),plan);
  assert.equal(recoverFaceConsultation({},[{key:"chin",visibility:"limited",observation:source.chin}]),null);
});

test("18 verified scenes with repeated openings stay playable and warn with counts only",async t=>{
 const {warnRepetition}=await import("./reading-repetition.js");
 const draft=verifiedFixture(),before=structuredClone(draft);
 const verified=assembleFaceConsultation(draft,directSections,"adult");
 assert.equal(verified.plan.scenes.length,18);
 const warn=t.mock.method(console,"warn",()=>{});
 warnRepetition("face",verified.plan.scenes.map(s=>s.text));
 assert.deepEqual(warn.mock.calls.map(c=>c.arguments),[["[reading repetition]","face",{body:0,sentence:15,opening:15}]]);
 assert.deepEqual(draft,before);
 assert.deepEqual(verified.plan.scenes.map(s=>s.text),draft.chapters.flatMap(ch=>ch.scenes.map(s=>s.text)));
});
