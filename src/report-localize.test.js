import test from "node:test";
import assert from "node:assert/strict";
import {localeReportAvailability,createReportLocalizer} from "./report-localize.js";

const original=Object.freeze({privateUrl:"/view/private-fixture",image:"never translate image",report:{sections:[
  {title:"상담 결과",body:"나의 해석입니다.\n\n두 번째 문단입니다.",image:"never send image"},
  {title:"직업 운세",body:"오늘의 조언입니다."}
]}});
const fixtures=[
  ["en","en",["Consultation","Your reading.","Second paragraph.","Career","Today's advice."]],
  ["ja","ja",["鑑定結果","あなたの鑑定です。","二つ目の段落です。","仕事運","今日のアドバイスです。"]],
  ["zh-CN","zh",["解读结果","这是你的解读。","这是第二段。","事业运","这是今天的建议。"]],
];
for(const [locale,target,localized] of fixtures){
  for(let index=1;index<=3;index++)test("mocked translator round "+index+" "+locale,async()=>{
    const expected={sourceLanguage:"ko",targetLanguage:target};
    const received=[];
    let destroyed=0;
    const api={
      async availability(options){assert.deepEqual(options,expected);return "available";},
      async create(options){assert.deepEqual(options,expected);return {
        async translate(value){received.push(value);return localized[received.length-1];},
        destroy(){destroyed++;}
      };}
    };
    assert.equal(await localeReportAvailability(locale,api),"available");
    const localize=await createReportLocalizer(locale,api);
    const result=await localize(original);
    assert.equal(result.reportLocale,locale);
    assert.equal(result.privateUrl,original.privateUrl);
    assert.equal(result.report,original.report);
    assert.deepEqual(result.localized.sections,[
      {title:localized[0],body:localized[1]+"\n\n"+localized[2]},
      {title:localized[3],body:localized[4]}
    ]);
    assert.deepEqual(received,["상담 결과","나의 해석입니다.","두 번째 문단입니다.","직업 운세","오늘의 조언입니다."]);
    localize.dispose();localize.dispose();
    assert.equal(destroyed,1);
    await assert.rejects(localize(original),{code:"report_locale_unavailable"});
  });
}
test("unavailable/downloading/downloadable reject without trying a model download",async()=>{
  for(const status of ["unavailable","downloading","downloadable"]){
    const api={availability:async()=>status,create:async()=>{throw new Error("no model download");}};
    assert.equal(await localeReportAvailability("en",api),status);
    await assert.rejects(createReportLocalizer("en",api),{code:"report_locale_unavailable"});
  }
  await assert.rejects(createReportLocalizer("ko",{}),{code:"report_locale_unavailable"});
  assert.equal(await localeReportAvailability("__proto__",{}),"unavailable");
});
test("echoed Korean or wrong-script translations fail visibly; partial and blank results fail first",async()=>{
  for(const resultText of [x=>x,()=>"한국어 내용을 계속 출력합니다.",()=>"unexpected English."]){
    const api={availability:async()=>"available",create:async()=>({translate:async text=>resultText(text)})};
    const localize=await createReportLocalizer("ja",api);
    await assert.rejects(localize(original),{code:"report_locale_translation_failed"});
    await assert.rejects(localize({...original,partial:true}),{code:"report_locale_invalid"});
    await assert.rejects(localize({report:{sections:[{title:"   ",body:"test"}]}}),{code:"report_locale_invalid"});
    localize.dispose();
  }
});

function controlledTranslator(){
 const ops=[],seen=[];let destroyed=0;
 const Translator={availability:async()=>"available",create:async()=>({
   translate(text){seen.push(text);return new Promise((resolve,reject)=>ops.push({resolve,reject}));},
   destroy(){destroyed++;}
 })};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 return {Translator,ops,seen,flush,get destroyed(){return destroyed;}};
}
const pair={report:{sections:[{title:"첫째",body:"첫 본문"},{title:"둘째",body:"둘째 본문"}]}};
test("ordered chapters are published before final translation, one translation per string, immutable progress snapshots",async()=>{
 const mock=controlledTranslator(),progress=[];
 const localize=await createReportLocalizer("en",mock.Translator);
 const running=localize(pair,{onSection:part=>{progress.push({...part,originalTitle:part.section.title});part.section.title="caller cannot modify result";}});
 await mock.flush();mock.ops[0].resolve("First");await mock.flush();mock.ops[1].resolve("The first reading.");
 await mock.flush();assert.equal(progress.length,1);assert.equal(progress[0].originalTitle,"First");assert.equal(progress[0].total,2);
 assert.deepEqual(mock.seen,["첫째","첫 본문","둘째"]);
 mock.ops[2].resolve("Second");await mock.flush();mock.ops[3].resolve("The second reading.");
 const result=await running;
 assert.deepEqual(progress.map(it=>it.index),[0,1]);
 assert.deepEqual(mock.seen,["첫째","첫 본문","둘째","둘째 본문"]);
 assert.equal(result.localized.sections[0].title,"First");
 assert.equal(result.localized.sections[1].title,"Second");
 localize.dispose();localize.dispose();assert.equal(mock.destroyed,1);
});
test("later failure rejects final result with no fallback/progress for incomplete chapter",async()=>{
 const mock=controlledTranslator(),progress=[];
 const localize=await createReportLocalizer("en",mock.Translator);
 const run=localize(pair,{onSection:part=>progress.push(part.index)});
 const rejected=assert.rejects(run,/locale_translation_failed/);
 await mock.flush();mock.ops[0].resolve("First");await mock.flush();mock.ops[1].resolve("The first reading.");
 await mock.flush();mock.ops[2].resolve("둘째");
 await rejected;assert.deepEqual(progress,[0]);assert.equal(mock.seen.length,3);
 localize.dispose();
});
test("disposal and request cancellation cannot emit pending chapters as ready",async()=>{
 for(const stop of ["dispose","abort"]){
  const mock=controlledTranslator(),progress=[],ctl=new AbortController();
  const localize=await createReportLocalizer("en",mock.Translator);
  const run=localize(pair,{onSection:part=>progress.push(part),signal:ctl.signal});
  const rejected=assert.rejects(run);
  await mock.flush();mock.ops[0].resolve("First");await mock.flush();
  if(stop==="dispose")localize.dispose();else ctl.abort();
  mock.ops[1].resolve("The first reading.");await rejected;
  assert.deepEqual(progress,[]);assert.equal(mock.seen.length,2);
  localize.dispose();
 }
});
