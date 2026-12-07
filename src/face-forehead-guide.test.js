import test from "node:test";import assert from "node:assert/strict";
import {foreheadSurfaceGuide} from "./face-forehead-guide.js";
const marks=(from,to)=>Array.from({length:5},(_,i)=>({x:from+(to-from)*i/4,y:.46}));
const face={bounds:{top:.26},turn:.01,facePortrait:{browL:marks(.28,.44),browR:marks(.56,.72)}};
function frame(bands=[]){
 const width=200,height=200,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(bands.some(([a,b,c,d])=>x>=a&&x<=b&&y>=c&&y<=d)?[38,31,29,255]:[176,130,108,255],(y*width+x)*4);
 return {width,height,data};
}
test("draws an inset forehead guide entirely between upper face and brows",()=>{
 const result=foreheadSurfaceGuide(face,frame());assert.equal(result.length,5);
 assert.ok(result.every(p=>p.y>.31&&p.y<.43&&p.x>.28&&p.x<.72));assert.equal(result[2].x,.5);
});
test("withholds the line when bangs cover a point, face is oblique or no image",()=>{
 assert.equal(foreheadSurfaceGuide(face,frame([[120,134,44,77]])),null);
 assert.equal(foreheadSurfaceGuide({...face,turn:.2},frame()),null);
 assert.equal(foreheadSurfaceGuide(face,null),null);
});
