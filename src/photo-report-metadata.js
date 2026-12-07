import {composePhotoConsultation} from "./photo-consultation.js";
import {photoReportVersion} from "./photo-culture.js";

export function photoReportMetadata(kind,report,id){
  if((kind!=="face"&&kind!=="palm")||report?.schemaVersion!==photoReportVersion)return null;
  const {takeaway,focus,sources}=report.consultation??{};
  const fallback=typeof takeaway==="string"&&Array.isArray(focus)&&Array.isArray(sources)
    ?null:composePhotoConsultation(kind,report.sections,id);
  const summary=typeof takeaway==="string"?takeaway:fallback?.takeaway;
  const topics=Array.isArray(focus)?focus:fallback?.focus??[];
  const references=Array.isArray(sources)?sources:fallback?.sources??[];
  return summary||topics.length||references.length?{takeaway:summary,focus:topics,sources:references}:null;
}
