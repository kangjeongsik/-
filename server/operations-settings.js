import {isPhotoProduct,kioskId,validCatalog,validContract,validDay} from "../src/product-catalog.js";

const invalid=()=>{throw Error("invalid_settings");};
const text=(value,max)=>typeof value==="string"&&value.trim().length<=max;
const own=(object,id)=>Object.hasOwn(object??{},id)?object[id]:null;

export function editDirectory(settings,input){
  const {kind,id,storeId,fromStore,name}=input??{};
  if(!kioskId(id)||!text(name,80)||!name.trim())invalid();
  settings.stores??={};
  const stores=settings.stores;
  if(kind==="store"){
    const {location,contact,contractStart,contractEnd,contract}=input;
    if(input.existing===false&&own(stores,id)||!text(location,200)||!text(contact,100)||!validContract(contract)||
      contractStart&&!validDay(contractStart)||contractEnd&&!validDay(contractEnd)||
      contractStart&&contractEnd&&contractStart>contractEnd)invalid();
    stores[id]={...own(stores,id),name:name.trim(),location:location.trim(),contact:contact.trim(),
      contractStart:contractStart||"",contractEnd:contractEnd||"",contract};
    return;
  }
  const next=own(stores,storeId),source=fromStore?own(stores,fromStore):null;
  const previous=source&&own(source.devices,id);
  if(kind!=="device"||!kioskId(storeId)||!next||fromStore&&!previous||typeof input.operating!=="boolean"||
    own(next.devices,id)&&fromStore!==storeId)invalid();
  next.devices??={};
  next.devices[id]={catalog:{},...previous,name:name.trim(),operating:input.operating};
  if(previous&&source!==next)delete source.devices[id];
}

export function editOperationsCatalog(settings,input){
  const {storeId="",deviceId="",catalog,supply,exchangeRate}=input??{};
  const store=storeId&&own(settings.stores,storeId),device=deviceId&&own(store?.devices,deviceId);
  if(storeId&&!store||deviceId&&!device||!validCatalog(catalog)||
    Object.entries(catalog).some(([key,row])=>Object.keys(row).some(field=>!["price","enabled","starts","ends"].includes(field))||
      isPhotoProduct(key)&&row.enabled===true))invalid();
  if(supply!==undefined&&(!store||device||supply!==null&&(!Number.isSafeInteger(supply)||supply<0||supply>10000000)))invalid();
  if(exchangeRate!==undefined&&(storeId||exchangeRate!==null&&(!Number.isFinite(exchangeRate)||exchangeRate<=0)))invalid();
  const target=device||store||settings;
  target.catalog={...target.catalog};
  for(const [key,row] of Object.entries(catalog))target.catalog[key]={...target.catalog[key],...row};
  if(!validCatalog(target.catalog))invalid();
  if(supply!==undefined)store.contract={type:"direct",...store.contract,supply};
  if(exchangeRate!==undefined)settings.exchangeRate=exchangeRate;
}
