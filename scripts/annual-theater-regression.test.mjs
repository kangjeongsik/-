import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import test from "node:test";
import {annualNarrationText,annualTheaterProgram,theaterMediaFor} from "../src/annual-theater.js";

test("annual narration follows selected month or newly expanded copy",()=>{
  const scene={id:"spring",headline:"봄의 기회",body:"봄부터 시작하세요.",full:"봄부터 시작하세요.\n\n새로 보이는 일을 살펴보세요.",months:[{id:4,title:"4월",body:"4월에는 배운 것을 써보세요."}]};
  assert.equal(annualNarrationText(scene),"봄의 기회. 봄부터 시작하세요.");
  assert.equal(annualNarrationText(scene,"more"),"새로 보이는 일을 살펴보세요.");
  assert.equal(annualNarrationText(scene,"month",4),"4월. 4월에는 배운 것을 써보세요.");
  assert.equal(annualNarrationText(scene,"month",1),"");
  assert.equal(annualNarrationText(null),"");
  assert.equal(theaterMediaFor(scene,4),"m04");
  assert.equal(theaterMediaFor(scene,1),null);
});

test("season uses eligible month mentions in visible body without changing original text",()=>{
  const sections=["summary","spring","summer","autumn","winter","closing","wealth","career","love","month3","month4","month5"].map(key=>({key,body:key==="spring"?"1월과 2월을 지나 3월과 5월의 흐름을 살펴봅니다.":"본문.",headline:key==="spring"?"봄에 확인할 것":""}));
  const program=annualTheaterProgram({type:"annual",annualYear:2027,report:{sections}});
  assert.deepEqual(program.script[1].months.map(m=>m.id),[3,4,5]);
  assert.equal(program.script[1].body,sections[1].body);
});

test("manifest reflects checked-in published media durations and hashes",()=>{
  const root=new URL("../public/annual-theater-media/",import.meta.url);
  const m=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));
  const clips=[m.entry,...Object.values(m.monthly),m.exit];
  assert.equal(clips.length,14);
  assert.equal(new Set(clips.map(clip=>clip.sha256)).size,14);
  for(const {file,seconds,sha256} of clips){
    const d=readFileSync(new URL(file,root)),i=d.indexOf("mvhd");
    assert.ok(i>0);
    const v=d[i+4];
    const timescale=d.readUInt32BE(i+(v===0?16:24));
    const duration=v===0?d.readUInt32BE(i+20):Number(d.readBigUInt64BE(i+28));
    assert.equal(seconds,duration/timescale,file);
    assert.equal(sha256,createHash("sha256").update(d).digest("hex"),file);
  }
});