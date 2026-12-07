import {products} from "./product-catalog.js";
export const rehearsalKeys=Object.freeze(products.map(item=>item.key));
export function isRehearsalSelection(value) {
  return Array.isArray(value)&&value.length<=rehearsalKeys.length&&value.every(key=>rehearsalKeys.includes(key))&&new Set(value).size===value.length;
}
export function rehearsalOffers(items, selected= rehearsalKeys, annualYear) {
  return items.filter(item=>selected.includes(item.key)).map(item=>({...item,sellable:true,
    ...(item.key==="annual"?{name:annualYear+" 신년운세 · 시간의 극장",annualMode:"seasonal"}:{})}));
}
