export const products=[
  {key:"saju",name:"하루의 문",english:"THE GATE OF TODAY",price:5000,description:"오늘의 오행과 당신의 사주가 만나는 순간"},
  {key:"tarot",name:"운명의 카드",english:"THE SANCTUARY OF TAROT",price:5000,description:"직접 고른 세 장의 카드가 잇는 이야기"},
  {key:"couple",name:"인연의 여정",english:"JOURNEY OF TWO DESTINIES",price:7000,description:"두 사람의 서로 다른 기질과 함께 걸어갈 길"},
  {key:"premium",name:"프리미엄 종합운세",english:"JOURNEY OF DESTINY",price:9000,description:"태어난 순간부터 이어지는 나만의 운명 연대기"},
  {key:"annual",name:"사계절의 운명",english:"THE FOUR SEASONS OF DESTINY",price:7000,description:"한 해의 계절과 열두 달을 담은 운명서"},
  {key:"face",name:"관상 풀이",english:"THE MIRROR OF DESTINY",price:7000,description:"촬영한 얼굴의 형태와 전통 관상 문화를 만나보세요."},
  {key:"palm",name:"손금 풀이",english:"THE SECRET OF PALMISTRY",price:7000,description:"손바닥에서 확인되는 선과 전통 손금 문화를 만나보세요."}
];
export const isPhotoProduct=key=>key==="face"||key==="palm";

export function kioskId(value){
  return typeof value==="string"&&/^[a-z0-9_-]{1,40}$/iu.test(value)&&!Object.hasOwn(Object.prototype,value)?value:null;
}

export const validDay=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/u.test(value)&&
  Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;

export function catalogFor(settings,storeId,day,preview=false,deviceId){
  const store=Object.hasOwn(settings.stores??{},storeId)?settings.stores[storeId]:undefined;
  const device=Object.hasOwn(store?.devices??{},deviceId)?store.devices[deviceId]:undefined;
  return products.map((product,index)=>{
    const {key}=product;
    const base=settings.catalog?.[key],override=store?.catalog?.[key],deviceOverride=device?.catalog?.[key];
    const source=field=>Object.hasOwn(deviceOverride??{},field)?"기기":Object.hasOwn(override??{},field)?"매장":Object.hasOwn(base??{},field)?"본사 공통":Object.hasOwn((field==="price"?settings.prices:settings.salesEnabled)??{},key)?"이전 공통 설정":"기본값";
    const item={...product,enabled:settings.salesEnabled?.[key]??(!isPhotoProduct(key)&&key!=="annual"),order:index,
      price:settings.prices?.[key]??product.price,...base,...override,...device?.catalog?.[key]};
    if(key==="annual"&&item.annualMode==="seasonal"&&[12,1].includes(Number(day.slice(5,7))))
      item.name=base?.name||override?.name||device?.catalog?.[key]?.name?item.name:annualSaleYear(day,item.annualMode)+" 신년운세 · 시간의 극장";
    const sellable=item.enabled&&(!item.starts||item.starts<=day)&&(!item.ends||day<=item.ends);
    return {...item,sellable,priceSource:source("price"),enabledSource:source("enabled")};
  }).filter(item=>preview||item.sellable).sort((a,b)=>a.order-b.order);
}

export function settlementSnapshot(amount,contract={},exchangeRate=null){
  const {type="direct",supply=null,fee=null,storeBps=null,showTechnicalCost=false}=contract;
  const distributable=supply!==null&&fee!==null?Math.max(0,amount-supply-fee):null;
  const storeShare=type==="revenueShare"&&distributable!==null&&storeBps!==null?
    Math.floor(distributable*storeBps/10000):null;
  return {version:1,type,supply,fee,storeBps,storeShare,distributable,exchangeRate,showTechnicalCost};
}

const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000000;
const plain=v=>v&&typeof v==="object"&&!Array.isArray(v);
const itemKeys=new Set(["name","description","image","price","order","recommended","enabled","starts","ends","annualMode"]);
export function validCatalog(map){
  return plain(map)&&Object.entries(map).every(([key,item])=>products.some(p=>p.key===key)&&plain(item)&&
    Object.entries(item).every(([k,v])=>itemKeys.has(k)&&(
      ["price","order"].includes(k)?money(v)&&(k!=="price"||v>0):
      ["starts","ends"].includes(k)?v===""||validDay(v):
      ["enabled","recommended"].includes(k)?typeof v==="boolean":
      k==="annualMode"?key==="annual"&&["seasonal","year"].includes(v):
      k==="image"?typeof v==="string"&&(v===""||/^\/fortune-art\/[\w/-]+\.(?:webp|png|jpg)$/iu.test(v)):
      typeof v==="string"&&v.trim().length>0&&v.length<=(k==="name"?50:180)))&&
    (!item.starts||!item.ends||item.starts<=item.ends));
}
export function validContract(contract){
  return plain(contract)&&["direct","revenueShare","deviceSupply","subscription"].includes(contract.type)&&
    ["supply","fee"].every(key=>contract[key]==null||money(contract[key]))&&
    (contract.storeBps==null||money(contract.storeBps)&&contract.storeBps<=10000)&&
    (contract.showTechnicalCost==null||typeof contract.showTechnicalCost==="boolean");
}

export function annualSaleYear(day,mode){
  return Number(day.slice(0,4))+Number(mode==="seasonal"&&day.slice(5,7)==="12");
}
