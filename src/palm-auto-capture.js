export function palmAutoAnchor(geometry){
  return geometry?.bounds?geometry.detailBounds??geometry.bounds:null;
}

// Compare the palm itself, not the outstretched fingertips. x and y are
// normalized to the same displayed crop, so no screen-space transforms enter.
export function palmDisplacement(first,second){
  if(!first||!second)return Infinity;
  const firstWidth=first.right-first.left,firstHeight=first.bottom-first.top;
  const secondWidth=second.right-second.left,secondHeight=second.bottom-second.top;
  const areaChange=Math.max(Math.abs(firstWidth-secondWidth),Math.abs(firstHeight-secondHeight));
  const centerShift=Math.hypot((first.left+first.right-second.left-second.right)/2,
    (first.top+first.bottom-second.top-second.bottom)/2);
  return Math.max(centerShift,areaChange*.55);
}

export function palmCheckCanvas(source,max){
  const scale=Math.min(1,max/Math.max(source.width,source.height));
  if(scale===1)return source;
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(source.width*scale));
  canvas.height=Math.max(1,Math.round(source.height*scale));
  canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}

// Fine or shallow creases are not a reliable proxy for an out-of-focus palm.
// Prefer sharp frames, but a steady, well-lit palm can go to local photo review.
export const palmExposureBlocked=quality=>Boolean(quality?.message)&&quality.issue!=="soft";
export const palmStableReads=quality=>quality?.issue==="soft"?4:2;
