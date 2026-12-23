import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import test from "node:test";
import {bomisoriAllowedScripts} from "../server/bomisori-voice.js";
import {annualNarrationText,annualTheaterProgram,theaterMediaFor,annualTimeline,annualCinematicSpeech,annualHighlightTimeline} from "../src/annual-theater.js";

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
test("cinematic timeline preserves 1–12 and only exposes entries already available",()=>{
  const section=(key,body)=>({key,body});
  const result={type:"annual",annualYear:2027,displayName:"가상인물",readingDate:"2027-01-01",partial:true,report:{mode:"ai",sections:[
    section("summary","가상인물 님의 한 해를 함께 여행해 봐요."),section("month1","1월에는 첫걸음을 내디뎌 보세요."),
    section("month3","3월에는 새 길이 보일 수 있어요.")
  ]}};
  const partial=annualTimeline(annualTheaterProgram(result));
  assert.equal(partial[0].cue,"opening");
  assert.equal(partial[1].phase,"이번 달");
  assert.equal(partial[2],null);
  assert.equal(partial[3].cue,"m03");
  assert(!annualCinematicSpeech(result,partial[0]).includes(result.displayName));
  for(let i=1;i<=12;i++)if(!result.report.sections.some(x=>x.key==="month"+i))result.report.sections.push(section("month"+i,i+"월의 이야기입니다."));
  for(const key of ["spring","summer","autumn","winter","wealth","career","love","closing"])result.report.sections.push(section(key,"확인할 이야기입니다."));
  result.partial=false;
  const all=annualTimeline(annualTheaterProgram(result));
  assert.deepEqual(all.slice(1,13).map(x=>x.month),Array.from({length:12},(_,i)=>i+1));
  for(const scene of all.slice(1,13)){
    assert.equal(theaterMediaFor(scene,scene.month),scene.cue);
    assert(annualCinematicSpeech(result,scene).startsWith("2027년 "+scene.month+"월. "));
  }
});
test("waiting story is a validated single clip decoded in sequence, separate from 12 monthly chapters",()=>{
  const root=new URL("../public/annual-theater-media/",import.meta.url);
  const {waiting}=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));
  const clip=readFileSync(new URL(waiting.file,root));
  assert(waiting.seconds>34&&waiting.seconds<43);
  assert.equal(createHash("sha256").update(clip).digest("hex"),waiting.sha256);
});
test("film selects only actual report highlights while retaining all 12 months for QR",()=>{
  const action={spring:"4월, 첫 발걸음",summer:"7월 도전",autumn:"9월의 기회",winter:"12월, 되돌아볼 것"};
  const sections=["summary","spring","summer","autumn","winter","closing","wealth","career","love",...Array.from({length:12},(_,i)=>"month"+(i+1))]
    .map(key=>({key,headline:action[key]??"",body:"선택을 살펴보세요."}));
  const result={type:"annual",annualYear:2027,readingDate:"2026-12-08",report:{mode:"ai",sections}};
  const p=annualTheaterProgram(result),highlight=annualHighlightTimeline(p,result);
  assert.deepEqual(highlight.map(scene=>scene?.cue??scene?.id??"choice"),["opening","choice","closing"]);
  const qualified={...result,report:{...result.report,sections:sections.map(s=>({...s,headline:({spring:"4월 기회",summer:"7월 주의",autumn:"9월 기회",winter:"12월 주의"})[s.key]??s.headline,body:/^month(4|7|9|12)$/.test(s.key)?"타고난 사주의 기운에 기회가 나타납니다.":s.body}))}};
  assert.deepEqual(annualHighlightTimeline(annualTheaterProgram(qualified),qualified).map(scene=>scene?.cue??scene?.id??"choice"),["opening","m04","m07","m09","m12","choice","closing"]);
  assert.equal(p.monthly.length,12);
  assert.equal(result.report.sections.filter(s=>/^month/.test(s.key)).length,12);
  assert.deepEqual(annualHighlightTimeline(annualTheaterProgram({...result,partial:true}),{...result,partial:true}),[]);
});

test("cinematic months gain original context and one memory chapter without changing all-month QR content",()=>{
  const previous="새 제안이 왔을 때, 일단 무엇이 달라지는지 기다려 봐도 좋아요.";
  const reason="조건을 먼저 묻고 나면, 지금 중요한 일과 겹치는 부분이 보여요.";
  const next="현장이 늘어나는 제안이라면, 내가 맡을 범위와 직접 결정할 부분을 먼저 확인해 보세요.";
  const relationship="가까운 사람과 일정이 어긋날 때, '언제 시간이 나?'보다 내가 비울 수 있는 시간을 먼저 말해 보세요.";
  const extra="한 번만 맡는 일과 다음 달에도 손이 가는 일을 나누면, 말로만 들었을 때보다 일정이 훨씬 구체적으로 보일 수 있어요.";
  const body=[previous,reason,next,extra].join(" ");
  const basis=" 타고난 사주의 기운에 기회가 나타납니다.";
  const source={month4:body+basis,month9:relationship+basis,month7:basis.trim(),month12:basis.trim()};
  const titles={spring:"4월 기회",summer:"7월 주의",autumn:"9월 기회",winter:"12월 주의"};
  const sections=["summary","spring","summer","autumn","winter","wealth","career","love","closing",...Array.from({length:12},(_,i)=>"month"+(i+1))]
    .map(key=>({key,title:key,headline:titles[key]??"",body:source[key]??"판단에 여유가 필요할 수 있습니다."}));
  const result={type:"annual",annualYear:2027,readingDate:"2026-12-08",report:{mode:"ai",sections}};
  const original=JSON.stringify(result);
  const program=annualTheaterProgram(result),timeline=annualHighlightTimeline(program,result);
  assert.deepEqual(timeline.map(x=>x?.cue??x?.id??"choice"),["opening","m04","m07","m09","m12","remember","choice","closing"]);
  const april=timeline.find(x=>x?.month===4);
  const speech=annualCinematicSpeech(result,april);
  assert(speech.includes(next)&&speech.includes(extra));
  assert(speech.length>annualCinematicSpeech(result,april,{compact:true}).length);
  const memory=timeline.find(x=>x?.id==="remember");
  assert.deepEqual(memory.cards.map(c=>c.month),[4,9]);
  for(const card of memory.cards)assert(source["month"+card.month].includes(card.text));
  assert(annualCinematicSpeech(result,memory).includes("2027년, 이 장면을 기억하세요"));
  const allowed=[...bomisoriAllowedScripts(result).values()];
  assert(allowed.includes(annualCinematicSpeech(result,memory)));
  assert(allowed.includes(speech));
  assert(allowed.includes(annualCinematicSpeech(result,april,{compact:true})));
  assert.equal(program.monthly.length,12);
  assert.equal(JSON.stringify(result),original);
});

test("only labeled demo preserves its four seasonal heading months without chart evidence",()=>{
  for(const expected of [[4,7,9,12],[5,6,10,12]]){
    const keys=["summary","spring","summer","autumn","winter","wealth","career","love","closing",...Array.from({length:12},(_,i)=>"month"+(i+1))];
    const sections=keys.map((key,i)=>({key,headline:i>=1&&i<=4?expected[i-1]+"월에는 준비해 보세요.":"",body:"새 일을 준비해 보세요."}));
    for(const mode of ["demo","ai",undefined]){
      const result={type:"annual",annualYear:2027,report:{mode,sections}},program=annualTheaterProgram(result);
      assert.deepEqual(annualHighlightTimeline(program,result).filter(x=>x?.month).map(x=>x.month),mode==="demo"?expected:[]);
      assert.equal(sections.length,21);
    }
  }
});
