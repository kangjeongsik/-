import assert from "node:assert/strict";
import test from "node:test";
import {foreignPhotoBlock} from "./foreign-photo-readiness.js";

test("both camera products fail closed for every non-Korean candidate before selection",()=>{
  for(const kind of ["face","palm"]){
    assert.equal(foreignPhotoBlock(kind,"ko"),null);
    assert.match(foreignPhotoBlock(kind,"en"),/No photo.*not be charged/);
    assert.match(foreignPhotoBlock(kind,"ja"),/撮影もお支払いも行われません/);
    assert.match(foreignPhotoBlock(kind,"zh-CN"),/不会拍照，也不会扣费/);
    for(const unexpected of [undefined,null,"__proto__","zh-TW","fr"])
      assert.match(foreignPhotoBlock(kind,unexpected),/not be charged/);
  }
});
test("does not change availability of non-camera offers",()=>{
  for(const kind of ["saju","tarot","couple","premium","annual"])
    for(const locale of ["ko","en","ja","zh-CN"])
      assert.equal(foreignPhotoBlock(kind,locale),null);
});
