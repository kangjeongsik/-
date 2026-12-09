import assert from "node:assert/strict";
import test from "node:test";
import {annualMobileReportModel} from "../src/annual-mobile-report-model.js";

const part=(key,body=key)=>({key,body,title:key});
test("annual report sorts twelve unique canonical months and preserves original text",()=>{
 const original="12월: 첫 문장.\n\n  다음 문장과 \"인용\"입니다.  ";
 const sections=[part("winter","계절 자료 원문"),part("month12",original),part("summary","한 해 자료 원문"),
   part("closing"),part("month1"," \n"),...Array.from({length:11},(_,i)=>part("month"+(11-i))),
   part("month12","다른 중복 본문"),part("wealth"),part("career"),part("love"),part("autumn"),part("spring"),part("summer")];
 const report=annualMobileReportModel({annualYear:2027,report:{sections}});
 assert.deepEqual(report.months.map(x=>x.month),Array.from({length:12},(_,i)=>i+1));
 assert.equal(report.months.at(-1).section.body,original);
 assert.equal(report.months.at(-1).id,"annual-month-12");
 assert.equal(report.months[0].id,"annual-month-01");
 assert.equal(report.seasons.at(-1).section.body,"계절 자료 원문");
 assert.deepEqual(report.seasons.map(x=>x.key),["spring","summer","autumn","winter"]);
 assert.deepEqual(report.topics.map(x=>x.key),["wealth","career","love"]);
 assert.equal(report.summary.body,"한 해 자료 원문");
 assert.equal(report.other.length,0);
});
test("partial reports only expose months and groups that actually exist",()=>{
 const report=annualMobileReportModel({annualYear:null,partial:true,report:{sections:[part("month5"),part("month2"),part("month4",""),part("futureExtra"),part("month01"),null]}});
 assert.equal(report.year,null);
 assert.deepEqual(report.months.map(x=>x.month),[2,5]);
 assert.deepEqual(report.other.map(x=>x.key),["futureExtra","month01"]);
 assert.equal(report.summary,undefined);
 assert.equal(report.closing,undefined);
 assert.deepEqual(report.seasons,[]);
 assert.deepEqual(report.topics,[]);
 assert.deepEqual(annualMobileReportModel(null).months,[]);
});
