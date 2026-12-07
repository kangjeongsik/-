import test from "node:test";
import assert from "node:assert/strict";
import {captureScanMesh,smoothFacePath,faceScanPhase} from "../src/face-scan-mesh.js";
import {prepareFaceAnalysisPhoto} from "../src/face-analysis-media.js";

test("smooth measured outlines and surfaces use curves and close the region",()=>{
  const ring=[{x:.2,y:.2},{x:.6,y:.2},{x:.6,y:.7},{x:.2,y:.7},{x:.2,y:.2}];
  assert.equal(smoothFacePath(ring,true),"M200,450 Q200,200 400,200 Q600,200 600,450 Q600,700 400,700 Q200,700 200,450 Z");
  assert.equal(smoothFacePath([{x:.1,y:.1},{x:1.2,y:.3}],false),"");
  assert.ok(!smoothFacePath(ring,false).endsWith(" Z"));
});
test("return tint geometry only where all real landmarks are valid, without mesh lines",()=>{
  const points=Array.from({length:478},(_,i)=>({x:(40+i%18)/100,y:(27+i%29)/100}));
  const before=captureScanMesh(points);
  assert.deepEqual(Object.keys(before.surfaces),["forehead","cheekL","cheekR","nose","chin"]);
  assert.equal(before.lines,undefined);
  const ring=points.slice(0,37);
  const image="data:image/jpeg;base64,YQ==";
  const captured={expiresAt:2,aspect:1.45,image,geometry:{paths:[ring],faceScan:before}};
  assert.strictEqual(prepareFaceAnalysisPhoto(captured,image,1).geometry.faceScan,before);
  points[10]=undefined;points[425]={x:1.2,y:.5};
  assert.deepEqual(Object.keys(captureScanMesh(points).surfaces),["cheekL","nose","chin"]);
  assert.equal(captureScanMesh([]),null);
  assert.equal(faceScanPhase({image,ready:true,count:1}),"review");
});
