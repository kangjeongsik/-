const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)];};
const light=([r,g,b])=>(r*3+g*6+b)/10;
const chroma=([r,g,b])=>[r-g,g-b];
function patch(data,w,h,x,y,r=2){
 const channels=[[],[],[]],cx=Math.round(x*(w-1)),cy=Math.round(y*(h-1));
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   const a=cx+dx,b=cy+dy;if(a<0||a>=w||b<0||b>=h)continue;
   for(let j=0;j<3;j++)channels[j].push(data[(b*w+a)*4+j]);
 }
 return channels[0].length?channels.map(median):null;
}
export function foreheadSurfaceGuide(geometry,pixels){
 const {data,width:w,height:h}=pixels??{}, marker=geometry?.facePortrait,top=geometry?.bounds?.top;
 if(!data||!w||!h||!Number.isFinite(top)||Math.abs(geometry.turn??0)>.10)return null;
 const brow=[...(marker?.browL??[]),...(marker?.browR??[])];
 if(brow.length<8||!brow.every(finite))return null;
 const l=Math.min(...brow.map(p=>p.x)),r=Math.max(...brow.map(p=>p.x)), browY=median(brow.map(p=>p.y)),gap=browY-top;
 if(r-l<.13||gap<.04||gap>.30)return null;
 const mix=(a,b,t)=>a+(b-a)*t, inner=[.18,.33,.5,.67,.82];
 const referencePatches=inner.map(t=>patch(data,w,h,mix(l,r,t),browY-gap*.25,3)).filter(Boolean);
 const ref=referencePatches.length===5?[0,1,2].map(channel=>median(referencePatches.map(p=>p[channel]))):null;
 // Compare against this face's visible central patch, not a fixed skin color.
 if(!ref||light(ref)<35||light(ref)>238)return null;
 const [cr,cg]=chroma(ref);
 const checks=(x,y)=>{
   const p=patch(data,w,h,x,y);
   if(!p)return false;
   const [a,b]=chroma(p),level=light(p);
   return level>=light(ref)*.69&&level<=Math.min(248,light(ref)*1.28)&&
     Math.abs(a-cr)<=Math.max(19,Math.abs(cr)*.50)&&Math.abs(b-cg)<=Math.max(19,Math.abs(cg)*.50);
 };
 const guide=inner.map((t,i)=>({x:mix(l,r,t),y:browY-gap*(i===2?.48:i===0||i===4?.37:.44)}));
 const pad=gap*.055;
 if(!guide.every(p=>checks(p.x,p.y)&&checks(p.x,p.y-pad)&&checks(p.x,p.y+pad)))return null;
 return guide;
}
export function measureForeheadGuide(canvas,geometry){
 if(!geometry?.bounds||Math.abs(geometry.turn??0)>.10||typeof canvas?.getContext!=="function")return null;
 try {return foreheadSurfaceGuide(geometry,canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height));}
 catch{return null;}
}
