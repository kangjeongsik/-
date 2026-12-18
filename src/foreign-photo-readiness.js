import {isPhotoProduct} from "./product-catalog.js";

const notice=Object.freeze({
  en:"Face and palm readings are not yet available in English. No photo will be taken and you will not be charged. Choose another reading or switch to 한국어.",
  ja:"観相・手相はまだ日本語に対応していません。撮影もお支払いも行われません。別の占いを選ぶか、한국어に切り替えてください。",
  "zh-CN":"面相和手相解读暂未提供简体中文服务。不会拍照，也不会扣费。请选择其他解读，或切换至 한국어。"
});

// Use before invoking any camera-related product choice, never after checkout.
// Korean keeps the same existing age, consent, readiness and transaction checks.
export function foreignPhotoBlock(kind,locale){
  if(!isPhotoProduct(kind)||locale==="ko")return null;
  return Object.hasOwn(notice,locale)?notice[locale]:notice.en;
}
