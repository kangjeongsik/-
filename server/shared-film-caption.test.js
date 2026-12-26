import test from "node:test";
import assert from "node:assert/strict";
import {filmCaptionEligible,filmCaptionIndex,filmCaptionPages,filmCaptionHoldMs} from "../src/film-caption-pacing.js";
const script="세 장의 카드에서 읽는 중요한 판단은 속도보다 방향이에요. 마음이 앞서더라도 상대가 실제로 보여 주는 신호를 먼저 살피고, 이미 정한 약속도 함께 지켜 보세요.";
const base={kind:"tarot",scene:{text:script},script,voice:true,brandScene:true,clockAvailable:true};
test("all three exact current scripts opt in only with a clock; diagrams and QR unchanged",()=>{
 for(const kind of ["premium","tarot","couple"])assert(filmCaptionEligible({...base,kind}));
 for(const field of ["clip","fork","finale","clock","timeReading"])assert(!filmCaptionEligible({...base,scene:{[field]:true}}));
 assert(!filmCaptionEligible({...base,clockAvailable:false}));assert(!filmCaptionEligible({...base,brandScene:false}));
 assert(filmCaptionEligible({...base,voice:false,clockAvailable:false}));
 assert(!filmCaptionEligible({...base,scene:{tarotDoors:true},tarotDoorReady:false}));
 assert(filmCaptionEligible({...base,scene:{tarotDoors:true},tarotDoorReady:true}));
});
test("semantic pages preserve all characters and cue uses real progress only",()=>{
 const pages=filmCaptionPages(script);assert(pages.length>2);assert.equal(pages.join(""),script);
 assert(pages.every(p=>Array.from(p.trim()).length<=40));
 assert.equal(filmCaptionIndex({pages,voiceExpected:true,progress:null,elapsed:9000,duration:10000,previous:0}),0);
 const middle=filmCaptionIndex({pages,voiceExpected:true,progress:.5,previous:0});assert(middle>0&&middle<pages.length);
 assert.equal(filmCaptionIndex({pages,voiceExpected:true,progress:null,previous:middle}),middle);
 assert.equal(filmCaptionIndex({pages,voiceExpected:true,progress:1,visible:false,previous:middle}),middle);
 assert.equal(filmCaptionIndex({pages,voiceExpected:true,finished:true,previous:middle}),pages.length-1);
 assert.equal(filmCaptionIndex({pages,voiceExpected:false,elapsed:0,duration:10000,previous:middle}),middle);
 assert.equal(filmCaptionHoldMs,320);
});

test("Korean adjective and its following noun are not needlessly split",()=>{const text="과거 자리의 컵 6 정방향은 익숙한 정서가 다시 말을 거는 카드예요.";const p=filmCaptionPages(text);assert.equal(p.join(""),text);assert.ok(!p.slice(0,-1).some(s=>s.trim().endsWith("익숙한")));});
