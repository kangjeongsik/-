import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {coupleNarrationLimit,coupleReadingFinished} from "../src/couple-film-timing.js";

const duration=5500,limit=coupleNarrationLimit(duration,"두 사람의 말을 끝까지 들으면 서로의 마음이 조금 더 분명해집니다.");
const finished=(state,elapsed,settled=false)=>coupleReadingFinished({duration,limit,state,elapsed,settled});
test("Couple keeps the matching captions through slow preparation and speech",()=>{
  assert(!finished("idle",duration));
  assert(!finished("loading",duration+1000));
  assert(!finished("playing",duration+2000));
  assert(!finished("ended",duration+2000));
  assert(finished("ended",duration+3050,true));
});
test("Unavailable audio leaves reading time and stuck audio has a bounded exit",()=>{
  assert(!finished("unavailable",duration-1));
  assert(finished("unavailable",duration));
  assert(limit>duration);
  assert(!finished("playing",limit-1));
  assert(finished("playing",limit));
});
test("Couple film waits for this cue to finish and its actual caption to settle",async()=>{
  const {filmVoiceGate}=await import("../src/film-voice-lifecycle.js");
  const voiceCue="film:couple:summary-0";
  const gate=overrides=>filmVoiceGate({expectsVoice:true,voiceCue,sceneId:voiceCue,enabled:true,state:"playing",...overrides});
  assert.equal(gate({}).speaking,true);
  assert.equal(gate({finishedCue:"film:couple:previous"}).finished,false);
  assert.equal(gate({state:"unavailable"}).failed,true);
  assert.equal(gate({state:"unavailable"}).finished,false);
  assert.equal(gate({enabled:false}).finished,false);
  assert.equal(gate({finishedCue:voiceCue}).finished,true);
  const film=readFileSync(new URL("../src/consultation-film.jsx",import.meta.url),"utf8");
  assert.ok(film.includes("finished:voiceFinished")&&film.includes("=filmVoiceGate({"));
  assert.ok(film.includes("const finishedReading=(expectsVoice?voiceFinished:elapsed>=duration)&&(!captionActive||captionSettled?.cue===voiceCue"));
  assert.ok(film.includes("captionSettled?.script===script"));
});
test("Couple uses the same normalized phrase as the authenticated voice endpoint",()=>{
  const film=readFileSync(new URL("../src/consultation-film.jsx",import.meta.url),"utf8");
  assert.match(film,/\["premium","saju","annual","couple"\]\.includes\(result.type\)\?sceneNarrationText\(scene\)/u);
});
