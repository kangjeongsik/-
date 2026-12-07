import {palmFeature} from "./palm-feature-reading.js";
import {palmLocalContrast} from "./palm-photo-contrast.js";
import {primaryPalmLines,verifiedPalmCreases,recognizeScannedCrease} from "./palm-crease-geometry.js";
// Contrast-only photo effects. Without sufficient local evidence, emit no line.
const directions=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const hypot=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const normalized=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>0&&p.x<1&&p.y>0&&p.y<1;
function inside(x,y,polygon){
  let odd=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)odd=!odd;
  }
  return odd;
}
export function palmRidges(luma,w,h,region){
  if(!Array.isArray(region)||region.length<5||!region.every(normalized))return null;
  const polygon=region.map(p=>({x:p.x*w,y:p.y*h}));
  const within=(x,y)=>x>=6&&y>=6&&x<w-6&&y<h-6&&inside(x,y,polygon);
  const pixel=(x,y)=>{
    const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v,i=v*w+u;
    return (luma[i]*(1-a)+luma[i+1]*a)*(1-b)+(luma[i+w]*(1-a)+luma[i+w+1]*a)*b;
  };
  function contrast(x,y,dx,dy){
    if(!within(x,y)||!within(x+dy*2,y-dx*2)||!within(x-dy*2,y+dx*2))return 0;
    const center=pixel(x,y)*.56+(pixel(x-dx,y-dy)+pixel(x+dx,y+dy))*.22;
    const response=(l,r)=>Math.min(l-center,r-center)-.18*Math.abs(l-r);
    let score=response(pixel(x+dy*1.85,y-dx*1.85),pixel(x-dy*1.85,y+dx*1.85));
    if(within(x+dy*4,y-dx*4)&&within(x-dy*4,y+dx*4)){
      const left=(pixel(x+dy*2.7,y-dx*2.7)+pixel(x+dy*4,y-dx*4))/2;
      const right=(pixel(x-dy*2.7,y+dx*2.7)+pixel(x-dy*4,y+dx*4))/2;
      score=Math.max(score,response(left,right));
    }
    return score;
  }
  return {w,h,contrast,within};
}

export function sweepingPalmPaths(ridge){
  if(!ridge)return [];
  const {w,h,contrast,within}=ridge,seeds=[];
  for(let y=7;y<h-7;y+=2)for(let x=7;x<w-7;x+=2){
    if(!within(x,y))continue;
    let best=2.55,dir=null;
    for(const [dx,dy] of directions){
      const score=contrast(x,y,dx,dy);
      if(score>best){best=score;dir=[dx,dy];}
    }
    if(dir)seeds.push({x,y,score:best,dir});
  }
  seeds.sort((a,b)=>b.score-a.score);
  const paths=[],used=new Uint8Array(w*h);
  const stamp=(points,r)=>{
    for(const p of points){
      const x=Math.round(p.x),y=Math.round(p.y);
      for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)used[(y+dy)*w+x+dx]=1;
    }
  };
  const trace=(seed,sign)=>{
    const points=[];
    let {x,y}=seed,dx=seed.dir[0]*sign,dy=seed.dir[1]*sign;
    for(let i=0;i<135;i++){
      let found=null,best=1.85;
      for(const offset of [-1.6,-.8,0,.8,1.6]){
        const cx=x+dx*1.7-dy*offset,cy=y+dy*1.7+dx*offset;
        const score=contrast(cx,cy,dx,dy)-.3*Math.abs(offset);
        if(score>best){found={x:cx,y:cy};best=score;}
      }
      if(!found||used[Math.round(found.y)*w+Math.round(found.x)])break;
      const vx=found.x-x,vy=found.y-y,m=Math.hypot(vx,vy);
      const nx=.74*dx+.26*vx/m,ny=.74*dy+.26*vy/m,d=Math.hypot(nx,ny);
      dx=nx/d;dy=ny/d;x=found.x;y=found.y;
      points.push(found);
    }
    return points;
  };
  for(const seed of seeds.slice(0,2400)){
    if(used[seed.y*w+seed.x])continue;
    const points=[...trace(seed,-1).reverse(),seed,...trace(seed,1)];
    if(points.length<6){stamp([seed],2);continue;}
    const major=points.length>=19&&seed.score>=6;
    paths.push({major,points:points.filter((_,i)=>i%2===0||i===points.length-1).map(p=>({x:p.x/w,y:p.y/h}))});
    stamp(points,major?3:2);
    if(paths.length>=36)break;
  }
  return paths.sort((a,b)=>Number(b.major)-Number(a.major));
}

// Follow camera evidence near the API guide; do not extend a straight
// guide blindly through a gap or onto a different crease.
function grow(ridge,points,maxSteps){
  const {contrast}=ridge,extension=[];
  let end=points.at(-1),start=points.at(-Math.min(5,points.length));
  let d=hypot(end,start);
  if(d<1)return extension;
  let dx=(end.x-start.x)/d,dy=(end.y-start.y)/d;
  for(let i=0;i<maxSteps;i++){
    let next=null,best=2.25;
    for(const shift of [-1.4,-.7,0,.7,1.4]){
      const x=end.x+dx*1.55-dy*shift,y=end.y+dy*1.55+dx*shift;
      const score=contrast(x,y,dx,dy)-.34*Math.abs(shift);
      if(score>best){best=score;next={x,y};}
    }
    if(!next)break;
    d=hypot(next,end);
    if(d<1)break;
    const u=dx*.66+(next.x-end.x)*.34/d,v=dy*.66+(next.y-end.y)*.34/d;
    const m=Math.hypot(u,v);dx=u/m;dy=v/m;
    extension.push(next);end=next;
  }
  return extension;
}

export function alignPalmLine(ridge,line,{fine=false,strict=false}={}){
  if(!ridge||!Array.isArray(line)||line.length<3)return [];
  const {w,h,contrast}=ridge,guide=line.map(p=>({x:p.x*w,y:p.y*h})),hits=[];
  const reach=strict?Math.min(7,Math.max(3,Math.round(Math.max(w,h)*.017))):Math.min(fine?6:9,Math.max(4,Math.round(Math.max(w,h)*.021)));
  let previous=null;
  for(let i=1;i<guide.length;i++){
    const a=guide[i-1],b=guide[i],dist=hypot(a,b);
    if(dist<2)continue;
    const dx=(b.x-a.x)/dist,dy=(b.y-a.y)/dist;
    const steps=Math.ceil(dist/1.75);
    for(let j=0;j<steps+(i===guide.length-1?1:0);j++){
      let found=null,high=strict?2.40:fine?1.85:2.12;
      const candidates=[];
      const x=a.x+(b.x-a.x)*j/steps,y=a.y+(b.y-a.y)*j/steps;
      for(let delta=-reach;delta<=reach;delta++){
        const u=x-dy*delta,v=y+dx*delta;
        const continuity=previous?Math.max(0,Math.hypot(u-previous.x,v-previous.y)-2.25)*.63:0;
        const score=contrast(u,v,dx,dy)-Math.abs(delta)*.32-continuity;
        if(strict)candidates.push({delta,score});
        if(score>high){high=score;found={x:u,y:v,delta};}
      }
      if(strict&&found&&candidates.some(c=>Math.abs(c.delta-found.delta)>=3.5&&c.score>=high-.80))found=null;
      hits.push(found);previous=found;
    }
  }
  if(hits.filter(Boolean).length<Math.max(fine?5:7,hits.length*(strict ? .63 : .46)))return [];
  const segments=[];
  let current=[];
  function finish(){
    if(current.length>=(strict?7:fine?4:5))segments.push(current);
    current=[];
  }
  for(const point of hits){
    if(!point){finish();continue;}
    if(current.length&&hypot(current.at(-1),point)>4.1)finish();
    current.push(point);
  }
  finish();
  const length=guide.slice(1).reduce((sum,p,i)=>sum+hypot(p,guide[i]),0);
  return segments.map((segment,i)=>{
    const steps=strict?0:Math.min(fine?6:17,Math.ceil(length*(fine ? .11 : .19)));
    // Extend only the outward endpoints of the overall guide, never across
    // gaps between confirmed segments.
    const before=i===0?grow(ridge,[...segment].reverse(),steps).reverse():[];
    const after=i===segments.length-1?grow(ridge,segment,steps):[];
    return [...before,...segment,...after].map(p=>({x:p.x/w,y:p.y/h}));
  });
}

export function ridgeFromImage(img,region){
  if(!img.naturalWidth||!img.naturalHeight||!region)return null;
  const size=400,scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(img.naturalWidth*scale);
  canvas.height=Math.round(img.naturalHeight*scale);
  try{
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
    const luma=new Float32Array(data.length/4);
    for(let i=0;i<luma.length;i++)luma[i]=data[i*4]*.2126+data[i*4+1]*.7152+data[i*4+2]*.0722;
    return palmRidges(palmLocalContrast(luma,canvas.width,canvas.height,region),canvas.width,canvas.height,region);
  }catch{return null;}
  finally{canvas.width=0;}
}

// Recover a photo-derived segment when a grid-level model guide and a
// detected crease run together. A mere crossing is not enough.
export function recoverPalmLine(trace,scanned){
  if(!Array.isArray(trace)||trace.length<3)return [];
  const samples=[];
  for(let i=1;i<trace.length;i++){
    const a=trace[i-1],b=trace[i],count=Math.max(1,Math.ceil(hypot(a,b)/.009));
    for(let j=0;j<count;j++)samples.push({x:a.x+(b.x-a.x)*j/count,y:a.y+(b.y-a.y)*j/count});
  }
  samples.push(trace.at(-1));
  if(samples.length<6)return [];
  const nearby=(p,points)=>points.some(q=>hypot(p,q)<.024);
  const options=[];
  for(const {points} of scanned){
    const support=samples.filter(p=>nearby(p,points)).length/samples.length;
    if(support<.56||points.length<7)continue;
    const segments=[];
    let current=[];
    for(const p of points){
      if(nearby(p,samples))current.push(p);
      else {if(current.length>=6)segments.push(current);current=[];}
    }
    if(current.length>=6)segments.push(current);
    const best=segments.sort((a,b)=>b.length-a.length)[0];
    if(!best||hypot(best[0],best.at(-1))<hypot(trace[0],trace.at(-1))*.43)continue;
    const match=samples.filter(x=>nearby(x,best)).length/samples.length;
    if(match>=.50)options.push({points:best,match});
  }
  options.sort((a,b)=>b.match-a.match);
  if(!options.length||options.length>1&&options[0].match-options[1].match<.12)return [];
  return [options[0].points];
}

// Keep the scan and its ridge evidence tied to this exact captured frame, not a saved photo.
const palmTextureCache=new WeakMap();
export function capturedPalmTexture(photo){
  const empty={ridge:null,paths:[]};
  if(!photo?.region)return Promise.resolve(empty);
  if(palmTextureCache.has(photo))return palmTextureCache.get(photo);
  const pending=(async()=>{
    const img=new Image();
    try{
      img.src=photo.image;
      await img.decode();
      const ridge=ridgeFromImage(img,photo.region);
      return ridge?{ridge,paths:sweepingPalmPaths(ridge)}:empty;
    }catch{return empty;}
    finally{img.removeAttribute("src");}
  })();
  palmTextureCache.set(photo,pending);
  return pending;
}

export function resolvePalmReading(region,{ridge,paths},lines={},observed=[]){
  const matched={},confirmed=new Map(observed.map(s=>typeof s==="string"?[s,""]:[s.key,s.observation]));
  for(const key of primaryPalmLines){
    const trace=lines[key];
    if(!trace)continue;
    const recovered=recoverPalmLine(trace,paths);
    const found=verifiedPalmCreases(region,{[key]:recovered})[key]??
      verifiedPalmCreases(region,{[key]:alignPalmLine(ridge,trace,{strict:true})})[key];
    if(found)matched[key]=found;
  }
  // Prefer a trace tied to the named line. If only its coordinates failed, use
  // a unique real scan path that fits the anatomy. A conflicting path never wins.
  const verified=verifiedPalmCreases(region,matched);
  for(const key of primaryPalmLines){
    if(matched[key]||!confirmed.has(key)&&key!=="life")continue;
    const candidate=recognizeScannedCrease(region,paths,key,{confirmedDown:Boolean(palmFeature(key,confirmed.get(key))?.down)});
    if(!candidate)continue;
    const separate=verifiedPalmCreases(region,{...matched,[key]:[candidate]});
    if(separate[key]&&Object.keys(verified).every(existing=>separate[existing]))verified[key]=[candidate];
    if(verified[key])matched[key]=verified[key];
  }
  return verified;
}

export async function preparePalmReading(photo,lines,observed){
  const texture=await capturedPalmTexture(photo);
  return {lines:resolvePalmReading(photo?.region,texture,lines,observed),fine:[]};
}
