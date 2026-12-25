import {premiumSpokenTargets} from "./premium-spoken-flow.js";
import {validateReviewYear} from "./reading-quality-review.js";
export const premiumVisibleTargets=Object.freeze({...premiumSpokenTargets,career:500});
const issue=(code,sectionKeys)=>Object.assign(Error(code),{sectionKeys});
const yearTokens=text=>[...String(text??"").matchAll(/\b(20\d{2})\s*(?:년|(?=[./-]\d{1,2}))/gu)].map(m=>Number(m[1]));

export function computedPremiumYear(note,year,review){
  if(!Number.isInteger(year)||year<2000||year>2099||typeof note?.headline!=="string"||typeof note.body!=="string")
    throw issue("missing_sections",["annual"]);
  const first=note.body.split(/\r?\n\s*\r?\n/u)[0];
  if([...yearTokens(note.headline),...yearTokens(first)].some(value=>value!==year))
    throw issue("report_title_or_period_mismatch",["annual"]);
  const lead=note.headline.trim().replace(new RegExp("^"+year+"\\s*년(?:의(?=\\s))?\\s*(?:[·:–—-]\\s*)?","u"),"");
  if(!lead||yearTokens(lead).length)throw issue("report_title_or_period_mismatch",["annual"]);
  const next={...note,headline:year+"년 · "+lead};
  validateReviewYear(review,next,year);
  return next;
}
