export function coupleNarrationLimit(duration,script){
  // Honor actual speech rather than clipping it at the caption estimate.
  const speechBudget=Array.from(script).length*260;
  return Math.max(duration+15000,Math.min(90000,speechBudget+16000));
}
export function coupleReadingFinished({elapsed,duration,limit,state,settled}){
  if(state==="ended"&&settled)return true;
  if(state==="unavailable")return elapsed>=duration;
  return elapsed>=limit;
}
