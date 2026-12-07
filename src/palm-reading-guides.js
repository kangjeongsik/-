const targets={
  life:{column:.18,row:.50,rx:.155,ry:.35,angle:-12},
  head:{column:.50,row:.46,rx:.40,ry:.11,angle:9},
  heart:{column:.55,row:.18,rx:.39,ry:.10,angle:-7},
  fate:{column:.53,row:.57,rx:.10,ry:.35,angle:4}
};
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
// The upright crop stores a polygon projected from physical hand landmarks.
// Use it only for a soft area cue, not to invent a solid crease.
export function palmGuideArea(region,key){
  const target=targets[key];
  if(!target||!Array.isArray(region)||region.length!==8||
    region.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return null;
  const [thumb,,index,middle,ring,pinky,,wrist]=region;
  const top=(index.y+middle.y+ring.y+pinky.y)/4;
  const height=wrist.y-top;
  const xs=region.map(p=>p.x),left=Math.min(...xs),right=Math.max(...xs),width=right-left;
  if(height<.12||width<.15)return null;
  const thumbAtLeft=thumb.x<pinky.x;
  return {
    cx:clamp(left+width*(thumbAtLeft?target.column:1-target.column),.08,.92),
    cy:clamp(top+height*target.row,.08,.94),
    rx:Math.min(.27,width*target.rx),ry:Math.min(.21,height*target.ry),
    angle:thumbAtLeft?target.angle:-target.angle
  };
}
