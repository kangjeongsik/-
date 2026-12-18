import {createHash,timingSafeEqual} from "node:crypto";
const keyPattern=/^[a-f0-9]{64}$/u;
export function acceptsCustomerFaceKey(key,digest){
  if(typeof key!=="string"||typeof digest!=="string"||!keyPattern.test(key)||!keyPattern.test(digest))return false;
  return timingSafeEqual(createHash("sha256").update(key,"ascii").digest(),Buffer.from(digest,"hex"));
}
export const customerFaceOnly=(session,kind)=>!session||kind==="face";
// Keep integer accounting and individual charge estimates, without a business cap for the verified owner.
export const ownerFaceBudget=(campaign,owner)=>owner===true&&campaign?.continuing===true?{...campaign,limit:Number.MAX_SAFE_INTEGER}:campaign;
