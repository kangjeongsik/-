export const KEEPSAKE_PRICE=2000;
import {annualFocusOf,annualFocusReason,annualTopicWish,isAnnualR5} from "./annual-focus.js";
export const KEEPSAKE_REVISION="2027-gold-v1";
export const KEEPSAKE_WISHES=Object.freeze([
 {id:"wealth",title:"재물복",meaning:"풍요와 재물의 결실"},
 {id:"relationship",title:"인연복",meaning:"사랑과 좋은 인연"},
 {id:"achievement",title:"성취복",meaning:"학업·취업·사업의 성취"},
 {id:"peace",title:"평안복",meaning:"건강과 마음의 평온"}
]);
export const KEEPSAKE_STYLES=Object.freeze({
 modern:{title:"2027 행운 카드",description:"금빛 메달과 맞춤 소망 문구"},
 traditional:{title:"전통 부적",description:"붉은 문양과 금빛 낙관"}
});
export function keepsakeAssetKinds(style){
 return style==="modern"?["video","card","wallpaper"]:style==="traditional"?["video","card"]:[];
}
export function keepsakeStyles(product){
 return product==="premium"?["traditional","modern"]:product==="annual"?["modern"]:[];
}
export function keepsakeSelection(product,style,wish){
 return keepsakeStyles(product).includes(style)&&KEEPSAKE_WISHES.some(x=>x.id===wish)
  ?{product,style,wish,price:KEEPSAKE_PRICE,revision:KEEPSAKE_REVISION}:null;
}
export function eligibleKeepsake(result){
 return Boolean(keepsakeStyles(result?.type).length&&result?.report?.mode==="ai"&&!result.partial&&!result.failed&&
 typeof result.viewToken==="string"&&/^[a-f0-9]{48}$/u.test(result.viewToken));
}
// Raw natal element counts are not measured luck or a determination of yongshin.
// Only recommend a symbolic wish for a uniquely least-represented element; no invented ranking.
const elements=Object.freeze({
 "목":{name:"나무",wish:"achievement"},"화":{name:"불",wish:"achievement"},
 "토":{name:"흙",wish:"peace"},"금":{name:"쇠",wish:"wealth"},"수":{name:"물",wish:"relationship"}
});
export function keepsakeRecommendation(result){
 // R5 follows the area its own closing names, or recommends nothing. Element counts stay legacy/premium only.
 if(isAnnualR5(result)){
  const focus=annualFocusOf(result);
  return focus?{wish:annualTopicWish[focus.tend.topic],element:null,text:annualFocusReason(focus)}:null;
 }
 const counts=result?.charts?.[0]?.counts;
 if(!counts||Object.keys(elements).some(k=>!Number.isFinite(counts[k])||counts[k]<0||counts[k]>100))return null;
 const pairs=Object.keys(elements).map(key=>({key,count:counts[key]})).sort((a,b)=>a.count-b.count);
 if(pairs[0].count===pairs[1].count||pairs.reduce((n,x)=>n+x.count,0)===0)return null;
 const e=elements[pairs[0].key];
 return {wish:e.wish,element:e.name,text:"사주 원국의 오행 구성에서 "+e.name+" 기운이 상대적으로 적게 나타나요."};
}
export function keepsakePreviewPath(product,style,wish){
 return keepsakeSelection(product,style,wish)?"/keepsakes-preview-v1/"+style+"/"+wish+".jpg":null;
}
