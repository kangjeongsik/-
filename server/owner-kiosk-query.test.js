import {test} from "node:test";
import assert from "node:assert/strict";
import {ownerKioskQuery} from "./owner-kiosk-query.js";
const settings={stores:{direct1:{name:"Direct1",devices:{kiosk1:{name:"Kiosk1",operating:true}},contact:"secret"},other:{name:"Other",devices:{secretDevice:{name:"Secret location",operating:true}}}},paymentProvider:"secret"};
const actor={role:"owner",storeId:"direct1"};
const options={actor,settings,configuredStore:"direct1",configuredDevice:"kiosk1",paymentStatus:"unavailable",offers:[{customerSellable:true}],transactions:[{storeId:"direct1",mock:false},{storeId:"direct1",mock:true},{storeId:"other",mock:true}]};
test("owner current registered device, customer payment held, other store and detail excluded",()=>{
 const view=ownerKioskQuery(options);assert.equal(view.storeName,"Direct1");assert.equal(view.registeredDeviceCount,1);assert.equal(view.mockCount,1);assert.equal(view.serverDevice.customerSaleReady,false);assert.equal(view.serverDevice.paymentStatus,"unavailable");assert.equal(view.remoteControl,false);assert(!JSON.stringify(view).includes("secret"));
});
test("wrong-store and unknown current binding never expose device or offer status",()=>{
 for(const patch of [{configuredStore:"other",configuredDevice:"secretDevice"},{configuredDevice:"notregistered"}])assert.equal(ownerKioskQuery({...options,...patch}).serverDevice,null);
 assert.equal(ownerKioskQuery({...options,actor:{role:"owner",storeId:"unregistered"}}).registered,false);
});
test("only owner role not pending password; no arbitrary role or supplied store",()=>{
 for(const actor of [{role:"hq",storeId:"direct1"},{role:"tester",storeId:"direct1"},{role:"owner",storeId:"direct1",mustChange:true},null])assert.equal(ownerKioskQuery({...options,actor}),null);
 assert.equal(ownerKioskQuery({...options,paymentStatus:"mock"}).serverDevice.customerSaleReady,false);
});
