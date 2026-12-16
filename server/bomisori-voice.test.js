import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {bomisoriAllowedScripts,createBomisoriVoice,reserveBomisori,synthesizeBomisori} from "./bomisori-voice.js";
import {faceAdvisors} from "../src/face-advisors.js";
const hash=text=>createHash("sha256").update(text,"utf8").digest("hex");
const text="익숙한 일을 잘하는 힘과 새로 배우는 즐거움이 함께 있어요.";
const result={type:"tarot",report:{mode:"ai",overview:{hook:text},sections:[{key:"summary",title:"핵심",body:text}]}};
const env={ELEVENLABS_API_KEY:"fake-operator-key"};
const expiry=()=>Date.now()+60000;
test("accept only exact server-derived AI result text; no personal name, contact dates, examples or unsupported products",()=>{
  const allowed=bomisoriAllowedScripts(result);
  assert.equal(allowed.get(hash(text)),text);
  assert.equal(allowed.get(hash("client arbitrary text")),undefined);
  assert.equal(bomisoriAllowedScripts({...result,partial:true}).size,0);
  assert.equal(bomisoriAllowedScripts({...result,type:"face"}).size,0);
  assert.equal(bomisoriAllowedScripts({...result,report:{...result.report,mode:"demo"}}).size,0);
  assert.equal(bomisoriAllowedScripts({...result,displayName:"홍길동",report:{...result.report,
    overview:{hook:"홍길동 님의 이야기입니다."}}}).has(hash("홍길동 님의 이야기입니다.")),false);
  assert.equal(bomisoriAllowedScripts({...result,charts:[{solarDate:"1991-12-23"}],
    report:{...result.report,overview:{hook:"1991년 12월 23일에 태어났습니다."}}}).has(hash("1991년 12월 23일에 태어났습니다.")),false);
});
test("deterministic persistent budget; reject retries and cap characters",()=>{
  const ledger={};
  const base={scope:"rehearsal",orderId:"trial-one",now:1,date:"2026-12-07"};
  assert.equal(reserveBomisori(ledger,{...base,hash:"hash-1",characters:600}),"ok");
  assert.equal(reserveBomisori(ledger,{...base,hash:"hash-1",characters:600}),"already_requested");
  for(let i=1;i<=7;i++)assert.equal(reserveBomisori(ledger,{...base,hash:"hash-extra-"+i,characters:600}),"ok");
  assert.equal(reserveBomisori(ledger,{...base,hash:"hash-last",characters:1}),"budget_limit");
});
test("duplicate requests in one order share output, rejected provider never charges a duplicate, production is explicitly off",async()=>{
  const ledger={},calls=[];
  const full={env,transaction:async fn=>fn(ledger),synthesize:async params=>{calls.push(params.text);return Buffer.concat([Buffer.from("ID3"),Buffer.alloc(512)]);}};
  const service=createBomisoriVoice({scope:"rehearsal",...full});
  const production=createBomisoriVoice({scope:"production",...full});
  const [first,second]=await Promise.all([service.get("saved",result,hash(text),expiry()),service.get("saved",result,hash(text),expiry())]);
  assert.deepEqual(first,second);
  assert.deepEqual(calls,[text]);
  await assert.rejects(production.get("saved",result,hash(text),expiry()),{code:"bomisori_disabled"});
  const restarted=createBomisoriVoice({scope:"rehearsal",...full});
  await assert.rejects(restarted.get("saved",result,hash(text),expiry()),{code:"bomisori_already_requested"});
  await assert.rejects(service.get("other",result,hash("adversarial unmatched"),expiry()),{code:"bomisori_missing"});
});
test("provider uses unchanged text and the exact configured warm Bomisori voice, rejects wrong voice",async()=>{
  const mp3=Buffer.concat([Buffer.from("ID3"),Buffer.alloc(512)]);
  const make=voice_id=>async(url,opts)=>{
    assert.equal(new URL(url).hostname,"api.elevenlabs.io");
    assert.equal(new URL(url).pathname,"/v1/text-to-dialogue/with-timestamps");
    assert.equal(opts.redirect,"error");
    assert.equal(opts.headers["xi-api-key"],"fake-operator-key");
    const body=JSON.parse(opts.body);
    assert.deepEqual(body,{model_id:"eleven_v4",language_code:"ko",inputs:[{text,voice_id:"7oLyBHyhxAjrctX6ZQlw"}]});
    return new Response(JSON.stringify({audio_base64:mp3.toString("base64"),voice_segments:[{voice_id}]}));
  };
  const actual=await synthesizeBomisori({key:env.ELEVENLABS_API_KEY,text,fetcher:make(faceAdvisors.female.voiceId)});
  assert.deepEqual(actual,mp3);
  await assert.rejects(synthesizeBomisori({key:env.ELEVENLABS_API_KEY,text,fetcher:make(faceAdvisors.male.voiceId)}),{code:"bomisori_invalid_audio"});
});

test("rehearsal fallback works without the voice provider key and stays hash- and budget-scoped",async()=>{
  const ledger={}, calls=[];
  const options={env:{},transaction:async fn=>fn(ledger),fallbackVoice:async s=>{
    calls.push(s);return Buffer.concat([Buffer.from("ID3"),Buffer.alloc(512)]);
  }};
  const service=createBomisoriVoice({scope:"rehearsal",...options});
  assert.ok(service.enabled);
  await assert.rejects(service.get("tarot",result,hash(text),expiry()),{code:"bomisori_disabled"});
  const other={...result,type:"saju"};
  await assert.rejects(service.get("fake",other,hash("client generated"),expiry()),{code:"bomisori_missing"});
  assert.equal((await service.get("fake",other,hash(text),expiry())).length,515);
  assert.equal((await service.get("fake",other,hash(text),expiry())).length,515);
  assert.deepEqual(calls,[text]);
  assert.equal(createBomisoriVoice({scope:"production",...options}).enabled,false);
});

test("partial annual scene can speak after text name removal; raw private text remains denied",()=>{
  const input={type:"annual",annualYear:2027,readingDate:"2026-12-08",displayName:"가상 고객",partial:true,report:{mode:"ai",sections:[
    {key:"summary",body:"가상 고객 님, 준비한 이야기를 들려드려요."},
    {key:"month1",body:"가상 고객 님은 친한 사람과 이야기를 나누기 좋아요."}
  ]}};
  const map=bomisoriAllowedScripts(input);
  assert([...map.values()].some(x=>x.startsWith("2027년 1월. ")&&x.includes("친한 사람")));
  assert([...map.values()].every(x=>!x.includes("가상 고객")));
  assert.equal(map.get(hash("시청자가 보낸 임의 문장")),undefined);
});

test("Tarot never silently switches to a different provider voice",async()=>{
  const ledger={};
  let fallbackCalls=0;
  const service=createBomisoriVoice({scope:"rehearsal",env,transaction:async fn=>fn(ledger),
    synthesize:async()=>{throw Error("provider unavailable");},fallbackVoice:async()=>{fallbackCalls++;return Buffer.alloc(600);}});
  await assert.rejects(service.get("tarot-exact",result,hash(text),expiry()),/provider unavailable/);
  assert.equal(fallbackCalls,0);
});

test("Premium QR has one dedicated call without expanding other scripts' cap",async()=>{
  const {createHash}=await import("node:crypto");
  const {PREMIUM_QR_SPOKEN}=await import("../src/consultation-playback-timing.js");
  const hash=createHash("sha256").update(PREMIUM_QR_SPOKEN).digest("hex");
  const ledger={},order={scope:"production",orderId:"premium-qr-quota",date:"2031-01-01",now:1,characters:24};
  for(let n=0;n<18;n++)assert.equal(reserveBomisori(ledger,{...order,hash:String(n)}),"ok");
  assert.equal(reserveBomisori(ledger,{...order,hash}),"budget_limit");
  assert.equal(reserveBomisori(ledger,{...order,hash:"unrelated",premiumQrNudge:true}),"budget_limit");
  assert.equal(reserveBomisori(ledger,{...order,hash,premiumQrNudge:true}),"ok");
  assert.equal(reserveBomisori(ledger,{...order,hash,premiumQrNudge:true}),"already_requested");
  assert.equal(reserveBomisori(ledger,{...order,hash:"nineteenth-reading"}),"budget_limit");
});

test("separate 0-won rehearsal orders do not share a fixed daily character cutoff",()=>{
  for(const scope of ["rehearsal","production"]){
    const ledger={};
    const base={scope,now:1,date:"2026-12-16",characters:600};
    for(let i=0;i<20;i++)assert.equal(reserveBomisori(ledger,{...base,orderId:"order-"+i,hash:"scene-1"}),"ok");
    assert.equal(reserveBomisori(ledger,{...base,orderId:"one-more",hash:"scene-1"}),scope==="rehearsal"?"ok":"budget_limit");
    assert.equal(reserveBomisori(ledger,{...base,orderId:"order-0",hash:"scene-1"}),"already_requested");
  }
});
