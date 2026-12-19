import test from "node:test";
import assert from "node:assert/strict";
import {beginTestTransaction,finishTestTransaction,testTransactions,noteTestVoice} from "./rehearsal-transactions.js";
const base={key:"rehearsal:internal:TEST-K1234567890",receipt:"TEST-K1234567890",productKey:"face",device:{label:"pc1-test",key:"a"},price:7000,now:1234567,exchangeRate:1400};
test("a test AI transaction is exactly zero collected, retains the catalog price, and keeps unknown cost separate",()=>{
 const ledger={};
 const id=beginTestTransaction(ledger,base);
 assert.equal(beginTestTransaction(ledger,{...base,price:9000}),id);
 assert.throws(()=>beginTestTransaction(ledger,{...base,productKey:"annual"}),/conflict/);
 finishTestTransaction(ledger,id,{complete:true,estimatedUsd:.2});
 ledger.entries={analysis:{orderId:base.key,status:"settled",actual:280000},"face-edit:one":{orderId:base.key,status:"settled",actual:18000},
  "face-edit:unknown":{orderId:base.key,status:"uncertain",amount:400000},other:{orderId:"another",status:"settled",actual:500000}};
 noteTestVoice(ledger,base.key);
 assert.deepEqual(testTransactions(ledger),[{id:base.receipt,createdAt:new Date(base.now).toISOString(),productKey:"face",deviceId:"pc1-test",
  listPriceKrw:7000,chargedKrw:0,status:"complete",estimatedCostMicroUsd:218000,estimatedCostKrw:305,
  unconfirmedCostMicroUsd:400000,estimatedVoiceCostKrw:null,unconfirmedCostKrw:560,fxRateDate:null,hasUnconfirmedCost:true,voiceCostUnpriced:true}]);
 assert.equal(finishTestTransaction(ledger,id,{complete:false}),false);
 assert.equal(Object.keys(ledger.testTransactions).length,1);
 assert(!JSON.stringify(testTransactions(ledger)).includes("rehearsal:internal"));
});
test("PC1 tester and same-browser kiosk see only their respective tests",()=>{
 const ledger={},id=beginTestTransaction(ledger,base);
 beginTestTransaction(ledger,{...base,key:"another",receipt:"TEST-K9999999999",device:{label:"browser-42",key:"b"}});
 assert.throws(()=>beginTestTransaction(ledger,{...base,key:"spoof",receipt:"K1234567890"}));
 finishTestTransaction(ledger,id,{complete:false});
 assert.equal(testTransactions(ledger,{deviceId:"pc1-test"})[0].status,"failed");
 assert.equal(testTransactions(ledger,{browserKey:"b",now:base.now})[0].status,"pending");
 assert.equal(testTransactions(ledger,{browserKey:"b",now:base.now+600001})[0].status,"failed");
 assert.deepEqual(testTransactions(ledger,{browserKey:"other"}),[]);
 assert.equal(testTransactions(ledger).length,2);
 assert.equal(testTransactions(ledger,{deviceId:"pc1-test"})[0].estimatedCostMicroUsd,null);
});
