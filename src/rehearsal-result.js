import {prepareReport,demoReport} from "../server/report.js";
import {createCertificate} from "../server/couple.js";
import {photoConsultationSample} from "./photo-scenarios.js";
import {seoulDay} from "./kiosk-review.js";
import {annualExampleSections} from "./annual-theater-preview.jsx";
export function rehearsalResult(kind,input,id){
 const p=prepareReport(kind,input,seoulDay());
 const curated=p.kind==="tarot"&&Boolean(p.evidence.questionId);
 const result={id,type:kind,title:p.config.title,charts:p.charts,cards:p.cards,topic:p.topic,
   readingDate:p.today,createdAt:new Date().toISOString(),report:demoReport(curated?{...p,curatedTarot:true}:p)};
 if(kind==="premium"){result.timing=p.evidence.timing;result.lifeStage=p.adaptation?.people[0]?.stage;}
 if(kind==="couple"){
   result.certificate=createCertificate(p,input);
   result.comparison=p.evidence.comparison;
   result.relationshipType=p.evidence.relationshipType;
 }
 if(kind==="annual"){
   const sampleCase=Number(input.person?.birth?.slice(-2))%2?"a":"b";
   result.annualYear=p.evidence.annualYear;
   result.report={mode:"demo",sections:annualExampleSections(sampleCase)};
   if(result.annualYear===2027)result.previewReportUrl="/kiosk-demo?case="+sampleCase+"&report=1";
 }
 return result;
}
export function rehearsalPhoto(kind,id){
 const result=photoConsultationSample(kind,0);
 return {...result,id,report:{...result.report,mode:"demo"}};
}
