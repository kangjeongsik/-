import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {synthesizeBomisori,createBomisoriVoice,bomisoriAllowedScripts} from "./bomisori-voice.js";
import {recordProviderVoice,estimateBomiVoice,publicVoiceRates} from "./hq-cost-fx.mjs";
import {alignedCharPosition} from "../src/bomisori-alignment.js";

const mp3=readFileSync(new URL("../public/fortune-voice/bomisori/tarot-live-opening-v1.mp3",import.meta.url));
// Unicode escapes ensure a synthetic Korean text, dates, amounts, and punctuation.
const text="\u0054\u0065\u0073\u0074 \uD55C\uAE00, 12\uC6D4 31\uC77C 10,000\uC6D0.";
const voiceId="7oLyBHyhxAjrctX6ZQlw";
const hash=t=>createHash("sha256").update(t,"utf8").digest("hex");
const alignmentFor=t=>{const characters=Array.from(t);return {characters,character_start_times_seconds:characters.map((_,i)=>i*.1),character_end_times_seconds:characters.map((_,i)=>(i+1)*.1)};};
const response=(o={},headers={})=>Response.json({audio_base64:mp3.toString("base64"),alignment:alignmentFor(text),...o},{headers});
const fakeKey="fake-test-only-noncredential";
const result={type:"tarot",report:{mode:"ai",overview:{hook:text},sections:[{key:"summary",title:"Test",body:text}]}};
const cue=hash(text),expiry=()=>Date.now()+60000;
const input={key:fakeKey,text,model:"eleven_v4_turbo",includeAlignment:true,includeProviderEvidence:true};

test("Turbo exact single voice timestamp endpoint, source text, format, locale, evidence",async()=>{
 let calls=0;
 const actual=await synthesizeBomisori({...input,fetcher:async(url,o)=>{
   calls++;const u=new URL(url);assert.equal(u.origin,"https://api.elevenlabs.io");
   assert.equal(u.pathname,"/v1/text-to-speech/"+voiceId+"/with-timestamps");
   assert.equal(u.searchParams.get("output_format"),"mp3_22050_32");
   assert.equal(o.method,"POST");assert.equal(o.redirect,"error");assert.ok(o.signal instanceof AbortSignal);
   assert.equal(o.headers["xi-api-key"],fakeKey);
   assert.deepEqual(JSON.parse(o.body),{model_id:"eleven_v4_turbo",language_code:"ko",text});
   return response({},{ "character-cost":"35","request-id":"synthetic-id-1" });
 }});
 assert.equal(calls,1);assert.deepEqual(actual.bytes,mp3);
 assert.deepEqual(actual.timing,{starts:alignmentFor(text).character_start_times_seconds,ends:alignmentFor(text).character_end_times_seconds});
 assert.equal(alignedCharPosition(actual.timing,Array.from(text).length,.15,actual.timing.ends.at(-1)),1);
 assert.deepEqual(actual.providerEvidence,{providerCharacterCost:35,providerRequestId:"synthetic-id-1"});
});

test("bad alignment never maps normalized text; retain original audio; invalid voice or audio rejected",async()=>{
 const bad=await synthesizeBomisori({...input,fetcher:async()=>response({alignment:alignmentFor(text.replace("12","13")),normalized_alignment:alignmentFor(text)})});
 assert.deepEqual(bad.bytes,mp3);assert.equal(bad.timing,null);
 const badTimes=await synthesizeBomisori({...input,fetcher:async()=>response({alignment:{...alignmentFor(text),character_end_times_seconds:[-1]}})});
 assert.equal(badTimes.timing,null);
 for(const invalid of [{voice_id:"wrong"},{voice_segments:[{voice_id:"wrong"}]},{voice_segments:{}},{audio_base64:"bad!"},{audio_base64:Buffer.alloc(600).toString("base64")},{audio_base64:Buffer.concat([Buffer.from("ID3"),Buffer.alloc(600)]).toString("base64")},{audio_base64:Buffer.concat([Buffer.from([255,251,144,192]),Buffer.alloc(600)]).toString("base64")}])
   await assert.rejects(synthesizeBomisori({...input,fetcher:async()=>response(invalid)}),{code:"bomisori_invalid_audio"});
 const evidence=await synthesizeBomisori({...input,fetcher:async()=>response({},{"character-cost":"1e99","request-id":"unsafe value"})});
 assert.deepEqual(evidence.providerEvidence,{});
 for(const [raw,expected] of [["123",123],["12.5",12.5],["ddd",undefined],["1x5",undefined],["-1",undefined]]){
   const out=await synthesizeBomisori({...input,fetcher:async()=>response({},{"character-cost":raw})});
   assert.equal(out.providerEvidence.providerCharacterCost,expected,raw);
 }
 let called=false;await assert.rejects(synthesizeBomisori({...input,model:"bad",fetcher:async()=>{called=true;}}),{code:"bomisori_unknown_model"});assert.equal(called,false);
});

test("explicit Turbo and default rollback use same voice, one reservation; no duplicate provider/audio audit",async()=>{
 for(const [configured,expected] of [[undefined,"eleven_v4"],["","eleven_v4"],["eleven_v4","eleven_v4"],["eleven_v4_tubro","eleven_v4"],["eleven_v4_turbo","eleven_v4_turbo"]]){
   const ledger={},events=[],calls=[];
   const env={ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_PAID_VOICE:"1",...(configured===undefined?{}:{FORTUNE_BOMISORI_MODEL:configured})};
   const make=()=>createBomisoriVoice({scope:"production",env,transaction:async fn=>fn(ledger),synthesize:async p=>{calls.push(p);return {bytes:mp3,timing:null,providerEvidence:{providerCharacterCost:35,providerRequestId:"synthetic-id-2"}};},onProviderAudio:(id,voice)=>events.push([id,voice])});
   const service=make();assert.ok(bomisoriAllowedScripts(result,{commercialPaid:true}).has(cue));
   const [a,b]=await Promise.all([service.get("test",result,cue,expiry(),{commercialPaid:true}),service.get("test",result,cue,expiry(),{commercialPaid:true,withTiming:true})]);
   assert.deepEqual(a,mp3);assert.deepEqual(b,{bytes:mp3,timing:null});await service.get("test",result,cue,expiry(),{commercialPaid:true});await Promise.resolve();
   assert.equal(calls.length,1);assert.equal(calls[0].model,expected);assert.equal(events.length,1);
   assert.deepEqual(events[0],[ "test",{scene:cue,characters:Array.from(text).length,provider:"ElevenLabs",model:expected,providerCharacterCost:35,providerRequestId:"synthetic-id-2"} ]);
   await assert.rejects(make().get("test",result,cue,expiry(),{commercialPaid:true}),{code:"bomisori_already_requested"});
   assert.equal(calls.length,1);
 }
});

test("charged-uncertain errors do not retry the same scene; unsupported request opens later-only v4 fallback",async()=>{
 const ledger={},models=[],events=[];
 const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},transaction:async fn=>fn(ledger),synthesize:async ({model})=>{
   models.push(model);
   if(models.length===1)throw Object.assign(Error("unsupported"),{code:"bomisori_provider_422"});
   return mp3;
 },onProviderAudio:(id,v)=>events.push([id,v])});
 await assert.rejects(service.get("one",result,cue,expiry()),{code:"bomisori_provider_422"});
 await assert.rejects(service.get("one",result,cue,expiry()),{code:"bomisori_already_requested"});
 assert.deepEqual(models,["eleven_v4_turbo"]);assert.equal(events.length,0);
 assert.deepEqual(await service.get("two",result,cue,expiry()),mp3);await Promise.resolve();
 assert.deepEqual(models,["eleven_v4_turbo","eleven_v4"]);assert.equal(events[0][1].model,"eleven_v4");
 let timeoutCalls=0;const timed=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},transaction:async fn=>fn({}),synthesize:async()=>{timeoutCalls++;throw new DOMException("timeout","TimeoutError");},onProviderAudio:()=>assert.fail("failed request not confirmed")});
 await assert.rejects(timed.get("timeout",result,cue,expiry()),{name:"TimeoutError"});assert.equal(timeoutCalls,1);
});

test("mixed old/new model ledger uses immutable per-model estimates, separates provider header evidence",()=>{
 const row={bomiVoiceScenes:[{provider:"ElevenLabs",model:"eleven_v4",scene:hash("old"),characters:177,status:"provider_audio",unitMicroUsd:80}]};
 const voice={provider:"ElevenLabs",model:"eleven_v4_turbo",scene:hash("new"),characters:351,providerCharacterCost:70,providerRequestId:"trial-opaque-1"};
 assert.equal(recordProviderVoice(row,voice),true);assert.equal(recordProviderVoice(row,voice),false);
 assert.equal(row.bomiVoiceScenes[0].unitMicroUsd,80);assert.equal(row.bomiVoiceScenes[1].unitMicroUsd,40);
 assert.equal(row.bomiVoiceScenes[1].providerCharacterCost,70);assert.equal(row.bomiVoiceScenes[1].providerRequestId,"trial-opaque-1");
 assert.equal(estimateBomiVoice(row.bomiVoiceScenes,1500).microUsd,177*80+351*40);
 assert.equal(estimateBomiVoice(row.bomiVoiceScenes,1500).providerBilledKrw,null);
 assert.equal(estimateBomiVoice(row.bomiVoiceScenes,null).knownKrw,null);
 const older=[{...row.bomiVoiceScenes[0],unitMicroUsd:120}];
 assert.equal(estimateBomiVoice(older,1500).microUsd,177*120);
 assert.equal(estimateBomiVoice([{...voice,status:"provider_audio",unitMicroUsd:undefined}],1500).microUsd,351*40);
 assert.equal(recordProviderVoice(row,{...voice,scene:hash("bad"),model:"__proto__"}),false);
 assert.equal(recordProviderVoice(row,{...voice,scene:hash("bad-evidence"),providerCharacterCost:-1,providerRequestId:"api key unsafe value"}),true);
 assert.equal(row.bomiVoiceScenes.at(-1).providerCharacterCost,undefined);assert.equal(row.bomiVoiceScenes.at(-1).providerRequestId,undefined);
 assert.equal(publicVoiceRates.eleven_v4_turbo.microUsdPerCharacter,40);
 Object.freeze(row.bomiVoiceScenes[0]);Object.freeze(row.bomiVoiceScenes);
 assert.equal(estimateBomiVoice(row.bomiVoiceScenes,1500).unknown,0);
});

test("existing fixed opening unchanged; old v4 receipt not revalued; missing dynamic scene gets exactly one Turbo request",async()=>{
 const existing=readFileSync(new URL("../public/fortune-voice/bomisori/tarot-live-opening-v1.mp3",import.meta.url));
 assert.equal(existing.length,262103);
 assert.equal(createHash("sha256").update(existing).digest("hex"),"a1b4bb85eef793081ab99f48a8972daafc6f8e081934de844782bd632e964deb");
 const previous={scene:hash("old previously recorded scene"),characters:177,provider:"ElevenLabs",model:"eleven_v4",status:"provider_audio",unitMicroUsd:80};
 const row={bomiVoiceScenes:[previous]},ledger={};let requests=0;
 const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},transaction:async fn=>fn(ledger),synthesize:async({model})=>{
   requests++; assert.equal(model,"eleven_v4_turbo");return {bytes:mp3,timing:null,providerEvidence:{providerCharacterCost:35,providerRequestId:"missing-dynamic-1"}};
 },onProviderAudio:(_,data)=>recordProviderVoice(row,data)});
 // The client uses the unchanged static opening URL outside this server service.
 assert.equal(requests,0);const audio=await service.get("new-receipt",result,cue,expiry(),{withTiming:true});
 assert.deepEqual(audio,{bytes:mp3,timing:null});
 await service.get("new-receipt",result,cue,expiry(),{withTiming:true});await Promise.resolve();
 assert.equal(requests,1);assert.equal(row.bomiVoiceScenes.length,2);assert.deepEqual(row.bomiVoiceScenes[0],previous);
 assert.equal(row.bomiVoiceScenes[1].unitMicroUsd,40);
 assert.equal(estimateBomiVoice(row.bomiVoiceScenes,1500).microUsd,177*80+Array.from(text).length*40);
});

test("authenticated foreign-qa result cannot inherit Korean Turbo; Korean result still uses Turbo",async()=>{
 const ledger={},models=[];
 const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},transaction:async fn=>fn(ledger),synthesize:async p=>{models.push(p.model);return mp3;}});
 for(const locale of ["en","ja","zh-CN","unexpected"]){
  const foreign={...result,foreignQaLocale:locale};
  assert.ok(bomisoriAllowedScripts(foreign).has(cue));
  assert.deepEqual(await service.get("foreign-"+locale,foreign,cue,expiry()),mp3);
 }
 assert.deepEqual(await service.get("korean",result,cue,expiry()),mp3);
  // Partial results are stored and later used by the same authorized voice API.
 const server=readFileSync(new URL("./server.js",import.meta.url),"utf8");
 assert.match(server,/const chapter=\{\.\.\.context,\.\.\.\(scopedLocale\?\{foreignQaLocale:scopedLocale\}:\{\}\)/u);
 assert.match(server,/annualVoiceDrafts\.set\(id,\{result:chapter,/u);
 for(const type of ["annual","premium"]){
   const chapter={...result,type,partial:true,foreignQaLocale:"en"};
   assert.ok(bomisoriAllowedScripts(chapter).has(cue));
   assert.deepEqual(await service.get("foreign-partial-"+type,chapter,cue,expiry()),mp3);
 }
 assert.deepEqual(models,["eleven_v4","eleven_v4","eleven_v4","eleven_v4","eleven_v4_turbo","eleven_v4","eleven_v4"]);
});
test("403 permission circuit retains next-scene-only original endpoint; even injected local fallback never repeats paid fetch",async()=>{
 for(const kind of ["tarot","saju"]){
   const ledger={},urls=[],events=[];let localFallbackCalls=0;
   const service=createBomisoriVoice({scope:"rehearsal",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},transaction:async fn=>fn(ledger),
     synthesize:params=>synthesizeBomisori({...params,fetcher:async(url)=>{urls.push(url);return urls.length===1?new Response("denied",{status:403}):response({alignment:alignmentFor(params.text)});}}),
     fallbackVoice:async()=>{localFallbackCalls++;return mp3;},onProviderAudio:(id,v)=>events.push([id,v])});
   const advice="Test different advice.",nextCue=hash(advice); const r={...result,type:kind,report:{...result.report,sections:[...result.report.sections,{key:"advice",title:"Advice",body:advice}]}}; assert.ok(bomisoriAllowedScripts(r).has(cue)); assert.ok(bomisoriAllowedScripts(r).has(nextCue));
   if(kind==="tarot"){
    await assert.rejects(service.get("first",r,cue,expiry()),{code:"bomisori_provider_403"});
    await assert.rejects(service.get("first",r,cue,expiry()),{code:"bomisori_already_requested"});
   }else{
    assert.deepEqual(await service.get("first",r,cue,expiry()),mp3);
    assert.deepEqual(await service.get("first",r,cue,expiry()),mp3);
   }
   assert.equal(urls.length,1);assert.equal(events.length,0);assert.equal(localFallbackCalls,kind==="saju"?1:0);
   assert.deepEqual(await service.get("first",r,nextCue,expiry()),mp3);await Promise.resolve();
   assert.equal(urls.length,2);assert.match(urls[0],/\/text-to-speech\//u);assert.match(urls[1],/\/text-to-dialogue\//u);
   assert.equal(events.length,1);assert.equal(events[0][1].model,"eleven_v4");
 }
});
test("production-shaped no-fallback caller: 403 only flips later scene, other auth/rate/transient/timeout errors never do",async()=>{
 const advice="Test different advice.",nextCue=hash(advice);
 const r={...result,report:{...result.report,sections:[...result.report.sections,{key:"advice",title:"Advice",body:advice}]}};
 const opts={commercialPaid:true,withTiming:true};assert.ok(bomisoriAllowedScripts(r,{commercialPaid:true}).has(nextCue));
 for(const status of [403,401,429,500,"timeout"]){
   const urls=[],events=[],ledger={};let unblock;
   const gate=new Promise(resolve=>{unblock=resolve;});
   const service=createBomisoriVoice({scope:"production",env:{ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_PAID_VOICE:"1",FORTUNE_BOMISORI_MODEL:"eleven_v4_turbo"},
     transaction:async fn=>fn(ledger),onProviderAudio:(id,v)=>events.push([id,v]),
     synthesize:params=>synthesizeBomisori({...params,fetcher:async(url)=>{
       urls.push(url);if(urls.length===1){await gate;if(status==="timeout")throw new DOMException("timeout","TimeoutError");return new Response("mock",{status});}
       return response({alignment:alignmentFor(params.text)});
     }})});
   const attempts=[service.get("receipt",r,cue,expiry(),opts),service.get("receipt",r,cue,expiry(),opts),service.get("receipt",r,cue,expiry(),opts)];
   const settled=Promise.allSettled(attempts);unblock();
   for(const attempt of await settled){assert.equal(attempt.status,"rejected");assert.equal(status==="timeout"?attempt.reason.name:attempt.reason.code,status==="timeout"?"TimeoutError":"bomisori_provider_"+status);}
   assert.equal(urls.length,1,status); assert.equal(events.length,0);
   await assert.rejects(service.get("receipt",r,cue,expiry(),opts),{code:"bomisori_already_requested"});
   const next=await service.get("receipt",r,nextCue,expiry(),opts);assert.deepEqual(next.bytes,mp3);assert.ok(next.timing);await Promise.resolve();
   assert.equal(urls.length,2);assert.match(urls[0],/\/text-to-speech\//u);
   assert.match(urls[1],status===403?/\/text-to-dialogue\//u:/\/text-to-speech\//u);
   assert.equal(events.length,1);assert.equal(events[0][1].model,status===403?"eleven_v4":"eleven_v4_turbo");
 }
});

test("production tarot env spread inherits exact Turbo opt-in and retains disabled sale gate",async()=>{
 const server=readFileSync(new URL("./server.js",import.meta.url),"utf8");
 assert.match(server,/const tarotPaidBomisori=createBomisoriVoice\(\{scope:"production",env:\{\.\.\.process\.env,FORTUNE_BOMISORI_PAID_VOICE:process\.env\.FORTUNE_TAROT_LIVE_VOICE==="0"\?"0":"1"\}/u);
 for(const [model,gate,expected] of [[undefined,undefined,"eleven_v4"],["eleven_v4_turbo",undefined,"eleven_v4_turbo"],["eleven_v4_turbo","0",null]]){
   const processEnv={ELEVENLABS_API_KEY:fakeKey,FORTUNE_BOMISORI_MODEL:model,FORTUNE_TAROT_LIVE_VOICE:gate},calls=[],ledger={};
   const env={...processEnv,FORTUNE_BOMISORI_PAID_VOICE:processEnv.FORTUNE_TAROT_LIVE_VOICE==="0"?"0":"1"};
   const service=createBomisoriVoice({scope:"production",env,transaction:async fn=>fn(ledger),synthesize:async p=>{calls.push(p.model);return mp3;}});
   if(expected===null){assert.equal(service.enabled,false);await assert.rejects(service.get("disabled",result,cue,expiry(),{commercialPaid:true}),{code:"bomisori_disabled"});assert.equal(calls.length,0);}
   else {assert.equal(service.enabled,true);assert.deepEqual(await service.get("enabled",result,cue,expiry(),{commercialPaid:true}),mp3);assert.deepEqual(calls,[expected]);}
 }
});

test("Turbo damaged ID3 size/version and truncated or corrupt second MPEG frame rejected before provider completion",async()=>{
 const tagged=Buffer.from(mp3);const start=10+((tagged[6]<<21)|(tagged[7]<<14)|(tagged[8]<<7)|tagged[9]);
 assert.equal(tagged.subarray(0,3).toString(),"ID3");assert.equal(start,44);
 // Known static opening uses a 128 kbit/s MPEG 1 Layer III first frame at 44.1 kHz.
 assert.equal(tagged.subarray(start,start+4).toString("hex"),"fffb90c0");const second=start+417;
 const wrongVersion=Buffer.from(tagged);wrongVersion[3]=255;
 const badSynchsafe=Buffer.from(tagged);badSynchsafe[6]=128;
 const oversized=Buffer.from(tagged);oversized[6]=127;
 const badSecond=Buffer.from(tagged);badSecond[second]=0;
 const brokenSecond=tagged.subarray(0,Math.max(512,second+4));
 for(const bytes of [wrongVersion,badSynchsafe,oversized,badSecond,brokenSecond]){
   await assert.rejects(synthesizeBomisori({...input,fetcher:async()=>response({audio_base64:bytes.toString("base64")})}),{code:"bomisori_invalid_audio"});
 }
 const valid=await synthesizeBomisori({...input,fetcher:async()=>response()});assert.deepEqual(valid.bytes,tagged);
});