import assert from "node:assert/strict";
import {prepareReport} from "../server/report.js";
import {calculateSaju} from "../server/saju.js";
import {destinyTiming} from "../server/destiny-evidence.js";

const person={birth:"1992-08-21",time:"14:20",calendar:"solar",gender:"female"};
const day="2027-02-04";
const annual=prepareReport("annual",{person,annualYear:2027},"2026-12-07");
assert.equal(annual.evidence.annualYear,2027);
const feb=annual.evidence.timing.months[1];
assert.equal(feb.label,"2027년 2월");
const times=["10:44","10:48"];
const sample=times.map(time=>{
 const birth=calculateSaju({...person,birth:day,time});
 const timing=destinyTiming(day,annual.charts[0],time+":00");
 return {time,referenceYear:timing.asOf,birthYear:birth.rawPillars[0],birthMonth:birth.rawPillars[1]};
});
const checks=[
 {name:"lipchun-KST",expected:"2027-02-04 10:46",actual:feb.segments[1]?.starts?.slice(0,16)},
 {name:"before versus after seasonal year",expected:"병오 → 정미",actual:sample.map(x=>x.referenceYear).join(" → ")},
 {name:"before versus after natal year",expected:"丙午 → 丁未",actual:sample.map(x=>x.birthYear).join(" → ")},
 {name:"before versus after natal month",expected:"辛丑 → 壬寅",actual:sample.map(x=>x.birthMonth).join(" → ")}
].map(x=>({...x,pass:x.expected===x.actual}));
console.log(JSON.stringify({source:"https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2027",precision:"minute",zone:"Asia/Seoul",annualLabel:feb.label,sample,checks},null,2));
if(checks.some(c=>!c.pass))process.exitCode=1;