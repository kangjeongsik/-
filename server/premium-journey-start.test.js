import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { premiumJourneyReady,premiumOpeningReady } from "../src/premium-chapter-state.js";
import {consultationPreludeDuration,canReleasePremiumOpening} from "../src/consultation-start.js";
import { compactGroups } from "./premium-compact.js";

const sections=compactGroups.flatMap(({keys})=>keys.map(key=>({key,body:"A complete interpretation."})));
const build=(sections,partial)=>({type:"premium",partial,report:{mode:"ai",schemaVersion:"premium-12-v1",sections}});

test("the prioritized opening exists in the first provider request",()=>{
  assert.deepEqual(compactGroups[0].keys.slice(0,3),["summary","blessings","past"]);
  assert.equal(compactGroups.flatMap(group=>group.keys).length,12);
});

test("validated opening is playable but never considered a full report",()=>{
  assert.equal(premiumOpeningReady(build(sections.slice(0,5),true)),true);
  assert.equal(premiumOpeningReady(build(sections.slice(5),true)),false);
  assert.equal(premiumOpeningReady(build(sections.slice(0,2),true)),false);
  assert.equal(premiumOpeningReady({...build(sections.slice(0,5),true),failed:true}),false);
  assert.equal(premiumOpeningReady(build(sections,false)),false);
  assert.equal(premiumJourneyReady(null),false);
  assert.equal(premiumJourneyReady(build(sections.slice(0,5),true)),false);
  assert.equal(premiumJourneyReady(build(sections.slice(5),true)),false);
  assert.equal(premiumJourneyReady(build(sections,true)),false);
  assert.equal(premiumJourneyReady(build(sections.filter(section=>section.key!=="career"),false)),false);
  assert.equal(premiumJourneyReady(build(sections.map(section=>section.key==="love"?{...section,body:" "}:section),false)),false);
  assert.equal(premiumJourneyReady(build([...sections].reverse(),false)),true);
});

test("production starts early only through the buffered premium path",()=>{
  const ui=readFileSync(new URL("../src/main.jsx",import.meta.url),"utf8");
  assert.ok(ui.includes("const reportReadyToPresent=Boolean(preludeDone&&result?.report&&!result.partial&&!result.failed"));
  assert.ok(ui.includes('screen==="result"&&!result.partial&&(result.type!=="premium"||premiumJourneyReady(result))'));
  assert.ok(ui.includes("voice.prepareScene(script)"));
  assert.ok(ui.includes("<AnnualWaiting ready={reportReadyToPresent}"));
  assert.ok(ui.includes("<PremiumCinema ready={reportReadyToPresent}"));
  assert.ok(ui.includes('screen==="loading"&&premiumAlreadyPlaying'));
  assert.ok(ui.includes("canStartPremiumOpening(result)"));
});
test("no-capture face and palm examples do not play real-capture interludes",()=>{
  const ui=readFileSync(new URL("../src/main.jsx",import.meta.url),"utf8");
  assert.match(ui,/setResult\(module\.rehearsalPhoto\(p\[0\],paidOrder.id\)\);setScreen\("result"\)/);
  assert.match(ui,/if\(preview&&!localPhoto&&isPhotoProduct\(p\[0\]\)\)\{[\s\S]*?setResult\(preview.result\);\s*setScreen\("result"\)/);
  assert.match(ui,/setScreen\("photoReveal"\)/);
});

test("a delayed or out-of-order live stream distinguishes opening from completion",async()=>{
  const {requestReport}=await import("../src/report-request.js");
  const prior=globalThis.fetch;
  const events=[];
  let controller;
  const body=new ReadableStream({start(c){controller=c;}});
  globalThis.fetch=async(_url,options)=>{
    assert.equal(JSON.parse(options.body).progressive,true);
    return new Response(body,{headers:{"Content-Type":"application/x-ndjson"}});
  };
  try{
    let settled=false;
    const result=requestReport("/api/report",{kind:"premium"},{onFirstChapter:value=>events.push([premiumOpeningReady(value),premiumJourneyReady(value)])})
      .then(value=>{settled=true;return value;});
    const push=value=>controller.enqueue(new TextEncoder().encode(JSON.stringify(value)+"\n"));
    push({chapter:build(sections.slice(5),true)});
    push({chapter:build(sections.slice(0,5),true)});
    push({chapter:build(sections,true)});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(events,[[false,false],[true,false],[true,false]]);
    assert.equal(settled,false);
    push({result:{...build(sections.map(section=>({...section,title:section.key})),false),
      charts:[],cards:[],report:{...build(sections,false).report,mode:"ai",sections:sections.map(section=>({...section,title:section.key}))}}});
    // Deliberately leave the stream open after the saved terminal event.
    assert.equal(premiumJourneyReady(await result),true);
  }finally{globalThis.fetch=prior;}
});

test("live premium gets a full 30-second minimum, with no change to other products or previews",()=>{
  assert.equal(consultationPreludeDuration("premium",true),30000);
  assert.equal(consultationPreludeDuration("annual",true),28000);
  assert.equal(consultationPreludeDuration("premium",false),0);
  assert.equal(canReleasePremiumOpening(build(sections.slice(0,5),true),false,true),false);
  assert.equal(canReleasePremiumOpening(build(sections.slice(0,5),true),true,false),false);
});
