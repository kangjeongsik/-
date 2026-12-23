import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {annualWaitBeat,annualWaitBeatTimes,annualWaitingClips} from "../src/annual-theater-wait.js";

test("late fallback preserves a distinct chain of deployed locations",()=>{
 const root=new URL("../public/annual-theater-media/",import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));
 assert.equal(annualWaitingClips[0].file+".mp4",manifest.waiting.file);
 assert.deepEqual(annualWaitingClips.slice(1).map(x=>x.id),["m03","m06","m11"]);
 for(const {id,file} of annualWaitingClips){
   assert(existsSync(new URL(file+".mp4",root)));
   assert(existsSync(new URL("posters/"+id+".jpg",root)));
 }
 const extra=annualWaitingClips.slice(1);
 assert(extra.every(({id})=>!manifest.waiting.sources.includes(id)));
 const seconds=manifest.waiting.seconds+extra.reduce((a,{id})=>a+manifest.monthly[id.slice(1)].seconds,0);
 assert(seconds>=48&&seconds<50);
});
test("wait headlines do not pretend the analysis is done; verified preview and failure are distinct",()=>{
 const normal=annualWaitBeatTimes.map((ms,i)=>annualWaitBeat(2027,i,""));
 assert.equal(annualWaitBeatTimes[5],55000);
 assert.equal(new Set(normal.map(x=>x.title)).size,normal.length);
 assert.match(normal[0].detail,/2027년/);
 assert.match(normal.at(-1).detail,/아직 완성된 풀이/);
 assert(!normal.at(-1).preview);
 assert.doesNotMatch(normal[5].detail,/직접 듣고|QR|선택/);
 const intro="확인된 첫 문장입니다.";
 assert.equal(annualWaitBeat(2027,6,intro).preview,intro);
 assert.equal(annualWaitBeat(2027,0,intro,false,true).preview,intro);
 assert.match(annualWaitBeat(2027,0,intro,false,true,true).detail,/전체 풀이가 준비/);
 assert.equal(annualWaitBeat(2027,0,intro,true,true,true).preview,undefined);
 assert.equal(annualWaitBeat(2027,0,intro,false,false).preview,undefined);
 assert.equal(annualWaitBeat(2027,0,"",false,true).preview,undefined);
 assert.equal(annualWaitBeat(2027,0,intro,true,true).preview,undefined);
 const failed=annualWaitBeat(2027,6,intro,true);
 assert.match(failed.title,/불러오지 못했어요/);
 assert.equal(failed.preview,undefined);
});
