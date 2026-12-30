import {kioskId} from "../src/product-catalog.js";

const own=(object,key)=>Object.hasOwn(object??{},key)?object[key]:null;
// Read-only display context. This is not device authentication, launch, or remote control.
export function ownerKioskQuery({actor,settings,configuredStore,configuredDevice,offers=[],paymentStatus,transactions=[]}){
 if(actor?.role!=="owner"||actor.mustChange||!kioskId(actor.storeId))return null;
 const store=own(settings.stores,actor.storeId);
 const device=actor.storeId===configuredStore&&kioskId(configuredDevice)?own(store?.devices,configuredDevice):null;
 const serverDevice=device?{id:configuredDevice,name:device.name??configuredDevice,operating:device.operating===true,
   paymentStatus:paymentStatus==="unavailable"?"unavailable":paymentStatus==="mock"?"mock":"not_verified",
   customerSaleReady:paymentStatus==="ready"&&device.operating===true&&offers.some(x=>x.customerSellable===true)}:null;
 const scoped=transactions.filter(t=>t.storeId===actor.storeId);
 return {storeName:store?.name??actor.storeId,registered:!!store,
   registeredDeviceCount:Object.keys(store?.devices??{}).length,serverDevice,
   mockCount:scoped.filter(t=>t.mock===true).length,staffIncluded:false,remoteControl:false};
}
