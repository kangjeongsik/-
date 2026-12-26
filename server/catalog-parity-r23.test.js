import assert from "node:assert/strict";
import test from "node:test";
import {catalogFor} from "../src/product-catalog.js";
import {effectiveCatalog,catalogMenu,changedAdminSettings,recordingKeys,saleHeld} from "../src/catalog-policy.js";
import {kioskCatalog} from "../src/kiosk-catalog.js";
import {isRehearsalSelection,rehearsalOffers} from "../src/rehearsal-menu.js";
const cfg={prices:{saju:3000,palm:3000},salesEnabled:{saju:false,palm:false},catalog:{saju:{price:5000,enabled:false},annual:{enabled:true},face:{enabled:true},palm:{enabled:false}},stores:{default:{catalog:{saju:{price:3000,enabled:true}},devices:{default:{catalog:{tarot:{price:7500}}}}}}};
const rows=()=>catalogFor(cfg,"default","2026-12-26",true,"default");
test("HQ and runtime scope preserve overrides, prices and provenance",()=>{
 const a=catalogFor(cfg,"","2026-12-26",true,"").find(x=>x.key==="saju"), b=rows().find(x=>x.key==="saju");
 assert.equal(a.price,5000);assert.equal(a.enabled,false);assert.equal(a.priceSource,"본사 공통");assert.equal(b.price,3000);assert.equal(b.enabled,true);assert.equal(b.priceSource,"매장");
 assert.equal(rows().find(x=>x.key==="tarot").priceSource,"기기");
});
test("prelaunch ordinary customer cannot charge, authorized TEST is limited to five",()=>{
 const a=effectiveCatalog(rows(),{prelaunch:true}), ordinary=catalogMenu(a,{prelaunch:true}), staff=catalogMenu(a,{prelaunch:true,staff:true,annualYear:2027});
 assert.equal(a.some(x=>x.customerSellable),false);assert.deepEqual(ordinary.map(x=>x.key),recordingKeys);assert.equal(ordinary.some(x=>x.sellable),false);
 assert.deepEqual(staff.filter(x=>x.sellable).map(x=>x.key),recordingKeys);assert.equal(staff.find(x=>x.key==="tarot").price,7500);assert.match(staff.find(x=>x.key==="annual").name,/2027/);
 assert.deepEqual(catalogMenu(a,{prelaunch:true,staff:true,selection:["face"],ownerFace:true}).map(x=>x.key),["face"]);
});
test("legacy override never activates held saju/palm and face remains payment-locked",()=>{
 const x=effectiveCatalog(rows()), visible=catalogMenu(x), customer=kioskCatalog({catalogPolicy:1,menuOffers:visible,offers:visible});
 assert.equal(saleHeld("saju"),true);assert.equal(saleHeld("palm"),true);assert.equal(x.find(x=>x.key==="saju").configuredSellable,true);assert.deepEqual(x.filter(x=>["saju","palm","face"].includes(x.key)).map(x=>x.customerSellable),[false,false,false]);
 assert.deepEqual(customer.cards.map(x=>x[0]),["tarot","couple","premium","annual"]);
 assert.equal(customer.available.has("saju"),false);
});
test("configured sale, provider, voice, and model guard are not conflated",()=>{
 const m=effectiveCatalog(rows(),{modelReady:k=>k!=="tarot",voiceReady:k=>k!=="annual"});
 assert.equal(m.find(x=>x.key==="tarot").saleBlockReason,"AI 모델 준비 보류");assert.equal(m.find(x=>x.key==="annual").saleBlockReason,"음성 준비 보류");
 assert.equal(catalogMenu(effectiveCatalog(rows(),{paymentReady:false})).length,0);
});
test("scope legacy fields and derived settings cannot accidentally be sent by general UI",()=>{
 const base={prices:{saju:3000},offers:[],stores:{},storyMusic:true,reportModel:"old"};
 const draft={...base,prices:{saju:1},stores:{x:{}},storyMusic:false,reportModel:"new",offers:[{}]};
 assert.deepEqual(changedAdminSettings(base,draft),{storyMusic:false,reportModel:"new"});
});
test("day/palm unavailable in staff selection and forged selection cannot enable",()=>{
 assert.equal(isRehearsalSelection(["saju"]),false);assert.equal(isRehearsalSelection(["palm"]),false);assert.equal(isRehearsalSelection(recordingKeys),true);
 assert.deepEqual(rehearsalOffers(rows()).map(x=>x.key),recordingKeys);
 assert.deepEqual(catalogMenu(effectiveCatalog(rows(),{prelaunch:true}),{prelaunch:true,staff:true,selection:["saju","palm"]}).filter(x=>x.sellable),[]);
});
