import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {mobileStoreSales} from "../src/operations-mobile.mjs";

test("registered stores keep labels and zero sales; mocks never affect revenue",()=>{
  const result=mobileStoreSales([{storeId:"north",name:"North"},{storeId:"south",name:"South"}],[
    {storeId:"north",amount:7000},
    {storeId:"north",amount:10000,refunded:true,refundAmount:4000},
    {storeId:"north",amount:4000,cancelled:true},
    {storeId:"east",amount:9000,mock:true},
  ]);
  assert.deepEqual(result,[{id:"north",name:"North",count:3,gross:21000,net:13000},{id:"south",name:"South",count:0,gross:0,net:0}]);
});
test("unregistered historical store remains auditable",()=>{
  assert.deepEqual(mobileStoreSales([],[{storeId:"retired",amount:5500}]),[{id:"retired",name:"retired",count:1,gross:5500,net:5500}]);
});
test("install target opens only the operations entry and includes real PNG icons",()=>{
  const manifest=JSON.parse(fs.readFileSync("public/operations.webmanifest","utf8"));
  assert.equal(manifest.id,"/operations");
  assert.equal(manifest.start_url,"/operations");
  assert.equal(manifest.scope,"/operations");
  assert.equal(manifest.display,"standalone");
  for(const icon of manifest.icons){
    const png=fs.readFileSync("public"+icon.src);
    assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16)+"x"+png.readUInt32BE(20),icon.sizes);
  }
});
