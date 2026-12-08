import assert from "node:assert/strict";
import test from "node:test";
import {selectCoupleClosing,coupleClosingPairCount,attachCoupleClosing} from "./couple-closing.js";
import {createReport,demoReport,prepareReport} from "./report.js";
import {evidenceIds,previewOverview} from "./report-editorial.js";
import {consultationScenes,sceneNarrationText} from "../src/consultation-scenes.js";
const profile=(role,dayMaster="갑")=>({dayMaster,themes:{[role]:[{place:"일주",layer:"본기",role:"근거"}]}});
const evidence=(a,b,relationshipType="연인",scope)=>({names:["해인","유진"],profiles:[profile(a),profile(b,"을")],relationshipType,...(scope?{relationshipScope:scope}:{})});
const resolve=(a,b,ages,relation,scope)=>selectCoupleClosing(evidence(a,b,relation,scope),{ages});

test("all fifteen underlying trait pairings have distinct complete alternatives",()=>{
 const roles=["autonomy","expression","resources","responsibility","reflection"],lines=new Set();
 for(const [i,a] of roles.entries())for(const b of roles.slice(i)){
   const line=resolve(a,b,[35,38],"썸");
   assert.ok(line.length>20);assert.doesNotMatch(line,/\b[AB]\b/u);lines.add(line);
 }
 assert.equal(coupleClosingPairCount,15);assert.equal(lines.size,15);
});
test("strong final lines use evidence and each age group; 50+ remains gentle",()=>{
 assert.match(resolve("autonomy","autonomy",[15,16],"연인","youth"),/결승 진출자/u);
 assert.match(resolve("reflection","reflection",[25,27]),/밀당이 아니라 거리두기/u);
 assert.match(resolve("resources","responsibility",[32,33]),/비밀리에 운영/u);
 assert.match(resolve("expression","responsibility",[42,45]),/허리 걱정/u);
 assert.match(resolve("expression","responsibility",[46,50]),/덕분에 편했어/u);
 assert.match(resolve("autonomy","autonomy",[52,62]),/그 방식이 왜 편한지/u);
});
test("age-gap lines address the right partner regardless of order, and do not show for friends or missing traits",()=>{
 const forward=evidence("responsibility","autonomy"),reverse={...forward,names:[...forward.names].reverse(),profiles:[...forward.profiles].reverse()};
 const line=selectCoupleClosing(forward,{ages:[25,44]});
 assert.match(line,/^유진 씨, 이건 평생 업고/u);
 assert.equal(selectCoupleClosing(reverse,{ages:[44,25]}),line);
 for(const [ages,relation,scope] of [[[16,41],"연인","youth"],[[13,18],"연인","youth"],[[25,44],"친구"],[[25,44],"썸"],[[25,null],"연인"],[[25,44],"연인","restricted"]]){
    assert.doesNotMatch(resolve("responsibility","autonomy",ages,relation,scope),/업고|졸업식|연애|데이트/u);
 }
 assert.doesNotMatch(resolve("invalid","autonomy",[25,44]),/업고/u);
});
test("a separate final line is narrated once, after the report and before the finale; never on partial or other products",()=>{
 const section={key:"advice",title:"마지막 조언",body:"좋았던 이야기도 서로 나눠 보세요."};
 const result={type:"couple",report:{sections:[section],coupleClosingLine:"이것은 끝에 한 번만 들려줄 문장입니다."}};
 const scene=consultationScenes(result);
 assert.equal(scene.filter(s=>s.key==="couple-last-word").length,1);
 assert.equal(scene.at(-2).key,"couple-last-word");
 assert.match(sceneNarrationText(scene.at(-2)),/끝에 한 번만/u);
 assert.equal(scene.at(-1).key,"final");
 assert.ok(!consultationScenes({...result,partial:true}).some(s=>s.key==="couple-last-word"));
 assert.ok(!consultationScenes({...result,type:"tarot"}).some(s=>s.key==="couple-last-word"));
 assert.deepEqual(result.report.sections,[section]);
});
test("normal AI result and demo use a local closer without putting raw ages or new sections into report or prompt",async()=>{
 const person={name:"해인",birth:"1998-01-21",time:"",timeUnknown:true,gender:"female",calendar:"solar"};
 const partner={...person,name:"유진",birth:"1980-02-12",gender:"male"};
 const prepared=prepareReport("couple",{person,partner,relationship:"partners"},"2026-12-08");
 prepared.evidence.profiles=[profile("responsibility"),profile("autonomy","을")];
 const requests=[];
 const report=await createReport({responses:{create:async request=>{
    requests.push(request);
    const keys=Object.keys(request.text.format.schema.properties.sections.properties);
    const sections=Object.fromEntries(keys.map(key=>[key,prepared.labels[key]+"에서 서로 다른 흐름을 확인합니다."]));
    return {status:"completed",output_text:JSON.stringify({sections,overview:previewOverview("couple"),
      grounding:Object.fromEntries(keys.map(key=>[key,evidenceIds(prepared)]))})};
 }}},"gpt-5.2",prepared);
 assert.equal(report.sections.length,15);
 assert.match(report.coupleClosingLine,/평생 업고/u);
 assert.equal(demoReport(prepared).coupleClosingLine,report.coupleClosingLine);
 assert.ok(requests.length>=1);
 assert.doesNotMatch(JSON.stringify(requests),/coupleClosingLine|1998-01-21|1980-02-12/u);
 assert.doesNotMatch(JSON.stringify(report),/1998-01-21|1980-02-12/u);
 assert.ok(!Object.hasOwn(attachCoupleClosing({kind:"tarot"},{sections:[{key:"advice"}]}),"coupleClosingLine"));
});
