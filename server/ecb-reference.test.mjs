import assert from "node:assert/strict";
import test from "node:test";
import {parseOfficialDailyXml,checkDailyEcb,newEcbReferenceEstimate,internalEcbCostWon,source} from "./ecb-reference.mjs";
const now=new Date("2026-12-19T11:00Z"),on={FORTUNE_ECB_REFERENCE_FX:"1"};
const xml=(day="2026-12-18",body="<Cube currency='USD' rate='1.0704'/><Cube currency='KRW' rate='1439.74'/>")=>
 `<?xml version="1.0"?><gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref"><gesmes:subject>Reference rates</gesmes:subject><gesmes:Sender><gesmes:name>European Central Bank</gesmes:name></gesmes:Sender><Cube><Cube time='${day}'>${body}</Cube></Cube></gesmes:Envelope>`;
test("same-day reference pair, explicit ECB date distinct from Korea query date",()=>{
 const q=parseOfficialDailyXml(xml(),now);
 assert.equal(q.publicationDate,"2026-12-18");assert.equal(q.checkedAt,now.toISOString());
 assert.equal(q.refKrwPerUsd,Math.round(1439.74/1.0704*1e5)/1e5);
 assert.equal(q.label,"ECB 참고환율");
});
test("malformed, duplicate, split date, stale, future and spoofed XML fail closed",()=>{
 const malformed=[xml("2026-02-30"),xml("2026-12-20"),xml("2026-12-11"),xml(undefined,"<Cube currency='USD' rate='0'/><Cube currency='KRW' rate='1439.74'/>"),
  xml(undefined,"<Cube currency='USD' rate='1.1'/>"),xml().replace("1439.74","1439.74.5"),
  xml().replace("</Cube></Cube>","<Cube currency='USD' rate='2'/></Cube></Cube>"),
  xml().replace("</Cube></Cube>","</Cube><Cube time='2026-12-17'><Cube currency='KRW' rate='1500'/></Cube></Cube>"),
  xml().replace("European Central Bank","Fake"),"<!DOCTYPE fc>"+xml(),xml()+"<x/>"];
 for(const bad of malformed)assert.equal(parseOfficialDailyXml(bad,now),null,bad);
});
test("no network on default/manual permission off, once per KST date using dedicated persistent store",async()=>{
 let called=0;const slots=new Set(),history=[];
 const store={async claim(day){if(slots.has(day))return false;slots.add(day);return true;},async finish(day,q){history.push([day,q]);}};
 const fetcher=async(url,req)=>{called++;assert.equal(url,source.url);assert.equal(req.redirect,"error");return new Response(xml());};
 assert.deepEqual(await checkDailyEcb({store,now,fetcher}),{state:"disabled"});
 assert.deepEqual(await checkDailyEcb({env:on,store,now:new Date("2026-12-19T10:59Z"),fetcher}),{state:"not_due"});
 await Promise.all([1,2,3].map(()=>checkDailyEcb({env:on,store,fetcher,now})));
 assert.equal(called,1);assert.equal(history[0][1].state,"prior_publication");
 const fail=await checkDailyEcb({env:on,store,now:new Date("2026-12-20T11:00Z"),fetcher:async()=>new Response("blocked",{status:403})});
 assert.deepEqual(fail,{state:"source_unavailable",quote:null});assert.equal(history[0][1].quote.publicationDate,"2026-12-18");
});
test("reference remains separate from settlement, invoice, Korea and manual",()=>{
 const lastGood=parseOfficialDailyXml(xml(),now),opts={env:on,lastGood,now};
 assert.equal(newEcbReferenceEstimate({...opts,hasManualOverride:true}),null);
 assert.equal(newEcbReferenceEstimate({...opts,hasKoreaQuote:true}),null);
 assert.equal(newEcbReferenceEstimate({...opts,env:{}}),null);
 assert.equal(newEcbReferenceEstimate({...opts,now:new Date("2026-12-26T11:00Z")}),null);
 const r=newEcbReferenceEstimate(opts);assert.equal(Object.hasOwn(r,"exchangeRate"),false);
 assert.equal(internalEcbCostWon(40000,{rate:1234}),null);
 assert.deepEqual(internalEcbCostWon(40000,r),{estimatedKrw:54,estimateBasis:"ECB 참고환율 · 고시일 2026-12-18",providerBilledKrw:null});
});

test("restart and older/error refresh never replace a newer dated ECB-only snapshot",async()=>{
 const {createEcbFxStore}=await import("./ecb-reference.mjs");
 let db={};const hooks={read:async()=>structuredClone(db),change:async work=>{const next=structuredClone(db);work(next);db=next;}};
 let s=createEcbFxStore(hooks);
 assert.equal(await s.claim("2026-12-19"),true);
 await s.finish("2026-12-19",{state:"prior_publication",quote:parseOfficialDailyXml(xml(),now),checkedAt:now.toISOString()});
 s=createEcbFxStore(hooks);assert.equal(await s.claim("2026-12-19"),false);
 assert.equal(await s.claim("2026-12-20"),true);
 await s.finish("2026-12-20",{state:"source_unavailable",quote:null,checkedAt:"2026-12-20T11:00:00Z"});
 assert.equal((await s.read()).lastGood.publicationDate,"2026-12-18");
 assert.equal(await s.claim("2026-12-21"),true);
 await s.finish("2026-12-21",{state:"prior_publication",quote:parseOfficialDailyXml(xml("2026-12-17"),now),checkedAt:"2026-12-21T11:00:00Z"});
 assert.equal((await s.read()).lastGood.publicationDate,"2026-12-18");
});

test("next 20:00 KST is independent of UTC day",async()=>{
 const {nextEcbCheck}=await import("./ecb-reference.mjs");
 assert.equal(nextEcbCheck(new Date("2026-12-19T10:59Z")),"2026-12-19T11:00:00.000Z");
 assert.equal(nextEcbCheck(new Date("2026-12-19T11:01Z")),"2026-12-20T11:00:00.000Z");
});
