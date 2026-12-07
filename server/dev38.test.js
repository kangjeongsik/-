import assert from "node:assert/strict";
import test from "node:test";
import {captureGeometry} from "../src/photo-landmarks.js";
import {productCostOverview} from "./operations.js";

test("missing or ambiguous landmarks produce no overlay; palm points never become creases",()=>{
  assert.ok(captureGeometry({faceLandmarks:[]},"face").error);
  const points=Array.from({length:21},()=>({x:.5,y:.5}));
  for(const [i,x,y] of [[0,.5,.77],[4,.27,.49],[5,.39,.50],[8,.38,.25],[9,.5,.49],[12,.50,.19],
    [13,.60,.51],[16,.61,.24],[17,.69,.56],[20,.72,.35]])points[i]={x,y};
  const hand={landmarks:[points],handedness:[[{score:.98,categoryName:"Right"}]]};
  assert.ok(captureGeometry(hand,"palm","left").error);
  const geometry=captureGeometry(hand,"palm","right");
  assert.equal(geometry.markers.length,6);
  // The capture guide uses only landmark connections. Creases are verified
  // later from the captured photo and must not be fabricated from finger joints.
  const landmarkGuides=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20],[5,9,13,17]];
  assert.deepEqual(geometry.paths,landmarkGuides.map(path=>path.map(index=>points[index])));
  assert.equal(geometry.creases,undefined);
  assert.ok(geometry.detailBounds.left>geometry.bounds.left);
  assert.ok(geometry.detailBounds.top>geometry.bounds.top);
  points[8]={x:.39,y:.56};
  assert.match(captureGeometry(hand,"palm","right").error,/손가락을 살짝 벌려/u);
  points[8]={x:.38,y:.25};
  points[20].x=.99;
  assert.ok(captureGeometry(hand,"palm","right").error);
});
test("known technical costs, estimates and reconciled charges remain separate",()=>{
  const costs=productCostOverview([{productKey:"palm",amount:7000,providerInvoice:{amountUsd:.1},
    reportAttempts:[{aiKrw:70,usage:{imageAnalysis:true,input:100}},{code:"photo_retake"}],
    voiceAudit:{estimated:{estimatedCredits:3}}}]).palm;
  assert.equal(costs.imageAiKrw,70);
  assert.equal(costs.pricedTextAttempts,0);
  assert.equal(costs.pricedImageAttempts,1);
  assert.equal(costs.pricedVoiceEntries,0);
  assert.equal(costs.billedUsd,.1);
  assert.equal(costs.estimatedVoiceCredits,3);
  assert.equal(costs.unknownAiAttempts,1);
});

test("HQ contribution excludes incomplete or refunded rows without charging supply twice",()=>{
  const order={productKey:"annual",amount:10000,settlement:{type:"revenueShare",supply:2000,fee:500,storeShare:3000},
    narrationRequestedAt:"2026-11-30",voiceAudit:{estimatedKrw:60},
    providerInvoice:{amountUsd:.5},reportAttempts:[{aiKrw:300},{aiKrw:140,code:"provider_timeout"}]};
  const result=productCostOverview([
    order,{...order,voiceAudit:null},{...order,refund:{amount:10000}}
  ]).annual;
  assert.equal(result.contributionKrw,6000);
  assert.equal(result.contributionOrders,1);
  assert.equal(result.supplyKrw,6000);
  assert.equal(result.refunds,10000);
  assert.equal(result.billedUsd,1.5);
});
