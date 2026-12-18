import {usec} from "./ai-budget.js";

export const pilotVisionAmount=420000;
export const pilotBomiMax=360000;
const previousEnd=Date.parse("2026-12-18T12:30:00Z");
const hardEnd=Date.parse("2026-12-19T14:59:59Z");
export const pilotRequested=env=>Object.hasOwn(env,"FORTUNE_STAFF_FACE_PILOT");
export function singleFacePilotConfig(env){
 const raw=env.FORTUNE_STAFF_FACE_PILOT_UNTIL??"";
 const endsAt=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw)?Date.parse(raw):NaN;
 const bomiLimit=usec(env.FORTUNE_STAFF_FACE_PILOT_BOMI_USD);
 const rate=usec(env.FORTUNE_STAFF_FACE_PILOT_BOMI_VERIFIED_USD_PER_UNIT);
 if(env.FORTUNE_STAFF_FACE_PILOT!=="1"||!Number.isSafeInteger(endsAt)||endsAt<=previousEnd||endsAt>hardEnd||
   !bomiLimit||bomiLimit>pilotBomiMax||!rate||rate>300)return null;
 return {startsAt:previousEnd,endsAt,bomiLimit,rate};
}
