import {usec} from "./ai-budget.js";

export const staffFaceContinuingRequested=env=>Object.hasOwn(env,"FORTUNE_STAFF_FACE_CONTINUING");
export function staffFaceContinuingConfig(env){
 const visionLimit=usec(env.FORTUNE_STAFF_FACE_CONTINUING_VISION_USD);
 const bomiLimit=usec(env.FORTUNE_STAFF_FACE_CONTINUING_BOMI_USD);
 const imageLimit=usec(env.FORTUNE_STAFF_FACE_CONTINUING_IMAGE_USD);
 const bomiRate=usec(env.FORTUNE_STAFF_FACE_CONTINUING_BOMI_VERIFIED_USD_PER_UNIT);
 if(env.FORTUNE_STAFF_FACE_CONTINUING!=="1"||!visionLimit||visionLimit<420000||visionLimit>4000000||
   !bomiLimit||bomiLimit>2000000||!imageLimit||imageLimit>4000000||visionLimit+bomiLimit+imageLimit>10000000||
   !bomiRate||bomiRate>300)return null;
 return {continuing:true,visionLimit,bomiLimit,imageLimit,bomiRate};
}
export const staffFaceLedgerObject=value=>Boolean(value&&typeof value==="object"&&!Array.isArray(value));
