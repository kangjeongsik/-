import {editConfig} from "./face-transform-provider.js";

// Hard sunset: December 19 23:59:59 in Seoul. This campaign can never be reopened by changing environment.
const sunset=Date.parse("2026-12-19T23:59:59+09:00");
export function staffFaceTransformConfig(env=process.env,continuing=null){
  if(continuing?.continuing===true){
    if(env.FORTUNE_STAFF_FACE_CONTINUING_IMAGE_APPROVED!=="1"||env.FORTUNE_FACE_EDIT_MODE!=="staff-continuing")return null;
    const base=editConfig({...env,FORTUNE_FACE_EDIT_MODE:"rehearsal"},true);
    const aggregate=continuing.imageLimit;
    if(!base||base.ceiling>650000||!Number.isSafeInteger(aggregate)||aggregate<base.ceiling||aggregate>4000000)return null;
    return {...base,continuing:true,aggregate};
  }
  if(env.FORTUNE_STAFF_FACE_TRANSFORM!=="1"||env.FORTUNE_FACE_EDIT_MODE!=="staff-pilot")return null;
  const base=editConfig({...env,FORTUNE_FACE_EDIT_MODE:"rehearsal"},true);
  const parsed=Date.parse(env.FORTUNE_STAFF_FACE_TRANSFORM_EXPIRES);
  if(!base||base.ceiling>650000||!Number.isFinite(parsed)||parsed>sunset)return null;
  return {...base,expires:parsed};
}
