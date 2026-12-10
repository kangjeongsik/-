import React,{useLayoutEffect,useRef} from "react";
const size=420, rim=[[0,0],[210,0],[420,0],[420,210],[420,420],[210,420],[0,420],[0,210]];
function canvas(){const c=document.createElement("canvas");c.width=c.height=size;return c;}
function prep(img,marks){
 const xy=i=>[marks[i][0]*img.naturalWidth,marks[i][1]*img.naturalHeight];
 const avg=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const left=avg(xy(0),xy(1)),right=avg(xy(2),xy(3)),origin=avg(left,right);
 const angle=Math.atan2(right[1]-left[1],right[0]-left[0]),scale=143/Math.hypot(right[0]-left[0],right[1]-left[1]);
 if(!Number.isFinite(scale)||scale<=0)throw Error("invalid_alignment");
 const c=canvas(),ctx=c.getContext("2d");ctx.fillStyle="#201824";ctx.fillRect(0,0,size,size);
 ctx.translate(210,165);ctx.rotate(-angle);ctx.scale(scale,scale);ctx.translate(-origin[0],-origin[1]);ctx.drawImage(img,0,0);
 const matrix=ctx.getTransform(),points=marks.map((_,i)=>{const q=xy(i),a=matrix.transformPoint(new DOMPoint(...q));return [Math.min(407,Math.max(13,a.x)),Math.min(407,Math.max(13,a.y))];});
 return {c,points:[...rim,...points]};
}
function circle(a,b,c){
 const [x,y]=a,[p,q]=b,[r,s]=c,k=2*(x*(q-s)+p*(s-y)+r*(y-q));
 if(Math.abs(k)<.0001)return null;
 const A=x*x+y*y,B=p*p+q*q,C=r*r+s*s;
 const u=(A*(q-s)+B*(s-y)+C*(y-q))/k,v=(A*(r-p)+B*(x-r)+C*(p-x))/k;
 return [u,v,(u-x)**2+(v-y)**2];
}
function triangulate(points){
 const n=points.length,v=[...points,[-2000,-900],[210,2200],[2450,-900]];
 let faces=[[n,n+1,n+2]];
 for(let i=0;i<n;i++){
  const edges=new Map(),candidate=v[i];
  faces=faces.filter(t=>{
   const disc=circle(...t.map(k=>v[k]));
   if(!disc||(disc[0]-candidate[0])**2+(disc[1]-candidate[1])**2>disc[2]+.001)return true;
   for(const [a,b] of [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]]){
    const key=a<b?a+":"+b:b+":"+a;
    if(edges.has(key))edges.delete(key);else edges.set(key,[a,b]);
   }
   return false;
  });
  for(const t of edges.values())faces.push([...t,i]);
 }
 return faces.filter(t=>t.every(i=>i<n));
}
function patch(ctx,im,src,dst){
 const [[x,y],[x1,y1],[x2,y2]]=src, [[u,v],[u1,v1],[u2,v2]]=dst;
 const det=(x1-x)*(y2-y)-(x2-x)*(y1-y);
 if(Math.abs(det)<.01)return;
 const a=((u1-u)*(y2-y)-(u2-u)*(y1-y))/det,b=((v1-v)*(y2-y)-(v2-v)*(y1-y))/det;
 const c=((x1-x)*(u2-u)-(x2-x)*(u1-u))/det,d=((x1-x)*(v2-v)-(x2-x)*(v1-v))/det;
 const mx=(u+u1+u2)/3,my=(v+v1+v2)/3;
 ctx.save();ctx.beginPath();
 for(let i=0;i<3;i++){const [px,py]=dst[i],dx=px-mx,dy=py-my,L=Math.hypot(dx,dy)||1;ctx[i?"lineTo":"moveTo"](px+.72*dx/L,py+.72*dy/L);}
 ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,u-a*x-c*y,v-b*x-d*y);ctx.drawImage(im,0,0);ctx.restore();
}
export function prepareFaceMorph(source,target){
 const x=prep(source.image,source.marks),y=prep(target.image,target.marks);
 const mix=t=>x.points.map(([a,b],i)=>[a+(y.points[i][0]-a)*t,b+(y.points[i][1]-b)*t]);
 return {x,y,mix,tris:triangulate(mix(.5))};
}
export function FaceEventMorph({source,target,animate=true,prepared}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  if(!source.marks||!target.marks)return;
  let running=true,raf;
  function run(){
   if(!running||!ref.current)return;
   const {x,y,mix,tris}=prepared??prepareFaceMorph(source,target);
   const ctx=ref.current.getContext("2d"),back=canvas(),bctx=back.getContext("2d");
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   if(!animate){ctx.drawImage(x.c,0,0);return;}
   if(reduced){ctx.drawImage(y.c,0,0);return;}
   const start=performance.now();
   function render(now){
    if(!running)return;
    const progress=Math.min(1,Math.max(0,(now-start-150)/2850));
    const t=progress*progress*(3-2*progress);
    if(t===0){ctx.drawImage(x.c,0,0);}
    else if(t===1){ctx.drawImage(y.c,0,0);}
    else {
     const at=mix(t);ctx.drawImage(x.c,0,0);bctx.drawImage(y.c,0,0);
     for(const tri of tris){
      const dst=tri.map(i=>at[i]);
      patch(ctx,x.c,tri.map(i=>x.points[i]),dst);
      patch(bctx,y.c,tri.map(i=>y.points[i]),dst);
     }
     ctx.globalAlpha=t;ctx.drawImage(back,0,0);ctx.globalAlpha=1;
    }
    if(progress<1)raf=requestAnimationFrame(render);
   }
   render(start);
  }
  try{run();}catch{const ctx=ref.current?.getContext("2d");if(ctx)ctx.drawImage(target.image,0,0,size,size);}
  return ()=>{running=false;cancelAnimationFrame(raf);const node=ref.current;if(node)node.getContext("2d")?.clearRect(0,0,size,size);};
 },[source,target,animate,prepared]);
 return <canvas ref={ref} width={size} height={size} className="face-event-morph" aria-label="두 사진의 얼굴 윤곽이 천천히 바뀌는 장면"/>;
}