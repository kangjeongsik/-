import {products,isPhotoProduct} from "./product-catalog.js";

export const lobbyProductNames={
  saju:"오늘의 사주",tarot:"타로 카드",couple:"커플 애정궁합",
  premium:"프리미엄 종합사주",annual:"올해의 운세",face:"관상 풀이",palm:"손금 풀이"
};

export function kioskCatalog(settings,rehearsal=false){
  const saleOffers=Array.isArray(settings.offers)?settings.offers.filter(item=>
    item&&(rehearsal||!isPhotoProduct(item.key))&&Object.hasOwn(lobbyProductNames,item.key)&&item.sellable!==false):[];
  const menu=new Map([...(Array.isArray(settings.menuOffers)?settings.menuOffers:[]),...saleOffers]
    .filter(Boolean).map(item=>[item.key,item]));
  const cards=products.filter(base=>settings.catalogPolicy===1?menu.has(base.key):!rehearsal||saleOffers.some(item=>item.key===base.key)).map((base,index)=>({
    ...base,price:settings.prices?.[base.key]??base.price,order:index,...menu.get(base.key)
  })).sort((a,b)=>a.order-b.order).map(item=>[item.key,item.name,item.price,item]);
  return {cards,available:new Set(saleOffers.map(({key})=>key)),saleOffers};
}

export async function readKioskSettings(origin,send=fetch){
  const response=await send(origin+"/api/settings",{
    headers:{"X-Fortune-Kiosk":"1"},cache:"no-store",signal:AbortSignal.timeout(5000)
  });
  if(!response.ok)throw Error("settings_unavailable");
  const data=await response.json();
  if(!data||!Array.isArray(data.offers))throw Error("settings_unavailable");
  return data;
}
