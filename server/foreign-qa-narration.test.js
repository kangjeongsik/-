import {test} from "node:test";
import assert from "node:assert/strict";
import {reserveBudget,settleBudget} from "./ai-budget.js";
import {admitForeignQa,foreignQaReadingPolicy,foreignQaPolicy,foreignQaScope,foreignQaConfig,foreignQaLocalizer,qaRequest,reserveForeignQaAudio,syntheticForeignInput,translationPayload} from "./foreign-qa-narration.js";
import {planFixedNarration,synthesizeFixedClip} from "./fixed-narration-provider.js";
import {fetchFixedVoicePack} from "../src/foreign-qa-voice-client.js";
import {fixedVoiceProfiles} from "../src/fixed-language-voice.mjs";
const env={FORTUNE_FOREIGN_QA_TOTAL_MICRO_USD:"9500000",FORTUNE_FOREIGN_QA_MAX_RUNS:"45",FORTUNE_FOREIGN_QA_ENDS_AT:"2099-01-01T00:00:00Z",FORTUNE_FOREIGN_QA_NARRATION:"1",FORTUNE_FOREIGN_QA_V4_VERIFIED:"1",FORTUNE_FOREIGN_QA_AUDIO_DAILY_MICRO_USD:"500000",
 FORTUNE_FOREIGN_QA_AUDIO_MAX_MICRO_PER_CHAR:"100",FORTUNE_FOREIGN_QA_AUDIO_MAX_MICRO_PER_CALL:"2000"};
const id="TEST-K1234567890";
test("staff config is opt-in and requires three finite spend limits",()=>{
 assert.equal(foreignQaConfig({}),null);
 for(const k of Object.keys(env))assert.equal(foreignQaConfig({...env,[k]:""}),null,k);
 assert.equal(foreignQaConfig({...env,FORTUNE_FOREIGN_QA_AUDIO_MAX_MICRO_PER_CHAR:"Infinity"}),null);
 assert.equal(foreignQaConfig(env).dailyMicro,500000);
});
test("voice request supports only receipt+locale, rejecting arbitrary content and public orders",()=>{
 assert.deepEqual(qaRequest({orderId:id,locale:"en"}),{orderId:id,locale:"en"});
 for(const body of [{orderId:id,locale:"en",text:"user prose"},{orderId:id,locale:"__proto__"},{orderId:"K1234567890",locale:"en"}])
  assert.equal(qaRequest(body),null);
 assert.throws(()=>syntheticForeignInput("face",{}),/forbidden/);
 const input=syntheticForeignInput("couple",{person:{name:"Someone",birth:"2000-01-01"},relationship:"private",photo:"private"});
 assert.deepEqual(Object.keys(input),["person","partner","relationship"]);
 assert.equal(input.person.name,"");
 assert.equal(input.person.birth,"1990-01-15");
});
test("shared ledger is fail-closed, at most one budget reservation per exact pack",()=>{
 const ledger={}, config=foreignQaConfig(env);
 const job={day:"2026-12-18",key:"a".repeat(64),calls:2,characters:100,config};
 assert.equal(reserveForeignQaAudio(ledger,job),"ok");
 assert.equal(reserveForeignQaAudio(ledger,job),"denied");
 assert.equal(reserveForeignQaAudio(ledger,{...job,key:"c".repeat(64),characters:6500}),"denied");
 assert.equal(ledger.foreignNarration[job.day].used,14000);
});
const sections=[{title:"첫 이야기",body:"잠시 미루고 더 관찰해 보세요."}];
const controls={en:{title:"Your first reading",body:"Pause and take another look."},ja:{title:"最初の鑑定",body:"少し待って、もう一度よく見てください。"},"zh-CN":{title:"初次解读",body:"停一下，再仔细观察。"}};
for(const [locale,copy] of Object.entries(controls)){
 for(const type of ["saju","tarot","annual","premium","couple"]){
  test(type+" "+locale+" server-localized report and exact MP3 manifest",async()=>{
   let count=0;
   const request=foreignQaLocalizer({model:"gpt-6.3-astra",provider:()=>({responses:{create:async body=>{
    count++; assert.equal(body.store,false);assert.ok(!body.input.includes(id));assert.ok(!body.input.includes("1234555555"));
    return {output_text:JSON.stringify({sections:[copy]})};
   }}})});
   const result={id,type,report:{mode:"ai",sections},foreignQaLocale:locale,certificate:{name:"1234555555"}};
   const spec={result,key:"trusted-session",expiresAt:Date.now()+30000,locale};
   const [one,two]=await Promise.all([request(spec),request(spec)]);assert.deepEqual(one,two);assert.equal(count,1);
   const lines=planFixedNarration({result:one,locale});assert.equal(lines.length,1);assert.ok(lines[0].text.includes(copy.body));
   const bytes=Buffer.concat([Buffer.from("ID3"),Buffer.alloc(700)]);
   const data=await synthesizeFixedClip({cue:lines[0],key:"mock-key",fetcher:async(u,o)=>{
    const req=JSON.parse(o.body);
    assert.equal(req.model_id,"eleven_v4");assert.equal(req.inputs[0].voice_id,fixedVoiceProfiles[locale].id);
    return Response.json({voice_segments:[{voice_id:fixedVoiceProfiles[locale].id}],audio_base64:bytes.toString("base64")});
   }});
   assert.deepEqual(data,bytes);
  });
 }
}
test("private strings and incomplete, invalid or mismatched reports are blocked before translation",()=>{
 const result={id,type:"couple",foreignQaLocale:"en",report:{mode:"ai",sections}};
 for(const bad of [{...result,partial:true},{...result,draftVersion:18},{...result,foreignQaLocale:"ja"},
  {...result,report:{mode:"ai",sections:[{title:"A",body:"1992-05-20 010-5555-5555"}]}}])
  assert.throws(()=>translationPayload(bad,"en"),/unavailable|source_blocked/);
});
test("malformed or overlong translations cannot be used for narration",async()=>{
 for(const payload of ['{"sections":[]}',JSON.stringify({sections:[{title:"A",body:"someone@example.test"}]}),JSON.stringify({sections:[{title:"A",body:"a".repeat(161)}]})]){
  const local=foreignQaLocalizer({model:"gpt-6.3-astra",provider:()=>({responses:{create:async()=>({output_text:payload})}})});
  await assert.rejects(local({result:{id,type:"saju",foreignQaLocale:"en",report:{mode:"ai",sections}},locale:"en",key:"server",expiresAt:Date.now()+30000}),/translation_failed/);
 }
});
test("browser fetch uses same-origin receipt POST and rejects a changed caption",async()=>{
 const saved=globalThis.location;
 globalThis.location={origin:"https://test.example"};
 const localized={sections:[controls.en]}, cue={order:0,locale:"en",voice:"Abigail",text:"Your first reading. Pause and take another look.",base64:Buffer.alloc(700).toString("base64")};
 const call={orderId:id,locale:"en",fetcher:async(url,o)=>{
  assert.equal(url.origin,"https://test.example");assert.equal(o.redirect,"error");assert.equal(o.credentials,"same-origin");
  assert.deepEqual(JSON.parse(o.body),{orderId:id,locale:"en"});
  return Response.json({locale:"en",localized,clips:[cue]});
 }};
 try{
  const pack=await fetchFixedVoicePack("/api/rehearsal/foreign-narration",call);
  assert.equal((await pack.load({order:0,locale:"en"})).bytes.byteLength,700);
  await assert.rejects(fetchFixedVoicePack("https://other.example/api/rehearsal/foreign-narration",call),/unavailable/);
  await assert.rejects(fetchFixedVoicePack("/api/rehearsal/foreign-narration",{...call,fetcher:async()=>Response.json({locale:"en",localized,clips:[{...cue,text:"out of sync"}]})}),/unavailable/);
 }finally{globalThis.location=saved;}
});

test("report, translation and voice share a cap across dates and restarts",()=>{
 const config=foreignQaConfig({...env,FORTUNE_FOREIGN_QA_TOTAL_MICRO_USD:"50000"});
 let ledger={};
 const reserve=(id,amount)=>reserveBudget(ledger,{...foreignQaPolicy({id,orderId:id,orderLimit:80000,attemptLimit:1},config),amount});
 reserve("report",30000);reserve("translation",15000);
 const voice={key:"b".repeat(64),calls:1,characters:100,config,day:"2026-12-19"};
 assert.equal(reserveForeignQaAudio(ledger,voice),"denied");
 settleBudget(ledger,"report",17000);ledger=JSON.parse(JSON.stringify(ledger));
 assert.equal(reserveForeignQaAudio(ledger,voice),"ok");
 assert.equal(ledger.scopes[foreignQaScope].used,44000);
 assert.throws(()=>reserve("next",6001),/ai_budget_exceeded/);
 assert.equal(reserveForeignQaAudio(ledger,{...voice,day:"2026-12-20"}),"denied");
});
test("campaign closes on expiry and distinct receipts cannot exceed its run limit",()=>{
 const config=foreignQaConfig({...env,FORTUNE_FOREIGN_QA_MAX_RUNS:"1"});
 const ledger={}, run={id:"rehearsal:"+"e".repeat(64)+":"+id,kind:"tarot",locale:"en",config};
 admitForeignQa(ledger,run);admitForeignQa(ledger,run);
 assert.throws(()=>admitForeignQa(ledger,{...run,locale:"ja"}),/run_mismatch/);
 assert.throws(()=>admitForeignQa(ledger,{...run,id:run.id+"1"}),/ai_budget_exceeded/);
 assert.throws(()=>admitForeignQa(ledger,{...run,now:config.endsAt}),/closed/);
});

test("staff trial has finite defaults with missing product budget and honors lower limits",()=>{
 const config=foreignQaConfig(env), base={orderLimit:null,maxInput:64000,maxOutput:10500,attemptLimit:4};
 const reading=foreignQaReadingPolicy(base,config,"saju");
 assert.equal(reading.orderLimit,1500000);assert.equal(reading.scopeLimit,9500000);
 assert.equal(foreignQaReadingPolicy(base,config,"premium").orderLimit,6000000);
 assert.equal(foreignQaReadingPolicy({...base,orderLimit:700000},config,"tarot").orderLimit,700000);
 assert.equal(foreignQaReadingPolicy(base,{...config,totalMicro:320000},"saju").orderLimit,320000);
 assert.throws(()=>foreignQaReadingPolicy(base,config,"face"),/forbidden/);
 assert.equal(base.orderLimit,null);
});

test("approved supplement uses the same historical scope, fails closed on missing history, and never adds unused prior allocation",()=>{
 const configured={...env,FORTUNE_FOREIGN_QA_APPROVED_SUPPLEMENT:"8758464:9500000"};
 const config=foreignQaConfig(configured);
 assert.equal(config.totalMicro,18258464);
 assert.equal(config.supplementBaseline,8758464);
 assert.equal(config.maxRuns,45);
 for(const invalid of ["","8758464:10000001","9500001:1","0:9500000","1:0","123","1e5:9000000"]){
  assert.equal(foreignQaConfig({...configured,FORTUNE_FOREIGN_QA_APPROVED_SUPPLEMENT:invalid}),null,invalid);
 }
 const run={id:"rehearsal:"+"e".repeat(64)+":"+id,kind:"tarot",locale:"en",config};
 assert.throws(()=>admitForeignQa({},run),/foreign_qa_baseline_mismatch/);
 const ledger={scopes:{[foreignQaScope]:{used:8758464}}};
 admitForeignQa(ledger,run);
 const reserve=(name,amount)=>reserveBudget(ledger,{...foreignQaPolicy({id:name,orderId:name,orderLimit:12000000,attemptLimit:1},config),amount});
 reserve("supplement-fixture",9499999);
 reserve("last-micro",1);
 assert.throws(()=>reserve("out-of-scope",1),/ai_budget_exceeded/);
 assert.equal(ledger.scopes[foreignQaScope].used,18258464);
 assert.equal(Object.keys(ledger.foreignQaRuns).length,1);
});
