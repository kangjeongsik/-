import {premiumOpusPolicy} from "./premium-opus-production.js";
import {coupleOpusPolicy} from "./couple-opus-production.js";
import {annualOpusPolicy} from "./annual-opus-production.js";
import {tarotOpusPolicy} from "./tarot-opus-production.js";
export const allFiveOpusRequired=(env=process.env)=>env.FORTUNE_ALL_FIVE_OPUS_REQUIRED==="1";
const requiredKinds=new Set(["face","premium","couple","annual","tarot"]);
export const requiresOpusNewReceipt=(kind,env=process.env)=>allFiveOpusRequired(env)&&requiredKinds.has(kind);
// Only a newly resolved Opus snapshot satisfies the explicit migration. Historical receipts bypass this new-sale gate.
const policies={premium:["premiumPolicyAtPayment",premiumOpusPolicy],couple:["couplePolicyAtPayment",coupleOpusPolicy],annual:["annualPolicyAtPayment",annualOpusPolicy],tarot:["tarotPolicyAtPayment",tarotOpusPolicy]};
export function newOpusSnapshotReady(kind,snapshot,env=process.env){
 if(!requiresOpusNewReceipt(kind,env))return true;
 // Existing face camera sales remain unavailable until a separately approved paid-face admission/snapshot route exists.
 const [key,policy]=policies[kind]??[];
 return Boolean(key&&snapshot?.reportModelAtPayment==="claude-opus-5-6"&&snapshot[key]===policy);
}
