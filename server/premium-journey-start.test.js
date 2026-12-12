import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { premiumJourneyReady,premiumOpeningReady } from "../src/premium-chapter-state.js";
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

test("the film keeps the same instance across the verified opening and complete result",()=>{
  const ui=readFileSync(new URL("../src/main.jsx",import.meta.url),"utf8");
  const chapterCallback=ui.match(/const onFirstChapter=[\s\S]*?\}:undefined/)?.[0]??"";
  assert.match(chapterCallback,/setResult\(partialResult\)/);
  assert.doesNotMatch(chapterCallback,/setScreen\("result"\)/);
  assert.match(ui,/<AnnualWaiting ready=\{annualJourneyReady\(result\)\}/);
  assert.match(ui,/<PremiumCinema ready=\{premiumJourneyReady\(result\)\} preparedCount=/);
  assert.match(ui,/screen==="loading"&&premiumOpeningReady\(result\)\)\)&&<Suspense[^>]*><ConsultationFilm key=\{result.id\}/);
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
