import {test} from "node:test";
import assert from "node:assert/strict";
import {fixedVoiceProfiles,prepareFixedVoice,createFixedVoicePlayback} from "../src/fixed-language-voice.mjs";
import {groupFixedCues,verifyFixedBatch,synthesizeFixedBatch} from "./fixed-narration-batch.js";
import {createFixedVoicePackService} from "./fixed-narration-service.js";

const text={en:["Pause and look again.","You can start over."],ja:["少し待って、もう一度見てください。","ここから始められます。"],"zh-CN":["停一下，再仔细看看。","你可以重新开始。"]};
const cues=(locale,lines=text[locale])=>lines.map((text,order)=>({text,order,locale,voice:fixedVoiceProfiles[locale].name}));
const fakeAudio=Buffer.concat([Buffer.from("ID3"),Buffer.alloc(1000)]);
function fixture(rows){
 const characters=[],start=[],end=[],voice_segments=[];
 for(let i=0;i<rows.length;i++){
  if(i){characters.push(" ");start.push(i+.0);end.push(i+.01);}
  const letters=Array.from(rows[i].text),begin=characters.length;
  for(let j=0;j<letters.length;j++){
   characters.push(letters[j]);start.push(i+.075+j*.70/letters.length);end.push(i+.075+(j+1)*.70/letters.length);
  }
  voice_segments.push({voice_id:fixedVoiceProfiles[rows[i].locale].id,dialogue_input_index:i,
   start_time_seconds:i+.05,end_time_seconds:i+.9,character_start_index:begin,character_end_index:characters.length});
 }
 return {audio_base64:fakeAudio.toString("base64"),voice_segments,alignment:{
  characters,character_start_times_seconds:start,character_end_times_seconds:end}};
}
for(const locale of Object.keys(text)){
 test(locale+" exact v4 batch makes one request and validates every segment",async()=>{
  const rows=cues(locale);let n=0;
  const output=await synthesizeFixedBatch({cues:rows,key:"test",fetcher:async(url,opt)=>{
   n++;assert.equal(opt.redirect,"error");assert.equal(new URL(url).hostname,"api.elevenlabs.io");
   assert.deepEqual(JSON.parse(opt.body),{model_id:"eleven_v4",language_code:fixedVoiceProfiles[locale].languageCode,
     inputs:rows.map(x=>({text:x.text,voice_id:fixedVoiceProfiles[locale].id}))});
   return Response.json(fixture(rows));
  }});
  assert.equal(n,1);assert.deepEqual(output.audio,fakeAudio);
  assert.deepEqual(output.cues.map(x=>x.text),text[locale]);assert.equal(output.cues[1].alignedOnset,1.075);
 });
}
test("merged same-voice segments, omissions, timing overlaps and inserted words fail closed",()=>{
 const rows=cues("en");
 const mutate=[
  x=>x.voice_segments.pop(),
  x=>x.voice_segments[1].dialogue_input_index=0,
  x=>x.voice_segments[1].voice_id="different",
  x=>x.voice_segments[1].start_time_seconds=.7,
  x=>x.voice_segments[1].character_start_index-=2,
  x=>x.alignment.characters[2]="Z",
  x=>x.alignment.character_start_times_seconds[2]=170,
  x=>x.alignment.characters.push("X"),
  x=>x.audio_base64="QUFB"
 ];
 for(const m of mutate){const x=fixture(rows);m(x);assert.throws(()=>verifyFixedBatch(x,rows),/voice_batch/);}
});
test("long 40-cue example groups 1,800 units without changing any cue; rejects oversize, private labels or 41 lines",()=>{
 const rows=cues("en",Array.from({length:40},()=>("Be patient and gently review. ".repeat(5)).trim()));
 const groups=groupFixedCues(rows);
 assert.deepEqual(groups.flat(),rows);
 assert.equal(groups.length,4);
 assert(groups.every(g=>g.length<=10&&g.reduce((n,x)=>n+x.text.length,0)<=1800));
 assert.throws(()=>groupFixedCues([...rows,{...rows[0],order:40}]),/voice_batch_invalid/);
 assert.throws(()=>groupFixedCues(cues("en",["mail me at test@example.test"])),/voice_batch_invalid/);
 assert.throws(()=>groupFixedCues(cues("en",Array.from({length:40},()=>("x".repeat(240))))),/voice_batch_invalid/);
});
test("only authenticated pack gets one conservative batch reservation before any provider call",async()=>{
 let events=[];
 const localized={sections:[{title:"One",body:"Take time."},{title:"Two",body:"Look again."}]};
 const result={id:"test",type:"saju",foreignQaLocale:"en",reportLocale:"en",localized,report:{mode:"ai"}};
 const service=createFixedVoicePackService({now:()=>1,authorizeResult:async q=>
  q.request==="yes"?{result,ownerLocale:"en",expiresAt:2,privateTerms:[]}:null,
  reservePack:async p=>{events.push("reserve:"+p.calls+":"+p.characters);return "ok";},
  provider:()=>assert.fail("legacy provider may not be used"),
  batchProvider:async rows=>{events.push("batch:"+rows.length);return verifyFixedBatch(fixture(rows),rows);}
 });
 await assert.rejects(service.get({request:"other",locale:"en",orderId:"test"}),/authorized/);
 assert.deepEqual(events,[]);
 const a={request:"yes",locale:"en",orderId:"test"};
 const [left,right]=await Promise.all([service.get(a),service.get(a)]);
 assert.deepEqual(left,right);assert.equal(left.length,1);
 assert.deepEqual(events,["reserve:1:31","batch:2"]);
});
function audioContext(){
 let listeners={},starts=[],frames=[],clock=0,decodes=0;
 return {get decodes(){return decodes;},starts,frames,setTime(v){clock=v;},currentTime:0,state:"running",
  getOutputTimestamp:()=>({contextTime:clock,performanceTime:1}),
  decodeAudioData:async()=>{decodes++;const samples=new Float32Array(2200);samples.fill(.2,180,890);samples.fill(.2,1180,1890);return {duration:2.2,sampleRate:1000,getChannelData:()=>samples};},
  createBufferSource:()=>({connect(){},start(...args){starts.push(args);},stop(){},disconnect(){}}),
  addEventListener:(event,fn)=>{listeners[event]=fn;},removeEventListener:event=>{delete listeners[event];}};
}
const asBundle=rows=>{const answer=verifyFixedBatch(fixture(rows),rows);return {bytes:Uint8Array.from(answer.audio).buffer,cues:answer.cues};};
test("one uninterrupted source per batch; exact caption waits for audible output and retains timed gaps",async()=>{
 const rows=cues("en"),context=audioContext(),load=()=>assert.fail("single path");
 load.batches=async()=>[asBundle(rows)];
 const clips=await prepareFixedVoice({sections:rows,context,load,locale:"en"});
 assert.equal(context.decodes,1);
 let seen=[],done=0,failed=0,next;
 const player=createFixedVoicePlayback({context,clips,frame:fn=>{next=fn;return 1;},cancelFrame:()=>{},onCaption:c=>seen.push(c?.order??null),onDone:()=>done++,onFault:()=>failed++});
 assert.equal(player.start(),true);assert.deepEqual(context.starts,[[.12]]);
 for(const time of [.19,.295,.33,1.04,1.19,1.31,2.05,2.33]){context.setTime(time);next();}
 assert.deepEqual(seen,[0,null,1,null,null]);assert.equal(done,1);assert.equal(failed,0);
});
test("client rejects uncovered, mislabeled or silent cue before any source is scheduled",async()=>{
 const rows=cues("en");
 for(const fault of ["drop","text","silent","overflow"]){
  const context=audioContext(),load=()=>{};
  load.batches=async()=>{
   const b=asBundle(rows);
   if(fault==="drop")b.cues.pop();
   if(fault==="text")b.cues[1].text="else";
   if(fault==="silent"){b.cues[1].start=1.2;b.cues[1].alignedOnset=1.91;b.cues[1].end=2.05;}
   if(fault==="overflow")b.cues[1].end=2.4;
   return [b];
  };
  await assert.rejects(prepareFixedVoice({sections:rows,context,load,locale:"en"}),/voice_batch_invalid|silent_voice/);
  assert.equal(context.starts.length,0);
 }
});

test("second batch may finish before the first but no source starts until all decodes validate",async()=>{
 const rows=cues("en",[...text.en,...text.en]),context=audioContext(),make=asBundle,load=()=>{};
 const pending=[];
 const decode=context.decodeAudioData;
 context.decodeAudioData=()=>new Promise(resolve=>pending.push(()=>resolve(decode())));
 load.batches=async()=>[make(rows.slice(0,2)),make(rows.slice(2))];
 const prepared=prepareFixedVoice({sections:rows,context,load,locale:"en"});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(pending.length,2);pending[1]();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(context.starts,[]);
 pending[0]();
 const clips=await prepared;
 assert.deepEqual(clips.flatMap(c=>c.windows).map(x=>x.order),[0,1,2,3]);
 let next,done=0,failed=0;
 const player=createFixedVoicePlayback({context,clips,frame:f=>{next=f;return 1;},cancelFrame:()=>{},onCaption:()=>{},onDone:()=>done++,onFault:()=>failed++});
 assert.equal(player.start(),true);assert.deepEqual(context.starts,[[.12],[.12+2.2]]);
 context.setTime(.40);next();context.setTime(4.7);next();
 assert.equal(done,0);assert.equal(failed,1);
});
test("browser receives one audio payload per chunk; does not fetch each chapter separately",async()=>{
 const {fetchFixedVoicePack}=await import("../src/foreign-qa-voice-client.js");
 const saved=globalThis.location;globalThis.location={origin:"https://test.example"};
 const sections=[{title:"One",body:"Take time."},{title:"Two",body:"Look again."}];
 const rows=cues("en",["One. Take time.","Two. Look again."]);
 const group=verifyFixedBatch(fixture(rows),rows);
 let http=0;
 const request={orderId:"TEST-K12345678",locale:"en",fetcher:async()=>{
  http++;
  return Response.json({locale:"en",localized:{sections},batches:[{cues:group.cues,base64:group.audio.toString("base64")}]});
 }};
 try{
  const result=await fetchFixedVoicePack("/api/rehearsal/foreign-narration",request);
  assert.equal((await result.load.batches({locale:"en"})).length,1);
  await assert.rejects(result.load.batches({locale:"ja"}),/unavailable/);assert.equal(http,1);
  await assert.rejects(fetchFixedVoicePack("/api/rehearsal/foreign-narration",{...request,fetcher:async()=>Response.json({
   locale:"en",localized:{sections},batches:[{cues:[...group.cues].reverse(),base64:group.audio.toString("base64")}]})}),/unavailable/);
 }finally{globalThis.location=saved;}
});

test("premium dialogue packs use smaller requests without dropping any cue",()=>{
 const rows=cues("en",Array.from({length:40},()=>("Be patient and gently review. ".repeat(5)).trim()));
 const groups=groupFixedCues(rows,{maxChars:1200,maxCues:6});
 assert.deepEqual(groups.flat(),rows);assert.equal(groups.length,7);
 assert(groups.every(g=>g.length<=6&&g.reduce((n,x)=>n+x.text.length,0)<=1200));
});
test("provider meter reports numbers only and never exposes transcript or request identifier",async()=>{
 const rows=cues("en"),events=[];
 await synthesizeFixedBatch({cues:rows,key:"test",onProvider:row=>events.push(row),fetcher:async()=>Response.json(fixture(rows),{headers:{"character-cost":"83","request-id":"opaque-fixture-id"}})});
 assert.equal(events.length,1);assert.equal(events[0].characterCost,83);assert.equal(events[0].requestIdPresent,true);assert.equal(events[0].http,200);
 assert.ok(!JSON.stringify(events).includes("opaque-fixture-id")&&!JSON.stringify(events).includes(rows[0].text));
});
test("browser compacts a verified silent interval but never cuts detected speech",async()=>{
 const rows=cues("en"),profile=fixedVoiceProfiles.en;const expected=[.22,2.65];
 for(const intrusion of [false,true]){
  const source=new Float32Array(3900);source.fill(.2,220,840);source.fill(.2,2650,3410);if(intrusion)source[1600]=.08;
  const c={decodeAudioData:async()=>({duration:3.9,sampleRate:1000,numberOfChannels:1,getChannelData:()=>source}),createBuffer:(n,l,r)=>{const values=new Float32Array(l);return {duration:l/r,getChannelData:()=>values};}};
  const load=()=>{};load.batches=async()=>[{bytes:new ArrayBuffer(800),cues:rows.map((x,i)=>({...x,start:i?2.6:.1,end:i?3.5:.9,alignedOnset:expected[i]-.02}))}];
  const work=prepareFixedVoice({sections:rows,load,context:c,locale:"en"});
  if(intrusion){await assert.rejects(work,/gap_has_audio/);continue;}
  const [packet]=await work;assert.equal(packet.windows[0].onset,.22);assert.ok(packet.windows[1].onset<1.501&&packet.windows[1].onset>1.49);
  assert.equal(packet.buffer.getChannelData(0).filter(x=>x>.1).length,1380);assert.deepEqual(packet.windows.map(x=>x.text),rows.map(x=>x.text));
 }
});

test("measured final alignment overhang clamps only proven quiet tails",async()=>{
 const rows=cues("en");
 for(const [over,audible,pass] of [[.066,false,true],[.079,false,true],[.079,true,false],[.171,false,false]]){
  const context=audioContext(),decode=context.decodeAudioData;
  context.decodeAudioData=async()=>{const b=await decode();if(audible)b.getChannelData(0)[2180]=.12;return b;};
  const load=()=>{};load.batches=async()=>{const b=asBundle(rows);b.cues[1].end=2.2+over;return [b];};
  const job=prepareFixedVoice({sections:rows,context,load,locale:"en"});
  if(pass){const [clip]=await job;assert.equal(clip.windows[1].end,2.2);assert.equal(clip.buffer.duration,2.2);}
  else await assert.rejects(job,e=>e.message==="voice_batch_invalid_bounds"&&e.deltaMs===Math.round(over*1000));
 }
});
test("speech more than 800 ms into a real cue is found and no quiet tail is voiced early",async()=>{
 const rows=cues("en"),load=()=>{},samples=new Float32Array(4200);
 samples.fill(.1,300,1100);samples.fill(.1,2840,3700);
 const c={decodeAudioData:async()=>({duration:4.2,sampleRate:1000,numberOfChannels:1,getChannelData:()=>samples}),createBuffer:(n,l,r)=>{const x=new Float32Array(l);return {duration:l/r,getChannelData:()=>x};}};
 load.batches=async()=>[{bytes:new ArrayBuffer(900),cues:rows.map((x,i)=>({...x,start:i?1.5:.2,end:i?4.279:1.5,alignedOnset:i?1.65:.25}))}];
 const [clip]=await prepareFixedVoice({sections:rows,load,context:c,locale:"en"});
 assert.equal(clip.windows[0].onset,.3);assert.ok(clip.windows[1].onset>1.99&&clip.windows[1].onset<2.04);
 assert.equal(clip.buffer.getChannelData(0).filter(x=>x>.08).length,1660);
 assert.equal(clip.windows[1].end,clip.buffer.duration);
});
